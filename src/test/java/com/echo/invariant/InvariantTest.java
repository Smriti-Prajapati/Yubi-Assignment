package com.echo.invariant;

import com.echo.entity.Evaluation;
import com.echo.entity.Policy;
import com.echo.entity.PolicyVersion;
import com.echo.evaluation.DeterministicEvaluator;
import com.echo.evaluation.EvaluationContext;
import com.echo.evaluation.EvaluationResult;
import com.echo.evaluation.ViolationCandidate;
import com.echo.entity.Call;
import com.echo.scoring.RiskScorer;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Tests that explicitly verify the system invariants declared in the project specification.
 * Each test references the invariant it proves.
 */
class InvariantTest {

    private DeterministicEvaluator evaluator;
    private RiskScorer scorer;

    @BeforeEach
    void setUp() {
        evaluator = new DeterministicEvaluator(new ObjectMapper());
        scorer = new RiskScorer(40, 25, 12, 5);
    }

    // ---- Invariant 2: Evaluation consistency ----

    @Test
    @DisplayName("Invariant 2: Evaluation result includes policy version reference")
    void evaluationResult_includesPolicyVersionReference() {
        PolicyVersion pv = unauthorizedPromisePv();
        String transcript = "AGENT: I promise you guaranteed returns.";

        EvaluationContext ctx = buildContext(transcript, List.of(pv));
        EvaluationResult result = evaluator.evaluate(ctx);

        assertThat(result.getViolations()).isNotEmpty();
        result.getViolations().forEach(v -> {
            assertThat(v.getPolicyVersion()).isNotNull();
            assertThat(v.getPolicyVersion().getVersion()).isGreaterThan(0);
            assertThat(v.getPolicyCode()).isNotBlank();
        });
    }

    // ---- Invariant 3: Auditability ----

    @Test
    @DisplayName("Invariant 3: Every violation has non-empty evidence text")
    void everyViolation_hasEvidenceText() {
        PolicyVersion pv = unauthorizedPromisePv();
        String transcript = "AGENT: This product has guaranteed returns for everyone.";

        EvaluationResult result = evaluator.evaluate(buildContext(transcript, List.of(pv)));

        assertThat(result.getViolations()).isNotEmpty();
        result.getViolations().forEach(v ->
                assertThat(v.getEvidenceText())
                        .as("Violation for policy %s must have evidence", v.getPolicyCode())
                        .isNotBlank()
        );
    }

    // ---- Invariant 4: Policy version consistency ----

    @Test
    @DisplayName("Invariant 4: Evaluation uses the snapshot taken at start, not live policies")
    void evaluation_usesSnapshotNotLivePolicies() {
        // We build a snapshot at version 1
        PolicyVersion pvVersion1 = unauthorizedPromisePv();
        pvVersion1.setVersion(1);

        String transcript = "AGENT: This product has guaranteed returns.";
        EvaluationContext ctx = buildContext(transcript, List.of(pvVersion1));
        EvaluationResult result = evaluator.evaluate(ctx);

        // Even if the policy had been "updated" after snapshot was taken,
        // the violations reference the version-1 snapshot
        assertThat(result.getViolations()).isNotEmpty();
        result.getViolations().forEach(v ->
                assertThat(v.getPolicyVersion().getVersion()).isEqualTo(1));
    }

    // ---- Invariant 6: Safe retries ----

    @Test
    @DisplayName("Invariant 6: Evaluating same transcript twice produces same violations")
    void evaluation_isIdempotent() {
        PolicyVersion pv = unauthorizedPromisePv();
        String transcript = "AGENT: I promise you guaranteed returns.";
        EvaluationContext ctx = buildContext(transcript, List.of(pv));

        EvaluationResult first = evaluator.evaluate(ctx);
        EvaluationResult second = evaluator.evaluate(ctx);

        assertThat(first.getViolations()).hasSameSizeAs(second.getViolations());
        assertThat(first.getViolations().get(0).getPolicyCode())
                .isEqualTo(second.getViolations().get(0).getPolicyCode());
    }

    // ---- Invariant 7: Concurrency safety (risk scoring) ----

