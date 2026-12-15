#!/usr/bin/env node
// Generates a SUPERADMIN_PASSWORD_HASH value (scrypt) without echoing the password.
// Usage: npm run hash-password
import { randomBytes, scryptSync } from "node:crypto";
import readline from "node:readline";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = (s) => {
  if (s.includes("Password")) process.stdout.write(s);
};
rl.question("Password (min 12 chars, upper, lower, digit, symbol): ", (pw) => {
  rl.close();
  process.stdout.write("\n");
  const ok = pw.length >= 12 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /\d/.test(pw) && /[^A-Za-z0-9]/.test(pw);
  if (!ok) {
    console.error("Rejected: password does not meet the policy.");
    process.exit(1);
  }
  const N = 2 ** 15, r = 8, p = 1;
  const salt = randomBytes(16);
  const hash = scryptSync(pw.normalize("NFKC"), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
  console.log(`SUPERADMIN_PASSWORD_HASH=scrypt$${N}$${r}$${p}$${salt.toString("base64url")}$${hash.toString("base64url")}`);
});
