import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';

const emptyNotes = (db) => db.prepare('SELECT COUNT(*) AS n FROM notes WHERE content IS NULL').get().n;

test('notes written before the content column existed keep their text', () => {
  // Build the database as it was before migration 003, with one note in it.
  const old = mkdtempSync(join(tmpdir(), 'migrations-'));
  for (const f of ['001_init.sql', '002_notes.sql']) copyFileSync(join('server/migrations', f), join(old, f));
  const db = openDb();
  migrate(db, old);
  db.exec("INSERT INTO users VALUES (1, 'U', 'u@test.example', 'admin', 'sales')");
  db.exec("INSERT INTO leads (id, name, email, message) VALUES (1, 'A', 'a@mail.example', 'Hi')");
  db.exec("INSERT INTO notes (lead_id, author_id, body) VALUES (1, 1, 'Called back')");

  migrate(db); // the upgrade

  assert.equal(db.prepare('SELECT content FROM notes').get().content, 'Called back');
});

test('seeded sample notes have text', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'seed-')), 'seed.db');
  execFileSync(process.execPath, ['server/seed.js'], { env: { ...process.env, DB_PATH: path }, stdio: 'ignore' });
  const db = openDb(path);
  assert.equal(emptyNotes(db), 0);
  db.close();
});