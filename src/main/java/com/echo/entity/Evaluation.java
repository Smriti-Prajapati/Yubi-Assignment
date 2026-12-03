package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Records the outcome of evaluating a call.
 * Links to the call and to the policy version snapshot used at evaluation time.
 */
@Entity
@Table(name = "evaluations", indexes = {
        @Index(name = "idx_eval_call", columnList = "call_id"),
        @Index(name = "idx_eval_status", columnList = "status"),
        @Index(name = "idx_eval_risk_score", columnList = "riskScore")
})
@Getter
@Setter
@NoArgsConstructor
public class Evaluation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "call_id", nullable = false)
    private Call call;

    /**
     * The policy bundle version identifier recorded at evaluation time.
     * This is a snapshot epoch, not a single policy version, because multiple
     * policies may be evaluated in one pass.
     */
    @Column(nullable = false)
    private int policyBundleVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EvaluationStatus status = EvaluationStatus.PENDING;

    @Column(nullable = false)
    private int riskScore = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RiskLevel riskLevel = RiskLevel.LOW;

    @Column(nullable = false)
    private int violationCount = 0;

    /**
     * Which evaluator produced this result.
     */
    @Column(length = 50)
    private String evaluatorType;

    @Column(length = 100)
    private String evaluatorModel;

    private Double evaluatorConfidence;

    @Column(columnDefinition = "TEXT")
    private String evaluatorNotes;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant completedAt;

    private Long processingMs;

    @Column(columnDefinition = "TEXT")
    private String failureReason;

    @OneToMany(mappedBy = "evaluation", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Violation> violations = new ArrayList<>();

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }

    public enum EvaluationStatus {
        PENDING, RUNNING, COMPLETED, FAILED
    }

    public enum RiskLevel {
        LOW, MEDIUM, HIGH, CRITICAL
    }
}
