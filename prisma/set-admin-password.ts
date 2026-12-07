import "dotenv/config";
import bcrypt from "bcryptjs";
import { createPrismaClient } from "../src/lib/prisma-client";

const prisma = createPrismaClient();

async function main() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error("Set INITIAL_ADMIN_EMAIL and a password of at least 12 characters in the private environment file.");
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`Administrator ${email} does not exist. Run the initial database seed first.`);

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { username: "admin", passwordHash: await bcrypt.hash(password, 12), failedLogins: 0, lockedUntil: null } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
    prisma.auditLog.create({ data: { userId: user.id, action: "PASSWORD_RESET", entity: "User", entityId: user.id } }),
  ]);
  console.log(`Administrator password updated for ${email}; all previous sessions were revoked.`);
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
