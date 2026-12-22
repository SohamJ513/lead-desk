const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const SALES_HEAD = 'sales-head@leaddesk.example';

// Start and end of the India (IST) calendar day that contains `date`.
export function istDayWindow(date) {
  const ymd = new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
  // Lambda runs in UTC even in Mumbai, so state the IST offset.
  const start = new Date(`${ymd}T00:00:00+05:30`);
  const end = new Date(`${ymd}T23:59:59.999+05:30`);
  return { ymd, start, end };
}

// The daily summary covers "yesterday" in India.
export function digestWindow(now = new Date()) {
  return istDayWindow(new Date(now.getTime() - 24 * 60 * 60 * 1000));
}

export async function runDigest(db, mailer, now = new Date()) {
  const { ymd, start, end } = digestWindow(now);
  const leads = db
    .prepare('SELECT id, name, email, team, created_at FROM leads WHERE created_at >= ? AND created_at <= ? ORDER BY created_at')
    .all(start.toISOString(), end.toISOString());

  const lines = leads.map((l) => `- ${l.name} (${l.email}), ${l.team}`);
  const body = leads.length ? `${leads.length} new leads on ${ymd}:\n${lines.join('\n')}` : `No new leads on ${ymd}.`;
  await mailer.send({ to: SALES_HEAD, subject: `Lead summary for ${ymd}`, body });

  return { date: ymd, count: leads.length, leads };
}
