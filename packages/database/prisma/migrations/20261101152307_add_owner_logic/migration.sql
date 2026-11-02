/*
  Warnings:

  - The values [VIEWER] on the enum `InvitationRole` will be removed. If these variants are still used in the database, this will fail.
  - The values [ADMIN,VIEWER] on the enum `WorkspaceRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `workspace_api_keys` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "InvitationRole_new" AS ENUM ('SOC_ADMIN', 'ANALYST');
ALTER TABLE "invitations" ALTER COLUMN "role" TYPE "InvitationRole_new" USING ("role"::text::"InvitationRole_new");
ALTER TYPE "InvitationRole" RENAME TO "InvitationRole_old";
ALTER TYPE "InvitationRole_new" RENAME TO "InvitationRole";
DROP TYPE "public"."InvitationRole_old";
COMMIT;

-- AlterEnum
BEGIN;
CREATE TYPE "WorkspaceRole_new" AS ENUM ('OWNER', 'SOC_ADMIN', 'ANALYST');
ALTER TABLE "workspace_members" ALTER COLUMN "role" TYPE "WorkspaceRole_new" USING ("role"::text::"WorkspaceRole_new");
ALTER TYPE "WorkspaceRole" RENAME TO "WorkspaceRole_old";
ALTER TYPE "WorkspaceRole_new" RENAME TO "WorkspaceRole";
DROP TYPE "public"."WorkspaceRole_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "workspace_api_keys" DROP CONSTRAINT "workspace_api_keys_workspace_id_fkey";

-- DropTable
DROP TABLE "workspace_api_keys";

-- CreateIndex
CREATE INDEX "invitations_workspace_id_status_idx" ON "invitations"("workspace_id", "status");

-- CreateIndex
CREATE INDEX "workspace_members_workspace_id_role_status_idx" ON "workspace_members"("workspace_id", "role", "status");

-- CreateIndex
CREATE INDEX "workspace_members_workspace_id_status_idx" ON "workspace_members"("workspace_id", "status");
