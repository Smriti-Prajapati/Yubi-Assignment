package com.echo.messaging;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.io.Serializable;
import java.time.Instant;

/**
 * Message payload published to RabbitMQ when a call is accepted for evaluation.
 * Must be serializable and stable — changing field names breaks in-flight messages.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EvaluationEvent implements Serializable {

    private Long callId;
    private String externalCallId;
    private Instant enqueuedAt;
    private int retryCount;

    public EvaluationEvent withIncrementedRetry() {
        return new EvaluationEvent(callId, externalCallId, enqueuedAt, retryCount + 1);
    }
}
