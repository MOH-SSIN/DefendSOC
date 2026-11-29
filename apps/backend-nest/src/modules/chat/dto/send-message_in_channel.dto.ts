import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class SendMessageInChannelDto {
  @IsUUID('4', { message: 'channelId must be a valid UUID.' })
  @IsNotEmpty()
  channelId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(4000, { message: 'Message cannot exceed 4000 characters.' })
  content!: string;
}

export class JoinChannelDto {
  @IsUUID('4', { message: 'channelId must be a valid UUID.' })
  @IsNotEmpty()
  channelId!: string;

  @IsOptional()
  @IsUUID('4')
  targetUserId?: string;
}

export class TypingIndicatorDto {
  @IsUUID('4', { message: 'channelId must be a valid UUID.' })
  @IsNotEmpty()
  channelId!: string;

  @IsOptional()
  @IsBoolean()
  isTyping?: boolean;
}