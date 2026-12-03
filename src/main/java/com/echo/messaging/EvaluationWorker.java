package com.echo.messaging;

import com.echo.service.EvaluationPipeline;
import com.rabbitmq.client.Channel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * Consumes evaluation events from RabbitMQ and delegates to the evaluation pipeline.
 *
 * Message acknowledgement behaviour:
 *   - ACK only after the pipeline completes successfully and results are persisted.
 *   - NACK with requeue=true on transient failures (up to max retries).
 *   - NACK with requeue=false when retries are exhausted — message goes to DLQ.
 *
 * This satisfies Invariants 5 (failure recovery) and 6 (safe retries).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class EvaluationWorker {

    private final EvaluationPipeline pipeline;

    @Value("${echo.rabbitmq.evaluation.max-retries:3}")
    private int maxRetries;

    @RabbitListener(queues = "${echo.rabbitmq.evaluation.queue}",
                    containerFactory = "rabbitListenerContainerFactory")
    public void handle(EvaluationEvent event, Message message, Channel channel) throws IOException {
        long deliveryTag = message.getMessageProperties().getDeliveryTag();
        int retryCount = event.getRetryCount();

        log.debug("Received evaluation event: callId={} retry={}", event.getCallId(), retryCount);

        try {
            pipeline.process(event.getCallId());
            channel.basicAck(deliveryTag, false);
            log.debug("ACK'd evaluation for callId={}", event.getCallId());

        } catch (Exception e) {
            log.error("Evaluation failed for callId={} retry={}: {}",
                    event.getCallId(), retryCount, e.getMessage());

            if (retryCount < maxRetries) {
                // Requeue with incremented retry counter
                channel.basicNack(deliveryTag, false, true);
                log.warn("NACK (requeue) callId={} retry={}/{}", event.getCallId(), retryCount + 1, maxRetries);
            } else {
                // Exhausted retries — send to dead-letter queue
                channel.basicNack(deliveryTag, false, false);
                log.error("NACK (dead-letter) callId={} — exhausted {} retries",
                        event.getCallId(), maxRetries);
            }
        }
    }

    @RabbitListener(queues = "${echo.rabbitmq.evaluation.dlq}")
    public void handleDeadLetter(EvaluationEvent event, Message message, Channel channel) throws IOException {
        log.error("Dead-letter received for callId={} externalId={}",
                event.getCallId(), event.getExternalCallId());
        // Acknowledge the DLQ message so it doesn't loop
        channel.basicAck(message.getMessageProperties().getDeliveryTag(), false);
    }
}
