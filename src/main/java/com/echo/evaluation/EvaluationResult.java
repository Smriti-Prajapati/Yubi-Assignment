package com.echo.evaluation;

import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class EvaluationResult {
    private final List<ViolationCandidate> violations;
    private final String evaluatorType;
    private final String evaluatorModel;
    private final Double confidence;
    private final String notes;
    private final boolean successful;
    private final String failureReason;

    public static EvaluationResult failed(String reason) {
        return EvaluationResult.builder()
                .violations(List.of())
                .successful(false)
                .failureReason(reason)
                .build();
    }
}
