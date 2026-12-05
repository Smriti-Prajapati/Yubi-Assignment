package com.echo.dto.response;

import lombok.Builder;
import lombok.Getter;

/**
 * Dashboard data for Viewer role — read-only, aggregate metrics only.
 */
@Getter
@Builder
public class ViewerDashboardResponse {
    private long totalCalls;
    private long evaluatedCalls;
    private long totalViolations;
    private double complianceRate;
    private long openIncidents;
    private long callsLast24h;
}
