import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {
  findDirectusUserByEmail,
  isBitTrue,
  updateDirectusUserLoginMeta,
} from "@/lib/directus";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  type SessionUser,
} from "@/lib/session";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

function normalizeBcryptHash(hash: string): string {
  // PHP's password_hash uses $2y$, which bcryptjs handles equivalently as $2a$
  if (hash.startsWith("$2y$")) {
    return `$2a$${hash.slice(4)}`;
  }
  return hash;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const rememberMe = Boolean(body?.rememberMe);

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    const maxAge = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 12;

    // UI-only development bypass
    if (process.env.NEXT_PUBLIC_AUTH_DISABLED === "true") {
      const devUser: SessionUser = {
        userId: 0,
        email,
        fullName: "Dev Cashier",
        firstName: "Dev",
        lastName: "Cashier",
        role: "ADMIN",
        roleId: null,
        isAdmin: true,
        position: "POS Terminal (Dev Mode)",
        departmentId: null,
        companyId: null,
      };
      const token = createSessionToken(devUser, maxAge);
      const response = NextResponse.json({
        ok: true,
        message: "Signed in (UI-only mode).",
        user: devUser,
      });
      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === "true",
        sameSite: "lax",
        path: "/",
        maxAge,
      });
      return response;
    }

    let user;
    try {
      user = await findDirectusUserByEmail(email);
    } catch {
      return NextResponse.json(
        {
          message:
            "Unable to reach Directus authentication service. Check server connectivity.",
        },
        { status: 502 }
      );
    }

    if (!user || isBitTrue(user.is_deleted) || isBitTrue(user.isDeleted)) {
      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (isBitTrue(user.is_blocked)) {
      return NextResponse.json(
        { message: "This account is blocked. Contact your administrator." },
        { status: 403 }
      );
    }

    if (user.lock_until) {
      const lockUntilDate = new Date(user.lock_until);
      if (!Number.isNaN(lockUntilDate.getTime()) && lockUntilDate > new Date()) {
        return NextResponse.json(
          {
            message:
              "Account temporarily locked due to failed attempts. Try again later.",
          },
          { status: 423 }
        );
      }
    }

    if (!user.hash_password) {
      return NextResponse.json(
        {
          message:
            "Password hash is not set for this account. Contact IT / Admin.",
        },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(
      password,
      normalizeBcryptHash(user.hash_password)
    );

    if (!isValid) {
      const nextAttempts = (user.failed_attempts ?? 0) + 1;
      const shouldLock = nextAttempts >= MAX_FAILED_ATTEMPTS;
      const lockUntil = shouldLock
        ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
            .toISOString()
            .slice(0, 19)
            .replace("T", " ")
        : null;

      await updateDirectusUserLoginMeta(user.user_id, {
        failed_attempts: nextAttempts,
        ...(shouldLock ? { lock_until: lockUntil } : {}),
      });

      return NextResponse.json(
        {
          message: shouldLock
            ? `Too many failed attempts. Account locked for ${LOCKOUT_MINUTES} minutes.`
            : "Invalid email or password.",
        },
        { status: shouldLock ? 423 : 401 }
      );
    }

    // Clear failed attempts on successful login
    if ((user.failed_attempts ?? 0) > 0 || user.lock_until) {
      await updateDirectusUserLoginMeta(user.user_id, {
        failed_attempts: 0,
        lock_until: null,
      });
    }

    const fullName = [user.user_fname, user.user_lname]
      .filter(Boolean)
      .join(" ")
      .trim();

    const sessionUser: SessionUser = {
      userId: user.user_id,
      email: user.user_email,
      fullName: fullName || user.user_email,
      firstName: user.user_fname || "",
      lastName: user.user_lname || "",
      role: user.role || "USER",
      roleId: user.role_id,
      isAdmin: isBitTrue(user.isAdmin),
      position: user.user_position || "",
      departmentId: user.user_department,
      companyId: user.company_id,
    };

    const token = createSessionToken(sessionUser, maxAge);

    const response = NextResponse.json({
      ok: true,
      message: `Welcome, ${sessionUser.fullName}.`,
      user: sessionUser,
      forcePasswordReset: isBitTrue(user.force_password_reset),
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      path: "/",
      maxAge,
    });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Invalid request payload." },
      { status: 400 }
    );
  }
}
