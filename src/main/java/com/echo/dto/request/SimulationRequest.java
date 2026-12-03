package com.echo.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SimulationRequest {

    private String scenarioType;

    @Min(1)
    @Max(1000)
    private int count = 1;

    private String agentId;
}
