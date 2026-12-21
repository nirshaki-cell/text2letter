// Sealed: the small service behind short letter links.
// - POST /api/letters          saves a letter, returns { id, token }
// - GET  /api/letters/:id      returns a saved letter
// - DELETE /api/letters/:id    deletes it (needs the private token given when it was saved)
// - GET  /l/:id                the app, with a link preview naming the sender and showing their envelope
// Everything else is the app's own files, from ./public.

const STYLES = ['classical', 'nouveau', 'modern'];
const RULINGS = ['plain', 'lined', 'french'];
const ID_LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'; // no 0/o, 1/l/i, so links are easy to read
const ID_LEN = 7;
const MAX_BODY = 3_000_000; // bytes in one request

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
});

function randomId(n, letters = ID_LETTERS) {
  const bytes = new Uint8Array(n);
  crypto.getRandomValues(bytes);
  let s = '';
  for (const b of bytes) s += letters[b % letters.length];
  return s;
}

const str = (v, max) => (typeof v === 'string' && v.length <= max ? v : null);

// Keep only the fields the app uses, each checked.
function tidy(input) {
  if (!input || typeof input !== 'object') return null;
  const l = {
    v: 1,
    s: STYLES.includes(input.s) ? input.s : 'classical',
    r: RULINGS.includes(input.r) ? input.r : 'plain',
    t: str(input.t, 80),
    f: str(input.f ?? '', 80) ?? '',
    d: str(input.d ?? '', 40) ?? ''
  };
  if (!l.t || !l.t.trim()) return null;
  if (typeof input.fn === 'string' && /^[a-z]{1,16}$/.test(input.fn)) l.fn = input.fn;
  if (typeof input.ic === 'string' && /^[a-z]{1,16}$/.test(input.ic)) l.ic = input.ic;
  if (input.b != null) { l.b = str(input.b, 20000); if (l.b == null) return null; }
  if (input.p != null) { if (!/^[A-Za-z0-9+/=]{1,400000}$/.test(input.p)) return null; l.p = input.p; }
  if (input.img != null) { if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,2600000}$/.test(input.img)) return null; l.img = input.img; }
  if (!l.b && !l.img) return null;
  return l;
}

async function saveLetter(request, env) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return json({ error: 'too_big' }, 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return json({ error: 'too_big' }, 413);
  let input;
  try { input = JSON.parse(text); } catch { return json({ error: 'bad_json' }, 400); }
  const letter = tidy(input);
  if (!letter) return json({ error: 'bad_letter' }, 400);
  let id = '';
  for (let tries = 0; tries < 5 && !id; tries++) {
    const candidate = randomId(ID_LEN);
    if ((await env.LETTERS.get('l:' + candidate)) === null) id = candidate;
  }
  if (!id) return json({ error: 'busy' }, 503);
  const token = randomId(32, 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
  await env.LETTERS.put('l:' + id, JSON.stringify({ ...letter, tok: token, at: Date.now() }));
  return json({ id, token }, 201);
}

async function readLetter(id, env) {
  const saved = await env.LETTERS.get('l:' + id, 'json');
  if (!saved) return null;
  const { tok, at, ...letter } = saved;
  return { letter, tok };
}

// The app's page, with its link preview filled in for this letter (or the general one).
async function appPage(request, env, letter) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: request.headers }));
  const style = letter && STYLES.includes(letter.s) ? letter.s : 'classical';
  const title = letter ? (letter.f ? `A letter from ${letter.f}` : 'You’ve got a letter') : 'Sealed: letters in envelopes';
  const desc = letter ? 'Sealed in an envelope. Tap to open it.' : 'Write a letter, seal it in an envelope and send it by WhatsApp or text.';
  const set = (name, value) => ({ element(el) { el.setAttribute('content', value); } });
  const out = new HTMLRewriter()
    .on('meta[property="og:title"]', set('og:title', title))
    .on('meta[property="og:description"]', set('og:description', desc))
    .on('meta[property="og:image"]', set('og:image', `${url.origin}/og-${style}.png`))
    .on('meta[property="og:url"]', set('og:url', url.origin + url.pathname))
    .on('head', { element(el) {
      el.append(`<meta name="twitter:card" content="summary_large_image">`, { html: true });
      if (letter) el.append(`<meta name="robots" content="noindex">`, { html: true });
    } })
    .transform(page);
  const headers = new Headers(out.headers);
  headers.set('cache-control', letter ? 'no-store' : 'public, max-age=300');
  if (letter) headers.set('x-robots-tag', 'noindex');
  return new Response(out.body, { status: page.status, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/health') return json({ ok: true, store: !!env.LETTERS });

    if (path === '/api/letters') {
      if (request.method !== 'POST') return json({ error: 'method' }, 405);
      if (!env.LETTERS) return json({ error: 'no_store' }, 503);
      return saveLetter(request, env);
    }

    let m = path.match(/^\/api\/letters\/([a-z0-9]{7})$/);
    if (m) {
      if (!env.LETTERS) return json({ error: 'no_store' }, 503);
      const found = await readLetter(m[1], env);
      if (request.method === 'GET') return found ? json(found.letter) : json({ error: 'not_found' }, 404);
      if (request.method === 'DELETE') {
        const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
        if (!found) return json({ ok: true });
        if (!given || given !== found.tok) return json({ error: 'not_allowed' }, 403);
        await env.LETTERS.delete('l:' + m[1]);
        return json({ ok: true });
      }
      return json({ error: 'method' }, 405);
    }

    m = path.match(/^\/l\/([a-z0-9]{7})\/?$/);
    if (m && request.method === 'GET') {
      const found = env.LETTERS ? await readLetter(m[1], env) : null;
      return appPage(request, env, found ? found.letter : null);
    }

    if ((path === '/' || path === '/index.html') && request.method === 'GET') return appPage(request, env, null);

    return env.ASSETS.fetch(request);
  }
};
