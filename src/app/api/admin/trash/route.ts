import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

const restoreSchema = z.object({ productId: z.string().min(1) });
export async function GET(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  return NextResponse.json(await prisma.product.findMany({ where: { deletedAt: { not: null } }, include: { translations: true, category: { include: { translations: true } } }, orderBy: { deletedAt: "desc" } }));
}
export async function POST(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = restoreSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ürün bilgisi geçersiz." }, { status: 400 });
  const product = await prisma.product.findFirst({ where: { id: parsed.data.productId, deletedAt: { not: null } }, include: { category: true } });
  if (!product) return NextResponse.json({ error: "Çöp kutusunda böyle bir ürün yok." }, { status: 404 });
  if (product.category.deletedAt || !product.category.active) return NextResponse.json({ error: "Ürün kategorisi etkin değil; önce kategoriyi geri yükleyin." }, { status: 409 });
  await prisma.$transaction([prisma.product.update({ where: { id: product.id }, data: { deletedAt: null, active: true } }), prisma.auditLog.create({ data: { userId: user.id, action: "RESTORE", entity: "Product", entityId: product.id } })]);
  return NextResponse.json({ ok: true });
}
