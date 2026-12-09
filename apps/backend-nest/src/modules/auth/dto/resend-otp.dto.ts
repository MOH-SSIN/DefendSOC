import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  MaxLength
} from 'class-validator';

export class ResendOtpDto
{
    @IsEmail({}, { message: 'Invalid email address format' })
    @IsNotEmpty({ message: 'Email is required' })
    @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
    @MaxLength(254, { message: 'Email cannot exceed 254 characters' })
    email: string;
}

