import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('leads today counts leads saved by any copy of the API, from IST midnight', async (ctx) => {
  const t = await startTestServer({ clock: () => new Date('2026-12-22T12:00:00+05:30') });
  ctx.after(() => t.close()); // close even if the assert fails, or the run hangs
  // Inserted straight into the database, as if another copy had saved them.
  const add = t.db.prepare("INSERT INTO leads (name, email, message, created_at) VALUES ('A', 'a@mail.example', 'Hi', ?)");
  add.run('2026-12-21T18:29:00.000Z'); // yesterday 23:59 IST
  add.run('2026-12-21T18:31:00.000Z'); // today 00:01 IST

  const res = await t.request('/api/stats');

  assert.equal(res.body.leadsToday, 1);
});