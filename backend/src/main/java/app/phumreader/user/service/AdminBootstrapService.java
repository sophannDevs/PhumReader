package app.phumreader.user.service;

import app.phumreader.admin.service.AuditService;
import app.phumreader.user.domain.Role;
import app.phumreader.user.domain.User;
import app.phumreader.user.domain.UserStatus;
import app.phumreader.user.repository.UserRepository;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Makes the account with the configured email an ADMIN (the first admin of an empty database, see
 * {@link AdminBootstrap}). It only adds the role: it never creates an account, sets or resets a
 * password, removes a role, or touches an account that is not verified, active, or on its way out.
 */
@Service
public class AdminBootstrapService {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapService.class);

    /** The audit action of a grant; {@code <area>.<verb>} as in {@link AuditService}. */
    static final String AUDIT_ACTION = "user.grant_admin";

    /** What happened; the runner only logs it. */
    public enum Outcome {
        NOT_CONFIGURED,
        NO_ACCOUNT,
        NOT_VERIFIED,
        NOT_ACTIVE,
        DELETION_REQUESTED,
        ALREADY_ADMIN,
        GRANTED
    }

    /**
     * The outcome and, when an account matched the configured email, its id. The result is built
     * inside {@link #promote}. The post-commit logging guarantee comes from {@link AdminBootstrap}
     * calling {@link #promote} through the Spring proxy as the outermost transaction: the runner
     * logs only after {@code promote} has returned and committed. {@code promote} must stay the
     * outermost transaction; callers must not wrap it in another transaction.
     */
    public record Result(Outcome outcome, @Nullable UUID userId) {}

    private final UserRepository users;
    private final AuditService audit;

    public AdminBootstrapService(UserRepository users, AuditService audit) {
        this.users = users;
        this.audit = audit;
    }

    /**
     * Whether the account with {@code configuredEmail} has the ADMIN role, read in a fresh
     * transaction. A blank value or an unknown email is {@code false}.
     */
    @Transactional(readOnly = true)
    public boolean hasAdminRole(@Nullable String configuredEmail) {
        if (configuredEmail == null || configuredEmail.isBlank()) {
            return false;
        }
        return users.findByEmail(User.normalizeEmail(configuredEmail))
                .map(user -> user.getRoles().contains(Role.ADMIN))
                .orElse(false);
    }

    /**
     * Grants ADMIN to the account with {@code configuredEmail} (trimmed, any case). Repeat calls
     * change nothing once the role is there.
     *
     * @param configuredEmail the value of PHUMREADER_BOOTSTRAP_ADMIN_EMAIL; blank = off
     * @return the outcome; the user id is set when an account matched the email
     */
    @Transactional
    public Result promote(@Nullable String configuredEmail) {
        if (configuredEmail == null || configuredEmail.isBlank()) {
            log.info("First-admin bootstrap is off (PHUMREADER_BOOTSTRAP_ADMIN_EMAIL is empty).");
            return new Result(Outcome.NOT_CONFIGURED, null);
        }
        String email = User.normalizeEmail(configuredEmail);
        Optional<User> found = users.findByEmail(email);
        if (found.isEmpty()) {
            log.warn(
                    "First-admin bootstrap skipped: no account has the configured email. Sign up"
                            + " with it first, then restart the API.");
            return new Result(Outcome.NO_ACCOUNT, null);
        }
        User user = found.get();
        UUID id = user.getId();
        if (!user.isEmailVerified()) {
            log.warn("First-admin bootstrap skipped: the account's email is not verified yet.");
            return new Result(Outcome.NOT_VERIFIED, id);
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            log.warn(
                    "First-admin bootstrap skipped: the account is not active ({}).",
                    user.getStatus());
            return new Result(Outcome.NOT_ACTIVE, id);
        }
        if (user.getDeletionRequestedAt() != null) {
            log.warn("First-admin bootstrap skipped: the account has asked to be deleted.");
            return new Result(Outcome.DELETION_REQUESTED, id);
        }
        if (user.getRoles().contains(Role.ADMIN)) {
            log.info("First-admin bootstrap: account {} is already an ADMIN.", id);
            return new Result(Outcome.ALREADY_ADMIN, id);
        }
        user.grantAdmin();
        // Write the role now so the audit row and the next reads see the same state. The
        // audit row holds no personal data: the target id is enough, and audit_log is append-only.
        users.flush();
        audit.record(null, AUDIT_ACTION, "user", id.toString(), Map.of("source", "bootstrap"));
        return new Result(Outcome.GRANTED, id);
    }
}
