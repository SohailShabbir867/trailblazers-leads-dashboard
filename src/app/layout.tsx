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
  title: "Lead Desk — Lead Generation System",
  description:
    "Private internal workspace for lead discovery, outreach mailboxes, AI-assisted replies, and booked meetings.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#060907] text-[#f3f7f4] selection:bg-[#46ec56]/25 selection:text-[#86efac]">
        {children}
      </body>
    </html>
  );
}
