import { getAdminPath, requireAdminRouteKey } from "@/lib/admin-path";
import LoginPage from "@/components/AdminLogin";

export default async function HiddenAdminLogin({ params }: { params: Promise<{ adminKey: string }> }) {
  const { adminKey } = await params;
  requireAdminRouteKey(adminKey);
  return <LoginPage adminPath={getAdminPath()} />;
}
