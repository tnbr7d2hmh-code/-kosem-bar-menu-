import { MenuClient } from "@/components/MenuClient";
import { prisma } from "@/lib/prisma";
import { getAdminPathOrNull } from "@/lib/admin-path";

export const dynamic = "force-dynamic";

type SearchParams = { lang?: string; table?: string };
const demoCategories = [
  { id: "demo-beer", slug: "beer", imageUrl: null, translations: [{ locale: "tr", name: "Bira" }, { locale: "en", name: "Beer" }] },
  { id: "demo-cocktails", slug: "cocktails", imageUrl: null, translations: [{ locale: "tr", name: "Kokteyller" }, { locale: "en", name: "Cocktails" }] },
  { id: "demo-wine", slug: "wine", imageUrl: null, translations: [{ locale: "tr", name: "Şarap" }, { locale: "en", name: "Wine" }] },
];
const demoProducts = [
  {
    id: "demo-lager", categoryId: "demo-beer", price: "180.00", salePrice: null, currency: "TRY",
    imageUrl: "https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=900&q=85",
    active: true, available: true, featured: true, isNew: false, abv: "5.0", volumeMl: 500, calories: null,
    crossContact: null, vegan: false, vegetarian: false, nonAlcoholic: false,
    translations: [
      { locale: "tr", name: "Lager Bira", shortDescription: "Serin ve ferah", description: "Örnek ürün ve fiyattır." },
      { locale: "en", name: "Lager Beer", shortDescription: "Crisp and refreshing", description: "Sample item and price." },
    ],
    ingredients: [{ ingredient: { name: "Arpa maltı" } }, { ingredient: { name: "Şerbetçiotu" } }],
    allergens: [{ allergen: { code: "GLUTEN" } }],
  },
  {
    id: "demo-mojito", categoryId: "demo-cocktails", price: "320.00", salePrice: null, currency: "TRY",
    imageUrl: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=85",
    active: true, available: true, featured: true, isNew: false, abv: "12.0", volumeMl: 250, calories: null,
    crossContact: null, vegan: true, vegetarian: true, nonAlcoholic: false,
    translations: [
      { locale: "tr", name: "Köşem Mojito", shortDescription: "Rom, lime ve taze nane", description: "Örnek ürün ve fiyattır." },
      { locale: "en", name: "Köşem Mojito", shortDescription: "Rum, lime and fresh mint", description: "Sample item and price." },
    ],
    ingredients: [{ ingredient: { name: "Rom" } }, { ingredient: { name: "Lime" } }, { ingredient: { name: "Nane" } }],
    allergens: [],
  },
  {
    id: "demo-old-fashioned", categoryId: "demo-cocktails", price: "360.00", salePrice: null, currency: "TRY",
    imageUrl: "https://images.unsplash.com/photo-1536935338788-846bb9981813?auto=format&fit=crop&w=900&q=85",
    active: true, available: true, featured: false, isNew: true, abv: "32.0", volumeMl: 180, calories: null,
    crossContact: null, vegan: false, vegetarian: false, nonAlcoholic: false,
    translations: [
      { locale: "tr", name: "Old Fashioned", shortDescription: "Viski ve aromatik bitter", description: "Örnek ürün ve fiyattır." },
      { locale: "en", name: "Old Fashioned", shortDescription: "Whiskey and aromatic bitters", description: "Sample item and price." },
    ],
    ingredients: [{ ingredient: { name: "Viski" } }, { ingredient: { name: "Bitter" } }],
    allergens: [],
  },
  {
    id: "demo-red-wine", categoryId: "demo-wine", price: "280.00", salePrice: null, currency: "TRY",
    imageUrl: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=900&q=85",
    active: true, available: true, featured: false, isNew: false, abv: "13.5", volumeMl: 150, calories: null,
    crossContact: null, vegan: false, vegetarian: true, nonAlcoholic: false,
    translations: [
      { locale: "tr", name: "Kırmızı Şarap", shortDescription: "Kadeh servis", description: "Örnek ürün ve fiyattır." },
      { locale: "en", name: "Red Wine", shortDescription: "Served by the glass", description: "Sample item and price." },
    ],
    ingredients: [],
    allergens: [],
  },
];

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
  return <MenuClient adminPath={getAdminPathOrNull()} businessName={menu?.businessName ?? "Köşem Bar"} description={menu?.description ?? ""} logoUrl={menu?.logoUrl} contacts={menu?.contacts ?? {}} categories={menu?.categories ?? demoCategories} products={menu?.products ?? demoProducts} language={locale} tableToken={menu?.tableToken ?? null} closed={menu?.closed ?? false} connectionError={!menu} />;
}
