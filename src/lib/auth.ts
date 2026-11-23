import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  verifySessionToken,
  createSessionToken,
  type SessionUser,
} from "./session";

export { SESSION_COOKIE, verifySessionToken, createSessionToken, type SessionUser };

export async function verifyPassword(
  plain: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash) return false;
  const trimmed = storedHash.trim();
  if (trimmed.startsWith("$2a$") || trimmed.startsWith("$2b$") || trimmed.startsWith("$2y$")) {
    return bcrypt.compare(plain, trimmed);
  }
  const md5 = crypto.createHash("md5").update(plain).digest("hex");
  return md5.toLowerCase() === trimmed.toLowerCase();
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
