-- Add notification types emitted when a friend request is accepted or rejected.
ALTER TYPE "NotificationType" ADD VALUE 'FRIEND_ACCEPTED';
ALTER TYPE "NotificationType" ADD VALUE 'FRIEND_REJECTED';
