CREATE TABLE policies (
    id              BIGSERIAL   PRIMARY KEY,
    code            VARCHAR(80)  NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    description     TEXT         NOT NULL,
    default_severity VARCHAR(20) NOT NULL CHECK (default_severity IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    enabled         BOOLEAN      NOT NULL DEFAULT TRUE,
    current_version INT          NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_policies_code    ON policies(code);
CREATE INDEX idx_policies_enabled ON policies(enabled);

CREATE TABLE policy_versions (
    id               BIGSERIAL   PRIMARY KEY,
    policy_id        BIGINT      NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
    version          INT         NOT NULL,
    name             VARCHAR(150) NOT NULL,
    description      TEXT        NOT NULL,
    severity         VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    detection_config TEXT        NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    change_note      VARCHAR(200),
    UNIQUE (policy_id, version)
);

CREATE INDEX idx_pv_policy_version ON policy_versions(policy_id, version);
