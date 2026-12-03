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
}
