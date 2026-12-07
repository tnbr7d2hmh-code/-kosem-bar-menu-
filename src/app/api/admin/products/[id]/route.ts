import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

const updateSchema = z.object({ price: z.coerce.number().min(0).max(10000000).optional(), salePrice: z.union([z.coerce.number().min(0).max(10000000), z.null()]).optional(), imageUrl: z.union([z.string().url().max(1000).refine((value) => new URL(value).protocol === "https:"), z.literal(""), z.null()]).optional(), active: z.boolean().optional(), available: z.boolean().optional(), featured: z.boolean().optional(), isNew: z.boolean().optional(), categoryId: z.string().min(1).optional(), translations: z.array(z.object({ locale: z.enum(["tr", "en"]), name: z.string().trim().min(1).max(100), shortDescription: z.string().max(250).optional(), description: z.string().max(3000).optional() })).max(2).optional() });
const originOk = (request: NextRequest) => isAllowedRequestOrigin(request);
type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu") && !can(user.role, "prices")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!originOk(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ürün alanları geçersiz." }, { status: 400 });
  const old = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!old) return NextResponse.json({ error: "Ürün bulunamadı." }, { status: 404 });
  const data = parsed.data;
  const resultingPrice = data.price ?? Number(old.price);
  const resultingSalePrice = data.salePrice === undefined ? (old.salePrice === null ? null : Number(old.salePrice)) : data.salePrice;
  if (resultingSalePrice !== null && resultingSalePrice >= resultingPrice) return NextResponse.json({ error: "İndirimli fiyat normal fiyattan düşük olmalıdır." }, { status: 400 });
  const onlyPricing = can(user.role, "prices") && !can(user.role, "menu");
  if (onlyPricing && Object.keys(data).some((key) => key !== "price" && key !== "salePrice")) return NextResponse.json({ error: "Fiyat yöneticisi yalnızca fiyat güncelleyebilir." }, { status: 403 });
  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.product.update({ where: { id }, data: { ...(data.price !== undefined ? { price: data.price } : {}), ...(data.salePrice !== undefined ? { salePrice: data.salePrice } : {}), ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl || null } : {}), ...(data.active !== undefined ? { active: data.active } : {}), ...(data.available !== undefined ? { available: data.available } : {}), ...(data.featured !== undefined ? { featured: data.featured } : {}), ...(data.isNew !== undefined ? { isNew: data.isNew } : {}), ...(data.categoryId ? { categoryId: data.categoryId } : {}), ...(data.translations ? { translations: { deleteMany: {}, create: data.translations } } : {}) } });
    if (data.price !== undefined || data.salePrice !== undefined) await tx.priceHistory.create({ data: { productId: id, userId: user.id, oldPrice: old.price, newPrice: data.price ?? old.price, oldSalePrice: old.salePrice, newSalePrice: data.salePrice === undefined ? old.salePrice : data.salePrice } });
    await tx.auditLog.create({ data: { userId: user.id, action: "UPDATE", entity: "Product", entityId: id } });
    return item;
  });
  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest, context: Context) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!originOk(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const { id } = await context.params;
  const item = await prisma.product.findFirst({ where: { id, deletedAt: null } });
  if (!item) return NextResponse.json({ error: "Ürün bulunamadı." }, { status: 404 });
  await prisma.$transaction([prisma.product.update({ where: { id }, data: { deletedAt: new Date(), active: false } }), prisma.auditLog.create({ data: { userId: user.id, action: "SOFT_DELETE", entity: "Product", entityId: id } })]);
  return NextResponse.json({ ok: true });
}
