ALTER TABLE "channel_members"
  ADD COLUMN "last_read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "last_read_message_id" TEXT;

CREATE INDEX "channel_members_user_id_channel_id_is_banned_idx"
  ON "channel_members"("user_id", "channel_id", "is_banned");

CREATE INDEX "messages_channel_id_created_at_id_idx"
  ON "messages"("channel_id", "created_at", "id");
