package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Immutable snapshot of a policy at a specific version.
 * Evaluations record which version was used so historical results remain stable
 * even after the policy is updated.
 */
@Entity
@Table(name = "policy_versions", indexes = {
        @Index(name = "idx_pv_policy_version", columnList = "policy_id, version", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
public class PolicyVersion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_id", nullable = false)
    private Policy policy;

    @Column(nullable = false)
    private int version;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Policy.Severity severity;

    /**
     * JSON-encoded detection configuration for this version.
     * Interpreted by the DeterministicEvaluator.
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String detectionConfig;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(length = 200)
    private String changeNote;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
