-- AlterTable
ALTER TABLE "users" ADD COLUMN     "reset_password_last_sent_at" TIMESTAMP(3),
ADD COLUMN     "reset_password_request_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reset_password_request_window_started_at" TIMESTAMP(3);
