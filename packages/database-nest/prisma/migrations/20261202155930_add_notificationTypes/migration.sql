/*
  Warnings:

  - The values [FRIEND_REQUEST_REMOVED] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('WORKSPACE_INVITE', 'WORKSPACE_INVITE_RESPONSE', 'WORKSPACE_MEMBER_UPDATED', 'WORKSPACE_MEMBER_REMOVED', 'FRIEND_REQUEST', 'FRIEND_ACCEPTED', 'FRIEND_REJECTED', 'FRIEND_REMOVED', 'SOC_ALERT', 'CHAT_MENTION');
ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";
COMMIT;
