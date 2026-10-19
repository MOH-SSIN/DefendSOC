import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class ChangeEmailDto {
  @IsEmail({}, { message: 'Invalid new email address format' })
  @IsNotEmpty({ message: 'New email is required' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  newEmail: string;

  @IsString({ message: 'Current password must be a string' })
  @IsNotEmpty({ message: 'Current password is required to change email' })
  currentPassword: string;
}