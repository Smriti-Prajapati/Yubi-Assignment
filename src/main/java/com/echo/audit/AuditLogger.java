package com.echo.audit;

import com.echo.entity.AuditLog;
import com.echo.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Records audit events asynchronously in their own transaction so that
 * audit entries are not rolled back if the calling transaction fails.
 * This means audit records are always written even when the main operation fails.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuditLogger {

    private final AuditLogRepository auditLogRepository;

    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void log(String action, String userId, String userEmail,
                    String resourceType, String resourceId,
                    String callId, String policyVersion,
                    String previousState, String newState, String details) {

        AuditLog entry = new AuditLog();
        entry.setAction(action);
        entry.setUserId(userId);
        entry.setUserEmail(userEmail);
        entry.setResourceType(resourceType);
        entry.setResourceId(resourceId);
        entry.setCallId(callId);
        entry.setPolicyVersion(policyVersion);
        entry.setPreviousState(previousState);
        entry.setNewState(newState);
        entry.setDetails(details);

        try {
            auditLogRepository.save(entry);
        } catch (Exception e) {
            log.error("Failed to persist audit log entry for action={} resource={}/{}: {}",
                    action, resourceType, resourceId, e.getMessage());
        }
    }

    public void logCallIngested(String callId, String externalCallId, String agentId) {
        log("CALL_INGESTED", "system", "system",
                "Call", externalCallId, callId, null,
                null, null,
                "agentId=" + agentId);
    }

    public void logEvaluationStarted(String callId, Long evaluationId, int policyBundleVersion) {
        log("EVALUATION_STARTED", "system", "system",
                "Evaluation", String.valueOf(evaluationId), callId,
                String.valueOf(policyBundleVersion), null, null, null);
    }

    public void logEvaluationCompleted(String callId, Long evaluationId,
                                       int riskScore, String riskLevel, int violationCount) {
        log("EVALUATION_COMPLETED", "system", "system",
                "Evaluation", String.valueOf(evaluationId), callId, null,
                null, null,
                "riskScore=" + riskScore + " riskLevel=" + riskLevel + " violations=" + violationCount);
    }

    public void logIncidentCreated(String callId, Long incidentId, String severity) {
        log("INCIDENT_CREATED", "system", "system",
                "Incident", String.valueOf(incidentId), callId, null,
                null, "OPEN", "severity=" + severity);
    }

    public void logIncidentStatusChanged(Long incidentId, String callId,
                                         String fromStatus, String toStatus,
                                         String userEmail, String note) {
        log("INCIDENT_STATUS_CHANGED", null, userEmail,
                "Incident", String.valueOf(incidentId), callId, null,
                fromStatus, toStatus, note);
    }

    public void logPolicyUpdated(Long policyId, String code, String userEmail,
                                 String previousSeverity, String newSeverity, String changeNote) {
        log("POLICY_UPDATED", null, userEmail,
                "Policy", String.valueOf(policyId), null, null,
                previousSeverity, newSeverity, "code=" + code + " changeNote=" + changeNote);
    }

    public void logUserLogin(String userEmail) {
        log("USER_LOGIN", null, userEmail,
                "User", userEmail, null, null, null, null, null);
    }
}
