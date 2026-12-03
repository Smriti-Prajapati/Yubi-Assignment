package com.echo.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.config.SimpleRabbitListenerContainerFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.Jackson2JsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    @Value("${echo.rabbitmq.evaluation.queue}")
    private String evaluationQueue;

    @Value("${echo.rabbitmq.evaluation.exchange}")
    private String evaluationExchange;

    @Value("${echo.rabbitmq.evaluation.routing-key}")
    private String evaluationRoutingKey;

    @Value("${echo.rabbitmq.evaluation.dlq}")
    private String deadLetterQueue;

    @Value("${echo.rabbitmq.evaluation.dlx}")
    private String deadLetterExchange;

    @Bean
    public MessageConverter messageConverter() {
        return new Jackson2JsonMessageConverter();
    }

    @Bean
    public RabbitTemplate rabbitTemplate(ConnectionFactory connectionFactory) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(messageConverter());
        return template;
    }

    @Bean
    public SimpleRabbitListenerContainerFactory rabbitListenerContainerFactory(
            ConnectionFactory connectionFactory) {
        SimpleRabbitListenerContainerFactory factory = new SimpleRabbitListenerContainerFactory();
        factory.setConnectionFactory(connectionFactory);
        factory.setMessageConverter(messageConverter());
        factory.setAcknowledgeMode(AcknowledgeMode.MANUAL);
        factory.setConcurrentConsumers(3);
        factory.setMaxConcurrentConsumers(10);
        factory.setPrefetchCount(10);
        return factory;
    }

    // Dead-letter exchange — receives messages that exhaust retries
    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(deadLetterExchange, true, false);
    }

    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable(deadLetterQueue).build();
    }

    @Bean
    public Binding deadLetterBinding() {
        return BindingBuilder.bind(deadLetterQueue())
                .to(deadLetterExchange())
                .with(evaluationQueue);
    }

    // Main evaluation exchange and queue
    @Bean
    public DirectExchange evaluationExchange() {
        return new DirectExchange(evaluationExchange, true, false);
    }

    @Bean
    public Queue evaluationQueue() {
        return QueueBuilder.durable(evaluationQueue)
                .withArgument("x-dead-letter-exchange", deadLetterExchange)
                .withArgument("x-dead-letter-routing-key", evaluationQueue)
                .build();
    }

    @Bean
    public Binding evaluationBinding() {
        return BindingBuilder.bind(evaluationQueue())
                .to(evaluationExchange())
                .with(evaluationRoutingKey);
    }
}
