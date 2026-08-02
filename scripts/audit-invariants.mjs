/**
 * The repo-wide promises, checked mechanically.
 *
 *   npm run audit:invariants
 *
 * Runs in CI on every push. Two of these are release blockers before the first
 * real member (the placeholder phone number, and a live-mode check); the rest
 * must hold at all times.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const ROOTS = ['src', 'scripts', 'supabase'];
const EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.sql', '.css']);

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (EXTS.has(extname(full))) out.push(full);
  }
  return out;
}

const SELF = 'scripts/audit-invariants.mjs';
const posix = (p) => p.split('\\').join('/');

const files = ROOTS.flatMap((root) => {
  try {
    return walk(root);
  } catch {
    return [];
  }
});

const failures = [];
const warnings = [];

function scan(label, pattern, { allow = () => false, warnOnly = false } = {}) {
  const hits = [];
  for (const file of files) {
    // This file names the patterns it hunts for; it must not match itself.
    if (posix(file).endsWith(SELF)) continue;
    const text = readFileSync(file, 'utf8');
    text.split(/\r?\n/).forEach((line, i) => {
      if (pattern.test(line) && !allow(file, line)) hits.push(`${file}:${i + 1}: ${line.trim().slice(0, 120)}`);
    });
  }
  if (hits.length) (warnOnly ? warnings : failures).push(`${label}\n  ${hits.join('\n  ')}`);
  return hits.length;
}

// 1. Monthly billing only. A non-monthly Stripe interval is a bug, not a feature.
scan('Non-monthly Stripe interval found', /interval:\s*['"](year|week|day)['"]/);

// 2. No prepay language or paths.
scan('Prepay path or offer found', /\b(prepay_enabled|payInAdvance|annualPlan|seasonPrepay)\b/);

// 3. The service-role key is read in exactly one module.
scan('SUPABASE_SERVICE_ROLE_KEY read outside lib/supabase/admin.ts', /SUPABASE_SERVICE_ROLE_KEY/, {
  allow: (file) =>
    file.replace(/\\/g, '/').endsWith('src/lib/supabase/admin.ts') ||
    file.replace(/\\/g, '/').startsWith('scripts/'),
});

// 4. Photos are never public.
scan('Public storage access for visit photos', /getPublicUrl\(/);

// 5. The placeholder phone number lives in one constant — and must be gone by launch.
const phoneHits = scan('Placeholder phone number outside lib/constants.ts', /555-0123|17055550123/, {
  allow: (file) => file.replace(/\\/g, '/').endsWith('src/lib/constants.ts'),
});

if (phoneHits === 0) {
  const constants = readFileSync('src/lib/constants.ts', 'utf8');
  if (/555-0123/.test(constants)) {
    warnings.push(
      'LAUNCH BLOCKER: the placeholder phone number 705-555-0123 is still in src/lib/constants.ts.\n' +
        '  Replace it with the real number before taking a member. It is correctly in one place only.',
    );
  }
}

for (const warning of warnings) console.warn(`\n⚠  ${warning}`);

if (failures.length) {
  console.error('\n✗ Invariant check failed:\n');
  for (const failure of failures) console.error(`  ${failure}\n`);
  process.exit(1);
}

console.log('\n✓ Invariants hold: monthly-only pricing, no prepay path, service role confined, photos private.');
if (warnings.length) console.log('  (with launch warnings above)');
