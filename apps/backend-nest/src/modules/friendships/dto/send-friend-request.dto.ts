import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class SendFriendRequestDto {
  @IsString()
  @IsNotEmpty()
  targetId: string;

  @IsOptional()
  @IsString()
  message?: string;
}