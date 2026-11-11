export interface JwtPayload
{
  sub: string;
  email: string;
  username: string;
  jti : string;
  purpose? : string;
}

export interface JwtPayloadDecoded extends JwtPayload {
    exp: number;
}