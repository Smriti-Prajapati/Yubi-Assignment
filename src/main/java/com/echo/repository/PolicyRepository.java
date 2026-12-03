package com.echo.repository;

import com.echo.entity.Policy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PolicyRepository extends JpaRepository<Policy, Long> {
    Optional<Policy> findByCode(String code);
    boolean existsByCode(String code);
    List<Policy> findByEnabledTrue();
    Page<Policy> findAll(Pageable pageable);
}
