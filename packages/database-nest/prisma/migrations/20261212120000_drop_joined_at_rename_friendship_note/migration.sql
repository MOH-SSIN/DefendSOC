ALTER TABLE "workspace_members" DROP COLUMN "joined_at";

ALTER TABLE "channel_members" DROP COLUMN "joined_at";

ALTER TABLE "friendships" RENAME COLUMN "message" TO "note";
