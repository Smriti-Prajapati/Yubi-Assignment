package com.echo.dto.request;

import com.echo.entity.Policy;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PolicyRequest {

    @NotBlank(message = "code is required")
    @Size(max = 80)
    private String code;

    @NotBlank(message = "name is required")
    @Size(max = 150)
    private String name;

    @NotBlank(message = "description is required")
    private String description;

    @NotNull(message = "defaultSeverity is required")
    private Policy.Severity defaultSeverity;

    @NotBlank(message = "detectionConfig is required")
    private String detectionConfig;

    private String changeNote;
}
