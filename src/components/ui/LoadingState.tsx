"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export function BrandLogoMark({
  size = 36,
  animate = false,
}: {
  size?: number;
  animate?: boolean;
}) {
  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      {animate && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border border-[#bcff01]/40 motion-safe:animate-ping"
          style={{ animationDuration: "2.2s" }}
        />
      )}
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="relative rounded-xl shadow-[0_6px_22px_rgba(188,255,1,0.16)]"
      >
        <rect width="64" height="64" rx="16" fill="#07100D" />
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="14"
          stroke="#BCFF01"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        <path
          d="M18 40L29 22L36 33L46 18"
          stroke="#BCFF01"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38 18H46V26"
          stroke="#BCFF01"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="40" r="3.5" fill="#7DD3FC" />
        <path
          d="M18 48H46"
          stroke="#4D9472"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function Spinner({
  className = "size-4 text-current",
}: {
  className?: string;
}) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

export function PageLoadingScreen({
  label = "Loading workspace...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-dvh w-full flex-col items-center justify-center bg-[#050908] px-6 text-[#eef2f0]"
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/[0.08] bg-[#0d1413]/95 px-8 py-7 shadow-2xl">
        <BrandLogoMark size={52} animate />
        <div className="flex items-center gap-2">
          <Spinner className="size-4 text-[#bcff01]" />
          <span className="font-mono text-xs font-medium text-[#c8d6d0]">
            {label}
          </span>
        </div>
      </div>
    </div>
  );
}

export function SectionSkeleton({
  rows = 5,
  cards = 4,
}: {
  rows?: number;
  cards?: number;
}) {
  return (
    <div aria-busy="true" aria-label="Loading content" className="space-y-4">
      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
          cards === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4"
        }`}
      >
        {Array.from({ length: cards }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 rounded-2xl border border-white/[0.06] bg-[#101817]/90 p-4"
          >
            <div className="h-3 w-24 rounded bg-white/[0.07] motion-safe:animate-pulse" />
            <div className="mt-3 h-6 w-16 rounded bg-white/[0.1] motion-safe:animate-pulse" />
            <div className="mt-2 h-2.5 w-32 rounded bg-white/[0.05] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-[#101817]/90 p-4">
        <div className="mb-4 flex items-center justify-between">
          <div className="h-4 w-40 rounded bg-white/[0.08] motion-safe:animate-pulse" />
          <div className="h-7 w-28 rounded-lg bg-white/[0.07] motion-safe:animate-pulse" />
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.04] bg-[#0b1110] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <div className="size-8 rounded-full bg-white/[0.08] motion-safe:animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-36 rounded bg-white/[0.09] motion-safe:animate-pulse" />
                  <div className="h-2.5 w-48 rounded bg-white/[0.05] motion-safe:animate-pulse" />
                </div>
              </div>
              <div className="h-6 w-20 rounded-lg bg-white/[0.07] motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
