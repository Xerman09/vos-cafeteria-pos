import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    // If UI-only mode is enabled in .env.local, allow immediate sign-in for UI testing
    if (process.env.NEXT_PUBLIC_AUTH_DISABLED === "true") {
      return NextResponse.json({
        ok: true,
        message: "Signed in (UI-only development mode).",
        user: { email },
      });
    }

    // Attempt authentication against the configured Directus API base URL
    const directusBase = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (directusBase) {
      try {
        const res = await fetch(`${directusBase}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json().catch(() => ({}));

        if (res.ok && data?.data?.access_token) {
          const response = NextResponse.json({
            ok: true,
            message: "Signed in successfully.",
          });

          response.cookies.set("cafeteria_access_token", data.data.access_token, {
            httpOnly: true,
            secure: process.env.COOKIE_SECURE === "true",
            sameSite: "lax",
            path: "/",
            maxAge: body?.rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 8,
          });

          return response;
        }

        return NextResponse.json(
          {
            message:
              data?.errors?.[0]?.message ||
              "Invalid email or password. Please try again.",
          },
          { status: res.status || 401 }
        );
      } catch {
        return NextResponse.json(
          {
            message: `Could not connect to auth server (${directusBase}). Check that the backend is reachable or enable NEXT_PUBLIC_AUTH_DISABLED=true for UI-only testing.`,
          },
          { status: 502 }
        );
      }
    }

    return NextResponse.json(
      { message: "Authentication API URL is not configured." },
      { status: 500 }
    );
  } catch {
    return NextResponse.json(
      { message: "Invalid request payload." },
      { status: 400 }
    );
  }
}
