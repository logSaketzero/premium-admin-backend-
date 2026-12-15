-- New right for Register User > Change Email (admin changes a user's email without an OTP; the user is
-- logged out everywhere and must verify the new email on the next login). It shows up in Manage Admin
-- User > Rights next to the other register_users_* rights. Super admins always have it.
--
-- Needs sql/20261127-email-required.sql and then sql/20261201-user-email-pwd-log.sql (the log is now tbl_user_email_pwd_log) from the user API to have been run.
-- Idempotent: only inserted if it doesn't already exist, so this file is safe to re-run.

INSERT INTO tbl_permission (name)
SELECT 'register_users_change-email'
WHERE NOT EXISTS (
  SELECT 1 FROM tbl_permission WHERE name = 'register_users_change-email'
);
