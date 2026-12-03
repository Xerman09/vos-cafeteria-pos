export interface DirectusBitBuffer {
  type: "Buffer";
  data: number[];
}

export type BitFlag = boolean | number | string | DirectusBitBuffer | null | undefined;

export interface DirectusUser {
  user_id: number;
  company_id: number | null;
  user_email: string;
  hash_password: string | null;
  user_fname: string;
  user_mname: string | null;
  user_lname: string;
  nickname: string | null;
  user_position: string;
  user_department: number | null;
  role_id: number | null;
  role: string;
  isAdmin: BitFlag;
  user_image: string | null;
  is_deleted: BitFlag;
  isDeleted: BitFlag;
  is_blocked: BitFlag;
  failed_attempts: number | null;
  lock_until: string | null;
  force_password_reset: BitFlag;
}

export function isBitTrue(value: BitFlag): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") return value === "1" || value.toLowerCase() === "true";
  if (
    typeof value === "object" &&
    "data" in value &&
    Array.isArray(value.data) &&
    value.data.length > 0
  ) {
    return value.data[0] === 1;
  }
  return false;
}

function getDirectusConfig() {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/+$/, "");
  const token = process.env.DIRECTUS_STATIC_TOKEN || "";

  if (!baseUrl) {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return { baseUrl, headers };
}

const USER_FIELDS = [
  "user_id",
  "company_id",
  "user_email",
  "hash_password",
  "user_fname",
  "user_mname",
  "user_lname",
  "nickname",
  "user_position",
  "user_department",
  "role_id",
  "role",
  "isAdmin",
  "user_image",
  "is_deleted",
  "isDeleted",
  "is_blocked",
  "failed_attempts",
  "lock_until",
  "force_password_reset",
].join(",");

export async function findDirectusUserByEmail(
  email: string
): Promise<DirectusUser | null> {
  const { baseUrl, headers } = getDirectusConfig();
  const params = new URLSearchParams({
    "filter[user_email][_eq]": email,
    fields: USER_FIELDS,
    limit: "1",
  });

  const response = await fetch(`${baseUrl}/items/user?${params.toString()}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Directus query failed with status ${response.status}`);
  }

  const payload = (await response.json()) as { data?: DirectusUser[] };
  return payload?.data?.[0] ?? null;
}

export async function updateDirectusUserLoginMeta(
  userId: number,
  patch: { failed_attempts?: number; lock_until?: string | null }
): Promise<void> {
  try {
    const { baseUrl, headers } = getDirectusConfig();
    await fetch(`${baseUrl}/items/user/${userId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(patch),
      cache: "no-store",
    });
  } catch {
    // Non-fatal if static token does not have write permission on items/user
  }
}
