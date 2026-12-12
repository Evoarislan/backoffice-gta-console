// BackOffice GTA Chaser runner.
// Mock mode (default): runs the payload locally. Zero live calls.
// Live mode (--live): runs the payload inside one Sandcovery sandbox using
// the trial key, captures routing evidence, destroys the sandbox.
// The trial credit covers roughly one short run; live mode is single-shot
// by design and refuses to run twice against the same evidence file.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const seed = readFileSync(join(here, 'seed-invoices.json'), 'utf8');
const payload = readFileSync(join(here, 'chaser-payload.py'), 'utf8');
const live = process.argv.includes('--live');
const evidencePath = join(here, live ? 'sandcovery-live-evidence.json' : 'sandcovery-mock-evidence.json');

if (live && existsSync(evidencePath)) {
  console.error('Live evidence already exists. Refusing a second live run.');
  process.exit(2);
}

if (!live) {
  const stdout = execFileSync('python3', [join(here, 'chaser-payload.py')], { input: seed, encoding: 'utf8' });
  const result = JSON.parse(stdout);
  const evidence = { mode: 'mock', transport: 'local process, same payload as sandbox run', ...result };
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  console.log(`mock run ok: ${result.invoicesChecked} invoices, $${result.overdueTotal} overdue, ${result.drafts.length} drafts`);
  process.exit(0);
}

// Live: REST only (SDK transport was flaky from this VM on Dec 4).
const secretPath = process.env.HOME + '/workspace/goals/backoffice-gta/hidden_files/sandcovery-spike.json';
const { api_key, claim_url, expires_at } = JSON.parse(readFileSync(secretPath, 'utf8'));
if (new Date(expires_at) < new Date()) {
  console.error('Trial key expired at ' + expires_at);
  process.exit(3);
}
const base = 'https://www.sandcovery.com/api';
const headers = { Authorization: `Bearer ${api_key}`, 'Content-Type': 'application/json' };
const log = (m) => console.log(new Date().toISOString() + ' ' + m);

log('creating sandbox (ttl 120s, cheapest 2x4)');
const createRes = await fetch(base + '/v1/sandboxes', {
  method: 'POST', headers,
  body: JSON.stringify({ slug: 'sandcovery/2x4:cheapest', ttl_seconds: 120 }),
});
const sandbox = await createRes.json();
if (!createRes.ok) {
  console.error('create failed', createRes.status, JSON.stringify(sandbox).slice(0, 500));
  process.exit(4);
}
log(`sandbox ${sandbox.id} on ${sandbox.slug}`);

try {
  const script = `cat > /tmp/payload.py <<'PAYLOAD'\n${payload}\nPAYLOAD\ncat > /tmp/seed.json <<'SEED'\n${seed}\nSEED\npython3 /tmp/payload.py < /tmp/seed.json`;
  const execRes = await fetch(`${base}/v1/sandboxes/${sandbox.id}/exec`, {
    method: 'POST', headers,
    body: JSON.stringify({ command: script }),
  });
  const text = await execRes.text();
  let exec;
  try { exec = JSON.parse(text); } catch { exec = { raw: text }; }
  const stdout = exec.stdout || exec.output || text;
  const result = JSON.parse(stdout.slice(stdout.indexOf('{')));
  const evidence = {
    mode: 'live',
    provider: 'sandcovery',
    sandboxId: sandbox.id,
    landedSlug: sandbox.slug,
    attempts: sandbox.attempts || [],
    claimUrl: claim_url,
    trialKeyExpiresAt: expires_at,
    ...result,
  };
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  log(`live run ok: ${result.invoicesChecked} invoices, $${result.overdueTotal} overdue, ${result.drafts.length} drafts, host ${result.host}`);
} finally {
  await fetch(`${base}/v1/sandboxes/${sandbox.id}`, { method: 'DELETE', headers }).catch(() => {});
  log('sandbox destroyed');
}
