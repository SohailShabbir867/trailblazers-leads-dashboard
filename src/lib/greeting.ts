"use client";

import { useSyncExternalStore } from "react";

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const emptySubscribe = () => () => {};
const getClientGreeting = () => getGreetingForHour(new Date().getHours());
const getServerGreeting = () => "Good afternoon";

export function useTimeGreeting(): string {
  return useSyncExternalStore(
    emptySubscribe,
    getClientGreeting,
    getServerGreeting
  );
}
