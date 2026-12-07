import { NextRequest, NextResponse } from "next/server";
import { currentUser, endSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== (process.env.APP_URL ?? request.nextUrl.origin)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const user = await currentUser();
  await endSession();
  if (user) await prisma.auditLog.create({ data: { userId: user.id, action: "LOGOUT", entity: "User", entityId: user.id } });
  return NextResponse.json({ ok: true });
}
