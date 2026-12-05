package com.echo.service;

import com.echo.dto.response.AnalyticsOverviewResponse;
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

        /*
         * Compliance rate = calls with zero violations / total evaluated calls × 100
         * A call with 3 violations counts as ONE non-compliant call, not 3.
         * This prevents the rate from going negative or below 0.
         */
        long callsWithNoViolations = callRepository.countEvaluatedWithNoViolations();
        double complianceRate = evaluatedCalls == 0 ? 100.0
                : ((double) callsWithNoViolations / evaluatedCalls) * 100.0;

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
                .complianceRate(Math.round(complianceRate * 10.0) / 10.0)
                .avgEvaluationMs(avgMs)
                .callsLast24h(callsLast24h)
                .evaluationsLast24h(evaluationsLast24h)
                .build();
    }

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

    /**
     * Returns per-agent metrics.
     * compliancePct = calls with zero violations / total calls for that agent × 100.
     * This is calculated in the query as: agent calls with violationCount=0 / total agent calls.
     */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> agentMetrics() {
        List<Object[]> raw = callRepository.agentMetrics();
        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            String agentId = (String) row[0];
            long totalCalls = ((Number) row[1]).longValue();
            long totalViolations = ((Number) row[2]).longValue();
            double avgRisk = ((Number) row[3]).doubleValue();

            // Compliance: calls with no violations for this agent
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
