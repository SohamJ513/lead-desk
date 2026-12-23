import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';
import { startTestServer } from './helpers.js';

const count = (db, table) => db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;

test('tapping Send twice saves one lead and sends one email', async (ctx) => {
  const t = await startTestServer();
  ctx.after(() => t.close());
  const body = { name: 'A', email: 'a@mail.example', message: 'Hi', submission_id: 'abc' };
  const send = () => t.request('/api/leads', { method: 'POST', body });

  const [first, second] = await Promise.all([send(), send()]);

  assert.deepEqual([first.status, second.status].sort(), [200, 201]);
  assert.equal(first.body.id, second.body.id);
  assert.equal(count(t.db, 'leads'), 1);
  assert.equal(count(t.db, 'outbox'), 1);
});

test('upgrading a database that already has duplicates keeps every lead', () => {
  const old = mkdtempSync(join(tmpdir(), 'migrations-'));
  for (const f of readdirSync('server/migrations').filter((f) => f < '005')) {
    copyFileSync(join('server/migrations', f), join(old, f));
  }
  const db = openDb();
  migrate(db, old);
  const add = db.prepare("INSERT INTO leads (name, email, message, submission_id) VALUES ('A', 'a@mail.example', 'Hi', 'abc')");
  add.run();
  add.run();

  migrate(db); // the upgrade

  assert.equal(count(db, 'leads'), 2);
  assert.throws(() => add.run(), /UNIQUE/);
});