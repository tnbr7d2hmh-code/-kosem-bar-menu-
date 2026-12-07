import "dotenv/config";
import { randomBytes } from "node:crypto";
import { createPrismaClient } from "../src/lib/prisma-client";
import { RoleName } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = createPrismaClient();
const allergens = ["GLUTEN", "DAIRY", "EGGS", "PEANUTS", "TREE_NUTS", "SOY", "FISH", "CRUSTACEANS", "CELERY", "MUSTARD", "SESAME", "SULPHITES", "LUPIN", "MOLLUSCS"];
const categories = [
  ["cocktails", "Kokteyller", "Cocktails"], ["signature", "İmza Kokteyller", "Signature Cocktails"], ["beer", "Bira", "Beer"], ["wine", "Şarap", "Wine"], ["whisky", "Viski", "Whisky"], ["vodka", "Votka", "Vodka"], ["gin", "Cin", "Gin"], ["rum", "Rom", "Rum"], ["tequila", "Tekila", "Tequila"], ["liqueurs", "Likörler", "Liqueurs"], ["champagne", "Şampanya", "Champagne"], ["shots", "Shotlar", "Shots"], ["soft-drinks", "Alkolsüz İçecekler", "Soft Drinks"], ["coffee", "Kahveler", "Coffee"], ["snacks", "Atıştırmalıklar", "Snacks"], ["food", "Yiyecekler", "Food"],
];

async function main() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set INITIAL_ADMIN_EMAIL and a unique INITIAL_ADMIN_PASSWORD (at least 12 characters) before seeding.");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("INITIAL_ADMIN_EMAIL is invalid.");
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("That admin email already exists; seed will not overwrite existing credentials.");

  await prisma.$transaction(async (tx) => {
    await tx.user.create({ data: { email, username: "admin", name: "Super Admin", role: RoleName.SUPER_ADMIN, passwordHash: await bcrypt.hash(password, 12) } });
    for (const [slug, tr, en] of categories) {
      await tx.category.create({ data: { slug, translations: { create: [{ locale: "tr", name: tr }, { locale: "en", name: en }] } } });
    }
    await tx.allergen.createMany({ data: allergens.map((code) => ({ code })), skipDuplicates: true });
    await tx.setting.createMany({ data: [
      { key: "business", value: { name: "Köşem Bar", description: "İyi içkiler, güzel anlar." } },
      { key: "menu", value: { isOpen: true, defaultLocale: "tr", supportedLocales: ["tr", "en"], currency: "TRY" } },
    ] });
    await tx.qRCode.create({ data: { token: randomBytes(32).toString("base64url") } });
  });
  console.log(`Created initial administrator ${email} and ${categories.length} categories.`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
