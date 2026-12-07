import type { RoleName } from "@prisma/client";

const permissions: Record<RoleName, string[]> = {
  SUPER_ADMIN: ["menu", "prices", "staff", "settings", "calls", "analytics", "backup"],
  ADMIN: ["menu", "prices", "staff", "settings", "calls", "analytics"],
  MENU_MANAGER: ["menu", "calls"],
  PRICE_MANAGER: ["prices"],
  STAFF: ["calls"],
};

export function can(role: RoleName, permission: string) { return permissions[role].includes(permission); }
