import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@prisma/client";

import { hashPassword } from "../../src/lib/password";

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@novyratech.dev";

/**
 * Seeds one SUPER_ADMIN account so the CMS has a working entry point without
 * hand-editing the database. Password is regenerated and printed on every
 * run, same reasoning as seedDemoUser: this is a shared dev credential, not
 * a secret worth persisting across runs. Set SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD
 * to seed a specific account instead (e.g. in a hosted environment).
 */
export async function seedAdminUser(prisma: PrismaClient) {
  const password = process.env.SEED_ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
  const passwordHash = await hashPassword(password);

  await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    create: { email: ADMIN_EMAIL, name: "Super Admin", passwordHash, role: "SUPER_ADMIN" },
    update: { passwordHash, role: "SUPER_ADMIN" },
  });

  console.log(`\nSuper Admin account ready: ${ADMIN_EMAIL} / ${password}\n`);
}
