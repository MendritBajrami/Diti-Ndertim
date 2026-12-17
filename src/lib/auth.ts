import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { scryptSync, timingSafeEqual, randomUUID } from "node:crypto";

export const SESSION_COOKIE_NAME = "diti_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8; // 8 orë

// Lista në memorie e sesioneve të mbyllura para skadimit
const revokedJtis = new Map<string, number>();

function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET nuk është konfiguruar ose është shumë i shkurtër (minimum 16 karaktere)."
    );
  }
  return new TextEncoder().encode(secret);
}

export function isAdminAuthConfigured(): boolean {
  const secret = process.env.AUTH_SECRET?.trim();
  const email = process.env.ADMIN_EMAIL?.trim();
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  return Boolean(secret && secret.length >= 16 && email && hash && hash.includes(":"));
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  if (!configuredEmail || !configuredHash) {
    return false;
  }

  const emailMatches = safeEqualString(email.trim().toLowerCase(), configuredEmail);
  const parts = configuredHash.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [salt, storedHex] = parts;
  if (!salt || !storedHex) {
    return false;
  }

  try {
    const derived = scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHex, "hex");
    if (derived.length !== stored.length) {
      return false;
    }
    const passwordMatches = timingSafeEqual(derived, stored);
    return emailMatches && passwordMatches;
  } catch {
    return false;
  }
}

export interface AdminSession {
  email: string;
  jti: string;
  exp: number;
}

export async function createSessionToken(email: string): Promise<string> {
  const secret = getAuthSecret();
  const jti = randomUUID();

  return await new SignJWT({ email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secret);
}

export async function verifySessionToken(
  token: string
): Promise<AdminSession | null> {
  if (!token) return null;

  try {
    const secret = getAuthSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const email = typeof payload.email === "string" ? payload.email : null;
    const jti = typeof payload.jti === "string" ? payload.jti : null;
    const exp = typeof payload.exp === "number" ? payload.exp : null;

    if (!email || !jti || !exp || payload.role !== "admin") {
      return null;
    }

    if (revokedJtis.has(jti)) {
      return null;
    }

    return { email, jti, exp };
  } catch {
    return null;
  }
}

export function revokeSessionToken(jti: string, expSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  if (revokedJtis.size > 500) {
    for (const [key, exp] of revokedJtis.entries()) {
      if (exp <= now) {
        revokedJtis.delete(key);
      }
    }
  }
  revokedJtis.set(jti, expSeconds);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (!process.env.AUTH_SECRET?.trim()) {
    return null;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifySessionToken(token);
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}
