package app.phumreader.user.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import app.phumreader.support.IntegrationTest;
import app.phumreader.user.service.AdminBootstrapService.Outcome;
import app.phumreader.user.service.AdminBootstrapService.Result;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

/** The first-admin bootstrap against the embedded database. Each test rolls back. */
@IntegrationTest
@Transactional
class AdminBootstrapTest {

    private static final String EMAIL = "first-admin@readers.test";
    private static final String ACTION = "user.grant_admin";
    private static final String ADMIN_ALREADY_MESSAGE =
            "First-admin bootstrap rolled back, but the account already has ADMIN; no change needed.";

    @Autowired AdminBootstrapService bootstrap;
    @Autowired JdbcTemplate jdbc;

    @Test
    void aBlankValueIsANoOp() {
        UUID id = account(EMAIL, true, false, false, "READER");
        long users = count("select count(*) from users");

        assertThat(bootstrap.promote("").outcome()).isEqualTo(Outcome.NOT_CONFIGURED);
        assertThat(bootstrap.promote("   ").outcome()).isEqualTo(Outcome.NOT_CONFIGURED);
        assertThat(bootstrap.promote(null).outcome()).isEqualTo(Outcome.NOT_CONFIGURED);

        assertThat(roles(id)).containsExactly("READER");
        assertThat(count("select count(*) from users")).isEqualTo(users);
        assertThat(auditRows(id)).isZero();
    }

    @Test
    void anUnknownEmailCreatesNoAccount() {
        long users = count("select count(*) from users");

        Result result = bootstrap.promote("nobody@readers.test");

        assertThat(result.outcome()).isEqualTo(Outcome.NO_ACCOUNT);
        assertThat(result.userId()).isNull();
        assertThat(count("select count(*) from users")).isEqualTo(users);
        assertThat(count("select count(*) from audit_log where action = ?", ACTION)).isZero();
    }

    @Test
    void anUnverifiedAccountIsLeftAlone() {
        UUID id = account(EMAIL, false, false, false, "READER");
        String hash = passwordHash(id);

        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.NOT_VERIFIED);

