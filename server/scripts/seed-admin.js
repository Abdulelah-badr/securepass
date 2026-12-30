// Creates (or promotes) the first administrator account.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" npm run seed:admin
// The password is read from stdin so it never lands in shell history or env files.
import { createInterface } from 'node:readline/promises';
import mongoose from 'mongoose';

import { loadConfig } from '../src/config/env.js';
import { User } from '../src/models/index.js';
import { checkAccountPassword } from '../src/services/accountPasswordRules.js';
import { hashPassword } from '../src/security/passwordHash.js';

const config = loadConfig();
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const name = (process.env.ADMIN_NAME ?? 'Administrator').trim();
if (!email) {
  console.error('Set ADMIN_EMAIL (and optionally ADMIN_NAME).');
  process.exit(1);
}

await mongoose.connect(config.mongoUri);
const existing = await User.findOne({ email });
if (existing) {
  existing.role = 'admin';
  await existing.save();
  console.info(`Promoted ${email} to admin.`);
} else {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question('Admin password (15+ characters recommended): ');
  rl.close();
  const problems = checkAccountPassword(password, { minimumLength: 12, maximumLength: 128, blockCommonPasswords: true, blockPersonalInfo: true }, { name, email });
  if (problems.length) {
    console.error(`Password rejected: ${problems.join(', ')}`);
    process.exit(1);
  }
  await User.create({ name, email, role: 'admin', passwordHash: await hashPassword(password) });
  console.info(`Created admin ${email}.`);
}
await mongoose.disconnect();
