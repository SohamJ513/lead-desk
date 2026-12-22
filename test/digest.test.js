import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb, migrate } from '../server/db.js';
import { runDigest } from '../server/lib/digest.js';

// Production (AWS Lambda) runs in UTC, not IST.
process.env.TZ = 'UTC';

test('summary covers the whole of yesterday in India, including just after midnight', async () => {
  const db = openDb();
  migrate(db);
  const add = db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES (?, 'a@mail.example', 'Hi', ?)");
  add.run('20th 23:59 IST', '2026-12-20T18:29:00.000Z');
  add.run('21st 00:01 IST', '2026-12-20T18:31:00.000Z');
  add.run('21st 23:59 IST', '2026-12-21T18:29:00.000Z');
  add.run('22nd 00:01 IST', '2026-12-21T18:31:00.000Z');

  const mailer = { send: async () => {} };
  const summary = await runDigest(db, mailer, new Date('2026-12-22T09:00:00+05:30'));

  assert.deepEqual(summary.leads.map((l) => l.name), ['21st 00:01 IST', '21st 23:59 IST']);
});