package com.echo.messaging;

import com.echo.entity.Call;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
@RequiredArgsConstructor
@Slf4j
public class EvaluationPublisher {

    private final RabbitTemplate rabbitTemplate;

    @Value("${echo.rabbitmq.evaluation.exchange}")
    private String exchange;

    @Value("${echo.rabbitmq.evaluation.routing-key}")
    private String routingKey;

    public void publish(Call call) {
        EvaluationEvent event = new EvaluationEvent(
                call.getId(),
                call.getExternalCallId(),
                Instant.now(),
                0
        );

        rabbitTemplate.convertAndSend(exchange, routingKey, event);
        log.debug("Published evaluation event for call {} (externalId={})",
                call.getId(), call.getExternalCallId());
    }
}
