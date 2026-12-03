"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

type LoginStatus =
  | { type: "idle" }
  | { type: "error"; message: string }
  | { type: "success"; message: string };

export default function LoginForm() {
  const router = useRouter();
  const authDisabled = process.env.NEXT_PUBLIC_AUTH_DISABLED === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<LoginStatus>({ type: "idle" });

  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSubmitted, setResetSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus({ type: "idle" });

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus({ type: "error", message: "Enter your email address." });
      return;
    }
    if (!password) {
      setStatus({ type: "error", message: "Enter your password." });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
          rememberMe,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setStatus({
          type: "error",
          message: data?.message || "Invalid email or password.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: data?.message || "Signed in. Redirecting…",
      });
      router.push("/pos");
      router.refresh();
    } catch {
      setStatus({
        type: "error",
        message: "Cannot reach the authentication server.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSubmitted(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F1] text-[#141413]">
      {/* Minimal Top Bar */}
      <header className="h-14 border-b border-[#E4E2DC] bg-[#F6F5F1] px-6 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#C84B24]"
          />
          <span className="font-mono text-xs font-semibold tracking-wider uppercase text-[#141413]">
            VOS / Cafeteria POS
          </span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-[#6E6C66]">
          {authDisabled ? (
            <span className="rounded border border-[#D8C9B8] bg-[#EFE9E0] px-2 py-0.5 text-[#7A3E1D]">
              AUTH BYPASS
            </span>
          ) : (
            <span>TERMINAL LOGIN</span>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-[396px]">
          <div className="rounded-lg border border-[#E4E2DC] bg-white p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-[#141413]">
                Sign in
              </h1>
              <p className="mt-1 text-sm text-[#6E6C66]">
                Use your staff account to open a POS session.
              </p>
            </div>

            {status.type === "error" && (
              <div
                role="alert"
                className="mb-5 rounded-md border border-[#E5B4AC] bg-[#FDF4F2] px-3.5 py-2.5 text-sm text-[#9A2E1B]"
              >
                {status.message}
              </div>
            )}

            {status.type === "success" && (
              <div
                role="status"
                className="mb-5 rounded-md border border-[#B7D6C4] bg-[#F2F9F5] px-3.5 py-2.5 text-sm text-[#1E5C3A]"
              >
                {status.message}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="email"
                  className="block text-[13px] font-medium text-[#141413] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="name@men2corp.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2.5 text-sm text-[#141413] placeholder:text-[#9E9B94] outline-none transition-colors focus:border-[#141413] focus:ring-2 focus:ring-[#141413]/10 disabled:bg-[#F6F5F1] disabled:opacity-70"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-[13px] font-medium text-[#141413]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetSubmitted(false);
                      setShowReset(true);
                    }}
                    className="text-xs text-[#6E6C66] underline underline-offset-4 decoration-[#D6D3CB] hover:text-[#141413] hover:decoration-[#141413] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white py-2.5 pl-3 pr-14 text-sm text-[#141413] placeholder:text-[#9E9B94] outline-none transition-colors focus:border-[#141413] focus:ring-2 focus:ring-[#141413]/10 disabled:bg-[#F6F5F1] disabled:opacity-70"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 font-mono text-[11px] font-medium text-[#6E6C66] hover:bg-[#F6F5F1] hover:text-[#141413] transition-colors cursor-pointer"
                  >
                    {showPassword ? "HIDE" : "SHOW"}
                  </button>
                </div>
              </div>

              <div className="pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-3.5 w-3.5 rounded-[3px] border-[#C9C6BD] accent-[#141413] cursor-pointer"
                  />
                  <span className="text-[13px] text-[#575550]">
                    Stay signed in on this terminal
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md bg-[#141413] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2B2B28] focus:outline-none focus:ring-2 focus:ring-[#141413] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>
          </div>

          <p className="mt-4 text-center text-xs text-[#6E6C66]">
            No account yet? Request access from Cafeteria Operations.
          </p>
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E4E2DC] px-6 sm:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6E6C66]">
        <span>Men2 Marketing Corporation</span>
        <span className="font-mono text-[11px]">vos-cafeteria-pos</span>
      </footer>

      {/* Reset Password Dialog */}
      {showReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-title"
        >
          <div className="w-full max-w-[380px] rounded-lg border border-[#E4E2DC] bg-white p-6">
            <h2
              id="reset-title"
              className="text-base font-semibold text-[#141413]"
            >
              Reset password
            </h2>
            <p className="mt-1 text-sm text-[#6E6C66]">
              Enter your work email to receive recovery instructions.
            </p>

            {resetSubmitted ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-md border border-[#B7D6C4] bg-[#F2F9F5] px-3.5 py-2.5 text-sm text-[#1E5C3A]">
                  Reset instructions sent to{" "}
                  <span className="font-medium">{resetEmail}</span> if an
                  account exists.
                </div>
                <button
                  type="button"
                  onClick={() => setShowReset(false)}
                  className="w-full rounded-md bg-[#141413] py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-[13px] font-medium text-[#141413] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    autoFocus
                    placeholder="name@men2corp.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full rounded-md border border-[#D6D3CB] bg-white px-3 py-2.5 text-sm text-[#141413] outline-none focus:border-[#141413] focus:ring-2 focus:ring-[#141413]/10"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReset(false)}
                    className="rounded-md border border-[#D6D3CB] px-3.5 py-2 text-sm font-medium text-[#575550] hover:bg-[#F6F5F1] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-[#141413] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#2B2B28] transition-colors cursor-pointer"
                  >
                    Send link
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
