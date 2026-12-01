import { NextResponse } from "next/server";
import { readDb } from "@/lib/server/store";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    status: "operational",
    updatedAt: db.updatedAt,
    nodes: [
      { name: "Oracle VPS & Docker", status: "Online" },
      { name: "PostgreSQL (RLS)", status: "Healthy" },
      { name: "Cloudflare Tunnel & Worker", status: "Active" },
      { name: "n8n Automation Workers", status: "Running" },
    ],
  });
}
