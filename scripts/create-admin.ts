// Usage:  npm run admin:create -- you@example.com "Your Name" "YourPassword1"
// Creates an administrator, or resets the password of the account if the email already exists.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [email, name, password] = process.argv.slice(2);
if (!email || !name || !password) {
  console.error('Usage: npm run admin:create -- you@example.com "Your Name" "YourPassword1"');
  process.exit(1);
}
if (password.length < 10 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
  console.error("Password needs at least 10 characters with upper case, lower case and a number.");
  process.exit(1);
}
const db = new PrismaClient();
(async () => {
  const passwordHash = await bcrypt.hash(password, 12);
  const e = email.trim().toLowerCase();
  const u = await db.user.upsert({
    where: { email: e },
    update: { passwordHash, name, role: "ADMIN", active: true },
    create: { email: e, name, passwordHash, role: "ADMIN" },
  });
  console.log(`Administrator ready: ${u.email}. Sign in at /admin/login`);
})().finally(() => db.$disconnect());
