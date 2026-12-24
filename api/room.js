// Links a TV and its phones by a 4-letter code. The TV runs the game; this only passes notes:
// phones leave messages for the TV, and the TV leaves each phone the screen it should show.
// Rooms live in Redis for 6 hours. Upstash's REST API is called directly, so nothing to install.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 6 * 3600, TV_ALIVE = 25000;
export const memory = process.env.ROOM_MEMORY === '1'; // local testing: rooms live in this process

const mem = new Map();
function local([cmd, key, ...a]) {
  if (cmd === 'HMGET') { const h = mem.get(key) || {}; return a.map(f => h[f] ?? null); }
  if (cmd === 'HSET') { const h = mem.get(key) || {}; for (let i = 0; i < a.length; i += 2) h[a[i]] = String(a[i + 1]); mem.set(key, h); return 1; }
  if (cmd === 'RPUSH') { const l = mem.get(key) || []; l.push(a[0]); mem.set(key, l); return l.length; }
  if (cmd === 'LPOP') { const l = mem.get(key) || []; return l.length ? l.splice(0, a[0]) : null; }
  return 1;
}
async function redis(...cmds) {
  if (memory) return cmds.map(local);
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = await r.json(), bad = out.find(x => x.error);
  if (bad) throw new Error(bad.error);
  return out.map(x => x.result);
}
const room = c => `gn:r:${c}`, inbox = (c, tv) => `gn:i:${c}:${tv}`;
const ID = /^[0-9a-f]{32}$/;
const no = (s, error) => [s, { error }];

export async function handle(b, now = Date.now()) {
  const { op, code, key } = b || {};
  if (!/^[A-HJ-NP-Z]{4}$/.test(code || '') || !ID.test(key || '')) return no(400, 'bad_request');

  // ---- phones: key is the phone's own secret id
  if (op === 'poll') {
    const [[tvAt, pad]] = await redis(['HMGET', room(code), 'tvAt', 'p:' + key]);
    if (!tvAt) return no(404, 'no_room');
    const n = pad ? Number(pad.slice(0, pad.indexOf('|'))) : 0;
    return [200, { now, tv: now - Number(tvAt) < TV_ALIVE, n, pad: pad && n !== b.n ? JSON.parse(pad.slice(pad.indexOf('|') + 1)) : undefined }];
  }
  if (op === 'send') {
    const m = JSON.stringify(b.m ?? null);
    if (!b.m || typeof b.m !== 'object' || m.length > 600) return no(400, 'bad_request');
    const [[tv]] = await redis(['HMGET', room(code), 'tv']);
    if (!tv) return no(404, 'no_room');
    const [len] = await redis(['RPUSH', inbox(code, tv), JSON.stringify({ from: key, m: b.m, at: now })], ['EXPIRE', inbox(code, tv), TTL]);
    return len > 400 ? no(429, 'busy') : [200, { now }];
  }

  // ---- the TV: key is the TV's secret
  if (op === 'pull') {
    const [got] = await redis(['LPOP', inbox(code, key), 60]);
    return [200, { now, msgs: (got || []).map(x => JSON.parse(x)) }];
  }
  if (op === 'open' || op === 'push') {
    const [[tv]] = await redis(['HMGET', room(code), 'tv']);
    if (tv ? tv !== key : op === 'push') return no(tv ? 409 : 404, tv ? 'taken' : 'no_room');
    const f = ['tv', key, 'tvAt', now];
    for (const [id, p] of Object.entries(b.pads || {}).slice(0, 40)) {
      const s = JSON.stringify(p.pad);
      if (!ID.test(id) || !Number.isInteger(p.n) || s.length > 12000) return no(400, 'bad_request');
      f.push('p:' + id, `${p.n}|${s}`);
    }
    await redis(['HSET', room(code), ...f], ['EXPIRE', room(code), TTL]);
    return [200, { now }];
  }
  return no(400, 'bad_request');
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!memory && (!URL_ || !TOKEN)) return res.status(503).json({ error: 'not_set_up' });
  try {
    const [status, out] = await handle(typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
    res.status(status).json(out);
  } catch (e) { console.error('room', e); res.status(500).json({ error: 'server' }); }
}
