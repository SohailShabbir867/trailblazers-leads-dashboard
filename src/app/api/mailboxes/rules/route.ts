import { NextRequest, NextResponse } from "next/server";
import { mutateDb, readDb, resolveActiveUser } from "@/lib/server/store";

export async function PUT(request: NextRequest) {
  try {
    const snapshot = await readDb();
    if (resolveActiveUser(snapshot).role !== "Admin") {
      return NextResponse.json(
        { error: "Only Admins can configure domain campaign routing" },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      domain?: string;
      campaigns?: string[];
      addCampaignType?: string;
    };

    const domain = body.domain?.trim().toLowerCase();
    const newType = body.addCampaignType?.trim();

    if (!domain && !newType) {
      return NextResponse.json(
        { error: "domain or addCampaignType is required" },
        { status: 400 }
      );
    }

    const updated = await mutateDb((db) => {
      if (newType && !db.customCampaignTypes.includes(newType)) {
        db.customCampaignTypes.push(newType);
      }
      if (domain && Array.isArray(body.campaigns)) {
        db.domainCampaignRules[domain] = Array.from(
          new Set(body.campaigns.map((c) => c.trim()).filter(Boolean))
        );
      }
      return {
        domainCampaignRules: db.domainCampaignRules,
        customCampaignTypes: db.customCampaignTypes,
      };
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}
