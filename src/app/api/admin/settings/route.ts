import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

const secureUrl = z.string().trim().max(1000).refine((value) => {
  if (!value) return true;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}, "HTTPS bağlantısı girin.");

const settingsSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500),
  logoUrl: secureUrl,
  phone: z.string().trim().max(40),
  email: z.union([z.literal(""), z.string().trim().email().max(254)]),
  website: secureUrl,
  instagram: secureUrl,
  facebook: secureUrl,
  tiktok: secureUrl,
});

export async function GET(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "settings")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  const setting = await prisma.setting.findUnique({ where: { key: "business" } });
  return NextResponse.json(setting?.value ?? {});
}

export async function PATCH(request: NextRequest) {
  const limited = await checkRequestLimit(request, "admin-api", 120);
  if (limited) return limited;
  const user = await currentUser();
  if (!user || !can(user.role, "settings")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });
  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "İşletme ayarları geçersiz." }, { status: 400 });
  const setting = await prisma.setting.upsert({
    where: { key: "business" },
    create: { key: "business", value: parsed.data },
    update: { value: parsed.data },
  });
  await prisma.auditLog.create({
    data: { userId: user.id, action: "UPDATE", entity: "BusinessSettings", entityId: "business" },
  });
  return NextResponse.json(setting.value);
}
