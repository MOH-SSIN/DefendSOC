import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  MaxLength,
} from 'class-validator';

export class ForgotPasswordDto
{
    @IsEmail({}, { message: 'Invalid email address format' })
    @IsNotEmpty({ message: 'Email is required' })
    @MaxLength(254, { message: 'Email cannot exceed 254 characters' })
    @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase(): value)
    email: string;
}
