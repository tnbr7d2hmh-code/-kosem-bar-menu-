import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { checkRequestLimit } from "@/lib/rate-limit";
import { isAllowedRequestOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 4 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 64 * 1024;
const imageTypes = [
  { mime: "image/jpeg", extension: "jpg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  { mime: "image/png", extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  { mime: "image/webp", extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" },
];

export async function POST(request: NextRequest) {
  const limited = await checkRequestLimit(request, "product-image-upload", 30);
  if (limited) return limited;

  const user = await currentUser();
  if (!user || !can(user.role, "menu")) return NextResponse.json({ error: "Yetkisiz." }, { status: 403 });

  if (!isAllowedRequestOrigin(request)) return NextResponse.json({ error: "İstek kaynağı doğrulanamadı." }, { status: 403 });

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_SIZE) {
    return NextResponse.json({ error: "Görsel en fazla 4 MB olabilir." }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Görsel dosyası okunamadı." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Yüklenecek bir görsel seçin." }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Görsel en fazla 4 MB olabilir." }, { status: 413 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const imageType = imageTypes.find((type) => type.mime === file.type && type.signature(bytes));
  if (!imageType) {
    return NextResponse.json({ error: "Yalnızca geçerli JPG, PNG veya WebP görselleri yükleyebilirsiniz." }, { status: 415 });
  }

  const storageUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!storageUrl || !serviceRoleKey) {
    return NextResponse.json({ error: "Görsel depolama yapılandırılmamış. Supabase Storage ayarlarını ekleyin." }, { status: 503 });
  }

  let storageOrigin: string;
  try {
    const parsedUrl = new URL(storageUrl);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1") {
      return NextResponse.json({ error: "Supabase URL güvenli HTTPS adresi olmalıdır." }, { status: 500 });
    }
    storageOrigin = parsedUrl.origin;
  } catch {
    return NextResponse.json({ error: "Supabase URL yapılandırması geçersiz." }, { status: 500 });
  }

  const objectName = `products/${randomUUID()}.${imageType.extension}`;
  const uploadResponse = await fetch(`${storageOrigin}/storage/v1/object/product-images/${objectName}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
      "cache-control": "max-age=31536000",
      "content-type": imageType.mime,
      "x-upsert": "false",
    },
    body: bytes,
    signal: AbortSignal.timeout(20_000),
  });

  if (!uploadResponse.ok) {
    console.error("Product image upload failed.", { status: uploadResponse.status });
    return NextResponse.json({ error: "Görsel depolamaya yüklenemedi. Supabase bucket ayarlarını kontrol edin." }, { status: 502 });
  }

  const url = `${storageOrigin}/storage/v1/object/public/product-images/${objectName}`;
  await prisma.auditLog.create({
    data: { userId: user.id, action: "UPLOAD", entity: "ProductImage", entityId: objectName },
  });
  return NextResponse.json({ url }, { status: 201 });
}
