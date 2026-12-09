import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateWorkspaceChannelDto {
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value.trim().toLowerCase().replace(/\s+/g, '-')
      : value,
  )
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(50)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Channel names may contain lowercase letters, numbers, and hyphens.',
  })
  name!: string;
}

export class MarkChannelReadDto {
  @IsUUID('4', { message: 'messageId must be a valid UUID.' })
  @IsNotEmpty()
  messageId!: string;
}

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
