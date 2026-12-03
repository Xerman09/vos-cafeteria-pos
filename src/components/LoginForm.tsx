"use client";

import React, { useState } from "react";
import {
  Coffee,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UtensilsCrossed,
  Clock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type LoginStatus =
  | { type: "idle" }
  | { type: "error"; message: string }
  | { type: "success"; message: string };

export default function LoginForm() {
  const authDisabled = process.env.NEXT_PUBLIC_AUTH_DISABLED === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<LoginStatus>({ type: "idle" });
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus({ type: "idle" });

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setStatus({
        type: "error",
        message: "Please enter your email address or employee ID.",
      });
      return;
    }

    if (!password) {
      setStatus({
        type: "error",
        message: "Please enter your password to continue.",
      });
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
          message:
            data?.message || "Invalid credentials. Please check and try again.",
        });
        return;
      }

      setStatus({
        type: "success",
        message: data?.message || "Signed in successfully. Welcome back!",
      });
    } catch {
      setStatus({
        type: "error",
        message:
          "Unable to reach the authentication service. Please verify your connection.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetSent(true);
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-[#FAF7F2]">
      {/* Left Brand & Cafeteria Atmosphere Panel */}
      <aside className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between overflow-hidden bg-[#1C1410] p-12 xl:p-16 text-[#FAF7F2]">
        {/* Ambient radial lighting */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -left-24 h-[480px] w-[480px] rounded-full bg-[#C2591A]/25 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-40 right-0 h-[420px] w-[420px] rounded-full bg-[#D97706]/20 blur-[120px]"
        />
        {/* Subtle dot grid texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(#FAF7F2 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        {/* Top brand mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#D97706] to-[#B45309] text-white shadow-lg shadow-[#C2591A]/30">
              <Coffee className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-base font-semibold tracking-tight text-white">
                Cafeteria Portal
              </p>
              <p className="text-xs text-[#C7B8A8]">
                Men2 Dining &amp; Kitchen Operations
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#F3E8DC] backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Kitchen Open
          </span>
        </div>

        {/* Center editorial hero */}
        <div className="relative z-10 max-w-xl my-auto py-12">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D97706]/30 bg-[#D97706]/10 px-3.5 py-1.5 text-xs font-medium text-[#F6B76B] mb-6">
            <UtensilsCrossed className="h-3.5 w-3.5" />
            Daily Menu, Orders &amp; Cashless POS
          </div>

          <h1 className="font-serif text-4xl xl:text-5xl font-bold leading-[1.15] tracking-tight text-white">
            Fresh meals,{" "}
            <span className="text-[#F59E0B]">seamless</span> daily service.
          </h1>

          <p className="mt-5 text-base leading-relaxed text-[#C7B8A8] max-w-lg">
            Sign in to manage daily menus, process employee meal orders, track
            kitchen prep queues, and review cafeteria billing in one unified
            workspace.
          </p>

          {/* Service Windows Card */}
          <div className="mt-10 grid grid-cols-3 gap-3.5">
            {[
              {
                label: "Breakfast",
                time: "6:30 – 9:30 AM",
                status: "Served",
              },
              {
                label: "Lunch Rush",
                time: "11:30 – 2:00 PM",
                status: "Active Now",
                active: true,
              },
              {
                label: "Merienda",
                time: "3:00 – 5:30 PM",
                status: "Upcoming",
              },
            ].map((slot) => (
              <div
                key={slot.label}
                className={`rounded-2xl border p-4 backdrop-blur-md transition-colors ${
                  slot.active
                    ? "border-[#D97706]/50 bg-[#D97706]/15"
                    : "border-white/10 bg-white/[0.04]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">
                    {slot.label}
                  </span>
                  <Clock
                    className={`h-3.5 w-3.5 ${
                      slot.active ? "text-[#F59E0B]" : "text-[#9A8A7A]"
                    }`}
                  />
                </div>
                <p className="mt-2 text-xs text-[#C7B8A8]">{slot.time}</p>
                <p
                  className={`mt-2.5 text-[11px] font-medium ${
                    slot.active ? "text-[#F6B76B]" : "text-[#9A8A7A]"
                  }`}
                >
                  {slot.status}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-[#9A8A7A]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D97706]" />
            <span>Secured corporate cafeteria access</span>
          </div>
          <span>© 2026 Men2 Marketing Corp.</span>
        </div>
      </aside>

      {/* Right Sign-In Form Panel */}
      <main className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14 xl:px-16">
        <div className="mx-auto w-full max-w-[420px]">
          {/* Mobile Brand Header */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#D97706] to-[#B45309] text-white shadow-md">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-[#1C1410]">
                Cafeteria Portal
              </p>
              <p className="text-xs text-[#6B5B4D]">
                Men2 Dining &amp; Kitchen Operations
              </p>
            </div>
          </div>

          {/* Auth Card */}
          <div className="rounded-3xl border border-[#EAE2D6] bg-white p-7 sm:p-9 shadow-[0_20px_50px_-24px_rgba(28,20,16,0.14)]">
            <div className="mb-7">
              {authDisabled && (
                <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  UI-Only Dev Mode Enabled
                </div>
              )}
              <h2 className="text-2xl font-bold tracking-tight text-[#1C1410]">
                Welcome back
              </h2>
              <p className="mt-1.5 text-sm text-[#6B5B4D]">
                Sign in with your account to access the cafeteria portal.
              </p>
            </div>

            {/* Status Alerts */}
            {status.type === "error" && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-3 text-sm text-red-700"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{status.message}</span>
              </div>
            )}

            {status.type === "success" && (
              <div
                role="status"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-3 text-sm text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{status.message}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Email / Employee ID */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-[#2E2018] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A8A7A]" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@men2corp.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-[#DFD5C7] bg-[#FDFBF8] py-3 pl-10 pr-4 text-sm text-[#1C1410] placeholder:text-[#A89888] outline-none transition focus:border-[#C2591A] focus:bg-white focus:ring-4 focus:ring-[#C2591A]/10 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#2E2018]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetSent(false);
                      setShowForgotModal(true);
                    }}
                    className="text-xs font-semibold text-[#C2591A] hover:text-[#A64912] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#9A8A7A]" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="w-full rounded-xl border border-[#DFD5C7] bg-[#FDFBF8] py-3 pl-10 pr-11 text-sm text-[#1C1410] placeholder:text-[#A89888] outline-none transition focus:border-[#C2591A] focus:bg-white focus:ring-4 focus:ring-[#C2591A]/10 disabled:opacity-60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#8A7A6A] hover:bg-[#F3ECE2] hover:text-[#1C1410] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#D5C9B9] accent-[#C2591A] cursor-pointer"
                  />
                  <span className="text-sm text-[#57493D]">
                    Keep me signed in
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-[#C2591A] px-4 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#C2591A]/20 transition hover:bg-[#A64912] focus:outline-none focus:ring-4 focus:ring-[#C2591A]/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign in to Cafeteria</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>

            {/* Support Footer */}
            <div className="mt-7 border-t border-[#F0E9DF] pt-5 text-center">
              <p className="text-xs text-[#7D6E60]">
                Need an account or having trouble signing in?{" "}
                <span className="font-semibold text-[#2E2018]">
                  Contact Cafeteria Admin
                </span>
              </p>
            </div>
          </div>

          {/* Mobile copyright */}
          <p className="mt-6 text-center text-xs text-[#9A8A7A] lg:hidden">
            © 2026 Men2 Marketing Corporation
          </p>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1410]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EAE2D6] bg-white p-6 sm:p-7 shadow-2xl">
            <h3
              id="reset-modal-title"
              className="text-lg font-bold text-[#1C1410]"
            >
              Reset your password
            </h3>
            <p className="mt-1 text-sm text-[#6B5B4D]">
              Enter your work email and we&apos;ll send password recovery
              instructions.
            </p>

            {resetSent ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    If an account exists for <strong>{resetEmail}</strong>, a
                    reset link has been queued.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="w-full rounded-xl bg-[#1C1410] py-2.5 text-sm font-semibold text-white hover:bg-[#2E2018] transition cursor-pointer"
                >
                  Back to sign in
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-sm font-medium text-[#2E2018] mb-1.5"
                  >
                    Work email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="name@men2corp.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD5C7] bg-[#FDFBF8] px-3.5 py-2.5 text-sm text-[#1C1410] outline-none focus:border-[#C2591A] focus:bg-white focus:ring-4 focus:ring-[#C2591A]/10"
                  />
                </div>
                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="rounded-xl border border-[#DFD5C7] px-4 py-2.5 text-sm font-medium text-[#57493D] hover:bg-[#FAF7F2] transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#C2591A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A64912] transition cursor-pointer"
                  >
                    Send reset link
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
