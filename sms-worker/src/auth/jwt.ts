import { jwtVerify, SignJWT } from 'jose';

export interface JwtPayload {
  sub: string;
  email: string;
}

function getKey(secret: string) {
  return new TextEncoder().encode(secret);
}

export async function signJwt(payload: JwtPayload, secret: string): Promise<string> {
  return new SignJWT({ email: payload.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime('1d')
    .sign(getKey(secret));
}

export async function verifyJwt(token: string, secret: string): Promise<JwtPayload> {
  const { payload } = await jwtVerify(token, getKey(secret));
  return { sub: payload.sub as string, email: payload.email as string };
}
