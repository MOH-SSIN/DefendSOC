/*
  Warnings:

  - You are about to drop the column `forget_pass_token` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "forget_pass_token",
ADD COLUMN     "reset_password_attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reset_password_code" TEXT,
ADD COLUMN     "reset_password_expires_at" TIMESTAMP(3);
