-- AlterTable
ALTER TABLE "users" ADD COLUMN     "otp_blocked_until" TIMESTAMP(3),
ADD COLUMN     "otp_failed_attempts" INTEGER NOT NULL DEFAULT 0;
