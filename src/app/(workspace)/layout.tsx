import React, { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="h-screen w-full bg-[#050908]" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