        assertThat(roles(id)).containsExactly("READER");
        assertThat(passwordHash(id)).isEqualTo(hash);
        assertThat(auditRows(id)).isZero();
    }

    @Test
    void aBannedAccountIsLeftAlone() {
        UUID id = account(EMAIL, true, false, false, "READER");
        jdbc.update("update users set status = 'BANNED' where id = ?", id);

        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.NOT_ACTIVE);

        assertThat(roles(id)).containsExactly("READER");
        assertThat(auditRows(id)).isZero();
    }

    @Test
    void anAccountOnItsWayOutIsLeftAlone() {
        UUID pending = account(EMAIL, true, true, false, "READER");

        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.NOT_ACTIVE);

        assertThat(roles(pending)).containsExactly("READER");
        assertThat(auditRows(pending)).isZero();
    }

    @Test
    void anAccountWithADeletionRequestIsLeftAloneWhileStillActive() {
        UUID id = account(EMAIL, true, false, false, "READER");
        jdbc.update("update users set deletion_requested_at = now() where id = ?", id);

        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.DELETION_REQUESTED);

        assertThat(roles(id)).containsExactly("READER");
        assertThat(auditRows(id)).isZero();
    }

    @Test
    void aVerifiedReaderBecomesAnAdminAndKeepsTheirOtherRoles() {
        UUID id = account(EMAIL, true, false, false, "READER", "CREATOR");
        String hash = passwordHash(id);

        Result result = bootstrap.promote(EMAIL);

        assertThat(result.outcome()).isEqualTo(Outcome.GRANTED);
        assertThat(result.userId()).isEqualTo(id);
        assertThat(roles(id)).containsExactly("ADMIN", "CREATOR", "READER");
        assertThat(passwordHash(id)).isEqualTo(hash);
        Map<String, Object> audit = auditRow(id);
        assertThat(audit.get("actor_id")).isNull();
        assertThat(audit.get("target_type")).isEqualTo("user");
        assertThat(audit.get("target_id")).isEqualTo(id.toString());
        assertThat(audit.get("source")).isEqualTo("bootstrap");
    }

    @Test
    void theAuditRowHoldsNoPersonalData() {
        UUID id = account(EMAIL, true, false, false, "READER");

        bootstrap.promote(EMAIL);

        String details = (String) auditRow(id).get("details");
        assertThat(details).isEqualTo("{\"source\": \"bootstrap\"}");
        assertThat(details).doesNotContain("@").doesNotContain(EMAIL);
    }

    @Test
    void aSecondRunChangesNothingAndWritesNoSecondAuditRow() {
        UUID id = account(EMAIL, true, false, false, "READER");

        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.GRANTED);
        assertThat(bootstrap.promote(EMAIL).outcome()).isEqualTo(Outcome.ALREADY_ADMIN);

        assertThat(roles(id)).containsExactly("ADMIN", "READER");
        assertThat(auditRows(id)).isEqualTo(1);
    }

    @Test
    void hasAdminRoleReadsTheRoleOfTheConfiguredAccount() {
        account(EMAIL, true, false, false, "READER");
        assertThat(bootstrap.hasAdminRole(EMAIL)).isFalse();

        bootstrap.promote(EMAIL);

        assertThat(bootstrap.hasAdminRole("  First-Admin@Readers.TEST ")).isTrue();
        assertThat(bootstrap.hasAdminRole("nobody@readers.test")).isFalse();
        assertThat(bootstrap.hasAdminRole("")).isFalse();
        assertThat(bootstrap.hasAdminRole(null)).isFalse();
    }

    @Test
    void theConfiguredEmailMatchesRegardlessOfCaseAndSpaces() {
        UUID id = account(EMAIL, true, false, false, "READER");

        Result result = bootstrap.promote("  First-Admin@Readers.TEST \n");

        assertThat(result.outcome()).isEqualTo(Outcome.GRANTED);
        assertThat(result.userId()).isEqualTo(id);
        assertThat(roles(id)).containsExactly("ADMIN", "READER");
        assertThat(auditRows(id)).isEqualTo(1);
    }

    @Test
    void theRunnerPassesTheSettingOnAndSwallowsFailures() throws Exception {
        AdminBootstrapService service = mock(AdminBootstrapService.class);
        ApplicationArguments args = mock(ApplicationArguments.class);
        when(service.promote("  Someone@Readers.TEST "))
                .thenReturn(new Result(Outcome.NO_ACCOUNT, null));
        new AdminBootstrap(service, "  Someone@Readers.TEST ").run(args);
        verify(service).promote("  Someone@Readers.TEST ");

        when(service.promote(EMAIL))
                .thenThrow(new DataAccessResourceFailureException("database is down"));
        new AdminBootstrap(service, EMAIL).run(args);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void theRunnerLogsInfoWhenARolledBackBootstrapFindsTheAccountAlreadyAdmin(
            CapturedOutput output) {
        AdminBootstrapService service = mock(AdminBootstrapService.class);
        ApplicationArguments args = mock(ApplicationArguments.class);
        when(service.promote(EMAIL))
                .thenThrow(new DataIntegrityViolationException("duplicate user_roles row"));
        when(service.hasAdminRole(EMAIL)).thenReturn(true);

        assertThatNoException().isThrownBy(() -> new AdminBootstrap(service, EMAIL).run(args));

        verify(service).promote(EMAIL);
        verify(service).hasAdminRole(EMAIL);
        assertThat(output.getOut())
                .containsPattern(logLine("INFO", ADMIN_ALREADY_MESSAGE))
                .doesNotContainPattern(logLine("WARN", "First-admin bootstrap"))
                .doesNotContain("DataIntegrityViolationException");
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void theRunnerLogsARollbackAsWarnWhenTheAccountIsNotAdmin(CapturedOutput output) {
        AdminBootstrapService service = mock(AdminBootstrapService.class);
        ApplicationArguments args = mock(ApplicationArguments.class);
        when(service.promote(EMAIL))
                .thenThrow(new DataIntegrityViolationException("duplicate user_roles row"));
        when(service.hasAdminRole(EMAIL)).thenReturn(false);

        assertThatNoException().isThrownBy(() -> new AdminBootstrap(service, EMAIL).run(args));

        verify(service).hasAdminRole(EMAIL);
        assertThat(output.getOut())
                .containsPattern(
                        logLine(
                                "WARN",
                                "First-admin bootstrap rolled back: "
                                        + DataIntegrityViolationException.class.getName()))
                .doesNotContain(ADMIN_ALREADY_MESSAGE);
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void theRunnerLogsARollbackAsWarnWhenTheReReadFailsToo(CapturedOutput output) {
        AdminBootstrapService service = mock(AdminBootstrapService.class);
        ApplicationArguments args = mock(ApplicationArguments.class);
        when(service.promote(EMAIL))
                .thenThrow(new DataIntegrityViolationException("duplicate user_roles row"));
        when(service.hasAdminRole(EMAIL))
                .thenThrow(new DataAccessResourceFailureException("database is down"));

        assertThatNoException().isThrownBy(() -> new AdminBootstrap(service, EMAIL).run(args));

        assertThat(output.getOut())
                .containsPattern(logLine("WARN", "First-admin bootstrap rolled back: "))
                .doesNotContain(ADMIN_ALREADY_MESSAGE);
    }

    /** A whole console line at the given level whose text contains the message. */
    private static String logLine(String level, String message) {
        return "(?m)^.*\\b" + level + "\\b.*" + Pattern.quote(message);
    }

    private UUID account(
            String email,
            boolean verified,
            boolean deletionRequested,
            boolean banned,
            String... roles) {
        UUID id = UUID.randomUUID();
        jdbc.update(
                "insert into users (id, email, email_verified_at, password_hash, display_name, status,"
                        + " deletion_requested_at) values (?, ?, case when ? then now() else null end,"
                        + " 'hash-before', 'Admin Candidate', ?,"
                        + " case when ? then now() else null end)",
                id,
                email,
                verified,
                banned ? "BANNED" : deletionRequested ? "DELETION_PENDING" : "ACTIVE",
                deletionRequested);
        for (String role : roles) {
            jdbc.update("insert into user_roles (user_id, role) values (?, ?)", id, role);
        }
        return id;
    }

    private List<String> roles(UUID id) {
        return jdbc.queryForList(
                "select role from user_roles where user_id = ? order by role", String.class, id);
    }

    private String passwordHash(UUID id) {
        return jdbc.queryForObject(
                "select password_hash from users where id = ?", String.class, id);
    }

    private long auditRows(UUID id) {
        return count(
                "select count(*) from audit_log where action = ? and target_id = ?",
                ACTION,
                id.toString());
    }

    private Map<String, Object> auditRow(UUID id) {
        Map<String, Object> row =
                jdbc.queryForMap(
                        "select actor_id, target_type, target_id, details ->> 'source' as source,"
                                + " details::text as details from audit_log"
                                + " where action = ? and target_id = ?",
                        ACTION,
                        id.toString());
        assertThat(auditRows(id)).isEqualTo(1);
        return row;
    }

    private long count(String sql, Object... args) {
        Number n = jdbc.queryForObject(sql, Number.class, args);
        return n == null ? 0 : n.longValue();
    }
}
