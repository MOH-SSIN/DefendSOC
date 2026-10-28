export interface JwtPayload
{
  sub: string;
  email: string;
  username: string;
  jti : string;
}

export interface JwtPayloadDecoded extends JwtPayload {
    exp: number;
}