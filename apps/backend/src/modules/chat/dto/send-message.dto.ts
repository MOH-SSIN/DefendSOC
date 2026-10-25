import { IsString, IsNotEmpty, IsOptional, IsInt } from 'class-validator';

export class GetChannelMessagesDto {
  @IsString()
  @IsNotEmpty()
  senderId: string;

  @IsString()
  @IsNotEmpty()
  channelId: string;

  @IsOptional()
  @IsInt()
  limit: number;
}