package com.echo.dto.response;

import com.echo.entity.Call;
import lombok.Getter;

import java.time.Instant;

@Getter
public class CallResponse {
    private final Long id;
    private final String externalCallId;
    private final String agentId;
    private final String customerId;
    private final Instant calledAt;
    private final Integer durationSeconds;
    private final String channel;
    private final String status;
    private final boolean synthetic;
    private final Instant createdAt;

    // Populated by service when evaluation result is available
    private Integer riskScore;
    private String riskLevel;
    private Integer violationCount;
    private String maxSeverity;

    public CallResponse(Call call) {
        this.id = call.getId();
        this.externalCallId = call.getExternalCallId();
        this.agentId = call.getAgentId();
        this.customerId = call.getCustomerId();
        this.calledAt = call.getCalledAt();
        this.durationSeconds = call.getDurationSeconds();
        this.channel = call.getChannel();
        this.status = call.getStatus().name();
        this.synthetic = call.isSynthetic();
        this.createdAt = call.getCreatedAt();
    }

    public CallResponse withEvaluation(int riskScore, String riskLevel, int violationCount) {
        this.riskScore = riskScore;
        this.riskLevel = riskLevel;
        this.violationCount = violationCount;
        return this;
    }

    public CallResponse withMaxSeverity(String maxSeverity) {
        this.maxSeverity = maxSeverity;
        return this;
    }
}
