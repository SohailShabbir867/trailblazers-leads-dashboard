"use client";

import React from "react";

interface CircuitBackgroundProps {
  animationsEnabled?: boolean;
}

export function CircuitBackground({
  animationsEnabled = true,
}: CircuitBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Base obsidian radial depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 45%, #0a120d 0%, #060907 65%, #040605 100%)",
        }}
      />

      {/* Ambient corner glows matching the reference lighting */}
      <div
        className={`absolute -top-32 -right-24 h-[520px] w-[560px] rounded-full blur-[110px] ${
          animationsEnabled ? "animate-ambient" : ""
        }`}
        style={{
          background:
            "radial-gradient(circle, rgba(70, 236, 86, 0.22) 0%, rgba(34, 197, 94, 0.08) 45%, transparent 72%)",
        }}
      />
      <div
        className="absolute -bottom-36 -left-24 h-[460px] w-[520px] rounded-full blur-[115px]"
        style={{
          background:
            "radial-gradient(circle, rgba(70, 236, 86, 0.2) 0%, rgba(22, 163, 74, 0.07) 45%, transparent 75%)",
        }}
      />
      <div
        className="absolute -bottom-40 -right-20 h-[440px] w-[500px] rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(70, 236, 86, 0.24) 0%, rgba(22, 163, 74, 0.08) 45%, transparent 72%)",
        }}
      />

      {/* Subtle diagonal light beam top-right */}
      <div
        className="absolute -top-20 right-[8%] h-[420px] w-[260px] rotate-[34deg] opacity-30 blur-3xl"
        style={{
          background:
            "linear-gradient(180deg, rgba(70,236,86,0.22) 0%, rgba(70,236,86,0.03) 65%, transparent 100%)",
        }}
      />

      {/* Top-left dot matrix */}
      <div
        className="absolute top-12 left-7 h-32 w-44 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.48) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          maskImage:
            "radial-gradient(ellipse at top left, black 25%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at top left, black 25%, transparent 75%)",
        }}
      />

      {/* Bottom-right dot matrix */}
      <div
        className="absolute right-8 bottom-8 h-36 w-52 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255, 255, 255, 0.45) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
          maskImage:
            "radial-gradient(ellipse at bottom right, black 25%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse at bottom right, black 25%, transparent 75%)",
        }}
      />

      {/* Middle-left & middle-right glowing horizontal energy bars */}
      <div
        className={`absolute top-1/2 left-[3.5%] h-[2px] w-28 -translate-y-1/2 rounded-full ${
          animationsEnabled ? "animate-edge-beam" : ""
        }`}
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, #46ec56 48%, #9ef8a7 60%, transparent 100%)",
          boxShadow: "0 0 18px 3px rgba(70, 236, 86, 0.65)",
        }}
      />
      <div
        className={`absolute top-1/2 right-[3.5%] h-[2px] w-28 -translate-y-1/2 rounded-full ${
          animationsEnabled ? "animate-edge-beam" : ""
        }`}
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, #9ef8a7 40%, #46ec56 52%, transparent 100%)",
          boxShadow: "0 0 18px 3px rgba(70, 236, 86, 0.65)",
        }}
      />

      {/* PCB / Circuit Trace SVG Layer */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="neon-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="trace-base" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(70, 236, 86, 0.28)" />
            <stop offset="16%" stopColor="rgba(255, 255, 255, 0.08)" />
            <stop offset="50%" stopColor="rgba(255, 255, 255, 0.05)" />
            <stop offset="84%" stopColor="rgba(255, 255, 255, 0.08)" />
            <stop offset="100%" stopColor="rgba(70, 236, 86, 0.28)" />
          </linearGradient>

          <linearGradient id="pulse-green" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(70, 236, 86, 0)" />
            <stop offset="45%" stopColor="#46ec56" />
            <stop offset="70%" stopColor="#a7f3d0" />
            <stop offset="100%" stopColor="rgba(70, 236, 86, 0)" />
          </linearGradient>
        </defs>

        {/* Static hairline circuit paths */}
        <g stroke="url(#trace-base)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          {/* Upper trace */}
          <path d="M -20 205 L 250 205 L 305 260 L 1135 260 L 1190 205 L 1460 205" />
          {/* Center-mid trace */}
          <path d="M -20 450 L 220 450 L 275 505 L 1165 505 L 1220 450 L 1460 450" />
          {/* Lower-mid trace */}
          <path d="M -20 615 L 245 615 L 305 555 L 1135 555 L 1195 615 L 1460 615" />
          {/* Bottom trace */}
          <path d="M -20 770 L 290 770 L 348 712 L 1092 712 L 1150 770 L 1460 770" />
        </g>

        {/* Animated glowing signal beams flowing along the circuit paths */}
        {animationsEnabled && (
          <g
            stroke="url(#pulse-green)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#neon-glow)"
          >
            <path
              className="animate-trace-slow"
              d="M -20 205 L 250 205 L 305 260 L 1135 260 L 1190 205 L 1460 205"
            />
            <path
              className="animate-trace-reverse"
              d="M -20 450 L 220 450 L 275 505 L 1165 505 L 1220 450 L 1460 450"
            />
            <path
              className="animate-trace-medium"
              d="M -20 615 L 245 615 L 305 555 L 1135 555 L 1195 615 L 1460 615"
            />
            <path
              className="animate-trace-lower"
              d="M -20 770 L 290 770 L 348 712 L 1092 712 L 1150 770 L 1460 770"
            />
          </g>
        )}

        {/* Subtle corner accent strokes at trace bends */}
        <g stroke="#46ec56" strokeWidth="1.5" strokeOpacity="0.4" strokeLinecap="round">
          <path d="M 165 205 L 250 205 L 272 227" />
          <path d="M 1168 227 L 1190 205 L 1275 205" />
          <path d="M 190 615 L 245 615 L 275 585" />
          <path d="M 1165 585 L 1195 615 L 1250 615" />
          <path d="M 210 770 L 290 770 L 320 740" />
          <path d="M 1120 740 L 1150 770 L 1230 770" />
        </g>
      </svg>
    </div>
  );
}
