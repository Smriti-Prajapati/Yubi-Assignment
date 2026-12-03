CREATE TABLE incidents (
    id               BIGSERIAL   PRIMARY KEY,
    call_id          BIGINT      NOT NULL REFERENCES calls(id),
    evaluation_id    BIGINT      REFERENCES evaluations(id),
    title            VARCHAR(200) NOT NULL,
    description      TEXT        NOT NULL,
    status           VARCHAR(20) NOT NULL DEFAULT 'OPEN'
                       CHECK (status IN ('OPEN','UNDER_REVIEW','RESOLVED','FALSE_POSITIVE')),
    severity         VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL','HIGH','MEDIUM','LOW')),
    assigned_to      BIGINT      REFERENCES users(id),
    resolution_notes TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at      TIMESTAMPTZ
);

CREATE INDEX idx_incident_call     ON incidents(call_id);
CREATE INDEX idx_incident_status   ON incidents(status);
CREATE INDEX idx_incident_severity ON incidents(severity);
CREATE INDEX idx_incident_assigned ON incidents(assigned_to);

CREATE TABLE incident_history (
    id          BIGSERIAL   PRIMARY KEY,
    incident_id BIGINT      NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    from_status VARCHAR(20) CHECK (from_status IN ('OPEN','UNDER_REVIEW','RESOLVED','FALSE_POSITIVE')),
    to_status   VARCHAR(20) NOT NULL CHECK (to_status IN ('OPEN','UNDER_REVIEW','RESOLVED','FALSE_POSITIVE')),
    note        TEXT,
    changed_by  BIGINT      REFERENCES users(id),
    changed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ih_incident ON incident_history(incident_id);
