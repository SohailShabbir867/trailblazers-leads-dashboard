"use client";

import React, { useEffect, useRef } from "react";

interface WaveBackgroundProps {
  animationsEnabled?: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speedX: number;
  speedY: number;
  phase: number;
}

export function WaveBackground({
  animationsEnabled = true,
}: WaveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const shouldAnimate = animationsEnabled && !prefersReducedMotion;

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let time = 0;

    // Gentle, calm floating particles across the wave field
    const particles: Particle[] = Array.from({ length: 44 }, (_, i) => ({
      x: ((i * 197) % 1000) / 1000,
      y: ((i * 313 + 71) % 1000) / 1000,
      r: (i % 3) * 0.55 + 0.7,
      alpha: 0.14 + (i % 5) * 0.07,
      speedX: (i % 2 === 0 ? 1 : -1) * (0.000012 + (i % 4) * 0.000005),
      speedY: (i % 3 === 0 ? -1 : 1) * 0.000006,
      phase: i * 0.85,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const drawWaveRibbon = (
      t: number,
      baseYRatio: number,
      slope: number,
      amp1: number,
      freq1: number,
      speed1: number,
      amp2: number,
      freq2: number,
      speed2: number,
      strokeStyle: string | CanvasGradient,
      lineWidth: number,
      glowColor?: string,
      glowBlur = 0,
      fillGradient?: CanvasGradient
    ) => {
      const steps = 120;
      ctx.save();
      ctx.beginPath();

      for (let i = 0; i <= steps; i++) {
        const p = i / steps;
        const x = p * (width + 60) - 30;
        const wave1 = Math.sin(p * freq1 * Math.PI + t * speed1) * amp1;
        const wave2 = Math.cos(p * freq2 * Math.PI - t * speed2) * amp2;
        const y = height * baseYRatio + (p - 0.5) * slope + wave1 + wave2;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      if (fillGradient) {
        ctx.save();
        ctx.lineTo(width + 40, height + 40);
        ctx.lineTo(-40, height + 40);
        ctx.closePath();
        ctx.fillStyle = fillGradient;
        ctx.fill();
        ctx.restore();
      }

      if (glowColor && glowBlur > 0) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = glowBlur;
      }

      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    };

    const render = () => {
      if (width === 0 || height === 0) return;

      ctx.clearRect(0, 0, width, height);

      // 1. Subtle diagonal fine contour wave strands
      for (let i = 0; i < 9; i++) {
        const offset = i * 0.018;
        drawWaveRibbon(
          time,
          0.14 + offset,
          -height * 0.34,
          28 + i * 2,
          1.8,
          0.55 + i * 0.03,
          12,
          3.1,
          0.35,
          `rgba(77, 148, 114, ${0.07 - i * 0.004})`,
          1
        );
      }

      // 2. Soft upper-sweep translucent wave ribbon
      const upperGrad = ctx.createLinearGradient(0, 0, width, height * 0.6);
      upperGrad.addColorStop(0, "rgba(42, 76, 60, 0.04)");
      upperGrad.addColorStop(0.35, "rgba(77, 148, 114, 0.24)");
      upperGrad.addColorStop(0.7, "rgba(155, 217, 178, 0.16)");
      upperGrad.addColorStop(1, "rgba(42, 76, 60, 0.04)");

      const upperFill = ctx.createLinearGradient(
        0,
        height * 0.15,
        0,
        height * 0.7
      );
      upperFill.addColorStop(0, "rgba(42, 76, 60, 0.14)");
      upperFill.addColorStop(0.5, "rgba(17, 23, 23, 0.04)");
      upperFill.addColorStop(1, "rgba(5, 9, 8, 0)");

      drawWaveRibbon(
        time,
        0.34,
        -height * 0.18,
        58,
        2.1,
        0.72,
        22,
        3.4,
        0.48,
        upperGrad,
        1.4,
        "rgba(77, 148, 114, 0.35)",
        10,
        upperFill
      );

      // 3. Secondary dotted/mesh wave contour strands
      for (let i = 0; i < 8; i++) {
        const shift = (i - 3.5) * 0.019;
        drawWaveRibbon(
          time + i * 0.35,
          0.55 + shift,
          height * 0.14,
          50 + i * 4,
          2.2,
          0.62,
          18,
          3.8,
          0.42,
          `rgba(155, 217, 178, ${0.12 - Math.abs(i - 3.5) * 0.014})`,
          0.95
        );
      }

      // Subtle dot-matrix mesh following the sweeping wave contour
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col <= 72; col++) {
          const p = col / 72;
          const x = p * width;
          const waveY =
            height * (0.58 + row * 0.018) +
            (p - 0.5) * (height * 0.1) +
            Math.sin(p * 2.35 * Math.PI + time * 0.85) * 62 +
            Math.cos(p * 4.1 * Math.PI - time * 0.55) * 18;
          const edgeFade = Math.sin(p * Math.PI);
          const alpha = (0.24 - row * 0.035) * edgeFade;
          if (alpha > 0.02) {
            ctx.fillStyle =
              row === 0
                ? `rgba(188, 255, 1, ${alpha * 1.15})`
                : `rgba(155, 217, 178, ${alpha})`;
            ctx.fillRect(x, waveY, 1.3, 1.3);
          }
        }
      }

      // 4. Primary luminous sweeping wave crest
      const primaryGrad = ctx.createLinearGradient(
        0,
        height * 0.45,
        width,
        height * 0.65
      );
      primaryGrad.addColorStop(0, "rgba(77, 148, 114, 0.25)");
      primaryGrad.addColorStop(0.18, "#bcff01");
      primaryGrad.addColorStop(0.38, "rgba(155, 217, 178, 0.65)");
      primaryGrad.addColorStop(0.62, "rgba(77, 148, 114, 0.48)");
      primaryGrad.addColorStop(0.84, "#d6feb8");
      primaryGrad.addColorStop(0.92, "#bcff01");
      primaryGrad.addColorStop(1, "rgba(77, 148, 114, 0.25)");

      const primaryFill = ctx.createLinearGradient(0, height * 0.44, 0, height);
      primaryFill.addColorStop(0, "rgba(77, 148, 114, 0.22)");
      primaryFill.addColorStop(0.38, "rgba(42, 76, 60, 0.11)");
      primaryFill.addColorStop(1, "rgba(5, 9, 8, 0)");

      drawWaveRibbon(
        time,
        0.64,
        height * 0.08,
        66,
        2.35,
        0.85,
        20,
        4.1,
        0.55,
        "rgba(188, 255, 1, 0.28)",
        7,
        "rgba(188, 255, 1, 0.55)",
        28
      );

      drawWaveRibbon(
        time,
        0.64,
        height * 0.08,
        66,
        2.35,
        0.85,
        20,
        4.1,
        0.55,
        primaryGrad,
        2.1,
        "rgba(193, 237, 56, 0.78)",
        14,
        primaryFill
      );

      // 5. Lower counter-flowing wave ribbon
      const lowerGrad = ctx.createLinearGradient(
        0,
        height * 0.7,
        width,
        height * 0.85
      );
      lowerGrad.addColorStop(0, "rgba(42, 76, 60, 0.08)");
      lowerGrad.addColorStop(0.32, "rgba(155, 217, 178, 0.35)");
      lowerGrad.addColorStop(0.68, "rgba(188, 255, 1, 0.48)");
      lowerGrad.addColorStop(1, "rgba(77, 148, 114, 0.1)");

      drawWaveRibbon(
        time,
        0.74,
        -height * 0.12,
        52,
        1.9,
        -0.65,
        16,
        3.5,
        0.45,
        lowerGrad,
        1.25,
        "rgba(155, 217, 178, 0.3)",
        8
      );

      // 6. Subtle floating wave particles
      for (const pt of particles) {
        if (shouldAnimate) {
          pt.x += pt.speedX;
          pt.y += pt.speedY;
          if (pt.x < 0) pt.x = 1;
          if (pt.x > 1) pt.x = 0;
          if (pt.y < 0) pt.y = 1;
          if (pt.y > 1) pt.y = 0;
        }
        const twinkle = shouldAnimate
          ? 0.65 + 0.35 * Math.sin(time * 0.85 + pt.phase)
          : 0.8;
        const px = pt.x * width;
        const py = pt.y * height;

        ctx.beginPath();
        ctx.arc(px, py, pt.r, 0, Math.PI * 2);
        ctx.fillStyle =
          pt.r > 1.4
            ? `rgba(188, 255, 1, ${pt.alpha * twinkle})`
            : `rgba(155, 217, 178, ${pt.alpha * twinkle})`;
        ctx.fill();
      }

      if (shouldAnimate) {
        // Reduced wave speed for calm, refined ambient motion
        time += 0.0038;
        animationFrameId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      window.removeEventListener("resize", resize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [animationsEnabled]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 65% at 50% 45%, #0c1412 0%, #050908 68%, #040706 100%)",
        }}
      />

      <div
        className={`absolute -top-28 -left-20 h-[440px] w-[480px] rounded-full blur-[120px] ${
          animationsEnabled ? "animate-ambient" : ""
        }`}
        style={{
          background:
            "radial-gradient(circle, rgba(188, 255, 1, 0.14) 0%, rgba(77, 148, 114, 0.1) 45%, transparent 72%)",
        }}
      />
      <div
        className={`absolute -top-32 -right-24 h-[500px] w-[540px] rounded-full blur-[125px] ${
          animationsEnabled ? "animate-ambient" : ""
        }`}
        style={{
          background:
            "radial-gradient(circle, rgba(77, 148, 114, 0.18) 0%, rgba(42, 76, 60, 0.08) 48%, transparent 74%)",
        }}
      />
      <div
        className="absolute -bottom-36 left-[12%] h-[420px] w-[520px] rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(188, 255, 1, 0.12) 0%, rgba(42, 76, 60, 0.09) 48%, transparent 74%)",
        }}
      />
      <div
        className="absolute -bottom-36 -right-16 h-[440px] w-[500px] rounded-full blur-[125px]"
        style={{
          background:
            "radial-gradient(circle, rgba(155, 217, 178, 0.14) 0%, rgba(42, 76, 60, 0.08) 50%, transparent 75%)",
        }}
      />

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
