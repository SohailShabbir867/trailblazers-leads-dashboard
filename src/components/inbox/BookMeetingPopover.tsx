"use client";

import React, { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Calendar,
  Check,
} from "lucide-react";
import type { InboxMeeting } from "@/types";

interface BookMeetingPopoverProps {
  company: string;
  onCancel: () => void;
  onConfirm: (meeting: Omit<InboxMeeting, "id">) => void;
}

const SERVICE_OPTIONS: InboxMeeting["serviceType"][] = [
  "Website development",
  "App",
  "Automation",
  "Other",
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function BookMeetingPopover({
  company,
  onCancel,
  onConfirm,
}: BookMeetingPopoverProps) {
  const [year, setYear] = useState(2026);
  const [month, setMonth] = useState(11); // December (0-indexed)
  const [selectedDay, setSelectedDay] = useState(3);

  // Manual time entry with AM / PM
  const [hourInput, setHourInput] = useState("11");
  const [minuteInput, setMinuteInput] = useState("30");
  const [meridiem, setMeridiem] = useState<"AM" | "PM">("AM");

  // Custom dark service selector (avoids native OS select overlap issue)
  const [serviceType, setServiceType] =
    useState<InboxMeeting["serviceType"]>("Website development");
  const [serviceOpen, setServiceOpen] = useState(false);

  const [title, setTitle] = useState(`${company} Discovery Call`);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: (number | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(d);
    }
    return cells;
  }, [year, month]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const handleHourChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 2);
    if (!digits) {
      setHourInput("");
      return;
    }
    const num = Math.min(12, Math.max(1, Number(digits)));
    setHourInput(digits.length === 2 ? String(num).padStart(2, "0") : digits);
  };

  const handleMinuteChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 2);
    if (!digits) {
      setMinuteInput("");
      return;
    }
    const num = Math.min(59, Number(digits));
    setMinuteInput(digits.length === 2 ? String(num).padStart(2, "0") : digits);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hhNum = Math.min(12, Math.max(1, Number(hourInput || "10")));
    const mmNum = Math.min(59, Math.max(0, Number(minuteInput || "00")));
    const hh = String(hhNum).padStart(2, "0");
    const mm = String(mmNum).padStart(2, "0");
    const hour24 =
      meridiem === "PM" ? (hhNum % 12) + 12 : hhNum % 12;
    const monthStr = String(month + 1).padStart(2, "0");
    const dayStr = String(selectedDay).padStart(2, "0");
    const scheduledAt = `${year}-${monthStr}-${dayStr}T${String(hour24).padStart(
      2,
      "0"
    )}:${mm}:00`;
    const shortMonth = MONTHS[month].slice(0, 3);
    onConfirm({
      title: title.trim() || `${company} Discovery Call`,
      when: `${shortMonth} ${selectedDay}, ${hh}:${mm} ${meridiem}`,
      serviceType,
      joinUrl: "https://cal.com/devsohail/discovery",
      scheduledAt,
      bookedAt: new Date().toISOString(),
      status: "upcoming",
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="absolute right-0 top-full z-40 mt-2 w-[312px] rounded-2xl border border-[#9bd9b2]/20 bg-[#111717]/98 p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#eef2f0]">
          <Calendar className="h-3.5 w-3.5 text-[#bcff01]" />
          Book Meeting
        </span>
        <span className="font-mono text-[10px] text-[#7c8c86]">Cal.com</span>
      </div>

      {/* Title Input */}
      <input
        id="meeting-title"
        name="meetingTitle"
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Meeting title"
        className="mb-2.5 w-full rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5 text-xs text-[#eef2f0] focus:border-[#bcff01]/50 focus:outline-none"
      />

      {/* Interactive Month Calendar */}
      <div className="rounded-xl border border-white/[0.07] bg-[#0b100f] p-2.5">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="text-xs font-semibold text-[#eef2f0]">
            {MONTHS[month]} {year}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="flex h-6 w-6 items-center justify-center rounded-md text-[#8b9892] hover:bg-white/[0.06] hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((wd) => (
            <span
              key={wd}
              className="py-0.5 font-mono text-[10px] text-[#6d7c76]"
            >
              {wd}
            </span>
          ))}
          {calendarCells.map((day, idx) =>
            day === null ? (
              <span key={`empty-${idx}`} />
            ) : (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`flex h-7 w-full items-center justify-center rounded-lg font-mono text-[11px] transition-colors ${
                  selectedDay === day
                    ? "bg-[#d6feb8] font-bold text-[#050908] shadow-[0_0_12px_rgba(188,255,1,0.3)]"
                    : "text-[#cdd7d3] hover:bg-[#1a2221] hover:text-white"
                }`}
              >
                {day}
              </button>
            )
          )}
        </div>
      </div>

      {/* Manual Time Entry + AM / PM Toggle */}
      <div className="mt-2.5">
        <label
          htmlFor="meeting-hour"
          className="mb-1.5 flex items-center gap-1 font-mono text-[10px] text-[#8b9892] uppercase"
        >
          <Clock className="h-3 w-3 text-[#9bd9b2]" />
          Enter time
        </label>
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5">
            <input
              id="meeting-hour"
              name="meetingHour"
              type="text"
              inputMode="numeric"
              value={hourInput}
              onChange={(e) => handleHourChange(e.target.value)}
              onBlur={() =>
                setHourInput((prev) => (prev || "10").padStart(2, "0"))
              }
              aria-label="Hour"
              placeholder="11"
              className="w-8 bg-transparent text-center font-mono text-xs font-semibold text-[#eef2f0] focus:outline-none"
            />
            <span className="font-mono text-xs text-[#6d7c76]">:</span>
            <input
              id="meeting-minute"
              name="meetingMinute"
              type="text"
              inputMode="numeric"
              value={minuteInput}
              onChange={(e) => handleMinuteChange(e.target.value)}
              onBlur={() =>
                setMinuteInput((prev) => (prev || "00").padStart(2, "0"))
              }
              aria-label="Minute"
              placeholder="30"
              className="w-8 bg-transparent text-center font-mono text-xs font-semibold text-[#eef2f0] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="AM or PM"
            className="flex shrink-0 rounded-lg border border-white/[0.08] bg-[#0b100f] p-0.5"
          >
            {(["AM", "PM"] as const).map((period) => (
              <button
                key={period}
                type="button"
                onClick={() => setMeridiem(period)}
                className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  meridiem === period
                    ? "bg-[#2a4c3c] text-[#bcff01]"
                    : "text-[#7f8e88] hover:text-white"
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Dark Service Type Dropdown (fixes native blue select issue) */}
      <div className="relative mt-2.5">
        <button
          type="button"
          onClick={() => setServiceOpen((prev) => !prev)}
          aria-expanded={serviceOpen}
          className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#0b100f] px-2.5 py-1.5 text-left text-xs text-[#eef2f0] transition-colors hover:border-[#9bd9b2]/30"
        >
          <span className="truncate">{serviceType}</span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-[#8b9892] transition-transform ${
              serviceOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {serviceOpen && (
          <div className="absolute right-0 bottom-full left-0 z-50 mb-1.5 rounded-xl border border-[#9bd9b2]/20 bg-[#0d1312] p-1 shadow-2xl">
            {SERVICE_OPTIONS.map((option) => {
              const selected = serviceType === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setServiceType(option);
                    setServiceOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                    selected
                      ? "bg-[#2a4c3c]/70 font-medium text-[#bcff01]"
                      : "text-[#cdd7d3] hover:bg-[#17201e] hover:text-white"
                  }`}
                >
                  <span>{option}</span>
                  {selected && <Check className="h-3 w-3" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-2.5 py-1.5 text-[11px] text-[#8b9892] hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-lg bg-[#d6feb8] px-3.5 py-1.5 text-[11px] font-semibold text-[#050908] shadow-[0_0_14px_rgba(188,255,1,0.22)] hover:bg-[#bcff01]"
        >
          Schedule Meeting
        </button>
      </div>
    </form>
  );
}
