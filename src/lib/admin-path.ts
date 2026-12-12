import { notFound } from "next/navigation";

const routeKeyPattern = /^[A-Za-z0-9_-]{32,}$/;

export function getAdminPath() {
  const key = process.env.ADMIN_ROUTE_KEY;
  if (!key || !routeKeyPattern.test(key)) {
    throw new Error("ADMIN_ROUTE_KEY must be a URL-safe random string of at least 32 characters.");
  }
  return `/${key}`;
}

export function getAdminPathOrNull() {
  const key = process.env.ADMIN_ROUTE_KEY;
  return key && routeKeyPattern.test(key) ? `/${key}` : null;
}

export function requireAdminRouteKey(value: string) {
  const key = process.env.ADMIN_ROUTE_KEY;
  if (!key || !routeKeyPattern.test(key) || value !== key) notFound();
}
