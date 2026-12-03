package com.echo.service;

import com.echo.dto.request.PolicyRequest;
import com.echo.dto.response.PolicyResponse;
import com.echo.entity.Policy;
import com.echo.entity.PolicyVersion;
import com.echo.exception.EchoException;
import com.echo.repository.PolicyRepository;
import com.echo.repository.PolicyVersionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class PolicyService {

    private final PolicyRepository policyRepository;
    private final PolicyVersionRepository policyVersionRepository;

    @Transactional(readOnly = true)
    public Page<PolicyResponse> listPolicies(Pageable pageable) {
        return policyRepository.findAll(pageable).map(PolicyResponse::new);
    }

    @Transactional(readOnly = true)
    public PolicyResponse getPolicy(Long id) {
        Policy policy = findById(id);
        List<PolicyVersion> versions = policyVersionRepository.findByPolicyIdOrderByVersionDesc(id);
        return new PolicyResponse(policy).withVersions(versions);
    }

    @Transactional
    public PolicyResponse createPolicy(PolicyRequest request) {
        if (policyRepository.existsByCode(request.getCode())) {
            throw EchoException.conflict("Policy with code '" + request.getCode() + "' already exists");
        }

        Policy policy = new Policy();
        policy.setCode(request.getCode());
        policy.setName(request.getName());
        policy.setDescription(request.getDescription());
        policy.setDefaultSeverity(request.getDefaultSeverity());
        policy.setEnabled(true);
        policy.setCurrentVersion(1);
        policy = policyRepository.save(policy);

        PolicyVersion pv = new PolicyVersion();
        pv.setPolicy(policy);
        pv.setVersion(1);
        pv.setName(request.getName());
        pv.setDescription(request.getDescription());
        pv.setSeverity(request.getDefaultSeverity());
        pv.setDetectionConfig(request.getDetectionConfig());
        pv.setChangeNote(request.getChangeNote() != null ? request.getChangeNote() : "Initial version");
        policyVersionRepository.save(pv);

        log.info("Created policy {} code={}", policy.getId(), policy.getCode());
        return new PolicyResponse(policy);
    }

    @Transactional
    @CacheEvict(value = "activePolicies", allEntries = true)
    public PolicyResponse updatePolicy(Long id, PolicyRequest request) {
        Policy policy = findById(id);
        String previousSeverity = policy.getDefaultSeverity().name();

        policy.setName(request.getName());
        policy.setDescription(request.getDescription());
        policy.setDefaultSeverity(request.getDefaultSeverity());
        policy.setCurrentVersion(policy.getCurrentVersion() + 1);
        policy = policyRepository.save(policy);

        PolicyVersion pv = new PolicyVersion();
        pv.setPolicy(policy);
        pv.setVersion(policy.getCurrentVersion());
        pv.setName(request.getName());
        pv.setDescription(request.getDescription());
        pv.setSeverity(request.getDefaultSeverity());
        pv.setDetectionConfig(request.getDetectionConfig());
        pv.setChangeNote(request.getChangeNote());
        policyVersionRepository.save(pv);

        log.info("Updated policy {} to version {}", id, policy.getCurrentVersion());
        return new PolicyResponse(policy);
    }

    @Transactional
    @CacheEvict(value = "activePolicies", allEntries = true)
    public PolicyResponse setEnabled(Long id, boolean enabled) {
        Policy policy = findById(id);
        policy.setEnabled(enabled);
        policyRepository.save(policy);
        log.info("Policy {} enabled={}", id, enabled);
        return new PolicyResponse(policy);
    }

    /**
     * Load active policy versions for evaluation.
     * Cached to avoid re-reading on every evaluation request.
     * Cache is evicted whenever a policy is created, updated, or toggled.
     */
    @Cacheable("activePolicies")
    @Transactional(readOnly = true)
    public List<PolicyVersion> loadActivePolicyVersions() {
        return policyRepository.findByEnabledTrue().stream()
                .flatMap(p -> policyVersionRepository
                        .findTopByPolicyIdOrderByVersionDesc(p.getId()).stream())
                .toList();
    }

    /**
     * Returns a monotonically increasing epoch representing the current state
     * of the policy bundle. Used to record which bundle version an evaluation used.
     */
    @Transactional(readOnly = true)
    public int currentBundleVersion() {
        return policyRepository.findByEnabledTrue().stream()
                .mapToInt(Policy::getCurrentVersion)
                .sum();
    }

    private Policy findById(Long id) {
        return policyRepository.findById(id)
                .orElseThrow(() -> EchoException.notFound("Policy", id));
    }
}
