/*
  Warnings:

  - You are about to drop the column `factor_code` on the `users` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "users" DROP COLUMN "factor_code",
ADD COLUMN     "two_factor_secret" TEXT,
ADD COLUMN     "two_factor_temp_secret" TEXT;
