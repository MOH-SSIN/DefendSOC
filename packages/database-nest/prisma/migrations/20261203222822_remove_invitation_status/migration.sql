/*
  Warnings:

  - You are about to drop the column `status` on the `invitations` table. All the data in the column will be lost.

*/
-- Drop the raw partial index that depends on the status column
DROP INDEX IF EXISTS one_pending_admin_invitation;

-- DropIndex
DROP INDEX "invitations_workspace_id_status_idx";

-- AlterTable
ALTER TABLE "invitations" DROP COLUMN "status";

-- DropEnum
DROP TYPE "InvitationStatus";

-- CreateIndex
CREATE INDEX "invitations_workspace_id_idx" ON "invitations"("workspace_id");

-- Recreate the raw partial index without the status column
CREATE UNIQUE INDEX one_pending_admin_invitation
ON invitations (workspace_id)
WHERE role = 'SOC_ADMIN';
