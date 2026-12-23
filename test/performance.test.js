import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('listing leads takes the same number of queries however many leads there are', async (ctx) => {
  const t = await startTestServer();
  ctx.after(() => t.close());
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  const add = t.db.prepare("INSERT INTO leads (name, email, message, owner_id) VALUES ('A', 'a@mail.example', 'Hi', 1)");
  for (let i = 0; i < 50; i++) add.run();
  t.db.exec("INSERT INTO notes (lead_id, author_id, body, content) VALUES (1, 1, 'x', 'x')");

  // Each query is a ~10 ms round trip in production, so count them.
  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    queries += 1;
    return prepare(sql);
  };

  const res = await t.request('/api/leads', { userId: 1 });

  assert.equal(res.body.length, 50);
  const first = res.body.find((l) => l.id === 1);
  assert.deepEqual([first.owner_name, first.notes_count], ['User 1', 1]);
  assert.equal(queries, 2); // the signed-in user, then the list
});