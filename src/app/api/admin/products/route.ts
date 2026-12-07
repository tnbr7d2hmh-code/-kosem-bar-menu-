import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

const translationSchema = z.object({ locale: z.enum(["tr", "en"]), name: z.string().trim().min(1).max(100), shortDescription: z.string().max(250).optional(), description: z.string().max(3000).optional() });
const productSchema = z.object({ categoryId: z.string().min(1), price: z.coerce.number().min(0).max(10000000), salePrice: z.union([z.coerce.number().min(0).max(10000000), z.null()]).optional(), translations: z.array(translationSchema).min(1).max(2).refine((items) => new Set(items.map((item) => item.locale)).size === items.length, "Duplicate language"), imageUrl: z.union([z.string().url().max(1000).refine((value) => new URL(value).protocol === "https:"), z.literal(""), z.null()]).optional(), available: z.boolean().optional(), active: z.boolean().optional(), featured: z.boolean().optional(), isNew: z.boolean().optional(), ingredients: z.array(z.string().trim().min(1).max(80)).max(30).optional(), allergenCodes: z.array(z.string().max(30)).max(14).optional(), abv: z.union([z.coerce.number().min(0).max(100), z.null()]).optional(), volumeMl: z.union([z.coerce.number().int().min(1).max(100000), z.null()]).optional(), calories: z.union([z.coerce.number().int().min(0).max(100000), z.null()]).optional(), crossContact: z.string().max(500).optional() });

export async function GET(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu") && !can(user.role, "prices")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  const products = await prisma.product.findMany({ where: { deletedAt: null }, include: { category: { include: { translations: true } }, translations: true, allergens: { include: { allergen: true } }, ingredients: { include: { ingredient: true } } }, orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }] });
  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ürün alanları geçersiz.", fields: parsed.error.flatten().fieldErrors }, { status: 400 });
  const data = parsed.data;
  if (data.salePrice != null && data.salePrice >= data.price) return NextResponse.json({ error: "İndirimli fiyat normal fiyattan düşük olmalıdır." }, { status: 400 });
  const category = await prisma.category.findFirst({ where: { id: data.categoryId, deletedAt: null, active: true } });
  if (!category) return NextResponse.json({ error: "Kategori bulunamadı veya etkin değil." }, { status: 400 });
  const knownAllergens = await prisma.allergen.findMany({ where: { code: { in: data.allergenCodes ?? [] } } });
  if (knownAllergens.length !== new Set(data.allergenCodes ?? []).size) return NextResponse.json({ error: "Bilinmeyen alerjen seçildi." }, { status: 400 });
  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({ data: { categoryId: data.categoryId, price: data.price, salePrice: data.salePrice ?? null, imageUrl: data.imageUrl || null, active: data.active ?? true, available: data.available ?? true, featured: data.featured ?? false, isNew: data.isNew ?? false, abv: data.abv ?? null, volumeMl: data.volumeMl ?? null, calories: data.calories ?? null, crossContact: data.crossContact, translations: { create: data.translations }, allergens: { create: knownAllergens.map((allergen) => ({ allergenId: allergen.id })) } } });
    for (const [sortOrder, name] of (data.ingredients ?? []).entries()) {
      const ingredient = await tx.ingredient.upsert({ where: { name }, create: { name }, update: {} });
      await tx.productIngredient.create({ data: { productId: created.id, ingredientId: ingredient.id, sortOrder } });
    }
    await tx.auditLog.create({ data: { userId: user.id, action: "CREATE", entity: "Product", entityId: created.id } });
    return created;
  });
  return NextResponse.json(product, { status: 201 });
}
