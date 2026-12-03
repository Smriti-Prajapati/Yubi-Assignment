package com.echo.repository;

import com.echo.entity.Alert;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    Page<Alert> findByAcknowledgedFalse(Pageable pageable);

    @Query("SELECT COUNT(a) FROM Alert a WHERE a.acknowledged = FALSE")
    long countUnacknowledged();
}
