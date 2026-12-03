package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * A single policy violation detected during an evaluation.
 * Every violation must include evidence from the transcript so findings are traceable.
 */
@Entity
@Table(name = "violations", indexes = {
        @Index(name = "idx_violation_evaluation", columnList = "evaluation_id"),
        @Index(name = "idx_violation_policy_version", columnList = "policy_version_id"),
        @Index(name = "idx_violation_severity", columnList = "severity"),
        @Index(name = "idx_violation_call", columnList = "call_id")
})
@Getter
@Setter
@NoArgsConstructor
public class Violation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "evaluation_id", nullable = false)
    private Evaluation evaluation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "call_id", nullable = false)
    private Call call;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_version_id", nullable = false)
    private PolicyVersion policyVersion;

    @Column(nullable = false, length = 80)
    private String policyCode;

    @Column(nullable = false, length = 150)
    private String policyName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Policy.Severity severity;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    /**
     * The exact excerpt from the transcript that triggered this violation.
     * Required for every violation — no evidence means no violation record.
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String evidenceText;

    /**
     * Context around the evidence to help reviewers understand the finding.
     */
    @Column(columnDefinition = "TEXT")
    private String evidenceContext;

    @Column(nullable = false, updatable = false)
    private Instant detectedAt;

    @PrePersist
    void onCreate() {
        detectedAt = Instant.now();
    }
}
