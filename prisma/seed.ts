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
  const existingAdmin = await prisma.user.findUnique({ where: { username: "admin" } });
  if (existingAdmin && existingAdmin.role !== RoleName.SUPER_ADMIN) {
    throw new Error("The reserved admin username belongs to a non-super-admin account.");
  }

  let adminToCreate: { email: string; password: string } | undefined;
  if (!existingAdmin) {
    const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    if (!email || !password || password.length < 12) {
      throw new Error("Set INITIAL_ADMIN_EMAIL and a unique INITIAL_ADMIN_PASSWORD (at least 12 characters) before first deployment.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("INITIAL_ADMIN_EMAIL is invalid.");
    if (await prisma.user.findUnique({ where: { email } })) {
      throw new Error("That admin email already exists; seed will not overwrite existing credentials.");
    }
    adminToCreate = { email, password };
  }

  await prisma.$transaction(async (tx) => {
    if (adminToCreate) {
      await tx.user.create({ data: { email: adminToCreate.email, username: "admin", name: "Super Admin", role: RoleName.SUPER_ADMIN, passwordHash: await bcrypt.hash(adminToCreate.password, 12) } });
    }
    for (const [slug, tr, en] of categories) {
      const category = await tx.category.upsert({
        where: { slug },
        create: { slug, translations: { create: [{ locale: "tr", name: tr }, { locale: "en", name: en }] } },
        update: {},
      });
      for (const [locale, name] of [["tr", tr], ["en", en]]) {
        await tx.categoryTranslation.upsert({
          where: { categoryId_locale: { categoryId: category.id, locale } },
          create: { categoryId: category.id, locale, name },
          update: { name },
        });
      }
    }
    await tx.allergen.createMany({ data: allergens.map((code) => ({ code })), skipDuplicates: true });
    await tx.setting.createMany({ data: [
      { key: "business", value: { name: "Köşem Bar", description: "İyi içkiler, güzel anlar." } },
      { key: "menu", value: { isOpen: true, defaultLocale: "tr", supportedLocales: ["tr", "en"], currency: "TRY" } },
    ], skipDuplicates: true });
    if (!(await tx.qRCode.findFirst())) {
      await tx.qRCode.create({ data: { token: randomBytes(32).toString("base64url") } });
    }
  });
  console.log(`${adminToCreate ? "Created initial administrator" : "Administrator already exists"}; ensured ${categories.length} categories and menu defaults.`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
