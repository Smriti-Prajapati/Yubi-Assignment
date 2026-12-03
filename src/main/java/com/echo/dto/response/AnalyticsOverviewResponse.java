package com.echo.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AnalyticsOverviewResponse {
    private long totalCalls;
    private long evaluatedCalls;
    private long totalViolations;
    private long criticalViolations;
    private long openIncidents;
    private long activeCriticalIncidents;
    private long unacknowledgedAlerts;
    private double complianceRate;
    private Double avgEvaluationMs;
    private long callsLast24h;
    private long evaluationsLast24h;
}
