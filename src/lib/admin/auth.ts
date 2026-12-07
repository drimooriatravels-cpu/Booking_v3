import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Admin access for /admin: one shared password (ADMIN_PASSWORD) and a signed session cookie.
 * The cookie holds only an expiry time and an HMAC of it, keyed by the password, so changing
 * ADMIN_PASSWORD signs everyone out.
 */

const COOKIE = "admin_session";
const SESSION_DAYS = 7;

function secret(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.length >= 8 ? pw : null;
}

function sign(value: string, key: string): string {
  return createHmac("sha256", key).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** True when ADMIN_PASSWORD is set (at least 8 characters). */
export function isAdminConfigured(): boolean {
  return secret() !== null;
}

/** Checks the password; on success sets the session cookie. */
export async function startSession(password: string): Promise<boolean> {
  const key = secret();
  if (!key) return false;
  // Compare HMACs so the comparison takes the same time whatever the input length.
  if (!safeEqual(sign(password, key), sign(key, key))) return false;
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const value = `${expires}.${sign(String(expires), key)}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
  return true;
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const key = secret();
  if (!key) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expires, mac] = value.split(".");
  if (!expires || !mac || !safeEqual(mac, sign(expires, key))) return false;
  return Number(expires) > Date.now();
}

/** For admin pages and server actions: sends signed-out visitors to the login page. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
