import crypto from "crypto";

export const SESSION_COOKIE_NAME = "vos_cafeteria_session";

export interface SessionUser {
  userId: number;
  email: string;
  fullName: string;
  firstName: string;
  lastName: string;
  role: string;
  roleId: number | null;
  isAdmin: boolean;
  position: string;
  departmentId: number | null;
  companyId: number | null;
}

interface SessionPayload {
  user: SessionUser;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.DIRECTUS_STATIC_TOKEN ||
    "vos-cafeteria-pos-local-secret"
  );
}

function sign(input: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(input)
    .digest("base64url");
}

export function createSessionToken(
  user: SessionUser,
  maxAgeSeconds: number
): string {
  const payload: SessionPayload = {
    user,
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionUser | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = sign(encoded);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;

    if (!payload?.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload.user ?? null;
  } catch {
    return null;
  }
}
