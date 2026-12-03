package com.echo.dto.request;

import com.echo.entity.Incident;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class IncidentStatusRequest {

    @NotNull(message = "status is required")
    private Incident.IncidentStatus status;

    private String note;
}
