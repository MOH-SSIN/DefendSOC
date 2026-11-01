import {
    IsEmail,
    IsNotEmpty,
    IsString,
    Matches
} from 'class-validator';

export class VerifyEmailChangeDto {
  @IsEmail({}, { message: 'Invalid email address format' })
  @IsNotEmpty({ message: 'New email is required' })
  newEmail: string;

  @IsString()
  @IsNotEmpty({ message: 'Verification code is required' })
  @Matches(/^\d{6}$/, { message: 'Verification code must contain 6 digits' })
  otpCode: string;
}
