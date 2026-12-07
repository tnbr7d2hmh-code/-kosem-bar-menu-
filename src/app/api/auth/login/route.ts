import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { checkRequestLimit } from "@/lib/rate-limit";

const inputSchema = z.object({ identifier: z.string().trim().min(1).max(254), password: z.string().min(1).max(200) });
const keyFor = (value: string) => createHash("sha256").update(value).digest("hex");
const dummyPasswordHash = bcrypt.hashSync("invalid-login-comparison-only", 12);

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const expected = process.env.APP_URL ?? request.nextUrl.origin;
  let originUrl: URL | null = null;
  try {
    originUrl = origin ? new URL(origin) : null;
  } catch {
    return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  }
  const allowedDevelopmentOrigin =
    process.env.NODE_ENV !== "production" &&
    Boolean(originUrl && (originUrl.protocol === "http:" || originUrl.protocol === "https:"));
  if (!originUrl || (originUrl.origin !== expected && !allowedDevelopmentOrigin)) {
    return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });
  }
  const limited = await checkRequestLimit(request, "admin-login", 10);
  if (limited) return limited;
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Kullanıcı adı/e-posta veya parola biçimi geçersiz." }, { status: 400 });
  const loginId = parsed.data.identifier.toLowerCase();
  const ip = request.headers.get("x-real-ip") ?? "unknown";
  const identifier = keyFor(ip);
  const now = new Date();
  const attempt = await prisma.loginAttempt.findUnique({ where: { identifier } });
  if (attempt?.lockedUntil && attempt.lockedUntil > now) return NextResponse.json({ error: "Çok fazla başarısız deneme. Bir süre sonra tekrar deneyin." }, { status: 429 });
  if (attempt && now.getTime() - attempt.windowStart.getTime() > 15 * 60 * 1000) await prisma.loginAttempt.delete({ where: { identifier } });

  const user = await prisma.user.findFirst({ where: { OR: [{ email: loginId }, { username: loginId }] } });
  const passwordMatches = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? dummyPasswordHash);
  if (!user || !passwordMatches || !user.active || (user.lockedUntil && user.lockedUntil > now)) {
    const failures = attempt && now.getTime() - attempt.windowStart.getTime() <= 15 * 60 * 1000 ? attempt.failures + 1 : 1;
    await prisma.loginAttempt.upsert({ where: { identifier }, create: { identifier, failures, lockedUntil: failures >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null }, update: { failures, lockedUntil: failures >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null } });
    if (user) await prisma.user.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 }, ...(user.failedLogins >= 4 ? { lockedUntil: new Date(now.getTime() + 15 * 60 * 1000) } : {}) } });
    return NextResponse.json({ error: "E-posta veya parola hatalı." }, { status: 401 });
  }
  await prisma.$transaction([prisma.loginAttempt.deleteMany({ where: { identifier } }), prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } })]);
  await createSession(user.id);
  await prisma.auditLog.create({ data: { userId: user.id, action: "LOGIN", entity: "User", entityId: user.id } });
  return NextResponse.json({ ok: true });
}
