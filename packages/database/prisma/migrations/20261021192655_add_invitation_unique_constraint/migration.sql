/*
  Warnings:

  - A unique constraint covering the columns `[workspace_id,invited_user_id]` on the table `invitations` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "invitations_workspace_id_invited_user_id_key" ON "invitations"("workspace_id", "invited_user_id");
