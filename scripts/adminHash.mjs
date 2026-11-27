/**
 * Print the SHA-256 hash to paste into src/data/site.ts when changing the
 * /admin password. Run: npm run admin:hash -- "your-new-password"
 */
import { createHash } from "node:crypto";

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run admin:hash -- "your-new-password"');
  process.exit(1);
}

console.log(createHash("sha256").update(password, "utf8").digest("hex"));