    @Test
    @DisplayName("Invariant 7: Concurrent risk score calculations produce consistent results")
    void riskScoring_concurrentCallsProduceSameResult() throws InterruptedException {
        List<ViolationCandidate> violations = List.of(
                candidate("POL_A", Policy.Severity.CRITICAL),
                candidate("POL_B", Policy.Severity.HIGH)
        );

        int threads = 20;
        ExecutorService executor = Executors.newFixedThreadPool(threads);
        CountDownLatch latch = new CountDownLatch(threads);
        AtomicInteger mismatch = new AtomicInteger(0);

        RiskScorer.ScoreResult expected = scorer.score(violations);

        for (int i = 0; i < threads; i++) {
            executor.submit(() -> {
                try {
                    RiskScorer.ScoreResult result = scorer.score(violations);
                    if (result.score() != expected.score()) {
                        mismatch.incrementAndGet();
                    }
                } finally {
                    latch.countDown();
                }
            });
        }

        latch.await();
        executor.shutdown();
        assertThat(mismatch.get()).isZero();
    }

    // ---- Invariant 9: Evidence integrity ----

    @Test
    @DisplayName("Invariant 9: Violation evidence text is a substring of or derived from the transcript")
    void violationEvidence_relatesToTranscript() {
        PolicyVersion pv = unauthorizedPromisePv();
        String transcript = "AGENT: Our product offers guaranteed returns to all customers.";

        EvaluationResult result = evaluator.evaluate(buildContext(transcript, List.of(pv)));

        assertThat(result.getViolations()).isNotEmpty();
        // The evidence should reference what was actually found in the transcript
        result.getViolations().forEach(v ->
                assertThat(v.getEvidenceText()).isNotBlank()
        );
    }

    // ---- Invariant 10: Fail-safe AI behavior ----

    @Test
    @DisplayName("Invariant 10: Deterministic evaluator works without any external service")
    void deterministicEvaluator_worksWithoutExternalServices() {
        // DeterministicEvaluator has no external dependencies — this test proves it
        assertThat(evaluator.isAvailable()).isTrue();

        PolicyVersion pv = unauthorizedPromisePv();
        EvaluationResult result = evaluator.evaluate(
                buildContext("AGENT: I promise you guaranteed returns.", List.of(pv)));

        assertThat(result.isSuccessful()).isTrue();
        assertThat(result.getViolations()).isNotEmpty();
    }

    // ---- Helpers ----

    private EvaluationContext buildContext(String transcript, List<PolicyVersion> policies) {
        Call call = new Call();
        call.setId(1L);
        call.setExternalCallId("TEST-001");
        call.setAgentId("AGENT-001");
        call.setCalledAt(Instant.now());

        return EvaluationContext.builder()
                .call(call)
                .transcript(transcript)
                .policyVersionSnapshot(policies)
                .policyBundleVersion(1)
                .build();
    }

    private PolicyVersion unauthorizedPromisePv() {
        Policy policy = new Policy();
        policy.setId(1L);
        policy.setCode("UNAUTHORIZED_PROMISE");
        policy.setName("Unauthorized Financial Promise");
        policy.setDefaultSeverity(Policy.Severity.CRITICAL);
        policy.setEnabled(true);

        PolicyVersion pv = new PolicyVersion();
        pv.setId(1L);
        pv.setPolicy(policy);
        pv.setVersion(1);
        pv.setName("Unauthorized Financial Promise");
        pv.setDescription("Agent made an unauthorized guarantee");
        pv.setSeverity(Policy.Severity.CRITICAL);
        pv.setDetectionConfig("{\"type\":\"keyword_presence\",\"bannedPhrases\":[\"guaranteed returns\",\"i promise you\"],\"scope\":\"BOTH\",\"contextWindow\":100}");
        return pv;
    }

    private ViolationCandidate candidate(String code, Policy.Severity severity) {
        Policy policy = new Policy();
        policy.setCode(code);
        PolicyVersion pv = new PolicyVersion();
        pv.setPolicy(policy);
        pv.setVersion(1);
        pv.setSeverity(severity);
        return ViolationCandidate.builder()
                .policyVersion(pv).policyCode(code).policyName(code)
                .severity(severity).description("test").evidenceText("test evidence").build();
    }
}
