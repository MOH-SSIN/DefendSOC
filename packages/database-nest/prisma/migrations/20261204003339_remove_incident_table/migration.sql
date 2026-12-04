/*
  Warnings:

  - The values [SOC_ALERT] on the enum `NotificationType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `soc_incidents` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "NotificationType_new" AS ENUM ('WORKSPACE_INVITE', 'WORKSPACE_INVITE_RESPONSE', 'WORKSPACE_MEMBER_UPDATED', 'WORKSPACE_MEMBER_REMOVED', 'FRIEND_REQUEST', 'FRIEND_ACCEPTED', 'FRIEND_REJECTED', 'FRIEND_REMOVED', 'CHAT_MENTION');
ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "NotificationType_new" USING ("type"::text::"NotificationType_new");
ALTER TYPE "NotificationType" RENAME TO "NotificationType_old";
ALTER TYPE "NotificationType_new" RENAME TO "NotificationType";
DROP TYPE "public"."NotificationType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "soc_incidents" DROP CONSTRAINT "soc_incidents_claimed_by_id_fkey";

-- DropForeignKey
ALTER TABLE "soc_incidents" DROP CONSTRAINT "soc_incidents_workspace_id_fkey";

-- DropTable
DROP TABLE "soc_incidents";

-- DropEnum
DROP TYPE "IncidentSeverity";

-- DropEnum
DROP TYPE "IncidentStatus";
