package com.echo.evaluation;

import com.echo.entity.Call;
import com.echo.entity.PolicyVersion;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

/**
 * Input context for a single evaluation pass.
 * Bundles the call record, transcript text, and the policy snapshot to use.
 */
@Getter
@Builder
public class EvaluationContext {

    private final Call call;
    private final String transcript;

    /**
     * The active policy versions captured at the start of this evaluation.
     * All rules are run against this snapshot so a mid-flight policy update
     * does not affect the in-progress evaluation (Invariant 4).
     */
    private final List<PolicyVersion> policyVersionSnapshot;

    /**
     * The bundle version epoch — an integer that increments each time
     * any policy is created or updated. Recorded in the Evaluation entity.
     */
    private final int policyBundleVersion;
}
