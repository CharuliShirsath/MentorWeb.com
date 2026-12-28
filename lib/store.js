'use strict';
const fs = require('fs'), crypto = require('crypto');
const schema = require('./schema'), seed = require('./seed'), db = require('./db');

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

const cleanAll = (v) => Object.fromEntries(schema.map((s) => [s.key, clean(s.key, v[s.key] || seed[s.key])]));

// Kept in memory so pages are fast. Memory changes only after the save has worked.
const content = {};
let messages = [], auth, backupNames = [];

// Runs changes one after another so two saves can never overwrite each other.
let queue = Promise.resolve();
const locked = (fn) => (...a) => { const p = queue.then(() => fn(...a)); queue = p.catch(() => {}); return p; };

async function load() {
  const d = await db.load();
  if (d.content) Object.assign(content, cleanAll(d.content));
  messages = d.messages;
  auth = d.auth;
  backupNames = d.backups.sort().reverse();
  return d;
}
async function replace(next) {
  const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(2).toString('hex')}`;
  await db.saveBackup(name, content);
  backupNames.unshift(name);
  await db.saveContent(next);
  Object.assign(content, next);
  while (backupNames.length > 30) await db.removeBackup(backupNames.pop());
}
const save = locked(async (key, value) => {
  const v = clean(key, value);
  if (v) await replace({ ...content, [key]: v });
  return v;
});
const restore = locked(async (name) => {
  if (!backupNames.includes(name)) return false;
  await replace(cleanAll(await db.readBackup(name)));
  return true;
});
const importContent = locked((value) => replace(cleanAll(value)));

/* ---------- Applications and messages ---------- */
const inbox = {
  all: () => messages,
  add: locked(async (m) => {
    const entry = { id: crypto.randomUUID(), at: new Date().toISOString(), status: 'New', ...m }, next = [entry, ...messages];
    await db.saveMessage(entry, next);
    messages = next;
  }),
  status: locked(async (id, status) => {
    const old = messages.find((i) => i.id === id);
    if (!old) return false;
    const entry = { ...old, status }, next = messages.map((i) => (i === old ? entry : i));
    await db.saveMessage(entry, next);
    messages = next;
    return true;
  }),
  remove: locked(async (id) => {
    const next = messages.filter((i) => i.id !== id);
    await db.removeMessage(id, next);
    messages = next;
  }),
};

/* ---------- Admin password ---------- */
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64);
async function setPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex'), next = { salt, hash: hash(pw, salt).toString('hex') };
  await db.saveAuth(next);
  auth = next;
  fs.rmSync(db.FIRST, { force: true });
}
const checkPassword = (pw) => crypto.timingSafeEqual(hash(String(pw), auth.salt), Buffer.from(auth.hash, 'hex'));

async function init() {
  const d = await load();
  if (!d.content) {
    const first = cleanAll({});
    await db.saveContent(first);
    Object.assign(content, first);
  }
  if (auth) return;
  const chosen = (process.env.ADMIN_PASSWORD || '').trim();
  if (chosen && chosen.length < 10) throw new Error('ADMIN_PASSWORD must have at least 10 characters.');
  if (!chosen && db.REMOTE) throw new Error('ADMIN_PASSWORD is missing. Choose one with at least 10 characters.');
  const pw = chosen || crypto.randomBytes(9).toString('base64url');
  await setPassword(pw);
  if (!chosen) fs.writeFileSync(db.FIRST, `Admin password: ${pw}\r\nThis file is deleted when you change the password in the admin panel.\r\n`);
}

module.exports = {
  init, reload: locked(load), content, save, restore, importContent, backups: () => backupNames, inbox, setPassword, checkPassword,
  UPLOADS: db.UPLOADS, FIRST: db.FIRST, isFileName: db.isFileName, saveFile: db.saveFile, fetchFile: db.fetchFile,
};
