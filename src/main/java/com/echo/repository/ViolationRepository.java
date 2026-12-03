package com.echo.repository;

import com.echo.entity.Policy;
import com.echo.entity.Violation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ViolationRepository extends JpaRepository<Violation, Long>, JpaSpecificationExecutor<Violation> {

    List<Violation> findByEvaluationId(Long evaluationId);

    List<Violation> findByCallId(Long callId);

    Page<Violation> findBySeverity(Policy.Severity severity, Pageable pageable);

    @Query("SELECT COUNT(v) FROM Violation v")
    long countAll();

    @Query("SELECT COUNT(v) FROM Violation v WHERE v.severity = 'CRITICAL'")
    long countCritical();

    @Query("SELECT v.policyCode, COUNT(v) FROM Violation v GROUP BY v.policyCode ORDER BY COUNT(v) DESC")
    List<Object[]> countByPolicyCode();

    @Query("SELECT v.severity, COUNT(v) FROM Violation v GROUP BY v.severity")
    List<Object[]> countBySeverity();
}
