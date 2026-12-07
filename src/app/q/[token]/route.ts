import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ token: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { token } = await context.params;
  const qr = await prisma.qRCode.findUnique({ where: { token }, include: { table: true } });
  if (!qr || (qr.table && !qr.table.active)) return NextResponse.redirect(new URL("/?qr=invalid", request.url));
  await prisma.qRCode.update({ where: { id: qr.id }, data: { scans: { increment: 1 } } });
  const target = new URL("/", request.url);
  target.searchParams.set("table", token);
  return NextResponse.redirect(target);
}
