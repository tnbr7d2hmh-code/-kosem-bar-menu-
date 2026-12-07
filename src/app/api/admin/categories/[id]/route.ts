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
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const { id } = await context.params;
  const category = await prisma.category.findFirst({ where: { id, deletedAt: null }, include: { _count: { select: { products: true } } } });
  if (!category) return NextResponse.json({ error: "Kategori bulunamadı." }, { status: 404 });
  if (category._count.products) return NextResponse.json({ error: "Önce bu kategorideki ürünleri başka kategoriye taşıyın." }, { status: 409 });
  await prisma.$transaction([prisma.category.update({ where: { id }, data: { deletedAt: new Date(), active: false } }), prisma.auditLog.create({ data: { userId: user.id, action: "SOFT_DELETE", entity: "Category", entityId: id } })]);
  return NextResponse.json({ ok: true });
}
