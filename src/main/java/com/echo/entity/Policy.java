package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "policies", indexes = {
        @Index(name = "idx_policies_code", columnList = "code", unique = true),
        @Index(name = "idx_policies_enabled", columnList = "enabled")
})
@Getter
@Setter
@NoArgsConstructor
public class Policy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Short machine-readable code, e.g. MISSING_DISCLOSURE, UNAUTHORIZED_PROMISE.
     */
    @Column(nullable = false, unique = true, length = 80)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Severity defaultSeverity;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(nullable = false)
    private int currentVersion = 1;

    @OneToMany(mappedBy = "policy", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("version DESC")
    private List<PolicyVersion> versions = new ArrayList<>();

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

    public enum Severity {
        CRITICAL, HIGH, MEDIUM, LOW
    }
}
