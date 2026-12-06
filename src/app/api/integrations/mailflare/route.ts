import { NextRequest, NextResponse } from "next/server";
import {
  resolveMailflareConfig,
  toPublicMailflareConfig,
} from "@/lib/server/mailflare";
import { mutateDb, readDb, resolveActiveUser } from "@/lib/server/store";

export async function GET(request: NextRequest) {
  const db = await readDb();
  const config = resolveMailflareConfig(db.mailflareIntegration);
  return NextResponse.json(
    toPublicMailflareConfig(config, request.nextUrl.origin)
  );
}

export async function PUT(request: NextRequest) {
  try {
    const snapshot = await readDb();
    if (resolveActiveUser(snapshot).role !== "Admin") {
      return NextResponse.json(
        { error: "Only Admins can update Mailflare credentials" },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      baseUrl?: string;
      mcpUrl?: string;
      adminApiKey?: string;
      personalApiKey?: string;
      webhookSecret?: string;
    };

    const integration = await mutateDb((db) => {
      if (body.baseUrl?.trim()) {
        db.mailflareIntegration.baseUrl = body.baseUrl.trim();
      }
      if (body.mcpUrl?.trim()) {
        db.mailflareIntegration.mcpUrl = body.mcpUrl.trim();
      }
      if (typeof body.adminApiKey === "string" && body.adminApiKey.trim()) {
        db.mailflareIntegration.adminApiKey = body.adminApiKey.trim();
      }
      if (
        typeof body.personalApiKey === "string" &&
        body.personalApiKey.trim()
      ) {
        db.mailflareIntegration.personalApiKey = body.personalApiKey.trim();
      }
      if (
        typeof body.webhookSecret === "string" &&
        body.webhookSecret.trim()
      ) {
        db.mailflareIntegration.webhookSecret = body.webhookSecret.trim();
      }
      return resolveMailflareConfig(db.mailflareIntegration);
    });

    return NextResponse.json(
      toPublicMailflareConfig(integration, request.nextUrl.origin)
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
