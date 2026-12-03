package com.echo.repository;

import com.echo.entity.PolicyVersion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PolicyVersionRepository extends JpaRepository<PolicyVersion, Long> {
    Optional<PolicyVersion> findByPolicyIdAndVersion(Long policyId, int version);
    List<PolicyVersion> findByPolicyIdOrderByVersionDesc(Long policyId);
    Optional<PolicyVersion> findTopByPolicyIdOrderByVersionDesc(Long policyId);
}
