import fs from 'fs';
import { neon } from '@neondatabase/serverless';
import { randomBytes, scryptSync } from 'node:crypto';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function makeTempPassword(prefix) {
  return `${prefix}.${randomBytes(8).toString('base64url')}`;
}

function resolveDatabaseUrl() {
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }
  if (fs.existsSync('.env.local')) {
    const env = fs.readFileSync('.env.local', 'utf8');
    const line = env.split(/\r?\n/).find((l) => l.startsWith('DATABASE_URL='));
    if (line) {
      return line
        .slice('DATABASE_URL='.length)
        .trim()
        .replace(/^"|"$/g, '')
        .replace(/^'|'$/g, '');
    }
  }
  throw new Error('DATABASE_URL mungon në env ose .env.local');
}

const url = resolveDatabaseUrl();
const host = new URL(url).hostname;
console.log('Target DB host:', host);
console.log('DB path:', new URL(url).pathname);

const confirmed = process.argv.includes('--confirm');
if (!confirmed) {
  console.log('\nDRY RUN. Nuk u aplikua asnjë ndryshim.');
  console.log(
    'Rishiko skriptin dhe DB-n. Pastaj ekzekuto: node scripts/migrate-and-bootstrap.mjs --confirm'
  );
  process.exit(0);
}

const sql = neon(url);

// Ensure drizzle migration tracking table exists
await sql.query(`CREATE SCHEMA IF NOT EXISTS drizzle`);
await sql.query(`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id SERIAL PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
)`);

const migrationFiles = fs
  .readdirSync('drizzle')
  .filter((name) => name.endsWith('.sql'))
  .sort();

