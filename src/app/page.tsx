import { MenuClient } from "@/components/MenuClient";
import { prisma } from "@/lib/prisma";
import { getAdminPathOrNull } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

type SearchParams = { lang?: string; table?: string };
async function loadMenu(params: SearchParams, locale: "tr" | "en") {
  const [categories, products, business, menu, qr] = await Promise.all([
    prisma.category.findMany({ where: { active: true, deletedAt: null }, include: { translations: true }, orderBy: { sortOrder: "asc" } }),
    prisma.product.findMany({ where: { active: true, deletedAt: null }, include: { translations: true, ingredients: { include: { ingredient: true }, orderBy: { sortOrder: "asc" } }, allergens: { include: { allergen: true } } }, orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }] }),
    prisma.setting.findUnique({ where: { key: "business" } }), prisma.setting.findUnique({ where: { key: "menu" } }),
    params.table ? prisma.qRCode.findUnique({ where: { token: params.table } }) : Promise.resolve(null),
  ]);
  if (params.table && qr) await prisma.qRCode.update({ where: { id: qr.id }, data: { scans: { increment: 1 } } });
  await prisma.menuView.create({ data: { locale, tableId: qr?.tableId ?? null } });
  const businessData = business?.value as { name?: string; description?: string; logoUrl?: string; phone?: string; email?: string; website?: string; instagram?: string; facebook?: string; tiktok?: string } | undefined;
  const menuData = menu?.value as { isOpen?: boolean } | undefined;
  return {
    categories,
    products: products.map((product) => ({ ...product, price: product.price.toString(), salePrice: product.salePrice?.toString() ?? null, abv: product.abv?.toString() ?? null })),
    businessName: businessData?.name ?? "Köşem Bar",
    description: businessData?.description ?? "",
    logoUrl: businessData?.logoUrl,
    contacts: {
      phone: businessData?.phone,
      email: businessData?.email,
      website: businessData?.website,
      instagram: businessData?.instagram,
      facebook: businessData?.facebook,
      tiktok: businessData?.tiktok,
    },
    tableToken: qr?.tableId ? params.table! : null,
    closed: menuData?.isOpen === false,
  };
}

export default async function Home({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const locale: "tr" | "en" = params.lang === "en" ? "en" : "tr";
  let menu: Awaited<ReturnType<typeof loadMenu>> | null = null;
  try {
    menu = await loadMenu(params, locale);
  } catch {
    console.error("The customer menu could not load because the database is unavailable.");
  }
  return <MenuClient adminPath={getAdminPathOrNull()} businessName={menu?.businessName ?? "Köşem Bar"} description={menu?.description ?? ""} logoUrl={menu?.logoUrl} contacts={menu?.contacts ?? {}} categories={menu?.categories ?? []} products={menu?.products ?? []} language={locale} tableToken={menu?.tableToken ?? null} closed={menu?.closed ?? false} connectionError={!menu} />;
}
