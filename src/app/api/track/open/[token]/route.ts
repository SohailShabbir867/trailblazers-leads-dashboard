import { connection, NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/store";
import {
  classifyOpenHit,
  TRANSPARENT_GIF_1X1,
} from "@/lib/server/tracking";

const NO_CACHE_HEADERS = {
  "Content-Type": "image/gif",
  "Content-Length": String(TRANSPARENT_GIF_1X1.length),
  "Cache-Control":
    "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  await connection();

  try {
    const { token } = await params;
    const cleanToken = decodeURIComponent(token || "")
      .replace(/\.(gif|png)$/i, "")
      .trim();

    if (/^trk_[a-f0-9]{12,32}$/i.test(cleanToken)) {
      const userAgent = request.headers.get("user-agent") ?? "";
      const hasSessionCookie = Boolean(
        request.cookies.get(SESSION_COOKIE_NAME)?.value
      );

      await mutateDb((db) => {
        for (const thread of db.threads) {
          const msg = thread.messages.find((m) => m.trackingId === cleanToken);
          if (!msg) continue;

          const verdict = classifyOpenHit({
            userAgent,
            sentAtIso: msg.sentAtIso,
            hasSessionCookie,
          });

          if (!verdict.shouldCount) {
            return;
          }

          const nowIso = new Date().toISOString();
          msg.openCount = (msg.openCount ?? 0) + 1;
          if (!msg.firstOpenedAt) {
            msg.firstOpenedAt = nowIso;
            msg.openedViaProxy = verdict.viaProxy;
          } else if (!verdict.viaProxy) {
            // Upgrade from proxy-only to confirmed human open when a direct/Gmail open arrives
            msg.openedViaProxy = false;
          }
          msg.lastOpenedAt = nowIso;
          return;
        }
      });
    }
  } catch {
    // Always return the transparent 1x1 GIF so the recipient's email client never breaks
  }

  return new NextResponse(TRANSPARENT_GIF_1X1, {
    status: 200,
    headers: NO_CACHE_HEADERS,
  });
}
