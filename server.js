'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
let store, schema, views;
try {
  store = require('./lib/store'); schema = require('./lib/schema'); views = require('./lib/views');
} catch (e) {
  if (!e.status) throw e;
  console.error(`\n  Cannot start: ${e.message}\n`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000, RENDER = !!process.env.RENDER;
const HOST = process.env.HOST || (RENDER ? '0.0.0.0' : '127.0.0.1'), PROXY = RENDER || process.env.TRUST_PROXY === '1';
const PUBLIC = path.join(__dirname, 'public');
const MAX_UPLOAD = 5 * 1024 * 1024, MAX_IMPORT = 40 * 1024 * 1024, SESSION = 12 * 3600e3, STATUSES = ['New', 'Contacted', 'Matched', 'Closed'];
const TYPES = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', html: 'text/html; charset=utf-8', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

/* ---------- Helpers ---------- */
const sessions = new Map(), hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), a = (hits.get(key) || []).filter((t) => now - t < ms);
  if (a.length >= max) return true;
  a.push(now);
  hits.set(key, a);
  return false;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, a] of hits) if (now - a.at(-1) > 3600e3) hits.delete(k);
  for (const [k, t] of sessions) if (t < now) sessions.delete(k);
}, 600e3).unref();

const fail = (status, message) => Object.assign(new Error(message), { status });
function body(req, max) {
  return new Promise((ok, no) => {
    const parts = [];
    let size = 0;
    req.on('data', (d) => {
      size += d.length;
      if (size <= max) parts.push(d);
      else if (size > max * 4) req.destroy();
    });
    req.on('end', () => (size > max ? no(fail(413, `That is too large. The limit is ${Math.floor(max / 1024 / 1024) || 1} MB.`)) : ok(Buffer.concat(parts))));
    req.on('error', no);
    req.on('close', () => no(fail(400, 'Request ended early.')));
  });
}
async function json(req, max = 5e6) {
  const text = (await body(req, max)).toString();
  try { return JSON.parse(text) || {}; } catch { throw fail(400, 'Could not read that request.'); }
}
// The real file contents decide the type, not the file name.
function sniff(b) {
  const a = b.toString('latin1', 0, 12);
  if (a.startsWith('\xff\xd8\xff')) return 'jpg';
  if (a.startsWith('\x89PNG\r\n\x1a\n')) return 'png';
  if (/^GIF8[79]a/.test(a)) return 'gif';
  if (a.startsWith('RIFF') && a.slice(8) === 'WEBP') return 'webp';
  if (a.startsWith('%PDF-')) return 'pdf';
  return null;
}
const sessionId = (req) => (/(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie || '') || [])[1];
const cookie = (req, v, age) => `sid=${v}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${PROXY && req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
const send = (res, status, data, headers = {}) => { res.writeHead(status, { 'Content-Type': TYPES.html, 'Cache-Control': 'no-store', ...headers }); res.end(data); };
const reply = (res, data, status = 200, headers = {}) => send(res, status, JSON.stringify(data), { 'Content-Type': 'application/json', ...headers });
function serve(res, dir, name, cache) {
  const type = TYPES[name.split('.').pop()], f = path.join(dir, name);
  if (!/^[\w-]+\.\w+$/.test(name) || !type || !fs.existsSync(f)) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain' });
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': cache, 'Content-Length': fs.statSync(f).size });
  fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
}
function csv() {
  const cols = ['at', 'kind', 'status', 'name', 'stage', 'phone', 'email', 'city', 'topic', 'message'];
  // A leading ' stops Excel from running text typed by visitors as a formula.
  const cell = (v) => {
    let s = String(v || '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  return '\ufeff' + [cols, ...store.inbox.all().map((m) => cols.map((k) => m[k]))].map((r) => r.map(cell).join(',')).join('\r\n');
}

/* ---------- Public forms ---------- */
async function submit(req, res, kind, ip) {
  const p = new URLSearchParams((await body(req, 1e5)).toString()), values = {}, errors = {};
  for (const k of ['name', 'stage', 'phone', 'email', 'city', 'topic', 'message', 'consent']) values[k] = (p.get(k) || '').trim().slice(0, k === 'message' ? 4000 : 200);
  const done = () => send(res, 303, '', { Location: `/${kind}?sent=1` });
  if (p.get('website')) return done(); // only spam bots fill this in
  const joining = kind === 'join', digits = values.phone.replace(/\D/g, '').length;
  if (!values.name) errors.name = 'Enter your name.';
  if (!values.stage) errors.stage = 'Choose one option.';
  if ((joining || values.phone) && (digits < 10 || digits > 15)) errors.phone = 'Enter a phone number with at least 10 digits.';
  if ((!joining || values.email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter an email like name@example.com.';
  if (joining && !values.city) errors.city = 'Enter your city or district.';
  if (joining && !values.consent) errors.consent = 'Tick this box so we can contact you.';
  if (!joining && !values.message) errors.message = 'Write your message.';
  let status = 422;
  if (!Object.keys(errors).length && limited('form' + ip, 10, 600e3)) {
    errors.form = 'Too many messages from this connection. Try again in 10 minutes.';
    status = 429;
  }
  if (Object.keys(errors).length) {
    const r = views[kind]({ values, errors, status });
    return send(res, r.status, r.body);
  }
  await store.inbox.add({ kind: joining ? 'Application' : 'Message', ...values });
  done();
}

/* ---------- Admin ---------- */
async function api(req, res, route, ip) {
  // Browsers never add this header to a request coming from another website.
  if (req.method !== 'GET' && req.headers['x-admin'] !== '1') throw fail(403, 'Request blocked.');
  const [name, arg] = route.split('/'), action = `${req.method} ${name}`;

  if (action === 'POST login') {
    const { password } = await json(req);
    if (limited('login' + ip, 10, 900e3)) throw fail(429, 'Too many attempts. Try again in 15 minutes.');
    if (!store.checkPassword(password)) throw fail(401, 'That password is not right.');
    const sid = crypto.randomBytes(32).toString('base64url');
    sessions.set(sid, Date.now() + SESSION);
    hits.delete('login' + ip);
    return reply(res, { ok: true }, 200, { 'Set-Cookie': cookie(req, sid, SESSION / 1000) });
  }

  const sid = sessionId(req);
  if (!(sessions.get(sid) > Date.now())) throw fail(401, 'Please log in.');
  switch (action) {
    case 'GET state':
      await store.reload();
      return reply(res, { schema, content: store.content, messages: store.inbox.all(), statuses: STATUSES, firstLogin: fs.existsSync(store.FIRST) });
    case 'GET backups':
      return reply(res, store.backups());
    case 'GET messages.csv':
      return send(res, 200, csv(), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="applications.csv"' });
    case 'PUT content': {
      const v = await store.save(arg, (await json(req)).value);
      if (!v) throw fail(404, 'Unknown section.');
      return reply(res, v);
    }
    case 'POST restore':
      if (!await store.restore((await json(req)).name)) throw fail(404, 'That version no longer exists.');
      return reply(res, { ok: true });
    // One file holding all website content and its photos, to back up or to move to another server.
    case 'GET export': {
      const text = JSON.stringify(store.content), files = {};
      for (const [, f] of text.matchAll(/"\/uploads\/([a-z0-9]+\.[a-z]+)"/g)) {
        await store.fetchFile(f);
        const at = path.join(store.UPLOADS, f);
        if (fs.existsSync(at)) files[f] = fs.readFileSync(at).toString('base64');
      }
      return send(res, 200, JSON.stringify({ kind: 'website-copy', content: store.content, files }), { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="website-copy.json"' });
    }
    case 'POST import': {
      const d = await json(req, MAX_IMPORT);
      if (d.kind !== 'website-copy' || !d.content || typeof d.content !== 'object') throw fail(400, 'That is not a website copy. Choose the website-copy.json file.');
      for (const [f, data] of Object.entries(d.files || {})) {
        const b = Buffer.from(String(data), 'base64');
        if (!store.isFileName(f) || sniff(b) !== f.split('.').pop()) throw fail(400, 'That copy contains a file that is not a photo or PDF.');
        await store.saveFile(f, b);
      }
      await store.importContent(d.content);
      return reply(res, { ok: true });
    }
    case 'POST upload': {
      const b = await body(req, MAX_UPLOAD), type = sniff(b), wantPdf = arg === 'file';
      if (!type || (type === 'pdf') !== wantPdf) throw fail(415, wantPdf ? 'Choose a PDF file.' : 'Choose a JPG, PNG, WebP or GIF photo.');
      const f = `${crypto.randomBytes(12).toString('hex')}.${type}`;
      await store.saveFile(f, b);
      return reply(res, { url: '/uploads/' + f });
    }
    case 'PUT messages': {
      const { status } = await json(req);
      if (!STATUSES.includes(status) || !await store.inbox.status(arg, status)) throw fail(404, 'That entry no longer exists.');
      return reply(res, { ok: true });
    }
    case 'DELETE messages':
      await store.inbox.remove(arg);
      return reply(res, { ok: true });
    case 'POST password': {
      const { current, next } = await json(req);
      if (limited('password' + ip, 10, 900e3)) throw fail(429, 'Too many attempts. Try again in 15 minutes.');
      if (!store.checkPassword(current)) throw fail(400, 'Your current password is not right.');
      if (typeof next !== 'string' || next.length < 10) throw fail(400, 'Use at least 10 characters for the new password.');
      await store.setPassword(next);
      for (const k of sessions.keys()) if (k !== sid) sessions.delete(k);
      return reply(res, { ok: true });
    }
    case 'POST logout':
      sessions.delete(sid);
      return reply(res, { ok: true }, 200, { 'Set-Cookie': cookie(req, '', 0) });
  }
  throw fail(404, 'Not found.');
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  let p = '/';
  try {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Content-Security-Policy', CSP);
    let u;
    try { u = new URL(req.url, 'http://x'); p = decodeURIComponent(u.pathname); } catch { throw fail(400, 'Bad address.'); }
    p = p.replace(/\/+$/, '') || '/';
    // Render's front door (Cloudflare) puts the visitor's address in cf-connecting-ip.
    const ip = PROXY ? (RENDER && req.headers['cf-connecting-ip']) || (req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() : req.socket.remoteAddress;
    if (p.startsWith('/api/')) return await api(req, res, p.slice(5), ip);
    const form = p === '/join' || p === '/contact';
    if (form && req.method === 'POST') return await submit(req, res, p.slice(1), ip);
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'Not allowed.');
    if (p.startsWith('/public/')) return serve(res, PUBLIC, p.slice(8), 'no-cache');
    if (p.startsWith('/uploads/')) await store.fetchFile(p.slice(9));
    if (p.startsWith('/uploads/')) return serve(res, store.UPLOADS, p.slice(9), 'public, max-age=31536000, immutable');
    if (p === '/admin') return serve(res, PUBLIC, 'admin.html', 'no-store');
    const r = form && u.searchParams.has('sent') ? views[p.slice(1)]({ sent: true, values: {}, errors: {} }) : views.page(p);
    send(res, r.status, r.body);
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent || res.destroyed) return res.destroy();
    const status = e.status || 500, message = e.status ? e.message : 'Something went wrong on the server.';
    if (p.startsWith('/api/')) reply(res, { error: message }, status);
    else send(res, status, message, { 'Content-Type': 'text/plain; charset=utf-8' });
  }
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. The website may already be running.` : e);
  process.exit(1);
});
async function start() {
  for (let tries = 1; ; tries++) {
    try { await store.init(); break; } catch (e) {
      console.error(`\n  Cannot start: ${e.message}\n`);
      if (e.status !== 503 || tries === 3) { process.exitCode = 1; return; }
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  server.listen(PORT, HOST, ready);
}
function ready() {
  console.log(`\n  Website:     http://localhost:${PORT}\n  Admin panel: http://localhost:${PORT}/admin`);
  if (fs.existsSync(store.FIRST)) console.log(`  First login: the password is in ${store.FIRST}`);
  if (!RENDER) console.log('\n  Keep this window open while you use the site.\n');
}
start();
