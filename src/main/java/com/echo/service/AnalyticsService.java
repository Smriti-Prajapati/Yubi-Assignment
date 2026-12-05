package com.echo.service;

import com.echo.dto.response.AnalyticsOverviewResponse;
import com.echo.dto.response.ReviewerDashboardResponse;
import com.echo.dto.response.ViewerDashboardResponse;
import com.echo.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final CallRepository callRepository;
    private final EvaluationRepository evaluationRepository;
    private final ViolationRepository violationRepository;
    private final IncidentRepository incidentRepository;
    private final AlertRepository alertRepository;

    // ── Admin dashboard ──────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AnalyticsOverviewResponse overview() {
        long totalCalls = callRepository.count();
        long evaluatedCalls = evaluationRepository.countCompleted();
        long totalViolations = violationRepository.countAll();
        long criticalViolations = violationRepository.countCritical();
        long openIncidents = incidentRepository.countOpen();
        long activeCritical = incidentRepository.countActiveCritical();
        long unacknowledgedAlerts = alertRepository.countUnacknowledged();
        Double avgMs = evaluationRepository.avgProcessingMs();

        long callsWithNoViolations = callRepository.countEvaluatedWithNoViolations();
        double complianceRate = evaluatedCalls == 0 ? 100.0
                : Math.round(((double) callsWithNoViolations / evaluatedCalls) * 1000.0) / 10.0;

        Instant since24h = Instant.now().minus(24, ChronoUnit.HOURS);
        long callsLast24h = callRepository.countCreatedSince(since24h);
        long evaluationsLast24h = evaluationRepository.countCompletedSince(since24h);

        return AnalyticsOverviewResponse.builder()
                .totalCalls(totalCalls)
                .evaluatedCalls(evaluatedCalls)
                .totalViolations(totalViolations)
                .criticalViolations(criticalViolations)
                .openIncidents(openIncidents)
                .activeCriticalIncidents(activeCritical)
                .unacknowledgedAlerts(unacknowledgedAlerts)
                .complianceRate(complianceRate)
                .avgEvaluationMs(avgMs)
                .callsLast24h(callsLast24h)
                .evaluationsLast24h(evaluationsLast24h)
                .build();
    }

    // ── Reviewer dashboard ───────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ReviewerDashboardResponse reviewerDashboard() {
        long openIncidents = incidentRepository.countOpen();
        long unassigned = incidentRepository.countUnassigned();
        long criticalViolations = violationRepository.countCritical();
        long totalViolations = violationRepository.countAll();
        long evaluatedCalls = evaluationRepository.countCompleted();
        long callsWithNoViolations = callRepository.countEvaluatedWithNoViolations();
        double complianceRate = evaluatedCalls == 0 ? 100.0
                : Math.round(((double) callsWithNoViolations / evaluatedCalls) * 1000.0) / 10.0;
        Instant since24h = Instant.now().minus(24, ChronoUnit.HOURS);
        long callsLast24h = callRepository.countCreatedSince(since24h);
        long resolvedLast24h = incidentRepository.countResolvedSince(since24h);

        return ReviewerDashboardResponse.builder()
                .openIncidents(openIncidents)
                .unassignedIncidents(unassigned)
                .criticalViolations(criticalViolations)
                .callsPendingReview(openIncidents)
                .resolvedLast24h(resolvedLast24h)
                .totalViolations(totalViolations)
                .complianceRate(complianceRate)
                .callsLast24h(callsLast24h)
                .build();
    }

    // ── Viewer dashboard ─────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public ViewerDashboardResponse viewerDashboard() {
        long totalCalls = callRepository.count();
        long evaluatedCalls = evaluationRepository.countCompleted();
        long totalViolations = violationRepository.countAll();
        long callsWithNoViolations = callRepository.countEvaluatedWithNoViolations();
        double complianceRate = evaluatedCalls == 0 ? 100.0
                : Math.round(((double) callsWithNoViolations / evaluatedCalls) * 1000.0) / 10.0;
        long openIncidents = incidentRepository.countOpen();
        Instant since24h = Instant.now().minus(24, ChronoUnit.HOURS);
        long callsLast24h = callRepository.countCreatedSince(since24h);

        return ViewerDashboardResponse.builder()
                .totalCalls(totalCalls)
                .evaluatedCalls(evaluatedCalls)
                .totalViolations(totalViolations)
                .complianceRate(complianceRate)
                .openIncidents(openIncidents)
                .callsLast24h(callsLast24h)
                .build();
    }

    // ── Shared chart data ────────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public List<Map<String, Object>> violationsByPolicy() {
        List<Object[]> raw = violationRepository.countByPolicyCode();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("policyCode", row[0]);
            entry.put("count", row[1]);
            result.add(entry);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> violationsBySeverity() {
        List<Object[]> raw = violationRepository.countBySeverity();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("severity", row[0]);
            entry.put("count", row[1]);
            result.add(entry);
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> agentMetrics() {
        List<Object[]> raw = callRepository.agentMetrics();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            String agentId = (String) row[0];
            long totalCalls = ((Number) row[1]).longValue();
            long totalViolations = ((Number) row[2]).longValue();
            double avgRisk = ((Number) row[3]).doubleValue();

            long compliantCalls = Math.max(0, totalCalls - countAgentCallsWithViolations(agentId));
            double compliancePct = totalCalls == 0 ? 100.0
                    : Math.min(100.0, Math.max(0.0, ((double) compliantCalls / totalCalls) * 100.0));

            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("agentId", agentId);
            entry.put("totalCalls", totalCalls);
            entry.put("totalViolations", totalViolations);
            entry.put("avgRisk", Math.round(avgRisk));
            entry.put("compliancePct", Math.round(compliancePct * 10.0) / 10.0);
            result.add(entry);
        }
        return result;
    }

    private long countAgentCallsWithViolations(String agentId) {
        return violationRepository.countDistinctCallsByAgentId(agentId);
    }
}
