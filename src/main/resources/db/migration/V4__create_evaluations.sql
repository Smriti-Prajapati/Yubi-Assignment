CREATE TABLE evaluations (
    id                   BIGSERIAL   PRIMARY KEY,
    call_id              BIGINT      NOT NULL REFERENCES calls(id) ON DELETE CASCADE,
    policy_bundle_version INT        NOT NULL,
    status               VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                           CHECK (status IN ('PENDING','RUNNING','COMPLETED','FAILED')),
    risk_score           INT         NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
    risk_level           VARCHAR(20) NOT NULL DEFAULT 'LOW'
                           CHECK (risk_level IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    violation_count      INT         NOT NULL DEFAULT 0,
    evaluator_type       VARCHAR(50),
    evaluator_model      VARCHAR(100),
    evaluator_confidence DOUBLE PRECISION,
    evaluator_notes      TEXT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at         TIMESTAMPTZ,
    processing_ms        BIGINT,
    failure_reason       TEXT
);

CREATE INDEX idx_eval_call       ON evaluations(call_id);
CREATE INDEX idx_eval_status     ON evaluations(status);
CREATE INDEX idx_eval_risk_score ON evaluations(risk_score DESC);
CREATE INDEX idx_eval_created    ON evaluations(created_at DESC);

CREATE TABLE violations (
    id                BIGSERIAL   PRIMARY KEY,
    evaluation_id     BIGINT      NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    call_id           BIGINT      NOT NULL REFERENCES calls(id),
    policy_version_id BIGINT      NOT NULL REFERENCES policy_versions(id),
    policy_code       VARCHAR(80)  NOT NULL,
    policy_name       VARCHAR(150) NOT NULL,
    severity          VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    description       TEXT        NOT NULL,
    evidence_text     TEXT        NOT NULL,
    evidence_context  TEXT,
    detected_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_violation_evaluation    ON violations(evaluation_id);
CREATE INDEX idx_violation_policy_version ON violations(policy_version_id);
CREATE INDEX idx_violation_severity      ON violations(severity);
CREATE INDEX idx_violation_call          ON violations(call_id);
