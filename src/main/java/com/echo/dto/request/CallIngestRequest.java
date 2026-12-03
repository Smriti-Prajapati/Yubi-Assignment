package com.echo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
public class CallIngestRequest {

    /**
     * Caller-supplied unique call identifier. Used as the idempotency key.
     * The same externalCallId submitted more than once must not create duplicate records.
     */
    @NotBlank(message = "externalCallId is required")
    @Size(max = 100, message = "externalCallId must not exceed 100 characters")
    private String externalCallId;

    @NotBlank(message = "agentId is required")
    @Size(max = 100)
    private String agentId;

    @Size(max = 100)
    private String customerId;

    @NotNull(message = "calledAt is required")
    private Instant calledAt;

    private Integer durationSeconds;

    @Size(max = 50)
    private String channel;

    @NotBlank(message = "transcript is required")
    private String transcript;

    private boolean synthetic = false;
}
