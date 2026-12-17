import fs from 'fs';
import { neon } from '@neondatabase/serverless';
import { randomBytes, scryptSync } from 'node:crypto';

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}
function makeTempPassword(prefix) {
  return `${prefix}.${randomBytes(6).toString('base64url')}`;
}

const env = fs.readFileSync('.env.local', 'utf8');
const line = env.split(/\r?\n/).find(l => l.startsWith('DATABASE_URL='));
if (!line) throw new Error('DATABASE_URL mungon në .env.local');
const url = line.slice('DATABASE_URL='.length).trim().replace(/^"|"$/g,'').replace(/^'|'$/g,'');
const host = new URL(url).hostname;
console.log('Target DB host:', host);
console.log('DB path:', new URL(url).pathname);

const confirmed = process.argv.includes('--confirm');
if (!confirmed) {
  console.log('\nDRY RUN. Nuk u aplikua asnjë ndryshim.');
  console.log('Rishiko skriptin dhe DB-n. Pastaj ekzekuto: node --input-type=module scripts/migrate-and-bootstrap.mjs --confirm');
  process.exit(0);
}

const sql = neon(url);

const migrationSql = fs.readFileSync('drizzle/0000_role_portals_init.sql', 'utf8');
// Split by drizzle statement breakpoint markers
const statements = migrationSql
  .split(/--> statement-breakpoint/g)
  .map(s => s.trim())
  .filter(Boolean);

console.log(`\nApplying ${statements.length} SQL statements...`);
for (let i = 0; i < statements.length; i++) {
  const stmt = statements[i];
  try {
    await sql.query(stmt);
    console.log(` [${i+1}/${statements.length}] ok`);
  } catch (e) {
    console.error(` [${i+1}/${statements.length}] FAILED`);
    console.error(stmt.slice(0, 200));
    throw e;
  }
}

// Ensure drizzle migration tracking table exists and record this migration
await sql.query(`CREATE SCHEMA IF NOT EXISTS drizzle`);
await sql.query(`CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (
  id SERIAL PRIMARY KEY,
  hash text NOT NULL,
  created_at bigint
)`);
const hash = '0000_role_portals_init_manual';
const existing = await sql`select id from drizzle.__drizzle_migrations where hash=${hash} limit 1`;
if (existing.length === 0) {
  await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${Date.now()})`;
  console.log('Recorded migration in drizzle.__drizzle_migrations');
} else {
  console.log('Migration already recorded.');
}

// Bootstrap users
const ownerEmail = (process.env.OWNER_EMAIL || 'diti.ndertim@ditindertim.com').trim().toLowerCase();
const ownerName = (process.env.OWNER_NAME || 'Diti Ndërtim').trim();
const ownerPassword = process.env.OWNER_PASSWORD?.trim();
const ownerPasswordHash = process.env.OWNER_PASSWORD_HASH?.trim();

const existingUsers = await sql`select id, name, email, role, active, session_version from users order by id`;
console.log('\nExisting users:', existingUsers);

const superadmins = existingUsers.filter(u => u.role === 'SUPERADMIN');
const ownerExisting = existingUsers.find(u => u.email.toLowerCase() === ownerEmail);

if (ownerExisting) {
  console.log(`Owner account exists: ${ownerExisting.email} (${ownerExisting.role})`);
  if (ownerExisting.role !== 'SUPERADMIN') {
    await sql`update users set role='SUPERADMIN', active=true, session_version=${ownerExisting.session_version + 1}, updated_at=now() where id=${ownerExisting.id}`;
    console.log('Promoted ONLY this explicit owner account to SUPERADMIN.');
  }
} else if (superadmins.length > 0) {
  console.log('A SUPERADMIN already exists. Skipping owner auto-create (no ambiguous promotion).');
  console.log('To promote a specific existing account, rerun with OWNER_EMAIL set to that exact email.');
} else {
  const password = ownerPassword || makeTempPassword('Owner');
  const passwordHash = ownerPasswordHash || hashPassword(password);
  await sql`insert into users (name, email, password_hash, role, active, session_version) values (${ownerName}, ${ownerEmail}, ${passwordHash}, 'SUPERADMIN', true, 1)`;
  console.log('Created SUPERADMIN owner account:');
  console.log(`  email: ${ownerEmail}`);
  console.log(`  name: ${ownerName}`);
  if (!ownerPasswordHash) console.log(`  TEMP PASSWORD (ndryshoje pas hyrjes së parë): ${password}`);
  else console.log('  password: from OWNER_PASSWORD_HASH');
}

const demoManagerEmail = (process.env.DEMO_MANAGER_EMAIL || 'menaxher.demo@ditindertim.com').trim().toLowerCase();
const demoManagerPassword = process.env.DEMO_MANAGER_PASSWORD?.trim() || makeTempPassword('Menaxher');
const demoManager = await sql`select id from users where email=${demoManagerEmail} limit 1`;
if (demoManager.length === 0) {
  await sql`insert into users (name, email, password_hash, role, active, session_version)
    values (${'Menaxher Demo'}, ${demoManagerEmail}, ${hashPassword(demoManagerPassword)}, 'MENAGJERI', true, 1)`;
  console.log('\nCreated DEMO MENAGJERI:');
  console.log(`  email: ${demoManagerEmail}`);
  console.log(`  TEMP PASSWORD: ${demoManagerPassword}`);
} else {
  console.log(`\nDemo manager already exists: ${demoManagerEmail}`);
}

const demoWorkerEmail = (process.env.DEMO_WORKER_EMAIL || 'punetor.demo@ditindertim.com').trim().toLowerCase();
const demoWorkerPassword = process.env.DEMO_WORKER_PASSWORD?.trim() || makeTempPassword('Punetor');
const demoWorker = await sql`select id from users where email=${demoWorkerEmail} limit 1`;
if (demoWorker.length === 0) {
  await sql`insert into users (name, email, password_hash, role, active, session_version)
    values (${'Punëtor Demo'}, ${demoWorkerEmail}, ${hashPassword(demoWorkerPassword)}, 'PUNETORET', true, 1)`;
  console.log('\nCreated DEMO PUNETORET:');
  console.log(`  email: ${demoWorkerEmail}`);
  console.log(`  TEMP PASSWORD: ${demoWorkerPassword}`);
} else {
  console.log(`\nDemo worker already exists: ${demoWorkerEmail}`);
}

const finalUsers = await sql`select id, name, email, role, active, created_at from users order by id`;
console.log('\nFinal users:');
for (const u of finalUsers) console.log(u);
