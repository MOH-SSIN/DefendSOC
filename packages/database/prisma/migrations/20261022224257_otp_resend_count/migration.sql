-- AlterTable
ALTER TABLE "users" ADD COLUMN     "otp_resend_count" INTEGER NOT NULL DEFAULT 0;
