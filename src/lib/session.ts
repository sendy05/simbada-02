import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "simbada_session";

export interface SessionUser {
  id: number;
  username: string;
  nm_pengguna: string;
  level: string; // '1' Kab, '2' Unit/SKPD, '3' Sub Unit, '4' UPB/Sekolah
  id_grup: string; // '01' .. '11'
  nm_grup: string;
  kd_unit: string;
  kd_sub: string;
  kd_upb: string;
  kd_skpd: string;
  ket: string;
  tahun: string;
}

function getSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "simbada-tapsel-v2-secret-key-2026-pemkab-tapanuli-selatan";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      id: Number(payload.id),
      username: String(payload.username || ""),
      nm_pengguna: String(payload.nm_pengguna || ""),
      level: String(payload.level || "4"),
      id_grup: String(payload.id_grup || "10"),
      nm_grup: String(payload.nm_grup || ""),
      kd_unit: String(payload.kd_unit || ""),
      kd_sub: String(payload.kd_sub || ""),
      kd_upb: String(payload.kd_upb || ""),
      kd_skpd: String(payload.kd_skpd || ""),
      ket: String(payload.ket || ""),
      tahun: String(payload.tahun || "2026"),
    };
  } catch {
    return null;
  }
}
