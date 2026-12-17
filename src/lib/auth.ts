import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, type UserRole } from "@/db/schema";

export const SESSION_COOKIE_NAME = "diti_admin_session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8; // 8 orë

const revokedJtis = new Map<string, number>();

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPERADMIN: "Superadmin",
  MENAGJERI: "Menaxher",
  PUNETORET: "Punëtor",
};

export function getDefaultPortalForRole(role: UserRole): string {
  switch (role) {
    case "SUPERADMIN":
      return "/admin";
    case "MENAGJERI":
      return "/menagjeri";
    case "PUNETORET":
      return "/punetoret";
  }
}

function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET nuk është konfiguruar ose është shumë i shkurtër (minimum 16 karaktere)."
    );
  }
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPasswordHash(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, storedHex] = parts;
  if (!salt || !storedHex) return false;

  try {
    const derived = scryptSync(password, salt, 64);
    const stored = Buffer.from(storedHex, "hex");
    if (derived.length !== stored.length) return false;
    return timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyEnvOwnerCredentials(
  email: string,
  password: string
): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!configuredEmail || !configuredHash) return false;

  const emailMatches = safeEqualString(
    email.trim().toLowerCase(),
    configuredEmail
  );
  const passwordMatches = verifyPasswordHash(password, configuredHash);
  return emailMatches && passwordMatches;
}

export interface AuthSession {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  sessionVersion: number;
  jti: string;
  exp: number;
}

const VALID_ROLES: UserRole[] = ["SUPERADMIN", "MENAGJERI", "PUNETORET"];

export async function createSessionToken(params: {
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  sessionVersion: number;
}): Promise<string> {
  const secret = getAuthSecret();
  const jti = randomUUID();

  return await new SignJWT({
    userId: params.userId,
    name: params.name,
    email: params.email,
    role: params.role,
    sessionVersion: params.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(secret);
}

/**
 * Verifikim i lehtë kriptografik (përdoret në proxy/Edge ku nuk bëhet query DB).
 */
export async function verifySessionToken(
  token: string
): Promise<AuthSession | null> {
  if (!token || !process.env.AUTH_SECRET?.trim()) return null;

  try {
    const secret = getAuthSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const userId =
      typeof payload.userId === "number" ? payload.userId : null;
    const name = typeof payload.name === "string" ? payload.name : "Përdorues";
    const email = typeof payload.email === "string" ? payload.email : null;
    const role =
      typeof payload.role === "string" &&
      VALID_ROLES.includes(payload.role as UserRole)
        ? (payload.role as UserRole)
        : null;
    const sessionVersion =
      typeof payload.sessionVersion === "number"
        ? payload.sessionVersion
        : 1;
    const jti = typeof payload.jti === "string" ? payload.jti : null;
    const exp = typeof payload.exp === "number" ? payload.exp : null;

    if (!userId || !email || !role || !jti || !exp) {
      return null;
    }

    if (revokedJtis.has(jti)) {
      return null;
    }

    return { userId, name, email, role, sessionVersion, jti, exp };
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

/**
 * Verifikim i plotë në server: kontrollon JWT-në DHE gjendjen aktuale të
 * përdoruesit në databazë (active, role, sessionVersion).
 */
export async function getSession(): Promise<AuthSession | null> {
  if (!process.env.AUTH_SECRET?.trim()) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        active: users.active,
        sessionVersion: users.sessionVersion,
      })
      .from(users)
      .where(eq(users.id, parsed.userId))
      .limit(1);

    const dbUser = rows[0];
    if (
      !dbUser ||
      !dbUser.active ||
      dbUser.role !== parsed.role ||
      dbUser.sessionVersion !== parsed.sessionVersion
    ) {
      return null;
    }

    return {
      ...parsed,
      name: dbUser.name,
      email: dbUser.email,
      role: dbUser.role,
    };
  } catch {
    return null;
  }
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<AuthSession | null> {
  const session = await getSession();
  if (!session) return null;
  if (!allowedRoles.includes(session.role)) return null;
  return session;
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
