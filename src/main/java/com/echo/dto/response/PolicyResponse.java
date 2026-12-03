package com.echo.dto.response;

import com.echo.entity.Policy;
import com.echo.entity.PolicyVersion;
import lombok.Getter;

import java.time.Instant;
import java.util.List;

@Getter
public class PolicyResponse {
    private final Long id;
    private final String code;
    private final String name;
    private final String description;
    private final String defaultSeverity;
    private final boolean enabled;
    private final int currentVersion;
    private final Instant createdAt;
    private final Instant updatedAt;
    private List<VersionSummary> versions;

    public PolicyResponse(Policy policy) {
        this.id = policy.getId();
        this.code = policy.getCode();
        this.name = policy.getName();
        this.description = policy.getDescription();
        this.defaultSeverity = policy.getDefaultSeverity().name();
        this.enabled = policy.isEnabled();
        this.currentVersion = policy.getCurrentVersion();
        this.createdAt = policy.getCreatedAt();
        this.updatedAt = policy.getUpdatedAt();
    }

    public PolicyResponse withVersions(List<PolicyVersion> pvList) {
        this.versions = pvList.stream()
                .map(pv -> new VersionSummary(pv.getId(), pv.getVersion(), pv.getSeverity().name(),
                        pv.getChangeNote(), pv.getCreatedAt()))
                .toList();
        return this;
    }

    public record VersionSummary(Long id, int version, String severity,
                                 String changeNote, Instant createdAt) {}
}
