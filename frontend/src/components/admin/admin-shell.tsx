"use client";

import { useState, type ReactNode } from "react";

import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminTopbar } from "@/components/admin/admin-topbar";

type AdminShellProps = {
  title: string;
  subtitle?: string;
  /** Lock to viewport height; children manage their own scroll (e.g. student profile). */
  contentFill?: boolean;
  children: ReactNode;
};

export function AdminShell({
  title,
  subtitle,
  contentFill = false,
  children,
}: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      className={
        contentFill
          ? "flex h-screen max-h-[100dvh] overflow-hidden bg-[#F8FAFC]"
          : "flex min-h-screen bg-[#F8FAFC]"
      }
    >
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        fillViewport={contentFill}
      />
      <div
        className={
          contentFill
            ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
            : "flex min-h-screen min-w-0 flex-1 flex-col"
        }
      >
        <AdminTopbar
          title={title}
          subtitle={subtitle}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main
          className={
            contentFill
              ? "flex min-h-0 flex-1 flex-col overflow-hidden p-4 sm:p-6 lg:p-8"
              : "flex-1 p-4 sm:p-6 lg:p-8"
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}