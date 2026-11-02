/*
  Warnings:

  - A unique constraint covering the columns `[authToken]` on the table `workspaces` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `authToken` to the `workspaces` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "workspaces" ADD COLUMN     "authToken" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "workspaces_authToken_key" ON "workspaces"("authToken");
