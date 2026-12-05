-- Runtime-configurable system settings.
-- Defaults mirror the application.yml values.
-- Admins can override these at runtime through the settings API.
CREATE TABLE system_settings (
    key         VARCHAR(100) PRIMARY KEY,
    value       TEXT NOT NULL,
    description VARCHAR(300),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO system_settings (key, value, description) VALUES
  ('evaluation.llm.enabled',           'false', 'Enable LLM-based contextual evaluation (requires LLM_API_KEY)'),
  ('evaluation.deterministic.enabled', 'true',  'Enable deterministic rule-based evaluation (always recommended)'),
  ('risk.incident.auto-create-min-score', '20', 'Minimum risk score to auto-create an incident'),
  ('risk.incident.auto-create-on-critical', 'true', 'Always create incident for CRITICAL severity violations');
