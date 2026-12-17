import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];

if (!password || password.length < 10) {
  console.error(
    "Përdorimi: npx tsx scripts/hash-password.ts \"FjalekalimiJuajISigurt\" (minimum 10 karaktere)"
  );
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const derivedKey = scryptSync(password, salt, 64).toString("hex");

console.log(`ADMIN_PASSWORD_HASH="${salt}:${derivedKey}"`);
