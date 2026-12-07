import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";
type Context = { params: Promise<{ id: string }> };
export async function DELETE(request: NextRequest, context: Context) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "settings")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const { id } = await context.params;
  const table = await prisma.diningTable.findFirst({ where: { id, active: true } });
  if (!table) return NextResponse.json({ error: "Masa bulunamadı." }, { status: 404 });
  await prisma.$transaction([prisma.diningTable.update({ where: { id }, data: { active: false } }), prisma.auditLog.create({ data: { userId: user.id, action: "DEACTIVATE", entity: "DiningTable", entityId: id } })]);
  return NextResponse.json({ ok: true });
}
