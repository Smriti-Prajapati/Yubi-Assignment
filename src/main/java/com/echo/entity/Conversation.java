package com.echo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Stores the full transcript for a call.
 * Separated from Call to allow calls to be listed without loading large text fields.
 */
@Entity
@Table(name = "conversations")
@Getter
@Setter
@NoArgsConstructor
public class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "call_id", nullable = false, unique = true)
    private Call call;

    /**
     * Raw transcript text. Speaker turns are stored as plain text.
     * Format: "AGENT: ... \nCUSTOMER: ..."
     */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String transcript;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
