import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getAdminPath, requireAdminRouteKey } from "@/lib/admin-path";
import { TableManager } from "@/components/TableManager";

export const dynamic = "force-dynamic";

export default async function TablesPage({ params }: { params: Promise<{ adminKey: string }> }) {
  const { adminKey } = await params;
  requireAdminRouteKey(adminKey);
  const adminPath = getAdminPath();
  const user = await currentUser();
  if (!user) redirect(`${adminPath}/login`);
  if (!can(user.role, "settings")) redirect(adminPath);
  const tables = await prisma.diningTable.findMany({ where: { active: true }, include: { qrCode: { select: { token: true } } }, orderBy: { label: "asc" } });
  return <main className="tables-page"><header><a href={adminPath}>← Yönetim paneli</a><h1>Masa ve QR yönetimi</h1></header><TableManager initialTables={tables}/></main>;
}
