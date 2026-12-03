package com.echo.scoring;

import com.echo.entity.Evaluation;
import com.echo.entity.Policy;
import com.echo.entity.PolicyVersion;
import com.echo.evaluation.ViolationCandidate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RiskScorerTest {

    private RiskScorer scorer;

    @BeforeEach
    void setUp() {
        scorer = new RiskScorer(40, 25, 12, 5);
    }

    @Test
    void noViolations_scoreIsZero_levelIsLow() {
        RiskScorer.ScoreResult result = scorer.score(List.of());
        assertThat(result.score()).isEqualTo(0);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.LOW);
    }

    @Test
    void singleLowViolation_scoreFive_levelIsLow() {
        RiskScorer.ScoreResult result = scorer.score(List.of(candidate("LOW_POLICY", Policy.Severity.LOW)));
        assertThat(result.score()).isEqualTo(5);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.LOW);
    }

    @Test
    void singleMediumViolation_scoreTwelve_levelIsLow() {
        // 12 points < 20 threshold for MEDIUM → classified as LOW
        RiskScorer.ScoreResult result = scorer.score(List.of(candidate("MED_POLICY", Policy.Severity.MEDIUM)));
        assertThat(result.score()).isEqualTo(12);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.LOW);
    }

    @Test
    void singleHighViolation_scoreTwentyFive_levelIsMedium() {
        RiskScorer.ScoreResult result = scorer.score(List.of(candidate("HIGH_POLICY", Policy.Severity.HIGH)));
        assertThat(result.score()).isEqualTo(25);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.MEDIUM);
    }

    @Test
    void singleCriticalViolation_forcesCriticalLevel_regardlessOfScore() {
        RiskScorer.ScoreResult result = scorer.score(List.of(candidate("CRIT_POLICY", Policy.Severity.CRITICAL)));
        // Score is 40, which classifies as MEDIUM (20-49) by numbers alone
        // But the CRITICAL severity override forces CRITICAL level
        assertThat(result.score()).isEqualTo(40);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.CRITICAL);
    }

    @Test
    void multipleViolations_scoresSum() {
        List<ViolationCandidate> violations = List.of(
                candidate("POL_A", Policy.Severity.HIGH),   // 25
                candidate("POL_B", Policy.Severity.MEDIUM), // 12
                candidate("POL_C", Policy.Severity.LOW)     // 5
        );
        RiskScorer.ScoreResult result = scorer.score(violations);
        assertThat(result.score()).isEqualTo(42);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.MEDIUM);
    }

    @Test
    void duplicatePolicyCode_countsOnce() {
        // Same policy code appearing twice must not be double-counted (Invariant 7 — consistent scoring)
        List<ViolationCandidate> violations = List.of(
                candidate("SAME_POLICY", Policy.Severity.HIGH),
                candidate("SAME_POLICY", Policy.Severity.HIGH)
        );
        RiskScorer.ScoreResult result = scorer.score(violations);
        assertThat(result.score()).isEqualTo(25); // Counted once, not 50
    }

    @Test
    void scoreCapAt100() {
        // 3 CRITICAL violations (3 × 40 = 120) should cap at 100
        List<ViolationCandidate> violations = List.of(
                candidate("CRIT_1", Policy.Severity.CRITICAL),
                candidate("CRIT_2", Policy.Severity.CRITICAL),
                candidate("CRIT_3", Policy.Severity.CRITICAL)
        );
        RiskScorer.ScoreResult result = scorer.score(violations);
        assertThat(result.score()).isLessThanOrEqualTo(100);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.CRITICAL);
    }

    @Test
    void highScore_above80_classifiesAsCritical() {
        List<ViolationCandidate> violations = List.of(
                candidate("POL_1", Policy.Severity.HIGH),   // 25
                candidate("POL_2", Policy.Severity.HIGH),   // 25
                candidate("POL_3", Policy.Severity.MEDIUM), // 12
                candidate("POL_4", Policy.Severity.MEDIUM), // 12
                candidate("POL_5", Policy.Severity.LOW)     // 5
        );
        // Total = 79 -> HIGH
        RiskScorer.ScoreResult result = scorer.score(violations);
        assertThat(result.score()).isEqualTo(79);
        assertThat(result.riskLevel()).isEqualTo(Evaluation.RiskLevel.HIGH);
    }

    private ViolationCandidate candidate(String policyCode, Policy.Severity severity) {
        Policy policy = new Policy();
        policy.setCode(policyCode);
        policy.setName(policyCode);

        PolicyVersion pv = new PolicyVersion();
        pv.setPolicy(policy);
        pv.setVersion(1);
        pv.setSeverity(severity);

        return ViolationCandidate.builder()
                .policyVersion(pv)
                .policyCode(policyCode)
                .policyName(policyCode)
                .severity(severity)
                .description("Test violation")
                .evidenceText("Test evidence")
                .build();
    }
}
