import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getAdminPath, requireAdminRouteKey } from "@/lib/admin-path";
import { TrashManager } from "@/components/TrashManager";

export const dynamic = "force-dynamic";

export default async function TrashPage({ params }: { params: Promise<{ adminKey: string }> }) {
  const { adminKey } = await params;
  requireAdminRouteKey(adminKey);
  const adminPath = getAdminPath();
  const user = await currentUser();
  if (!user) redirect(`${adminPath}/login`);
  if (!can(user.role, "menu")) redirect(adminPath);
  const products = await prisma.product.findMany({ where: { deletedAt: { not: null } }, include: { translations: true, category: { include: { translations: true } } }, orderBy: { deletedAt: "desc" } });
  return <main className="tables-page"><header><a href={adminPath}>← Yönetim paneli</a><h1>Silinen ürünler</h1></header><TrashManager products={products.map((product) => ({ ...product, deletedAt: product.deletedAt!.toISOString() }))}/></main>;
}
