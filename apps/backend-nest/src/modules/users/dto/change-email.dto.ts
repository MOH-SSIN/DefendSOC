import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength
} from 'class-validator';

export class ChangeEmailDto {
  @IsEmail({allow_utf8_local_part: false}, { message: 'Invalid new email address format' })
  @IsNotEmpty({ message: 'New email is required' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @MaxLength(254, { message: 'Email cannot exceed 254 characters' })
  newEmail: string;

  @IsString({ message: 'Current password must be a string' })
  @IsNotEmpty({ message: 'Current password is required to change email' })
  @MaxLength(64, { message: 'Current password cannot exceed 64 characters' })
  currentPassword: string;
}