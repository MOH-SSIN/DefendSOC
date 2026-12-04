ALTER TABLE "users"
DROP COLUMN "otp_last_sent_at",
DROP COLUMN "reset_password_last_sent_at",
DROP COLUMN "reset_password_request_window_started_at";
