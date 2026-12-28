'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const schema = require('./schema'), seed = require('./seed');

const DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const UPLOADS = path.join(DIR, 'uploads'), BACKUPS = path.join(DIR, 'backups');
for (const d of [UPLOADS, BACKUPS]) fs.mkdirSync(d, { recursive: true });
const P = (f) => path.join(DIR, f);

// Write to a temporary file first so a crash can never leave half a file behind.
function write(f, value) {
  fs.writeFileSync(P(f + '.tmp'), JSON.stringify(value, null, 2));
  fs.renameSync(P(f + '.tmp'), P(f));
}
// A damaged file stops the server rather than being silently replaced with sample data.
const read = (f, fallback) => (fs.existsSync(P(f)) ? JSON.parse(fs.readFileSync(P(f), 'utf8')) : fallback);

/* ---------- Website content ---------- */
const RESERVED = ['', 'mentorship', 'mentors', 'stories', 'resources', 'faqs', 'join', 'contact', 'admin', 'api', 'uploads', 'public'];
const slugify = (s) => s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80);

function cleanField(f, v) {
  if (f.type === 'bool') return v === true;
  if (f.type === 'list') return (Array.isArray(v) ? v : []).slice(0, 1000).map((i) => cleanFields(f.fields, i));
  const s = typeof v === 'string' ? v.trim().slice(0, 100000) : '';
  if (f.type === 'color') return /^#[0-9a-f]{6}$/i.test(s) ? s : '#14304a';
  if (f.type === 'image' || f.type === 'file') return /^\/uploads\/[a-z0-9]+\.[a-z]+$/.test(s) ? s : '';
  if (f.type === 'select') return f.options.includes(s) ? s : f.options[0];
  return s;
}
function cleanFields(fields, v) {
  const o = v && typeof v === 'object' ? v : {};
  return Object.fromEntries(fields.map((f) => [f.key, cleanField(f, o[f.key])]));
}
function clean(key, value) {
  const s = schema.find((d) => d.key === key);
  if (!s) return null;
  const out = cleanFields(s.fields, value);
  if (['pages', 'stories', 'resources'].includes(key)) {
    const used = new Set(key === 'pages' ? RESERVED : ['']);
    for (const i of out.items) {
      if (key === 'stories' && !i.body && !i.slug) continue;
      const base = slugify(i.slug || i.title || i.name || '') || 'page';
      let slug = base, n = 2;
      while (used.has(slug)) slug = `${base}-${n++}`;
      used.add(slug);
      i.slug = slug;
    }
  }
  return out;
}

const saved = read('content.json', {});
const content = Object.fromEntries(schema.map((s) => [s.key, clean(s.key, saved[s.key] || seed[s.key])]));
if (!fs.existsSync(P('content.json'))) write('content.json', content);

const backups = () => fs.readdirSync(BACKUPS).filter((f) => /^[\w-]+\.json$/.test(f)).sort().reverse();
function backup() {
  const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(2).toString('hex')}.json`;
  fs.writeFileSync(path.join(BACKUPS, name), JSON.stringify(content));
  for (const old of backups().slice(30)) fs.unlinkSync(path.join(BACKUPS, old));
}
function save(key, value) {
  const v = clean(key, value);
  if (!v) return null;
  backup();
  content[key] = v;
  write('content.json', content);
  return v;
}
function restore(name) {
  if (!backups().includes(name)) return false;
  const old = JSON.parse(fs.readFileSync(path.join(BACKUPS, name), 'utf8'));
  backup();
  for (const s of schema) if (old[s.key]) content[s.key] = clean(s.key, old[s.key]);
  write('content.json', content);
  return true;
}

/* ---------- Applications and messages ---------- */
let messages = read('messages.json', []);
const inbox = {
  all: () => messages,
  add(m) {
    messages.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), status: 'New', ...m });
    write('messages.json', messages);
  },
  status(id, status) {
    const m = messages.find((i) => i.id === id);
    if (!m) return false;
    m.status = status;
    write('messages.json', messages);
    return true;
  },
  remove(id) {
    messages = messages.filter((i) => i.id !== id);
    write('messages.json', messages);
  },
};

/* ---------- Admin password ---------- */
const FIRST = P('FIRST-LOGIN.txt');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64);
function setPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  write('auth.json', { salt, hash: hash(pw, salt).toString('hex') });
  if (fs.existsSync(FIRST)) fs.unlinkSync(FIRST);
}
function checkPassword(pw) {
  const a = read('auth.json');
  return crypto.timingSafeEqual(hash(String(pw), a.salt), Buffer.from(a.hash, 'hex'));
}
if (!fs.existsSync(P('auth.json'))) {
  const pw = crypto.randomBytes(9).toString('base64url');
  setPassword(pw);
  fs.writeFileSync(FIRST, `Admin password: ${pw}\r\nThis file is deleted when you change the password in the admin panel.\r\n`);
}

module.exports = { UPLOADS, FIRST, content, save, backups, restore, inbox, setPassword, checkPassword };
