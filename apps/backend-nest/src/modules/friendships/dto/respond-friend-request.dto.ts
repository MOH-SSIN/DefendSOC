import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { FriendshipStatus } from 'database-nest';

export class RespondFriendRequestDto {
  @IsUUID()
  @IsNotEmpty()
  senderId!: string;

  @IsEnum([FriendshipStatus.ACCEPTED, FriendshipStatus.REJECTED])
  status!: 'ACCEPTED' | 'REJECTED';
}