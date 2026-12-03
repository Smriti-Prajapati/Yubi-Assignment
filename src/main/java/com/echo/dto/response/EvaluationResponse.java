package com.echo.dto.response;

import com.echo.entity.Evaluation;
import lombok.Getter;

import java.time.Instant;
import java.util.List;

@Getter
public class EvaluationResponse {
    private final Long id;
    private final Long callId;
    private final int policyBundleVersion;
    private final String status;
    private final int riskScore;
    private final String riskLevel;
    private final int violationCount;
    private final String evaluatorType;
    private final String evaluatorModel;
    private final Double evaluatorConfidence;
    private final String evaluatorNotes;
    private final Instant createdAt;
    private final Instant completedAt;
    private final Long processingMs;
    private final String failureReason;
    private List<ViolationResponse> violations;

    public EvaluationResponse(Evaluation evaluation) {
        this.id = evaluation.getId();
        this.callId = evaluation.getCall().getId();
        this.policyBundleVersion = evaluation.getPolicyBundleVersion();
        this.status = evaluation.getStatus().name();
        this.riskScore = evaluation.getRiskScore();
        this.riskLevel = evaluation.getRiskLevel().name();
        this.violationCount = evaluation.getViolationCount();
        this.evaluatorType = evaluation.getEvaluatorType();
        this.evaluatorModel = evaluation.getEvaluatorModel();
        this.evaluatorConfidence = evaluation.getEvaluatorConfidence();
        this.evaluatorNotes = evaluation.getEvaluatorNotes();
        this.createdAt = evaluation.getCreatedAt();
        this.completedAt = evaluation.getCompletedAt();
        this.processingMs = evaluation.getProcessingMs();
        this.failureReason = evaluation.getFailureReason();
    }

    public EvaluationResponse withViolations(List<ViolationResponse> violations) {
        this.violations = violations;
        return this;
    }
}
