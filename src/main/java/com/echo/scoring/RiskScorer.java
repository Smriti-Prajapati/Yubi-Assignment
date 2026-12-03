package com.echo.scoring;

import com.echo.entity.Evaluation;
import com.echo.entity.Policy;
import com.echo.evaluation.ViolationCandidate;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

/**
 * Calculates a risk score from 0 to 100.
 *
 * Algorithm:
 *   1. Assign each severity a point weight (configurable).
 *   2. Deduplicate by policy code — the same policy violation does not count twice.
 *   3. Sum weights, capped at 100.
 *
 * Score bands:
 *   0–19:  LOW
 *   20–49: MEDIUM
 *   50–79: HIGH
 *   80–100: CRITICAL
 *
 * A single CRITICAL policy violation also forces the level to CRITICAL regardless of score.
 *
 * Limitation: This is an engineering risk-prioritization mechanism for call triage.
 * It is not a calibrated probability of harm or regulatory severity.
 */
@Component
@Slf4j
public class RiskScorer {

    private final Map<Policy.Severity, Integer> weights;

    public RiskScorer(
            @Value("${echo.risk.severity-weights.CRITICAL:40}") int criticalWeight,
            @Value("${echo.risk.severity-weights.HIGH:25}") int highWeight,
            @Value("${echo.risk.severity-weights.MEDIUM:12}") int mediumWeight,
            @Value("${echo.risk.severity-weights.LOW:5}") int lowWeight) {

        this.weights = Map.of(
                Policy.Severity.CRITICAL, criticalWeight,
                Policy.Severity.HIGH, highWeight,
                Policy.Severity.MEDIUM, mediumWeight,
                Policy.Severity.LOW, lowWeight
        );
    }

    public ScoreResult score(List<ViolationCandidate> violations) {
        if (violations.isEmpty()) {
            return new ScoreResult(0, Evaluation.RiskLevel.LOW);
        }

        // Deduplicate by policy code — same policy counts only once
        Map<String, Policy.Severity> uniquePolicies = new java.util.LinkedHashMap<>();
        for (ViolationCandidate v : violations) {
            uniquePolicies.putIfAbsent(v.getPolicyCode(), v.getSeverity());
        }

        int rawScore = uniquePolicies.values().stream()
                .mapToInt(severity -> weights.getOrDefault(severity, 0))
                .sum();

        int cappedScore = Math.min(100, rawScore);

        // A CRITICAL severity violation forces CRITICAL risk level regardless of numeric score
        boolean hasCritical = uniquePolicies.containsValue(Policy.Severity.CRITICAL);
        Evaluation.RiskLevel level = hasCritical
                ? Evaluation.RiskLevel.CRITICAL
                : classifyScore(cappedScore);

        log.debug("Risk score: raw={} capped={} level={} uniquePolicies={}",
                rawScore, cappedScore, level, uniquePolicies.size());

        return new ScoreResult(cappedScore, level);
    }

    private Evaluation.RiskLevel classifyScore(int score) {
        if (score >= 80) return Evaluation.RiskLevel.CRITICAL;
        if (score >= 50) return Evaluation.RiskLevel.HIGH;
        if (score >= 20) return Evaluation.RiskLevel.MEDIUM;
        return Evaluation.RiskLevel.LOW;
    }

    public record ScoreResult(int score, Evaluation.RiskLevel riskLevel) {}
}
