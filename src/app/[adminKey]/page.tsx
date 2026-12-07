import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getAdminPath, requireAdminRouteKey } from "@/lib/admin-path";
import { AdminWorkspace } from "@/components/AdminWorkspace";

export const dynamic = "force-dynamic";

export default async function AdminPage({ params }: { params: Promise<{ adminKey: string }> }) {
  const { adminKey } = await params;
  requireAdminRouteKey(adminKey);
  const adminPath = getAdminPath();
  const user = await currentUser();
  if (!user) redirect(`${adminPath}/login`);
  const [products, categories, calls, audit, views, qr, business] = await Promise.all([
    can(user.role, "menu") || can(user.role, "prices") ? prisma.product.findMany({ where: { deletedAt: null }, include: { translations: true, category: { include: { translations: true } } }, orderBy: [{ updatedAt: "desc" }] }) : Promise.resolve([]),
    can(user.role, "menu") ? prisma.category.findMany({ where: { deletedAt: null }, include: { translations: true }, orderBy: { sortOrder: "asc" } }) : Promise.resolve([]),
    can(user.role, "calls") ? prisma.staffCall.findMany({ include: { table: true }, orderBy: { createdAt: "desc" }, take: 30 }) : Promise.resolve([]),
    can(user.role, "analytics") ? prisma.auditLog.findMany({ include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 8 }) : Promise.resolve([]),
    can(user.role, "analytics") ? prisma.menuView.count() : Promise.resolve(0),
    can(user.role, "settings") ? prisma.qRCode.findMany({ include: { table: true }, orderBy: { createdAt: "asc" } }) : Promise.resolve([]),
    prisma.setting.findUnique({ where: { key: "business" } }),
  ]);
  const businessSettings = business?.value as {
    name?: string; description?: string; logoUrl?: string; phone?: string; email?: string;
    website?: string; instagram?: string; facebook?: string; tiktok?: string;
  } | undefined;
  return <AdminWorkspace
    adminPath={adminPath}
    user={{ name: user.name, email: user.email, role: user.role }}
    products={products.map((p) => ({ ...p, price: p.price.toString(), salePrice: p.salePrice?.toString() ?? null }))}
    categories={categories}
    calls={calls.map((call) => ({ ...call, createdAt: call.createdAt.toISOString() }))}
    audit={audit.map((entry) => ({ action: entry.action, entity: entry.entity, createdAt: entry.createdAt.toISOString(), user: entry.user?.name ?? "System" }))}
    views={views}
    qrCodes={qr.map((code) => ({ id: code.id, token: code.token, scans: code.scans, table: code.table?.label ?? null }))}
    business={businessSettings}
  />;
}
