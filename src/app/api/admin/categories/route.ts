import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

const schema = z.object({
  slug: z.string().trim().min(2).max(70).regex(/^[a-z0-9-]+$/),
  imageUrl: z.union([z.string().url().max(1000).refine((value) => new URL(value).protocol === "https:"), z.literal("")]).optional(),
  translations: z.array(z.object({ locale: z.enum(["tr", "en"]), name: z.string().trim().min(1).max(80), description: z.string().max(300).optional() })).min(1).max(2),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
});
export async function GET(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  return NextResponse.json(await prisma.category.findMany({ where: { deletedAt: null }, include: { translations: true }, orderBy: { sortOrder: "asc" } }));
}
export async function POST(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Kategori bilgileri geçersiz." }, { status: 400 });
  try {
    const category = await prisma.category.create({ data: { slug: parsed.data.slug, imageUrl: parsed.data.imageUrl || null, sortOrder: parsed.data.sortOrder ?? 0, translations: { create: parsed.data.translations } } });
    await prisma.auditLog.create({ data: { userId: user.id, action: "CREATE", entity: "Category", entityId: category.id } });
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "Bu URL anahtarı zaten kullanılıyor." }, { status: 409 });
    throw error;
  }
}
