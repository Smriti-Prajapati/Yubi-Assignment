package com.echo.repository;

import com.echo.entity.Incident;
import com.echo.entity.Policy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface IncidentRepository extends JpaRepository<Incident, Long>, JpaSpecificationExecutor<Incident> {

    List<Incident> findByCallId(Long callId);

    Optional<Incident> findByCallIdAndStatus(Long callId, Incident.IncidentStatus status);

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.status = 'OPEN'")
    long countOpen();

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.severity = 'CRITICAL' AND i.status IN ('OPEN','UNDER_REVIEW')")
    long countActiveCritical();

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.assignedTo IS NULL AND i.status IN ('OPEN','UNDER_REVIEW')")
    long countUnassigned();

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.status IN ('RESOLVED','FALSE_POSITIVE') AND i.resolvedAt >= :since")
    long countResolvedSince(java.time.Instant since);

    Page<Incident> findBySeverity(Policy.Severity severity, Pageable pageable);

    Page<Incident> findByStatus(Incident.IncidentStatus status, Pageable pageable);
}
