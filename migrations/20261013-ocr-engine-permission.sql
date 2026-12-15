-- New right gating Admin Area > OCR Engine (the switch that chooses which engine
-- reads deposit screenshots; see 20261013-ocr-engine-setting.sql).
--
-- It shows up in Manage Admin User > Rights as "OCR Engine > Full Access". Super
-- admins always have it; nobody else has it until a super admin ticks it. Only
-- super admins can grant or revoke this one right (enforced in
-- services/permissionService.js), so the rights screen cannot be used to hand it
-- out by anyone else.
--
-- Idempotent: only inserted if it doesn't already exist, so this file is safe to re-run.

INSERT INTO tbl_permission (name)
SELECT 'ocr_engine_access'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'ocr_engine_access'
);
