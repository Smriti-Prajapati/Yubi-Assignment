package com.echo.service;

import com.echo.audit.AuditLogger;
import com.echo.entity.*;
import com.echo.evaluation.*;
import com.echo.repository.*;
import com.echo.scoring.RiskScorer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Runs the full evaluation pipeline for a single call.
 *
 * Steps:
 *   1. Load call + transcript.
 *   2. Snapshot active policy versions (Invariant 4 — consistent snapshot for entire evaluation).
 *   3. Create Evaluation record in RUNNING state.
 *   4. Run deterministic evaluator.
 *   5. Run LLM evaluator if available (non-blocking — failures fall back gracefully).
 *   6. Deduplicate violations across evaluators (same policy code per evaluator is already deduped;
 *      across evaluators we keep deterministic findings and supplement with LLM-only findings).
 *   7. Score the result.
 *   8. Persist violations, update evaluation.
 *   9. Trigger incident creation if threshold crossed.
 *  10. Update call status.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class EvaluationPipeline {

    private final CallRepository callRepository;
    private final ConversationRepository conversationRepository;
    private final EvaluationRepository evaluationRepository;
    private final ViolationRepository violationRepository;
    private final PolicyService policyService;
    private final DeterministicEvaluator deterministicEvaluator;
    private final List<ConversationEvaluator> allEvaluators;
    private final RiskScorer riskScorer;
    private final IncidentService incidentService;
    private final AuditLogger auditLogger;

    @Transactional
    public void process(Long callId) {
        long startMs = System.currentTimeMillis();

        Call call = callRepository.findById(callId)
                .orElseThrow(() -> new IllegalStateException("Call not found: " + callId));

        call.setStatus(Call.CallStatus.EVALUATING);
        callRepository.save(call);

        // Snapshot policy versions at the start of evaluation (Invariant 4)
        List<PolicyVersion> policySnapshot = policyService.loadActivePolicyVersions();
        int bundleVersion = policyService.currentBundleVersion();

        Evaluation evaluation = new Evaluation();
        evaluation.setCall(call);
        evaluation.setPolicyBundleVersion(bundleVersion);
        evaluation.setStatus(Evaluation.EvaluationStatus.RUNNING);
        evaluation = evaluationRepository.save(evaluation);

        auditLogger.logEvaluationStarted(call.getExternalCallId(), evaluation.getId(), bundleVersion);

        try {
            String transcript = conversationRepository.findByCallId(callId)
                    .map(Conversation::getTranscript)
                    .orElse("");

            EvaluationContext context = EvaluationContext.builder()
                    .call(call)
                    .transcript(transcript)
                    .policyVersionSnapshot(policySnapshot)
                    .policyBundleVersion(bundleVersion)
                    .build();

            List<ViolationCandidate> allViolations = runEvaluators(context);
            RiskScorer.ScoreResult scoreResult = riskScorer.score(allViolations);

            // Persist violations
            persistViolations(allViolations, evaluation, call);

            // Update evaluation to COMPLETED
            long processingMs = System.currentTimeMillis() - startMs;
            evaluation.setStatus(Evaluation.EvaluationStatus.COMPLETED);
            evaluation.setRiskScore(scoreResult.score());
            evaluation.setRiskLevel(scoreResult.riskLevel());
            evaluation.setViolationCount(allViolations.size());
            evaluation.setEvaluatorType("COMPOSITE");
            evaluation.setCompletedAt(Instant.now());
            evaluation.setProcessingMs(processingMs);
            evaluationRepository.save(evaluation);

            call.setStatus(Call.CallStatus.COMPLETED);
            callRepository.save(call);

            auditLogger.logEvaluationCompleted(
                    call.getExternalCallId(), evaluation.getId(),
                    scoreResult.score(), scoreResult.riskLevel().name(), allViolations.size());

            // Create incident if warranted
            incidentService.createIfNeeded(call, evaluation, allViolations);

            log.info("Evaluation completed for call {} — score={} level={} violations={}",
                    callId, scoreResult.score(), scoreResult.riskLevel(), allViolations.size());

        } catch (Exception e) {
            log.error("Evaluation failed for call {}: {}", callId, e.getMessage(), e);
            evaluation.setStatus(Evaluation.EvaluationStatus.FAILED);
            evaluation.setFailureReason(e.getMessage());
            evaluation.setCompletedAt(Instant.now());
            evaluation.setProcessingMs(System.currentTimeMillis() - startMs);
            evaluationRepository.save(evaluation);

            call.setStatus(Call.CallStatus.FAILED);
            callRepository.save(call);

            throw new RuntimeException("Evaluation failed for call " + callId, e);
        }
    }

    /**
     * Runs deterministic evaluator first (always), then any available LLM evaluators.
     * Violations from LLM are included only if they reference a policy the deterministic
     * evaluator did not already flag (supplement, not override).
     */
    private List<ViolationCandidate> runEvaluators(EvaluationContext context) {
        // Always run deterministic first
        EvaluationResult deterministicResult = deterministicEvaluator.evaluate(context);
        List<ViolationCandidate> combined = new ArrayList<>(deterministicResult.getViolations());

        java.util.Set<String> alreadyFlagged = new java.util.HashSet<>();
        combined.forEach(v -> alreadyFlagged.add(v.getPolicyCode()));

        // Run LLM evaluators if available, supplementing with findings for policies not already flagged
        for (ConversationEvaluator evaluator : allEvaluators) {
            if (evaluator == deterministicEvaluator || !evaluator.isAvailable()) {
                continue;
            }
            try {
                EvaluationResult result = evaluator.evaluate(context);
                if (result.isSuccessful()) {
                    result.getViolations().stream()
                            .filter(v -> !alreadyFlagged.contains(v.getPolicyCode()))
                            .forEach(v -> {
                                combined.add(v);
                                alreadyFlagged.add(v.getPolicyCode());
                            });
                }
            } catch (Exception e) {
                log.warn("Evaluator {} failed: {}", evaluator.evaluatorType(), e.getMessage());
                // Fail-safe (Invariant 10): continue with deterministic results
            }
        }

        return combined;
    }

    private void persistViolations(List<ViolationCandidate> candidates,
                                   Evaluation evaluation, Call call) {
        for (ViolationCandidate candidate : candidates) {
            Violation violation = new Violation();
            violation.setEvaluation(evaluation);
            violation.setCall(call);
            violation.setPolicyVersion(candidate.getPolicyVersion());
            violation.setPolicyCode(candidate.getPolicyCode());
            violation.setPolicyName(candidate.getPolicyName());
            violation.setSeverity(candidate.getSeverity());
            violation.setDescription(candidate.getDescription());
            violation.setEvidenceText(candidate.getEvidenceText());
            violation.setEvidenceContext(candidate.getEvidenceContext());
            violationRepository.save(violation);
        }
    }
}
