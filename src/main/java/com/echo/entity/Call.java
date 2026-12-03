package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Represents an ingested voice agent call.
 * externalCallId is the idempotency key — it must be unique across all ingested events.
 */
@Entity
@Table(name = "calls", indexes = {
        @Index(name = "idx_calls_external_id", columnList = "externalCallId", unique = true),
        @Index(name = "idx_calls_agent_id", columnList = "agentId"),
        @Index(name = "idx_calls_status", columnList = "status"),
        @Index(name = "idx_calls_called_at", columnList = "calledAt")
})
@Getter
@Setter
@NoArgsConstructor
public class Call {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Caller-supplied unique identifier used for idempotency.
     * Backed by a database unique constraint so duplicate events are rejected
     * even if the Redis idempotency cache is unavailable.
     */
    @Column(nullable = false, unique = true, length = 100)
    private String externalCallId;

    @Column(nullable = false, length = 100)
    private String agentId;

    @Column(length = 100)
    private String customerId;

    @Column(nullable = false)
    private Instant calledAt;

    private Integer durationSeconds;

    @Column(length = 50)
    private String channel;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private CallStatus status = CallStatus.PENDING;

    /**
     * Whether this is synthetic demo data.
     */
    @Column(nullable = false)
    private boolean synthetic = false;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
        updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public enum CallStatus {
        PENDING, QUEUED, EVALUATING, COMPLETED, FAILED, SKIPPED
    }
}
