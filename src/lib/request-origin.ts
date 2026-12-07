import type { NextRequest } from "next/server";

export function isAllowedRequestOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const requestUrl = request.nextUrl;
    const expectedUrl = process.env.APP_URL ? new URL(process.env.APP_URL) : requestUrl;
    if (originUrl.origin === expectedUrl.origin) return true;

    if (process.env.NODE_ENV !== "production") {
      if (originUrl.protocol === "http:" || originUrl.protocol === "https:") return true;
      if (originUrl.origin === requestUrl.origin) return true;
      const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
      return localHosts.has(originUrl.hostname) &&
        localHosts.has(requestUrl.hostname) &&
        originUrl.port === requestUrl.port;
    }
  } catch {
    return false;
  }

  return false;
}
