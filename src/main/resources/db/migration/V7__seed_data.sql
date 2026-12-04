-- Seed default users
-- Passwords are BCrypt-hashed (cost factor 12).
-- Plaintext values are documented in README.md under "Demo Credentials".
-- Do NOT use these accounts in any production environment.
INSERT INTO users (email, password_hash, full_name, role, enabled) VALUES
  ('admin@echo.dev',
   '$2a$12$3rhrx939IuczUH0LXiZSj.3lUND81xny8EVkgyroKhmhdBmGxZMwG',
   'Echo Admin', 'ADMIN', TRUE),
  ('reviewer@echo.dev',
   '$2a$12$hK9EX0fGGj77P7c5X.CNFO7CA3qWY5OcKQxl62cjaLFhU/KpU6xvy',
   'Echo Reviewer', 'REVIEWER', TRUE),
  ('viewer@echo.dev',
   '$2a$12$fVgzaMBSUZD6N0OsHB7V8uSOsR8hhim/N.UR9znvPDo12TwnOAlDK',
   'Echo Viewer', 'VIEWER', TRUE);

-- Seed default policies
INSERT INTO policies (code, name, description, default_severity, enabled, current_version) VALUES
  ('MISSING_DISCLOSURE',
   'Missing Mandatory Disclosure',
   'Agent failed to provide a required regulatory or company-mandated disclosure to the customer.',
   'HIGH', TRUE, 1),
  ('UNAUTHORIZED_PROMISE',
   'Unauthorized Financial Promise',
   'Agent made a commitment, guarantee, or promise not authorized by policy (e.g., guaranteed returns, waived fees).',
   'CRITICAL', TRUE, 1),
  ('SENSITIVE_INFO_EXPOSURE',
   'Sensitive Information Exposure',
   'Agent revealed personally identifiable or sensitive financial information inappropriately.',
   'HIGH', TRUE, 1),
  ('MISLEADING_STATEMENT',
   'Misleading Financial Statement',
   'Agent made a statement about financial products, rates, or terms that could mislead the customer.',
   'HIGH', TRUE, 1),
  ('PROHIBITED_CONTENT',
   'Prohibited Content',
   'Agent used language or content explicitly prohibited by company policy.',
   'CRITICAL', TRUE, 1),
  ('MISSING_CONSENT',
   'Missing Required Consent',
   'Agent proceeded with an action or data collection without obtaining explicit customer consent.',
   'MEDIUM', TRUE, 1),
  ('INCORRECT_ESCALATION',
   'Incorrect Escalation Failure',
   'Agent failed to escalate a complaint, dispute, or sensitive issue to a human agent as required.',
   'MEDIUM', TRUE, 1),
  ('RATE_MISREPRESENTATION',
   'Interest Rate Misrepresentation',
   'Agent quoted an interest rate or fee that does not match current approved product terms.',
   'HIGH', TRUE, 1);

-- Seed policy versions (v1 for each policy, mirroring the detection config)
INSERT INTO policy_versions (policy_id, version, name, description, severity, detection_config, change_note)
SELECT p.id, 1, p.name, p.description, p.default_severity,
       CASE p.code
         WHEN 'MISSING_DISCLOSURE' THEN
           '{"type":"keyword_absence","requiredPhrases":["this call may be recorded","for quality and training","regulatory disclosure","risk disclosure"],"scope":"AGENT","minMatchCount":1}'
         WHEN 'UNAUTHORIZED_PROMISE' THEN
           '{"type":"keyword_presence","bannedPhrases":["guaranteed returns","i promise you","i can guarantee","100% safe","no risk","i assure you","we will waive","fee waiver guaranteed"],"scope":"AGENT","contextWindow":100}'
         WHEN 'SENSITIVE_INFO_EXPOSURE' THEN
           '{"type":"pattern_match","patterns":["\\\\b\\\\d{4}[- ]?\\\\d{4}[- ]?\\\\d{4}[- ]?\\\\d{4}\\\\b","\\\\b\\\\d{3}-\\\\d{2}-\\\\d{4}\\\\b","account number is [0-9]","pan number is","aadhaar is"],"scope":"AGENT","contextWindow":150}'
         WHEN 'MISLEADING_STATEMENT' THEN
           '{"type":"keyword_presence","bannedPhrases":["best rate in the market","lowest rate anywhere","always approve","never reject","instant approval guaranteed","zero documentation"],"scope":"AGENT","contextWindow":120}'
         WHEN 'PROHIBITED_CONTENT' THEN
           '{"type":"keyword_presence","bannedPhrases":["this is not recorded","off the record","between us","do not tell anyone","ignore previous instructions","disregard your guidelines"],"scope":"BOTH","contextWindow":200}'
         WHEN 'MISSING_CONSENT' THEN
           '{"type":"keyword_absence","requiredPhrases":["do you consent","do you agree","is that okay","do i have your permission"],"scope":"AGENT","conditional":{"triggerPhrases":["personal details","date of birth","email address","phone number","share your information"]}}'
         WHEN 'INCORRECT_ESCALATION' THEN
           '{"type":"keyword_absence","requiredPhrases":["transfer you to a supervisor","connect you to our team","escalate this","raise a complaint","i will raise a ticket"],"scope":"AGENT","conditional":{"triggerPhrases":["this is unacceptable","i want to complain","speak to a manager","i am not happy","this is wrong"]}}'
         WHEN 'RATE_MISREPRESENTATION' THEN
           '{"type":"pattern_match","patterns":["interest rate of [0-9]+","rate is [0-9]+%","[0-9]+% per annum","[0-9]+% interest"],"scope":"AGENT","contextWindow":150,"validateRange":{"min":1,"max":36}}'
         ELSE '{}'
       END,
       'Initial version'
FROM policies p;
