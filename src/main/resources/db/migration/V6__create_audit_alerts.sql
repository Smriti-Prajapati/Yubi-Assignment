CREATE TABLE audit_logs (
    id            BIGSERIAL   PRIMARY KEY,
    action        VARCHAR(80)  NOT NULL,
    user_id       VARCHAR(150),
    user_email    VARCHAR(150),
    resource_type VARCHAR(80),
    resource_id   VARCHAR(100),
    call_id       VARCHAR(100),
    policy_version VARCHAR(100),
    previous_state TEXT,
    new_state      TEXT,
    details        TEXT,
    timestamp      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_address     VARCHAR(50)
);

CREATE INDEX idx_audit_action    ON audit_logs(action);
CREATE INDEX idx_audit_user      ON audit_logs(user_id);
CREATE INDEX idx_audit_resource  ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_call      ON audit_logs(call_id);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);

CREATE TABLE alerts (
    id              BIGSERIAL   PRIMARY KEY,
    call_id         BIGINT      NOT NULL REFERENCES calls(id),
    incident_id     BIGINT      REFERENCES incidents(id),
    title           VARCHAR(150) NOT NULL,
    message         TEXT        NOT NULL,
    severity        VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    acknowledged    BOOLEAN     NOT NULL DEFAULT FALSE,
    acknowledged_by BIGINT      REFERENCES users(id),
    acknowledged_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alert_call         ON alerts(call_id);
CREATE INDEX idx_alert_acknowledged ON alerts(acknowledged);
CREATE INDEX idx_alert_severity     ON alerts(severity);
