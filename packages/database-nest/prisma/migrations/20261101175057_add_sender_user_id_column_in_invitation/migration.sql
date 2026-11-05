/*
  Warnings:

  - Added the required column `sender_user_id` to the `invitations` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "invitations" ADD COLUMN     "sender_user_id" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "invitations_sender_user_id_workspace_id_idx" ON "invitations"("sender_user_id", "workspace_id");

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_sender_user_id_fkey" FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
