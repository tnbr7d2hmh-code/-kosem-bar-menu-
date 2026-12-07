import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

export function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL ?? "postgresql://unconfigured:unconfigured@127.0.0.1:5432/qr_bar_menu";
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
