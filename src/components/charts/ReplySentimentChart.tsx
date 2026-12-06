"use client";

import React, { useMemo, useState } from "react";
import {
  BASE_SENTIMENT_SERIES,
  SENTIMENT_SERIES_META,
} from "@/config/dashboard";
import { buildSmoothSvgPath } from "@/lib/svg-path";
import type { TimeframeKey } from "@/types";

interface ReplySentimentChartProps {
  campaignFactor?: number;
  campaignName: string;
  liveSentiment?: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

export function ReplySentimentChart({
  campaignName,
  liveSentiment,
}: ReplySentimentChartProps) {
  const [timeframe, setTimeframe] = useState<TimeframeKey>("7D");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState<{
    positive: boolean;
    neutral: boolean;
    negative: boolean;
  }>({
    positive: true,
    neutral: true,
    negative: true,
  });

  const data = useMemo(() => {
    const base = BASE_SENTIMENT_SERIES[timeframe];
    return base.map((pt, idx) => {
      const isLast = idx === base.length - 1;
      if (isLast && liveSentiment) {
        return {
          label: pt.label,
          positive: liveSentiment.positive,
          neutral: liveSentiment.neutral,
          negative: liveSentiment.negative,
        };
      }
      return {
        label: pt.label,
        positive: pt.positive,
        neutral: pt.neutral,
        negative: pt.negative,
      };
    });
  }, [timeframe, liveSentiment]);

  const totals = useMemo(() => {
    const positive = data.reduce((sum, d) => sum + d.positive, 0);
    const neutral = data.reduce((sum, d) => sum + d.neutral, 0);
    const negative = data.reduce((sum, d) => sum + d.negative, 0);
    const all = positive + neutral + negative;
    const positivePct = all > 0 ? ((positive / all) * 100).toFixed(1) : "0.0";
    return { positive, neutral, negative, all, positivePct };
  }, [data]);

  const toggleSeries = (key: "positive" | "neutral" | "negative") => {
    setVisibleSeries((prev) => {
      const activeCount = Object.values(prev).filter(Boolean).length;
      if (prev[key] && activeCount === 1) return prev;
      return { ...prev, [key]: !prev[key] };
    });
  };

  const width = 680;
  const height = 205;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = useMemo(() => {
    let max = 10;
    for (const d of data) {
      if (visibleSeries.positive) max = Math.max(max, d.positive);
      if (visibleSeries.neutral) max = Math.max(max, d.neutral);
      if (visibleSeries.negative) max = Math.max(max, d.negative);
    }
    return Math.ceil((max * 1.15) / 10) * 10;
  }, [data, visibleSeries]);

  const yTicks = [
    0,
    Math.round(maxVal * 0.33),
    Math.round(maxVal * 0.66),
    maxVal,
  ];

  const getCoords = (key: "positive" | "neutral" | "negative") =>
    data.map((d, i) => {
      const x =
        data.length === 1
          ? padLeft + plotW / 2
          : padLeft + (i / (data.length - 1)) * plotW;
      const y = padTop + plotH - (d[key] / maxVal) * plotH;
      return { x, y, value: d[key] };
    });

  const coordsMap = {
    positive: getCoords("positive"),
    neutral: getCoords("neutral"),
    negative: getCoords("negative"),
  };

  const activeHoverIdx =
    hoveredIdx !== null && hoveredIdx < data.length ? hoveredIdx : null;
  const hoveredPoint = activeHoverIdx !== null ? data[activeHoverIdx] : null;
  const hoveredX =
    activeHoverIdx !== null ? coordsMap.positive[activeHoverIdx].x : 0;

  return (
    <section className="flex flex-col justify-between rounded-xl border border-white/[0.06] bg-[#111717]/92 p-4 sm:p-5 lg:col-span-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-[#eef2f0]">
              Outreach performance
            </h2>
            <span className="rounded-full border border-[#bcff01]/25 bg-[#2a4c3c]/45 px-2 py-0.5 font-mono text-[10px] font-medium text-[#c1ed38]">
              {totals.positivePct}% positive
            </span>
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#7f8e88]">
            Positive, neutral and negative replies · {campaignName}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <span className="text-lg font-semibold text-[#eef2f0]">
              {totals.all.toLocaleString()}
            </span>{" "}
            <span className="text-xs text-[#8b9892]">replies</span>
          </div>

          <div
            role="group"
            aria-label="Chart timeframe"
            className="flex items-center rounded-lg border border-white/[0.08] bg-[#0b100f] p-0.5"
          >
            {(["7D", "14D", "30D"] as TimeframeKey[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => {
                  setTimeframe(tf);
                  setHoveredIdx(null);
                }}
                className={`rounded-md px-2.5 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                  timeframe === tf
                    ? "bg-[#2a4c3c] text-[#bcff01] shadow-xs"
                    : "text-[#7f8e88] hover:text-[#eef2f0]"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-4 w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[195px] w-full overflow-visible select-none"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="grad-positive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bcff01" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#bcff01" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="grad-neutral" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="grad-negative" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / maxVal) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(155, 217, 178, 0.08)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#6e7d77] font-mono text-[10px]"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {SENTIMENT_SERIES_META.map((series) => {
            if (!visibleSeries[series.key]) return null;
            const pts = coordsMap[series.key];
            const linePath = buildSmoothSvgPath(pts);
            const baselineY = padTop + plotH;
            const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${baselineY} L ${pts[0].x.toFixed(1)} ${baselineY} Z`;

            return (
              <g key={series.key}>
                <path d={areaPath} fill={`url(#${series.fillId})`} />
                <path
                  d={linePath}
                  fill="none"
                  stroke={series.color}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {activeHoverIdx !== null && (
            <g>
              <line
                x1={hoveredX}
                y1={padTop}
                x2={hoveredX}
                y2={padTop + plotH}
                stroke="rgba(188, 255, 1, 0.32)"
                strokeDasharray="3 3"
              />
              {SENTIMENT_SERIES_META.map((series) => {
                if (!visibleSeries[series.key]) return null;
                const pt = coordsMap[series.key][activeHoverIdx];
                return (
                  <g key={series.key}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={6}
                      fill={series.color}
                      fillOpacity={0.2}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={3.5}
                      fill={series.color}
                      stroke="#050908"
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}
            </g>
          )}

          {data.map((d, i) => {
            const x = coordsMap.positive[i].x;
            const isActive = activeHoverIdx === i;
            return (
              <text
                key={d.label}
                x={x}
                y={height - 6}
                textAnchor="middle"
                className={`font-mono text-[10px] transition-colors ${
                  isActive ? "fill-[#bcff01] font-semibold" : "fill-[#75847e]"
                }`}
              >
                {d.label}
              </text>
            );
          })}

          {data.map((d, i) => {
            const colW = plotW / data.length;
            const x = coordsMap.positive[i].x - colW / 2;
            return (
              <rect
                key={`hit-${d.label}`}
                x={Math.max(padLeft, x)}
                y={padTop}
                width={colW}
                height={plotH + padBottom}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(i)}
              />
            );
          })}
        </svg>

        {hoveredPoint && activeHoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-1 z-20 min-w-[164px] rounded-xl border border-[#9bd9b2]/20 bg-[#0b100f]/95 px-3 py-2 shadow-2xl backdrop-blur-md transition-all duration-100"
            style={{
              left:
                activeHoverIdx > data.length / 2
                  ? "16px"
                  : "calc(100% - 180px)",
            }}
          >
            <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-[#96a49e] uppercase">
              {hoveredPoint.label}
            </p>
            <div className="flex flex-col gap-1 text-xs">
              {SENTIMENT_SERIES_META.map((s) =>
                visibleSeries[s.key] ? (
                  <div
                    key={s.key}
                    className="flex items-center justify-between gap-4"
                  >
                    <span className="flex items-center gap-1.5 text-[#d6e2dc]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.label}
                    </span>
                    <span className="font-mono font-semibold text-white">
                      {hoveredPoint[s.key]}
                    </span>
                  </div>
                ) : null
              )}
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5 border-t border-white/[0.06] pt-3">
        {SENTIMENT_SERIES_META.map((s) => {
          const isVisible = visibleSeries[s.key];
          const count = totals[s.key];
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => toggleSeries(s.key)}
              aria-pressed={isVisible}
              className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-all ${
                isVisible
                  ? "border-white/[0.08] bg-[#161e1d]/90 hover:border-[#9bd9b2]/25"
                  : "border-transparent bg-white/[0.02] opacity-45 hover:opacity-75"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: s.color,
                    boxShadow: isVisible ? `0 0 8px ${s.color}88` : "none",
                  }}
                />
                <span className="truncate text-xs font-medium text-[#d6e2dc]">
                  {s.label}
                </span>
              </div>
              <div className="flex shrink-0 items-baseline gap-1.5">
                <span className="font-mono text-xs font-semibold text-white">
                  {count}
                </span>
                <span
                  className="hidden font-mono text-[10px] sm:inline"
                  style={{ color: s.color }}
                >
                  {s.delta}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
