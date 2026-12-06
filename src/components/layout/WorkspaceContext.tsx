"use client";

import React, { createContext, useContext } from "react";
import type { NavSectionId, UserAvailability, WorkspaceUser } from "@/types";

interface WorkspaceContextValue {
  greeting: string;
  userStatus: UserAvailability;
  inboxUnreadCount: number;
  setInboxUnreadCount: (count: number) => void;
  navigateTo: (section: NavSectionId) => void;
  activeUser: WorkspaceUser;
  workspaceUsers: WorkspaceUser[];
  switchActiveUser: (userId: string) => Promise<void>;
  refreshWorkspaceUsers: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  value,
  children,
}: {
  value: WorkspaceContextValue;
  children: React.ReactNode;
}) {
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider");
  }
  return ctx;
}
