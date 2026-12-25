// Cloudflare Pages Function: /api/ledger
// Needs a D1 database bound as "DB" (Pages project → Settings → Bindings).
// The table is created automatically on first use.

const LEDGER_ID = /^[A-Za-z0-9_-]{4,40}$/;
const ROW_ID = /^[A-Za-z0-9_-]{1,40}$/;
const MAX_OPS = 600;      // one request
const MAX_ROWS = 3000;    // one ledger

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

let tableReady = false;
async function init(db) {
  if (tableReady) return;
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS rows (
       ledger TEXT NOT NULL,
       col    TEXT NOT NULL,
       id     TEXT NOT NULL,
       data   TEXT NOT NULL,
       at     INTEGER NOT NULL,
       PRIMARY KEY (ledger, col, id)
     )`
  ).run();
  tableReady = true;
}

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const num = v => (Number.isFinite(+v) ? +v : 0);

// Keep only the fields the page uses, with sane limits.
function clean(col, d) {
  if (!d || typeof d !== 'object') return null;
  if (col === 'people') {
    const name = str(d.name, 20);
    return name ? { name, at: num(d.at) } : null;
  }
  if (col === 'items') {
    const amt = Math.round(num(d.amt));
    const among = Array.isArray(d.among) ? [...new Set(d.among.filter(x => ROW_ID.test(String(x))))].slice(0, 100) : [];
    if (!(amt > 0 && amt <= 1e11) || !ROW_ID.test(String(d.payer || '')) || !among.length) return null;
    return { name: str(d.name, 40) || '未命名項目', amt, payer: String(d.payer), among, at: num(d.at) };
  }
  if (col === 'meta') {
    const value = str(d.value, 40);
    return value ? { value } : null;
  }
  return null;
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ error: 'no_db' }, 503);
  const b = new URL(request.url).searchParams.get('b') || '';
  if (!LEDGER_ID.test(b)) return json({ error: 'bad_ledger' }, 400);
  await init(env.DB);
  const { results } = await env.DB.prepare('SELECT col, id, data FROM rows WHERE ledger = ?').bind(b).all();
  const out = { people: [], items: [], meta: [] };
  for (const r of results) {
    if (!out[r.col]) continue;
    try { out[r.col].push({ ...JSON.parse(r.data), id: r.id }); } catch { /* skip bad row */ }
  }
  return json(out);
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: 'no_db' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const b = String(body?.b || '');
  const ops = body?.ops;
  if (!LEDGER_ID.test(b)) return json({ error: 'bad_ledger' }, 400);
  if (!Array.isArray(ops) || !ops.length || ops.length > MAX_OPS) return json({ error: 'bad_ops' }, 400);

  await init(env.DB);
  const stmts = [];
  let puts = 0;
  for (const op of ops) {
    const col = String(op?.col || '');
    const id = String(op?.id || '');
    if (!['people', 'items', 'meta'].includes(col) || !ROW_ID.test(id)) return json({ error: 'bad_op' }, 400);
    if (op.t === 'del') {
      stmts.push(env.DB.prepare('DELETE FROM rows WHERE ledger = ? AND col = ? AND id = ?').bind(b, col, id));
    } else if (op.t === 'put') {
      const data = clean(col, op.data);
      if (!data) return json({ error: 'bad_data', col, id }, 400);
      puts++;
      stmts.push(
        env.DB.prepare(
          `INSERT INTO rows (ledger, col, id, data, at) VALUES (?, ?, ?, ?, ?)
           ON CONFLICT (ledger, col, id) DO UPDATE SET data = excluded.data, at = excluded.at`
        ).bind(b, col, id, JSON.stringify(data), Date.now())
      );
    } else {
      return json({ error: 'bad_op' }, 400);
    }
  }

  if (puts) {
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM rows WHERE ledger = ?').bind(b).first();
    if ((row?.n || 0) + puts > MAX_ROWS) return json({ error: 'ledger_full' }, 413);
  }

  await env.DB.batch(stmts);
  return json({ ok: true });
}
