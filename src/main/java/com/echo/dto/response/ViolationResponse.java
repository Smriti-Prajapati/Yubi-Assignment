package com.echo.dto.response;

import com.echo.entity.Violation;
import lombok.Getter;

import java.time.Instant;

@Getter
public class ViolationResponse {
    private final Long id;
    private final Long evaluationId;
    private final Long callId;
    private final String policyCode;
    private final String policyName;
    private final String severity;
    private final String description;
    private final String evidenceText;
    private final String evidenceContext;
    private final Instant detectedAt;
    private final int policyVersionNumber;

    public ViolationResponse(Violation violation) {
        this.id = violation.getId();
        this.evaluationId = violation.getEvaluation().getId();
        this.callId = violation.getCall().getId();
        this.policyCode = violation.getPolicyCode();
        this.policyName = violation.getPolicyName();
        this.severity = violation.getSeverity().name();
        this.description = violation.getDescription();
        this.evidenceText = violation.getEvidenceText();
        this.evidenceContext = violation.getEvidenceContext();
        this.detectedAt = violation.getDetectedAt();
        this.policyVersionNumber = violation.getPolicyVersion().getVersion();
    }
}
