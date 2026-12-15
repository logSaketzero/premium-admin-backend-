-- New right gating the Track Users dashboard (User Management > Track Users).
--
-- It shows up in Manage Admin User > Rights as "Track Users > Full Access". Super admins
-- always have it; nobody else has it until a super admin ticks it.
--
-- It is separate from the Register User rights: an admin with only this right sees the
-- counts, but the cards do not open the Register User list (that needs register_users_*).
--
-- Idempotent: only inserted if it doesn't already exist, so this file is safe to re-run.

INSERT INTO tbl_permission (name)
SELECT 'track_users_access'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'track_users_access'
);
