package com.echo.repository;

import com.echo.entity.Call;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;

public interface CallRepository extends JpaRepository<Call, Long>, JpaSpecificationExecutor<Call> {

    Optional<Call> findByExternalCallId(String externalCallId);

    boolean existsByExternalCallId(String externalCallId);

    Page<Call> findByAgentId(String agentId, Pageable pageable);

    @Query("SELECT COUNT(c) FROM Call c WHERE c.createdAt >= :since")
    long countCreatedSince(Instant since);

    @Query("SELECT COUNT(c) FROM Call c WHERE c.status = 'COMPLETED'")
    long countCompleted();

    @Query("SELECT COUNT(c) FROM Call c WHERE c.status = 'FAILED'")
    long countFailed();

    /**
     * Count calls that have zero violations — used for correct compliance rate calculation.
     * Compliance = calls with no violations / total evaluated calls.
     */
    @Query("SELECT COUNT(DISTINCT e.call.id) FROM Evaluation e WHERE e.status = 'COMPLETED' AND e.violationCount = 0")
    long countEvaluatedWithNoViolations();

    /**
     * Returns agent-level metrics: agentId, totalCalls, totalViolations, avgRisk.
     */
    @Query("SELECT c.agentId, COUNT(c.id), " +
           "COALESCE(SUM(e.violationCount), 0), " +
           "COALESCE(AVG(e.riskScore), 0) " +
           "FROM Call c LEFT JOIN Evaluation e ON e.call.id = c.id AND e.status = 'COMPLETED' " +
           "WHERE c.status = 'COMPLETED' " +
           "GROUP BY c.agentId ORDER BY COUNT(c.id) DESC")
    java.util.List<Object[]> agentMetrics();
}