for (const fileName of migrationFiles) {
  const migrationSql = fs
    .readFileSync(`drizzle/${fileName}`, 'utf8')
    .replace(/^\uFEFF/, '');
  const statements = migrationSql
    .split(/--> statement-breakpoint/g)
    .map((s) => s.trim())
    .filter(Boolean);

  console.log(`\nApplying ${fileName} (${statements.length} SQL statements)...`);
  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await sql.query(stmt);
      console.log(` [${i + 1}/${statements.length}] ok`);
    } catch (e) {
      console.error(` [${i + 1}/${statements.length}] FAILED`);
      console.error(stmt.slice(0, 200));
      throw e;
    }
  }

  const hash =
    fileName === '0000_role_portals_init.sql'
      ? '0000_role_portals_init_manual'
      : fileName.replace(/\.sql$/, '');
  const existing =
    await sql`select id from drizzle.__drizzle_migrations where hash=${hash} limit 1`;
  if (existing.length === 0) {
    await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${Date.now()})`;
    console.log(`Recorded migration ${hash} in drizzle.__drizzle_migrations`);
  } else {
    console.log(`Migration ${hash} already recorded.`);
  }
}

// Bootstrap owner SUPERADMIN
const ownerEmail = (process.env.OWNER_EMAIL || 'diti.ndertim@gmail.com')
  .trim()
  .toLowerCase();
const ownerName = (process.env.OWNER_NAME || 'Diti Ndërtim').trim();
const ownerPassword = process.env.OWNER_PASSWORD?.trim();
const ownerPasswordHash = process.env.OWNER_PASSWORD_HASH?.trim();

const existingUsers =
  await sql`select id, name, email, role, active, session_version from users order by id`;
console.log('\nExisting users:', existingUsers);

const superadmins = existingUsers.filter((u) => u.role === 'SUPERADMIN');
const ownerExisting = existingUsers.find(
  (u) => u.email.toLowerCase() === ownerEmail
);

if (ownerExisting) {
  console.log(`Owner account exists: ${ownerExisting.email} (${ownerExisting.role})`);
  if (ownerExisting.role !== 'SUPERADMIN' || !ownerExisting.active) {
    await sql`update users set role='SUPERADMIN', active=true, session_version=${ownerExisting.session_version + 1}, updated_at=now() where id=${ownerExisting.id}`;
    console.log('Promoted/activated explicit owner account as SUPERADMIN.');
  }
} else if (superadmins.length > 0) {
  console.log(
    `SUPERADMIN exists (${superadmins.map((u) => u.email).join(', ')}). Skipping owner auto-create.`
  );
} else {
  const password = ownerPassword || makeTempPassword('Owner');
  const passwordHash = ownerPasswordHash || hashPassword(password);
  await sql`insert into users (name, email, password_hash, role, active, session_version) values (${ownerName}, ${ownerEmail}, ${passwordHash}, 'SUPERADMIN', true, 1)`;
  console.log('Created SUPERADMIN owner account:');
  console.log(`  email: ${ownerEmail}`);
  console.log(`  name: ${ownerName}`);
  if (!ownerPasswordHash) {
    console.log(`  TEMP PASSWORD (ndryshoje pas hyrjes së parë): ${password}`);
  } else {
    console.log('  password: from OWNER_PASSWORD_HASH');
  }
}

// Remove or deactivate legacy demo accounts if requested or present
const legacyDemoEmails = [
  'menaxher.demo@ditindertim.com',
  'punetor.demo@ditindertim.com',
];
for (const legacyEmail of legacyDemoEmails) {
  const rows =
    await sql`select id, email, session_version from users where email=${legacyEmail} limit 1`;
  if (rows[0]) {
    try {
      await sql`delete from users where id=${rows[0].id}`;
      console.log(`Removed legacy demo account: ${legacyEmail}`);
    } catch {
      await sql`update users set active=false, session_version=${rows[0].session_version + 1}, updated_at=now() where id=${rows[0].id}`;
      console.log(
        `Deactivated legacy demo account (had historical FK references): ${legacyEmail}`
      );
    }
  }
}

const resetDemoPasswords = process.env.RESET_DEMO_PASSWORDS === 'true';

async function ensureDemoAccount({
  email,
  name,
  role,
  prefix,
  explicitPassword,
}) {
  const rows =
    await sql`select id, session_version from users where email=${email} limit 1`;
  if (!rows[0]) {
    const password = explicitPassword || makeTempPassword(prefix);
    await sql`insert into users (name, email, password_hash, role, active, session_version)
      values (${name}, ${email}, ${hashPassword(password)}, ${role}, true, 1)`;
    console.log(`\nCreated DEMO ${role}:`);
    console.log(`  email: ${email}`);
    console.log(`  TEMP PASSWORD: ${password}`);
  } else if (resetDemoPasswords || explicitPassword) {
    const password = explicitPassword || makeTempPassword(prefix);
    await sql`update users set name=${name}, role=${role}, active=true, password_hash=${hashPassword(password)}, session_version=${rows[0].session_version + 1}, updated_at=now() where id=${rows[0].id}`;
    console.log(`\nReset DEMO ${role}:`);
    console.log(`  email: ${email}`);
    console.log(`  NEW PASSWORD: ${password}`);
  } else {
    console.log(
      `\nDemo ${role} already exists: ${email} (set RESET_DEMO_PASSWORDS=true to rotate password)`
    );
  }
}

await ensureDemoAccount({
  email: (process.env.DEMO_MANAGER_EMAIL || 'menagjeri-demo@gmail.com')
    .trim()
    .toLowerCase(),
  name: 'Menaxher Demo',
  role: 'MENAGJERI',
  prefix: 'Menaxher',
  explicitPassword: process.env.DEMO_MANAGER_PASSWORD?.trim(),
});

await ensureDemoAccount({
  email: (process.env.DEMO_WORKER_EMAIL || 'punetori-demo@gmail.com')
    .trim()
    .toLowerCase(),
  name: 'Punëtor Demo',
  role: 'PUNETORET',
  prefix: 'Punetor',
  explicitPassword: process.env.DEMO_WORKER_PASSWORD?.trim(),
});

const finalUsers =
  await sql`select id, name, email, role, active, created_at from users order by id`;
console.log('\nFinal users:');
for (const u of finalUsers) console.log(u);
