"use client";

import React from "react";
import { Lock } from "lucide-react";
import { WaveBackground } from "@/components/effects/WaveBackground";

interface SignedOutPageProps {
  animationsEnabled: boolean;
  onSignIn: () => void;
}

export function SignedOutPage({
  animationsEnabled,
  onSignIn,
}: SignedOutPageProps) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#050908] px-6 text-[#eef2f0]">
      <WaveBackground animationsEnabled={animationsEnabled} />
      <div className="relative z-10 flex w-full max-w-md flex-col items-center rounded-2xl border border-[#9bd9b2]/15 bg-[#111717]/90 p-8 text-center shadow-[0_28px_80px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#bcff01]/45 bg-[#2a4c3c]/50 text-[#bcff01]">
          <Lock className="h-5 w-5" />
        </div>
        <p className="font-mono text-[11px] tracking-[0.2em] text-[#bcff01] uppercase">
          Session Ended
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
          Signed out of Lead Desk
        </h1>
        <p className="mt-2 text-sm text-[#96a49e]">
          Your workspace is locked. Sign back in to continue managing leads,
          inboxes, and campaigns.
        </p>
        <button
          type="button"
          onClick={onSignIn}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d6feb8] px-5 py-2.5 text-sm font-semibold text-[#050908] shadow-[0_0_24px_rgba(188,255,1,0.3)] transition-all hover:bg-[#bcff01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bcff01]"
        >
          Sign in as Sohail Shabbir
        </button>
      </div>
    </div>
  );
}
