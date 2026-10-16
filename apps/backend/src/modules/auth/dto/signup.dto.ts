import {IsEmail, isNotEmpty, IsNotEmpty, IsString, MinLength} from 'class-validator';

export class SignupDto {
  @IsEmail({}, { message: "L'adresse email fournie n'est pas valide." })
  @IsNotEmpty({ message: "L'email est obligatoire." })
  email: string;

  @IsString({ message: "Le nom d'utilisateur doit être une chaîne de caractères." })
  @IsNotEmpty({ message: "Le nom d'utilisateur est obligatoire." })
  username: string;

  @IsString({ message: 'Le mot de passe doit être une chaîne de caractères.' })
  @IsNotEmpty({ message: 'Le mot de passe est obligatoire.' })
  @MinLength(6, { message: 'Le mot de passe doit contenir au moins 6 caractères.' })
  password: string;
}