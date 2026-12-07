import { NextRequest, NextResponse } from "next/server";
import { currentUser, endSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

export async function POST(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const user = await currentUser();
  await endSession();
  if (user) await prisma.auditLog.create({ data: { userId: user.id, action: "LOGOUT", entity: "User", entityId: user.id } });
  return NextResponse.json({ ok: true });
}
