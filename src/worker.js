// Lock in reminder server: stores push subscriptions and sends a ping at the hours you pick.
// Pushes carry no data. The service worker on your phone writes the message.
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^web\.push\.apple\.com$/];
const MAX_DEVICES = 10;

const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (obj) => b64u(new TextEncoder().encode(JSON.stringify(obj)));
const json = (body, status = 200) => Response.json(body, { status });
const allowed = (endpoint) => {
  try { const u = new URL(endpoint); return u.protocol === 'https:' && HOSTS.some((h) => h.test(u.hostname)); }
  catch { return false; }
};
const subKey = async (endpoint) => 'sub:' + b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)));

// The VAPID key pair is created on first use and kept in KV, so there is nothing to configure.
async function vapid(env) {
  let v = await env.SUBS.get('vapid', 'json');
  if (!v) {
    const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = {
      publicKey: b64u(await crypto.subtle.exportKey('raw', pair.publicKey)),
      privateJwk: await crypto.subtle.exportKey('jwk', pair.privateKey),
    };
    await env.SUBS.put('vapid', JSON.stringify(v));
  }
  return v;
}

async function push(env, endpoint, origin) {
  const v = await vapid(env);
  const key = await crypto.subtle.importKey('jwk', v.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' +
    enc({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: origin });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return fetch(endpoint, {
    method: 'POST',
    headers: { TTL: '3600', Urgency: 'high', Authorization: `vapid t=${unsigned}.${b64u(sig)}, k=${v.publicKey}` },
  });
}

async function sendAndPrune(env, name, sub) {
  const res = await push(env, sub.endpoint, sub.origin);
  if (res.status === 404 || res.status === 410) await env.SUBS.delete(name);
  else if (!res.ok) console.log('push failed', res.status, await res.text());
  return res.status;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/key' && request.method === 'GET') return json({ key: (await vapid(env)).publicKey });
    if (request.method !== 'POST') return json({ error: 'not found' }, 404);

    const body = await request.json().catch(() => null);
    if (!body || !allowed(body.endpoint)) return json({ error: 'bad subscription' }, 400);
    const name = await subKey(body.endpoint);

    if (url.pathname === '/api/subscribe') {
      const hours = [...new Set(body.hours)].filter((h) => Number.isInteger(h) && h >= 0 && h < 24).slice(0, 6);
      const off = Number.isInteger(body.off) && Math.abs(body.off) <= 14 ? body.off : 3;
      const existing = await env.SUBS.list({ prefix: 'sub:' });
      if (existing.keys.length >= MAX_DEVICES && !existing.keys.some((k) => k.name === name)) return json({ error: 'device limit' }, 429);
      await env.SUBS.put(name, JSON.stringify({ endpoint: body.endpoint, origin: url.origin }), { metadata: { hours, off } });
      return json({ ok: true });
    }
    if (url.pathname === '/api/unsubscribe') { await env.SUBS.delete(name); return json({ ok: true }); }
    if (url.pathname === '/api/test') {
      const sub = await env.SUBS.get(name, 'json');
      if (!sub) return json({ error: 'not subscribed' }, 404);
      const status = await sendAndPrune(env, name, sub);
      return json({ ok: status < 300, status }, status < 300 ? 200 : 502);
    }
    return json({ error: 'not found' }, 404);
  },

  // Runs every hour. Sends to devices that picked the current local hour.
  async scheduled(event, env, ctx) {
    const utcHour = new Date(event.scheduledTime).getUTCHours();
    const { keys } = await env.SUBS.list({ prefix: 'sub:' });
    const due = keys.filter((k) => k.metadata?.hours?.includes((utcHour + k.metadata.off + 24) % 24));
    ctx.waitUntil(Promise.allSettled(due.map(async (k) => {
      const sub = await env.SUBS.get(k.name, 'json');
      if (sub) await sendAndPrune(env, k.name, sub);
    })));
  },
};
