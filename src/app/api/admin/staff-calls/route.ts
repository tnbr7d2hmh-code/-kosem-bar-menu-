import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";

const schema = z.object({ id: z.string().min(1), status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]) });
export async function GET() {
  const user = await currentUser();
  if (!user || !can(user.role, "calls")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  return NextResponse.json(await prisma.staffCall.findMany({ include: { table: true }, orderBy: { createdAt: "desc" }, take: 100 }));
}
export async function PATCH(request: NextRequest) {
  const user = await currentUser();
  if (!user || !can(user.role, "calls")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== (process.env.APP_URL ?? request.nextUrl.origin)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Çağrı bilgisi geçersiz." }, { status: 400 });
  await prisma.staffCall.update({ where: { id: parsed.data.id }, data: { status: parsed.data.status } });
  await prisma.auditLog.create({ data: { userId: user.id, action: `CALL_${parsed.data.status}`, entity: "StaffCall", entityId: parsed.data.id } });
  return NextResponse.json({ ok: true });
}
