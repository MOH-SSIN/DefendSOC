import { Transform } from 'class-transformer';
import {
IsEmail,
IsNotEmpty,
IsString,
Matches,
MaxLength,
} from 'class-validator';


export class VerifyEmailDto {
 
    @IsEmail({}, { message: 'Invalid email address format' })
    @IsNotEmpty({ message: 'Email is required' })
    @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase(): value)
    email: string;

    @IsString({ message: 'Verification code must be a string' })
    @IsNotEmpty({ message: 'Verification code is required' })
    @Matches(/^\d{6}$/, {message: 'Verification code must contain exactly 6 digits'})
    @MaxLength(6, {message: 'Verification code cannot exceed 6 characters'})
    code: string;   

}