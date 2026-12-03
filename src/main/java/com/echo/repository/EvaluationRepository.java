package com.echo.repository;

import com.echo.entity.Evaluation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface EvaluationRepository extends JpaRepository<Evaluation, Long> {

    List<Evaluation> findByCallId(Long callId);

    Optional<Evaluation> findTopByCallIdOrderByCreatedAtDesc(Long callId);

    @Query("SELECT COUNT(e) FROM Evaluation e WHERE e.status = 'COMPLETED'")
    long countCompleted();

    @Query("SELECT AVG(e.processingMs) FROM Evaluation e WHERE e.processingMs IS NOT NULL AND e.status = 'COMPLETED'")
    Double avgProcessingMs();

    @Query("SELECT COUNT(e) FROM Evaluation e WHERE e.riskLevel = 'CRITICAL'")
    long countCritical();

    Page<Evaluation> findByCallIdIn(List<Long> callIds, Pageable pageable);

    @Query("SELECT COUNT(e) FROM Evaluation e WHERE e.createdAt >= :since AND e.status = 'COMPLETED'")
    long countCompletedSince(Instant since);
}
