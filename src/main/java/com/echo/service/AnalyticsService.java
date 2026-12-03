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

        double complianceRate = evaluatedCalls == 0 ? 100.0
                : ((double)(evaluatedCalls - incidentRepository.countOpen()) / evaluatedCalls) * 100.0;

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
}
