ALTER TYPE "NotificationType" ADD VALUE 'WORKSPACE_CHANNEL_CREATED';

ALTER TABLE "notifications"
ADD COLUMN "reference_id" TEXT;
