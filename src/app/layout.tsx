import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Lead Desk — Leads CRM & Outreach Workspace",
    template: "%s · Lead Desk",
  },
  description:
    "Private CRM workspace for lead discovery, campaign-isolated Mailflare inboxes, team permissions, and booked meetings.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#050908] text-[#eef2f0] selection:bg-[#bcff01]/25 selection:text-[#d6feb8]">
        {children}
      </body>
    </html>
  );
}
