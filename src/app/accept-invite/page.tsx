"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import { SECTION_PATHS } from "@/config/navigation";
import type { WorkspaceUser } from "@/types";
import {
  BrandLogoMark,
  PageLoadingScreen,
  Spinner,
} from "@/components/ui/LoadingState";

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [checking, setChecking] = useState(() => Boolean(token));
  const [inviteError, setInviteError] = useState<string | null>(() =>
    token ? null : "No invitation token was found in this link."
  );
  const [invitedUser, setInvitedUser] = useState<WorkspaceUser | null>(null);

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    let cancelled = false;
    fetch(`/api/auth/invite?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as {
          valid?: boolean;
          user?: WorkspaceUser;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !data.valid || !data.user) {
          setInviteError(
            data.error ?? "This invitation link is invalid or expired."
          );
          return;
        }
        setInvitedUser(data.user);
        setName(data.user.name);
      })
      .catch(() => {
        if (!cancelled) {
          setInviteError("Unable to verify invitation link right now.");
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (password.length < 8) {
      setSubmitError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          name: name.trim(),
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        user?: WorkspaceUser;
        error?: string;
      };
      if (!res.ok || !data.user) {
        setSubmitError(data.error ?? "Failed to activate account.");
        return;
      }

      const firstSection = data.user.allowedSections?.[0] ?? "inbox";
      const dest = SECTION_PATHS[firstSection] ?? "/";
      router.replace(dest);
      router.refresh();
    } catch {
      setSubmitError("Network error while activating account.");
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return <PageLoadingScreen label="Verifying invitation link..." />;
  }

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-[#050908] px-4 py-10 text-[#eef2f0]">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.09] bg-[#0e1514]/95 p-6 shadow-2xl sm:p-7">
        <div className="flex flex-col items-center text-center">
          <BrandLogoMark size={48} />
          <h1 className="mt-3 text-xl font-bold text-balance text-white">
            {inviteError ? "Invitation Unavailable" : "Activate Your Account"}
          </h1>
        </div>

        {inviteError || !invitedUser ? (
          <div className="mt-5 space-y-4 text-center">
            <div className="flex flex-col items-center rounded-xl border border-rose-400/35 bg-[#2a131a] p-4 text-xs text-rose-200">
              <AlertTriangle className="mb-2 size-6 text-rose-300" />
              <p className="text-pretty">{inviteError}</p>
            </div>
            <button
              type="button"
              onClick={() => router.replace("/login")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#161f1e] px-4 py-2 text-xs font-medium text-white hover:border-[#bcff01]/45"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleActivate} className="mt-5 space-y-4 text-xs">
            <div className="rounded-xl border border-white/[0.08] bg-[#0a100f] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#9bb0a7]">Invited Email</span>
                <span className="font-mono font-semibold text-white">
                  {invitedUser.email}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9bb0a7]">Assigned Role</span>
                <span className="inline-flex items-center gap-1 rounded-md border border-[#bcff01]/35 bg-[#18291d] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#c1ed38]">
                  <ShieldCheck className="size-3" aria-hidden="true" />
                  {invitedUser.role}
                </span>
              </div>
              <div>
                <span className="text-[#9bb0a7]">Allowed Campaigns</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {invitedUser.allowedCampaigns &&
                  invitedUser.allowedCampaigns.length > 0 ? (
                    invitedUser.allowedCampaigns.map((camp) => (
                      <span
                        key={camp}
                        className="inline-flex items-center gap-1 rounded-md border border-[#38bdf8]/30 bg-[#10202b] px-2 py-0.5 text-[10.5px] text-[#7dd3fc]"
                      >
                        <Megaphone className="size-2.5" aria-hidden="true" />
                        {camp}
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-[#c8d6d0]">
                      All workspace campaigns
                    </span>
                  )}
                </div>
              </div>
              {invitedUser.allowedSections &&
                invitedUser.allowedSections.length > 0 && (
                  <div>
                    <span className="text-[#9bb0a7]">Allowed Pages</span>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[#c8d6d0]">
                      {invitedUser.allowedSections.join(", ")}
                    </p>
                  </div>
                )}
            </div>

            <div>
              <label
                htmlFor="invite-name"
                className="mb-1.5 block font-medium text-[#c8d6d0]"
              >
                Full Name
              </label>
              <input
                id="invite-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2.5 text-xs text-white focus:border-[#bcff01]/55 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="invite-password"
                className="mb-1.5 block font-medium text-[#c8d6d0]"
              >
                Create Password (minimum 8 characters)
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7c8c86]"
                />
                <input
                  id="invite-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] py-2.5 pl-9 pr-10 text-xs text-white placeholder:text-[#6e7d77] focus:border-[#bcff01]/55 focus:outline-none"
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

            <div>
              <label
                htmlFor="invite-confirm"
                className="mb-1.5 block font-medium text-[#c8d6d0]"
              >
                Confirm Password
              </label>
              <input
                id="invite-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-white/[0.1] bg-[#090e0d] px-3 py-2.5 text-xs text-white placeholder:text-[#6e7d77] focus:border-[#bcff01]/55 focus:outline-none"
              />
            </div>

            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/40 bg-[#2a131a] px-3 py-2 text-[11.5px] text-rose-200"
              >
                {submitError}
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
                  <span>Activating Account...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  <span>Activate Account &amp; Sign In</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={<PageLoadingScreen label="Loading invitation..." />}>
      <AcceptInviteContent />
    </Suspense>
  );
}
