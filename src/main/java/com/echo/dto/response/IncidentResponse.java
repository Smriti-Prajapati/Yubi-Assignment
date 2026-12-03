package com.echo.dto.response;

import com.echo.entity.Incident;
import com.echo.entity.IncidentHistory;
import lombok.Getter;

import java.time.Instant;
import java.util.List;

@Getter
public class IncidentResponse {
    private final Long id;
    private final Long callId;
    private final Long evaluationId;
    private final String title;
    private final String description;
    private final String status;
    private final String severity;
    private final String assignedTo;
    private final String resolutionNotes;
    private final Instant createdAt;
    private final Instant updatedAt;
    private final Instant resolvedAt;
    private List<HistoryEntry> history;

    public IncidentResponse(Incident incident) {
        this.id = incident.getId();
        this.callId = incident.getCall().getId();
        this.evaluationId = incident.getEvaluation() != null ? incident.getEvaluation().getId() : null;
        this.title = incident.getTitle();
        this.description = incident.getDescription();
        this.status = incident.getStatus().name();
        this.severity = incident.getSeverity().name();
        this.assignedTo = incident.getAssignedTo() != null ? incident.getAssignedTo().getFullName() : null;
        this.resolutionNotes = incident.getResolutionNotes();
        this.createdAt = incident.getCreatedAt();
        this.updatedAt = incident.getUpdatedAt();
        this.resolvedAt = incident.getResolvedAt();
    }

    public IncidentResponse withHistory(List<IncidentHistory> historyEntries) {
        this.history = historyEntries.stream()
                .map(h -> new HistoryEntry(
                        h.getFromStatus() != null ? h.getFromStatus().name() : null,
                        h.getToStatus().name(),
                        h.getNote(),
                        h.getChangedBy() != null ? h.getChangedBy().getFullName() : "System",
                        h.getChangedAt()))
                .toList();
        return this;
    }

    public record HistoryEntry(String fromStatus, String toStatus, String note,
                               String changedBy, Instant changedAt) {}
}
