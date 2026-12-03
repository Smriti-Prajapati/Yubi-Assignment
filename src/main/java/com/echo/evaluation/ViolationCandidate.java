package com.echo.evaluation;

import com.echo.entity.Policy;
import com.echo.entity.PolicyVersion;
import lombok.Builder;
import lombok.Getter;

/**
 * A violation candidate produced by an evaluator.
 * Becomes a persisted Violation only after the full evaluation completes successfully.
 */
@Getter
@Builder
public class ViolationCandidate {
    private final PolicyVersion policyVersion;
    private final String policyCode;
    private final String policyName;
    private final Policy.Severity severity;
    private final String description;
    private final String evidenceText;
    private final String evidenceContext;
}
