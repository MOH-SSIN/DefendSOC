import { IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class SendFriendRequestDto {
  @IsUUID('4', { message: 'receiverId must be a valid UUID' })
  receiverId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(250, { message: 'Invite note cannot exceed 250 characters' })
  message?: string;
}

export class RespondFriendRequestDto {
  @IsUUID('4', { message: 'senderId must be a valid UUID' })
  senderId!: string;

  @IsEnum(['ACCEPTED', 'REJECTED'], {
    message: 'status must be either ACCEPTED or REJECTED',
  })
  status!: 'ACCEPTED' | 'REJECTED';
}