import { IsBoolean, IsNotEmpty, IsUUID } from 'class-validator';

export class TypingIndicatorDto {
    @IsUUID()
    @IsNotEmpty()
    channelId!: string;

    @IsBoolean()
    @IsNotEmpty()
    isTyping!: boolean;
}