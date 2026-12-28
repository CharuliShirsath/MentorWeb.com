'use strict';
// Where data is kept: a folder on this computer, or a Supabase table when SUPABASE_URL is set.
const fs = require('fs'), path = require('path'), os = require('os');
const env = (k) => (process.env[k] || '').trim();
const REMOTE = !!env('SUPABASE_URL');
const DIR = path.resolve(env('DATA_DIR') || (REMOTE ? path.join(os.tmpdir(), 'mentorship-site') : path.join(__dirname, '..', 'data')));
const UPLOADS = path.join(DIR, 'uploads'), BACKUPS = path.join(DIR, 'backups');
const isFileName = (n) => /^[a-z0-9]+\.[a-z]+$/.test(n);
const oops = (message, status = 503) => Object.assign(new Error(message), { status });

if (process.env.RENDER && !REMOTE && !env('DATA_DIR')) throw oops('SUPABASE_URL is missing. Without it, everything you save would be deleted when Render restarts the site. See README.md.');
fs.mkdirSync(UPLOADS, { recursive: true });

/* ---------- Folder on this computer ---------- */
const P = (f) => path.join(DIR, f);
// Write to a temporary file first so a crash can never leave half a file behind.
function write(f, value) {
  fs.writeFileSync(P(f + '.tmp'), JSON.stringify(value, null, 2));
  fs.renameSync(P(f + '.tmp'), P(f));
}
const read = (f, fallback) => (fs.existsSync(P(f)) ? JSON.parse(fs.readFileSync(P(f), 'utf8')) : fallback);
const local = {
  async load() {
    fs.mkdirSync(BACKUPS, { recursive: true });
    const backups = fs.readdirSync(BACKUPS).filter((f) => /^[\w-]+\.json$/.test(f)).map((f) => f.slice(0, -5));
    return { content: read('content.json'), auth: read('auth.json'), messages: read('messages.json', []), backups };
  },
  async saveContent(v) { write('content.json', v); },
  async saveAuth(v) { write('auth.json', v); },
  async saveMessage(m, all) { write('messages.json', all); },
  async removeMessage(id, all) { write('messages.json', all); },
  async saveBackup(name, v) { fs.writeFileSync(path.join(BACKUPS, name + '.json'), JSON.stringify(v)); },
  async readBackup(name) { return JSON.parse(fs.readFileSync(path.join(BACKUPS, name + '.json'), 'utf8')); },
  async removeBackup(name) { fs.rmSync(path.join(BACKUPS, name + '.json'), { force: true }); },
  async saveFile(name, bytes) { fs.writeFileSync(path.join(UPLOADS, name), bytes); },
  async fetchFile() {},
};

/* ---------- Supabase table "site_data" ---------- */
const KEY = env('SUPABASE_KEY');
const TABLE = env('SUPABASE_URL').replace(/\/+$/, '').replace(/\/rest\/v1$/, '') + '/rest/v1/site_data';
const q = encodeURIComponent;
async function call(method, query, body) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + KEY; // older style service_role key
  if (method === 'POST') headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  let r, text;
  try {
    r = await fetch(TABLE + query, { method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    text = await r.text();
  } catch (e) {
    console.error('Supabase:', e.cause?.code || e.message);
    throw oops('Cannot reach the online database. Nothing was saved. Try again in a minute.');
  }
  if (r.ok) return text ? JSON.parse(text) : null;
  console.error(`Supabase: ${r.status} ${text.slice(0, 300)}`);
  if (r.status === 404) console.error('  Check SUPABASE_URL, and that you ran supabase.sql in the Supabase SQL Editor.');
  if (r.status === 401 || r.status === 403) console.error('  Check that SUPABASE_KEY is the SECRET key, not the publishable one.');
  throw oops('The online database refused the request. Nothing was saved.');
}
const put = (key, value) => call('POST', '?on_conflict=key', { key, value });
const get = async (key) => (await call('GET', `?select=value&key=eq.${q(key)}`))[0]?.value;
const del = (key) => call('DELETE', `?key=eq.${q(key)}`);
// Supabase returns at most 1000 rows at a time, so keep asking until there are no more.
async function all(prefix, columns) {
  const rows = [];
  for (;;) {
    const page = await call('GET', `?select=${columns}&key=like.${q(prefix)}*&order=key&limit=500&offset=${rows.length}`);
    rows.push(...page);
    if (page.length < 500) return rows;
  }
}
const remote = {
  async load() {
    const [content, auth, messages, backups] = await Promise.all([get('content'), get('auth'), all('message:', 'value'), all('backup:', 'key')]);
    return { content, auth, messages: messages.map((r) => r.value).sort((a, b) => (a.at < b.at ? 1 : -1)), backups: backups.map((r) => r.key.slice(7)) };
  },
  saveContent: (v) => put('content', v),
  saveAuth: (v) => put('auth', v),
  saveMessage: (m) => put('message:' + m.id, m),
  removeMessage: (id) => del('message:' + id),
  saveBackup: (name, v) => put('backup:' + name, v),
  readBackup: (name) => get('backup:' + name),
  removeBackup: (name) => del('backup:' + name),
  async saveFile(name, bytes) { await put('file:' + name, bytes.toString('base64')); await local.saveFile(name, bytes); },
  // Render's free disk is wiped on every restart, so files are copied back from the database when first needed.
  async fetchFile(name) {
    if (!isFileName(name) || fs.existsSync(path.join(UPLOADS, name))) return;
    const v = await get('file:' + name);
    if (!v) return;
    const tmp = path.join(UPLOADS, `${name}.${process.hrtime.bigint()}`);
    fs.writeFileSync(tmp, Buffer.from(v, 'base64'));
    fs.renameSync(tmp, path.join(UPLOADS, name));
  },
};
if (REMOTE && !KEY) throw oops('SUPABASE_KEY is missing.');
if (KEY.startsWith('sb_publishable_')) throw oops('SUPABASE_KEY is the publishable key. Use the secret key, which starts with sb_secret_.');

module.exports = { ...(REMOTE ? remote : local), REMOTE, UPLOADS, FIRST: P('FIRST-LOGIN.txt'), isFileName };
