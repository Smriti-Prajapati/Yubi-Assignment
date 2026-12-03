package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Append-only audit log.
 * Records who did what to which resource and when.
 * No application API allows modifying or deleting audit log entries.
 */
@Entity
@Table(name = "audit_logs", indexes = {
        @Index(name = "idx_audit_action", columnList = "action"),
        @Index(name = "idx_audit_user", columnList = "userId"),
        @Index(name = "idx_audit_resource", columnList = "resourceType, resourceId"),
        @Index(name = "idx_audit_call", columnList = "callId"),
        @Index(name = "idx_audit_timestamp", columnList = "timestamp")
})
@Getter
@Setter
@NoArgsConstructor
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 80)
    private String action;

    @Column(length = 150)
    private String userId;

    @Column(length = 150)
    private String userEmail;

    @Column(length = 80)
    private String resourceType;

    @Column(length = 100)
    private String resourceId;

    @Column(length = 100)
    private String callId;

    @Column(length = 100)
    private String policyVersion;

    @Column(columnDefinition = "TEXT")
    private String previousState;

    @Column(columnDefinition = "TEXT")
    private String newState;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(nullable = false, updatable = false)
    private Instant timestamp;

    @Column(length = 50)
    private String ipAddress;

    @PrePersist
    void onCreate() {
        timestamp = Instant.now();
    }
}
