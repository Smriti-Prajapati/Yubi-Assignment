package com.echo.incident;

import com.echo.audit.AuditLogger;
import com.echo.dto.request.IncidentStatusRequest;
import com.echo.dto.response.IncidentResponse;
import com.echo.entity.*;
import com.echo.evaluation.ViolationCandidate;
import com.echo.exception.EchoException;
import com.echo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

// Alias to allow service injection from EvaluationPipeline
// (EvaluationPipeline is in service package, this is in incident package)
// Spring resolves by type regardless of package.
@Service
@RequiredArgsConstructor
@Slf4j
public class IncidentService implements com.echo.service.IncidentService {

    private final IncidentRepository incidentRepository;
    private final IncidentHistoryRepository incidentHistoryRepository;
    private final UserRepository userRepository;
    private final AuditLogger auditLogger;
    private final AlertRepository alertRepository;

    @Value("${echo.risk.incident.auto-create-min-score:20}")
    private int minScoreForIncident;

    @Value("${echo.risk.incident.auto-create-on-critical:true}")
    private boolean autoCreateOnCritical;

    @Override
    @Transactional
    public void createIfNeeded(Call call, Evaluation evaluation, List<ViolationCandidate> violations) {
        boolean shouldCreate = evaluation.getRiskScore() >= minScoreForIncident
                || (autoCreateOnCritical && evaluation.getRiskLevel() == Evaluation.RiskLevel.CRITICAL);

        if (!shouldCreate || violations.isEmpty()) {
            return;
        }

        // Find the highest severity violation for the incident title
        Policy.Severity maxSeverity = violations.stream()
                .map(ViolationCandidate::getSeverity)
                .max(java.util.Comparator.comparingInt(s -> switch (s) {
                    case CRITICAL -> 4; case HIGH -> 3; case MEDIUM -> 2; case LOW -> 1;
                }))
                .orElse(Policy.Severity.MEDIUM);

        String title = "Risk Score " + evaluation.getRiskScore() + " — " +
                violations.size() + " violation(s) detected";
        String description = buildDescription(violations, evaluation);

        Incident incident = new Incident();
        incident.setCall(call);
        incident.setEvaluation(evaluation);
        incident.setTitle(title);
        incident.setDescription(description);
        incident.setStatus(Incident.IncidentStatus.OPEN);
        incident.setSeverity(maxSeverity);
        incident = incidentRepository.save(incident);

        recordHistoryEntry(incident, null, Incident.IncidentStatus.OPEN, "Auto-created by evaluation pipeline", null);

        // Create alert for HIGH and CRITICAL incidents
        if (maxSeverity == Policy.Severity.CRITICAL || maxSeverity == Policy.Severity.HIGH) {
            Alert alert = new Alert();
            alert.setCall(call);
            alert.setIncident(incident);
            alert.setTitle("High-risk call detected: " + call.getExternalCallId());
            alert.setMessage("Risk score: " + evaluation.getRiskScore() +
                    " | Severity: " + maxSeverity.name() +
                    " | Violations: " + violations.size());
            alert.setSeverity(maxSeverity);
            alertRepository.save(alert);
        }

        auditLogger.logIncidentCreated(call.getExternalCallId(), incident.getId(), maxSeverity.name());
        log.info("Created incident {} for call {} (score={} severity={})",
                incident.getId(), call.getId(), evaluation.getRiskScore(), maxSeverity);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<IncidentResponse> listIncidents(Pageable pageable) {
        return incidentRepository.findAll(pageable).map(this::toResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public IncidentResponse getIncident(Long id) {
        Incident incident = findById(id);
        List<IncidentHistory> history = incidentHistoryRepository.findByIncidentIdOrderByChangedAtAsc(id);
        return new IncidentResponse(incident).withHistory(history);
    }

    @Override
    @Transactional
    public IncidentResponse updateStatus(Long id, IncidentStatusRequest request, String userEmail) {
        Incident incident = findById(id);
        Incident.IncidentStatus fromStatus = incident.getStatus();
        Incident.IncidentStatus toStatus = request.getStatus();

        incident.setStatus(toStatus);
        if (toStatus == Incident.IncidentStatus.RESOLVED || toStatus == Incident.IncidentStatus.FALSE_POSITIVE) {
            incident.setResolvedAt(Instant.now());
            if (request.getNote() != null) {
                incident.setResolutionNotes(request.getNote());
            }
        }
        incidentRepository.save(incident);

        User user = userRepository.findByEmailIgnoreCase(userEmail).orElse(null);
        recordHistoryEntry(incident, fromStatus, toStatus, request.getNote(), user);

        auditLogger.logIncidentStatusChanged(id, incident.getCall().getExternalCallId(),
                fromStatus.name(), toStatus.name(), userEmail, request.getNote());

        log.info("Incident {} status changed {} -> {} by {}", id, fromStatus, toStatus, userEmail);
        return toResponse(incident);
    }

    @Override
    @Transactional
    public IncidentResponse assign(Long id, Long userId, String userEmail) {
        Incident incident = findById(id);
        User reviewer = userRepository.findById(userId)
                .orElseThrow(() -> EchoException.notFound("User", userId));
        incident.setAssignedTo(reviewer);
        incidentRepository.save(incident);

        recordHistoryEntry(incident, incident.getStatus(), incident.getStatus(),
                "Assigned to " + reviewer.getFullName(), null);

        return toResponse(incident);
    }

    @Override
    @Transactional
    public IncidentResponse addNote(Long id, String note, String userEmail) {
        Incident incident = findById(id);
        User user = userRepository.findByEmailIgnoreCase(userEmail).orElse(null);
        recordHistoryEntry(incident, incident.getStatus(), incident.getStatus(), note, user);
        return toResponse(incident);
    }

    // ---- Helpers ----

    private void recordHistoryEntry(Incident incident,
                                     Incident.IncidentStatus from,
                                     Incident.IncidentStatus to,
                                     String note,
                                     User changedBy) {
        IncidentHistory history = new IncidentHistory();
        history.setIncident(incident);
        history.setFromStatus(from);
        history.setToStatus(to);
        history.setNote(note);
        history.setChangedBy(changedBy);
        incidentHistoryRepository.save(history);
    }

    private String buildDescription(List<ViolationCandidate> violations, Evaluation evaluation) {
        StringBuilder sb = new StringBuilder();
        sb.append("Risk score: ").append(evaluation.getRiskScore())
                .append(" (").append(evaluation.getRiskLevel().name()).append(")\n");
        sb.append("Violations detected:\n");
        violations.forEach(v ->
                sb.append("  - [").append(v.getSeverity().name()).append("] ")
                        .append(v.getPolicyName()).append("\n"));
        return sb.toString();
    }

    private IncidentResponse toResponse(Incident incident) {
        return new IncidentResponse(incident);
    }

    private Incident findById(Long id) {
        return incidentRepository.findById(id)
                .orElseThrow(() -> EchoException.notFound("Incident", id));
    }
}
