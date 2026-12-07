import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { newToken, currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";

const schema = z.object({ label: z.string().trim().min(1).max(40) });
export async function GET() {
  const user = await currentUser();
  if (!user || !can(user.role, "settings")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  return NextResponse.json(await prisma.diningTable.findMany({ where: { active: true }, include: { qrCode: true }, orderBy: { label: "asc" } }));
}
export async function POST(request: NextRequest) {
  const user = await currentUser();
  if (!user || !can(user.role, "settings")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== (process.env.APP_URL ?? request.nextUrl.origin)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Masa adı geçersiz." }, { status: 400 });
  try {
    const table = await prisma.diningTable.create({ data: { label: parsed.data.label, qrCode: { create: { token: newToken() } } }, include: { qrCode: true } });
    await prisma.auditLog.create({ data: { userId: user.id, action: "CREATE", entity: "DiningTable", entityId: table.id } });
    return NextResponse.json(table, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "Bu masa adı zaten kullanılıyor." }, { status: 409 });
    throw error;
  }
}
