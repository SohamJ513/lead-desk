import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

async function setup(ctx) {
  const t = await startTestServer();
  ctx.after(() => t.close());
  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
  addUser(t.db, { id: 4, role: 'member', team: 'sales' });
  const add = t.db.prepare("INSERT INTO leads (id, name, email, message, team, owner_id) VALUES (?, 'A', 'a@mail.example', 'Hi', ?, ?)");
  add.run(1, 'sales', null);
  add.run(2, 'accounts', null);
  add.run(3, 'sales', 2); // assigned to the manager, not the member
  return t;
}

test('a manager lists only their own team', async (ctx) => {
  const t = await setup(ctx);
  const res = await t.request('/api/leads', { userId: 2 });
  assert.deepEqual(res.body.map((l) => l.id).sort(), [1, 3]);
});

test('nobody can open or add notes to a lead outside their scope', async (ctx) => {
  const t = await setup(ctx);
  for (const [userId, leadId] of [[2, 2], [4, 2], [4, 3]]) {
    const open = await t.request(`/api/leads/${leadId}`, { userId });
    const note = await t.request(`/api/leads/${leadId}/notes`, { method: 'POST', userId, body: { text: 'x' } });
    assert.deepEqual([open.status, note.status], [404, 404], `user ${userId}, lead ${leadId}`);
  }
  assert.equal((await t.request('/api/leads/1', { userId: 4 })).status, 200);
});