import { SignJWT, jwtVerify } from "jose";

const rawSecret = process.env.JWT_SECRET;
const secret = new TextEncoder().encode(
  rawSecret || (process.env.NODE_ENV === "production" ? "" : "learnify-dev-secret-change-me")
);

export async function signJWT(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(secret);
}

export async function verifyJWT(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload;
  } catch (error) {
    return null;
  }
}
