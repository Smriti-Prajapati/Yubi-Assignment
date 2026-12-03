package com.echo.evaluation;

/**
 * Contract for all conversation evaluators.
 * Implementations must be stateless and idempotent — running the same context
 * twice should produce the same violations.
 */
public interface ConversationEvaluator {

    /**
     * Evaluate a conversation and return detected violations.
     * Must never throw. Return EvaluationResult.failed() on internal errors.
     */
    EvaluationResult evaluate(EvaluationContext context);

    /**
     * Returns true if this evaluator is currently usable.
     * The pipeline uses this to skip unavailable evaluators gracefully.
     */
    boolean isAvailable();

    String evaluatorType();
}
