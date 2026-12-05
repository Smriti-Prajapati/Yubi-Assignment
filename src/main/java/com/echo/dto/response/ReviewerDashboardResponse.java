package com.echo.dto.response;

import lombok.Builder;
import lombok.Getter;

/**
 * Dashboard data tailored for Reviewer role.
 * Focuses on pending work, critical items and personal workload.
 */
@Getter
@Builder
public class ReviewerDashboardResponse {
    private long openIncidents;
    private long unassignedIncidents;
    private long criticalViolations;
    private long callsPendingReview;
    private long resolvedLast24h;
    private long totalViolations;
    private double complianceRate;
    private long callsLast24h;
}
