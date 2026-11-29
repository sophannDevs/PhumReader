package app.phumreader.user.service;

import app.phumreader.user.service.AdminBootstrapService.Outcome;
import app.phumreader.user.service.AdminBootstrapService.Result;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;

/**
 * Runs the first-admin bootstrap at every start-up, in every profile (not the demo seed). An error
 * is logged and the API keeps starting: the bootstrap must never keep it down.
 */
@Component
class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final AdminBootstrapService service;
    private final String adminEmail;

    AdminBootstrap(
            AdminBootstrapService service,
            @Value("${phumreader.bootstrap.admin-email:}") String adminEmail) {
        this.service = service;
        this.adminEmail = adminEmail;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            Result result = service.promote(adminEmail);
            // Logged only here, after promote() has returned and its transaction has committed.
            if (result.outcome() == Outcome.GRANTED) {
                log.warn(
                        "First-admin bootstrap: ADMIN granted to account {}. Remove"
                                + " PHUMREADER_BOOTSTRAP_ADMIN_EMAIL and restart; the account must"
                                + " sign in again (or refresh) to get the role in its token.",
                        result.userId());
            }
        } catch (DataIntegrityViolationException e) {
            // promote() was rolled back. Re-read the account: if it already has ADMIN, log INFO
            // with that state only; otherwise log WARN with the exception class name.
            logRolledBack(e);
        } catch (RuntimeException e) {
            // The transaction is rolled back when it fails; the next start tries again.
            log.error("First-admin bootstrap failed; the API keeps starting.", e);
        }
    }

    private void logRolledBack(DataIntegrityViolationException e) {
        boolean granted;
        try {
            granted = service.hasAdminRole(adminEmail);
        } catch (RuntimeException reread) {
            // The re-read failed too; the runner must keep starting, so fall back to the WARN.
            granted = false;
        }
        if (granted) {
            log.info(
                    "First-admin bootstrap rolled back, but the account already has ADMIN; no change needed.");
        } else {
            log.warn("First-admin bootstrap rolled back: {}", e.getClass().getName());
        }
    }
}
