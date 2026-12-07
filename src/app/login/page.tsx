"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import {
  BrandLogoMark,
  PageLoadingScreen,
  Spinner,
} from "@/components/ui/LoadingState";

export default function LoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [bootstrapName, setBootstrapName] = useState("Admin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            needsBootstrap?: boolean;
            bootstrapEmail?: string | null;
            bootstrapName?: string | null;
          } | null
        ) => {
          if (cancelled || !data) return;
          if (data.authenticated) {
            router.replace("/");
            return;
          }
          if (data.needsBootstrap) {
            setNeedsBootstrap(true);
            if (data.bootstrapEmail) setEmail(data.bootstrapEmail);
            if (data.bootstrapName) setBootstrapName(data.bootstrapName);
          }
        }
      )
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (needsBootstrap && password.length < 8) {
      setError("Admin password must be at least 8 characters long.");
      return;
    }
    if (needsBootstrap && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
          setupAdminPassword: needsBootstrap,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return <PageLoadingScreen label="Checking session..." />;
  }

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#050908] px-4 py-10 text-[#eef2f0]">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#0e1514]/95 p-6 shadow-2xl sm:p-7">
        <div className="flex flex-col items-center text-center">
          <BrandLogoMark size={48} />
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#bcff01]/35 bg-[#18291d] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#c1ed38]">
            <ShieldCheck className="size-3" aria-hidden="true" />
            <span>
              {needsBootstrap
                ? "First-Time Admin Security Setup"
                : "Lead Desk CRM Access"}
            </span>
          </span>
          <h1 className="mt-3 text-xl font-bold text-balance text-white">
            {needsBootstrap
              ? `Secure ${bootstrapName}'s Admin Account`
              : "Sign in to Lead Desk"}
          </h1>
          <p className="mt-1 text-xs text-pretty text-[#a7b8b1]">
            {needsBootstrap
              ? "Set an Admin password before team invites or public traffic access this workspace."
              : "Use your invited work email and password to open your assigned campaigns."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3.5 text-xs">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block font-medium text-[#c8d6d0]"
            >
              Work Email
            </label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7c8c86]"
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@devsohail.tech"
                className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-[#6e7d77] focus:border-[#bcff01]/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/40"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block font-medium text-[#c8d6d0]"
            >
              {needsBootstrap ? "Create Admin Password (min 8 chars)" : "Password"}
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7c8c86]"
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  needsBootstrap ? "new-password" : "current-password"
                }
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  needsBootstrap ? "At least 8 characters" : "Enter password"
                }
                className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] py-2.5 pl-9 pr-10 text-xs text-white placeholder:text-[#6e7d77] focus:border-[#bcff01]/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-[#8b9892] hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="size-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="size-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {needsBootstrap && (
            <div>
              <label
                htmlFor="login-confirm"
                className="mb-1.5 block font-medium text-[#c8d6d0]"
              >
                Confirm Admin Password
              </label>
              <input
                id="login-confirm"
                name="confirmPassword"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2.5 text-xs text-white placeholder:text-[#6e7d77] focus:border-[#bcff01]/55 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]/40"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/40 bg-[#2a131a] px-3 py-2 text-[11.5px] text-rose-200"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#d6feb8] px-4 py-2.5 text-xs font-semibold text-[#050908] transition-colors hover:bg-[#bcff01] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Spinner className="size-4" />
                <span>
                  {needsBootstrap ? "Activating Admin..." : "Signing in..."}
                </span>
              </>
            ) : (
              <>
                <span>
                  {needsBootstrap
                    ? "Create Admin Password & Enter"
                    : "Sign In"}
                </span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
