import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class SendMessageInChannelDto {
    @IsUUID('4', { message: 'channelId must be a valid UUID v4' })
    @IsNotEmpty()
    channelId: string;

    @IsString()
    @IsNotEmpty()
    content: string;
}