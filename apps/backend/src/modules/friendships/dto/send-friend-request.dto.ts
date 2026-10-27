import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SendFriendRequestDto {
  @IsString()
  @IsNotEmpty()
  senderId: string;

  @IsString()
  @IsNotEmpty()
  receiverId: string;

  @IsOptional()
  @IsString()
  message?: string;
}