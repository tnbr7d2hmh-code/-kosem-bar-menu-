import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const schema = z.object({ tableToken: z.string().min(1).max(100) });
export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Masa kodu geçersiz." }, { status: 400 });
  const code = await prisma.qRCode.findUnique({ where: { token: parsed.data.tableToken }, include: { table: true } });
  if (!code?.table || !code.table.active) return NextResponse.json({ error: "Bu QR kod bir masaya bağlı değil." }, { status: 404 });
  const recent = await prisma.staffCall.findFirst({ where: { tableId: code.table.id, status: { not: "COMPLETED" }, createdAt: { gt: new Date(Date.now() - 3 * 60 * 1000) } } });
  if (recent) return NextResponse.json({ ok: true, alreadyPending: true });
  const call = await prisma.staffCall.create({ data: { tableId: code.table.id } });
  return NextResponse.json({ ok: true, callId: call.id }, { status: 201 });
}
