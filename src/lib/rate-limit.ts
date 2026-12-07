import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const WINDOW_MS = 60_000;

export async function checkRequestLimit(
  request: NextRequest,
  scope: string,
  limit: number,
) {
  const ip = request.headers.get("x-real-ip") ?? "unknown";
  const key = createHash("sha256").update(`${scope}:${ip}`).digest("hex");
  const now = new Date();
  const resetBefore = new Date(now.getTime() - WINDOW_MS);
  const [bucket] = await prisma.$queryRaw<{ count: number; windowStart: Date }[]>(
    Prisma.sql`
      INSERT INTO "RateLimitBucket" ("key", "count", "windowStart", "updatedAt")
      VALUES (${key}, 1, ${now}, ${now})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitBucket"."windowStart" <= ${resetBefore} THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "windowStart" = CASE
          WHEN "RateLimitBucket"."windowStart" <= ${resetBefore} THEN EXCLUDED."windowStart"
          ELSE "RateLimitBucket"."windowStart"
        END,
        "updatedAt" = EXCLUDED."updatedAt"
      RETURNING "count", "windowStart"
    `,
  );

  if (bucket.count <= limit) return null;

  const retryAfter = Math.max(
    1,
    Math.ceil((bucket.windowStart.getTime() + WINDOW_MS - now.getTime()) / 1000),
  );
  return NextResponse.json(
    { error: "Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" },
    },
  );
}
