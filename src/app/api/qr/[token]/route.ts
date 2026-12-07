import { NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
type Context = { params: Promise<{ token: string }> };
export async function GET(request: NextRequest, context: Context) {
  const { token } = await context.params;
  const exists = await prisma.qRCode.findUnique({ where: { token }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "QR kod bulunamadı." }, { status: 404 });
  const target = `${process.env.APP_URL ?? request.nextUrl.origin}/q/${encodeURIComponent(token)}`;
  const svg = new URL(request.url).searchParams.get("format") === "svg";
  if (svg) return new NextResponse(await QRCode.toString(target, { type: "svg", width: 512, margin: 2, color: { dark: "#151515", light: "#ffffff" } }), { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "private, max-age=3600", "content-disposition": "attachment; filename=menu-qr.svg" } });
  const png = await QRCode.toBuffer(target, { type: "png", width: 512, margin: 2, color: { dark: "#151515", light: "#ffffff" } });
  return new NextResponse(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "private, max-age=3600" } });
}
