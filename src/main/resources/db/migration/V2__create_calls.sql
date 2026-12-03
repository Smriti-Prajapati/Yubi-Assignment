CREATE TABLE calls (
    id               BIGSERIAL   PRIMARY KEY,
    external_call_id VARCHAR(100) NOT NULL UNIQUE,
    agent_id         VARCHAR(100) NOT NULL,
    customer_id      VARCHAR(100),
    called_at        TIMESTAMPTZ  NOT NULL,
    duration_seconds INT,
    channel          VARCHAR(50),
    status           VARCHAR(30)  NOT NULL DEFAULT 'PENDING'
                       CHECK (status IN ('PENDING','QUEUED','EVALUATING','COMPLETED','FAILED','SKIPPED')),
    synthetic        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_calls_external_id ON calls(external_call_id);
CREATE INDEX idx_calls_agent_id    ON calls(agent_id);
CREATE INDEX idx_calls_status      ON calls(status);
CREATE INDEX idx_calls_called_at   ON calls(called_at DESC);

CREATE TABLE conversations (
    id         BIGSERIAL   PRIMARY KEY,
    call_id    BIGINT      NOT NULL UNIQUE REFERENCES calls(id) ON DELETE CASCADE,
    transcript TEXT        NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
