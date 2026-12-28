'use strict';
const app = document.getElementById('app'), toastBox = document.getElementById('toast');
let state, current = 'messages', draft = null, dirty = false, uploading = 0, ids = 0, timer;

/* ---------- Helpers ---------- */
// Builds page elements directly, so nothing typed by a visitor is ever treated as HTML.
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n) n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat(3).filter((k) => k != null && k !== false && k !== ''));
  return n;
}
function toast(text, bad) {
  toastBox.textContent = text;
  toastBox.className = bad ? 'bad' : '';
  clearTimeout(timer);
  timer = setTimeout(() => { toastBox.textContent = ''; }, bad ? 7000 : 3000);
}
async function call(method, route, data, raw) {
  let r;
  try {
    r = await fetch('/api/' + route, { method, headers: { 'X-Admin': '1' }, body: raw || (data ? JSON.stringify(data) : undefined) });
  } catch { throw new Error('Cannot reach the website. Check that it is still running, then try again.'); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const expired = r.status === 401 && route !== 'login';
  throw Object.assign(new Error(expired ? 'You have been logged out. Log in from a new tab, then save again here.' : j.error || 'Something went wrong.'), { status: r.status });
}
const guard = (fn) => async (e) => { try { await fn(e); } catch (x) { toast(x.message, true); } };
const when = (d) => new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
const button = (text, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, text);

/* ---------- Login and frame ---------- */
function login() {
  const pw = el('input', { type: 'password', id: 'pw', autocomplete: 'current-password', required: true }), err = el('p', { className: 'error', role: 'alert' });
  const onsubmit = async (e) => {
    e.preventDefault();
    err.textContent = '';
    try { await call('POST', 'login', { password: pw.value }); await start(); } catch (x) { err.textContent = x.message; }
  };
  app.replaceChildren(el('form', { className: 'login', onsubmit }, el('h1', {}, 'Admin panel'),
    el('div', { className: 'f' }, el('label', { htmlFor: 'pw' }, 'Password'), pw), err, el('button', { className: 'primary' }, 'Log in')));
  pw.focus();
}
async function start() {
  try { state = await call('GET', 'state'); } catch (e) {
    if (e.status === 401) return login();
    app.textContent = e.message;
    return;
  }
  show(current, true);
}
function mark(v = true) {
  dirty = v;
  const s = document.getElementById('saved'), b = document.getElementById('save');
  if (s) s.hidden = !v;
  if (b) b.disabled = !v || uploading > 0;
}
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

function show(key, force) {
  if (!force && dirty && !confirm('You have changes that are not saved. Leave without saving?')) return;
  current = key;
  dirty = false;
  const unread = state.messages.filter((m) => m.status === 'New').length;
  const item = (k, title, badge) => el('button', { type: 'button', onclick: () => show(k), 'aria-current': k === key ? 'page' : null }, title, badge ? el('span', { className: 'badge' }, String(badge)) : null);
  const groups = [...new Set(state.schema.map((s) => s.group))];
  const logout = guard(async () => {
    if (dirty && !confirm('You have changes that are not saved. Log out anyway?')) return;
    await call('POST', 'logout');
    dirty = false;
    login();
  });
  const scroll = document.querySelector('.side')?.scrollTop || 0;
  const main = el('main', { className: 'main' });
  const side = el('nav', { className: 'side', 'aria-label': 'Admin' }, el('strong', {}, state.content.site.name), item('messages', 'Applications', unread),
    groups.map((g) => [el('h2', {}, g), state.schema.filter((s) => s.group === g).map((s) => item(s.key, s.title))]),
    el('h2', {}, 'Account'), item('settings', 'Password and versions'), button('Log out', logout));
  app.replaceChildren(el('div', { className: 'shell' }, side, main));
  side.scrollTop = scroll;
  window.scrollTo(0, 0);
  if (state.firstLogin && key !== 'settings') main.append(el('div', { className: 'notice' }, 'You are using the first-time password.', button('Choose your own', () => show('settings'))));
  if (key === 'messages') messages(main);
  else if (key === 'settings') settings(main);
  else editor(main, state.schema.find((s) => s.key === key));
}

/* ---------- Content editor ---------- */
function editor(main, s) {
  draft = structuredClone(state.content[s.key]);
  const mine = draft;
  const save = guard(async () => {
    const sent = JSON.stringify(mine), v = await call('PUT', 'content/' + s.key, { value: mine });
    state.content[s.key] = v;
    toast('Saved. Your website is updated.');
    // Leave the screen alone if they moved on or kept typing while it was saving.
    if (draft !== mine || JSON.stringify(mine) !== sent) return;
    if (JSON.stringify(v) === sent) return mark(false);
    const y = scrollY;
    show(s.key, true);
    window.scrollTo(0, y);
  });
  main.append(
    el('div', { className: 'bar' }, el('h1', {}, s.title), el('div', {}, el('span', { id: 'saved', className: 'dirty', hidden: true }, 'Not saved yet'),
      el('a', { className: 'button', href: s.path, target: '_blank' }, 'View page'), button('Save changes', save, { id: 'save', className: 'primary', disabled: true }))),
    el('div', { className: 'fields' }, s.fields.map((f) => field(f, draft))));
}
function field(f, obj, changed = () => {}) {
  if (f.type === 'list') return list(f, obj);
  const id = 'i' + ++ids, set = (v) => { obj[f.key] = v; mark(); changed(); };
  const help = f.help ? el('p', { className: 'help', id: id + 'h' }, f.help) : null;
  const props = { id, 'aria-describedby': help ? id + 'h' : null };
  if (f.type === 'bool') return el('div', { className: 'f' }, el('label', { className: 'toggle' }, el('input', { type: 'checkbox', checked: obj[f.key], onchange: (e) => set(e.target.checked) }), f.label));
  if (f.type === 'image' || f.type === 'file') return media(f, obj, set, help);
  let input;
  if (f.type === 'long') input = el('textarea', { ...props, rows: f.key === 'body' ? 10 : 3, value: obj[f.key], oninput: (e) => set(e.target.value) });
  else if (f.type === 'select') {
    input = el('select', { ...props, onchange: (e) => set(e.target.value) }, f.options.map((o) => el('option', {}, o)));
    input.value = obj[f.key];
  } else input = el('input', { ...props, type: f.type === 'color' ? 'color' : 'text', value: obj[f.key], oninput: (e) => set(e.target.value) });
  return el('div', { className: 'f' }, el('label', { htmlFor: id }, f.label), help, input);
}

// Large phone photos are made smaller in the browser so pages stay fast.
async function shrink(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400000) return file;
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 1800 / Math.max(b.width, b.height));
    const c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) });
    c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    const o = await new Promise((r) => c.toBlob(r, 'image/webp', 0.85));
    return o && o.size < file.size ? o : file;
  } catch { return file; }
}
function media(f, obj, set, help) {
  const isFile = f.type === 'file', box = el('div', { className: 'media' });
  const pick = el('input', { type: 'file', accept: isFile ? 'application/pdf' : 'image/jpeg,image/png,image/webp,image/gif', hidden: true, 'aria-label': f.label });
  const preview = (v) => {
    if (isFile) return v ? el('a', { href: v, target: '_blank' }, 'Open current PDF') : el('span', { className: 'help' }, 'No file');
    return v ? el('img', { src: v, alt: 'Current photo' }) : el('span', { className: 'empty' }, 'No photo');
  };
  const draw = () => {
    const v = obj[f.key];
    box.replaceChildren(preview(v), button(v ? 'Replace' : 'Upload', () => pick.click()), v ? button('Remove', () => { set(''); draw(); }, { className: 'danger' }) : '', pick);
  };
  pick.addEventListener('change', async () => {
    const file = pick.files[0];
    if (!file) return;
    const b = box.querySelector('button');
    b.textContent = 'Uploading…';
    b.disabled = true;
    uploading++;
    mark(dirty);
    let url;
    try { url = (await call('POST', 'upload/' + f.type, null, isFile ? file : await shrink(file))).url; } catch (x) { toast(x.message, true); }
    uploading--;
    pick.value = '';
    // If they left this screen during the upload, there is nothing here to change.
    if (!box.isConnected) return mark(dirty);
    if (url) set(url); else mark(dirty);
    draw();
  });
  draw();
  return el('div', { className: 'f', role: 'group', 'aria-label': f.label }, el('span', { className: 'label' }, f.label), help, box);
}

const NAMES = ['name', 'title', 'label', 'q', 'text', 'caption', 'value'];
function list(f, obj) {
  const rows = el('div'), items = obj[f.key], open = new Set();
  const key = NAMES.find((k) => f.fields.some((x) => x.key === k));
  const name = (it, i) => it[key] || `${f.item} ${i + 1}`;
  const draw = (focus) => {
    rows.replaceChildren(...items.map((it, i) => {
      const title = button(name(it, i), () => { if (!open.delete(it)) open.add(it); draw(i); }, { className: 'open', 'aria-expanded': String(open.has(it)) });
      const move = (d) => { items.splice(i, 1); items.splice(i + d, 0, it); mark(); draw(i + d); };
      const remove = () => { if (confirm(`Delete "${name(it, i)}"?`)) { items.splice(i, 1); mark(); draw(); } };
      return el('div', { className: 'item' }, el('div', { className: 'ihead' }, title,
        button('Up', () => move(-1), { disabled: i === 0, 'aria-label': `Move ${name(it, i)} up` }),
        button('Down', () => move(1), { disabled: i === items.length - 1, 'aria-label': `Move ${name(it, i)} down` }),
        button('Delete', remove, { className: 'danger', 'aria-label': `Delete ${name(it, i)}` })),
      open.has(it) ? el('div', { className: 'ibody fields' }, f.fields.map((x) => field(x, it, () => { title.textContent = name(it, i); }))) : null);
    }));
    if (focus != null) rows.children[focus].querySelector('.open').focus();
  };
  const add = () => {
    const it = Object.fromEntries(f.fields.map((x) => [x.key, x.type === 'select' ? x.options[0] : '']));
    items.push(it);
    open.add(it);
    mark();
    draw();
    rows.lastChild.querySelector('.ibody input:not([type=file]), .ibody textarea')?.focus();
  };
  draw();
  return el('section', { className: 'list' }, el('h2', {}, f.label), f.help ? el('p', { className: 'help' }, f.help) : null, rows, button(`Add ${f.item.toLowerCase()}`, add, { className: 'add' }));
}

/* ---------- Applications ---------- */
let filterBy = 'All';
function messages(main) {
  const box = el('div');
  const labels = [['stage', 'I am a'], ['phone', 'Phone'], ['email', 'Email'], ['city', 'City'], ['topic', 'Needs help with'], ['message', 'Message']];
  const filter = el('select', { 'aria-label': 'Filter by status', onchange: () => { filterBy = filter.value; draw(); } }, ['All', ...state.statuses].map((s) => el('option', {}, s)));
  filter.value = filterBy;
  const card = (m) => {
    const change = guard(async () => {
      try { await call('PUT', 'messages/' + m.id, { status: status.value }); } catch (x) { status.value = m.status; throw x; }
      m.status = status.value;
      show('messages', true);
    });
    const status = el('select', { 'aria-label': `Status of ${m.name}`, onchange: change }, state.statuses.map((s) => el('option', {}, s)));
    status.value = m.status;
    const remove = guard(async () => {
      if (!confirm(`Delete the entry from ${m.name}? This cannot be undone.`)) return;
      await call('DELETE', 'messages/' + m.id);
      state.messages = state.messages.filter((x) => x !== m);
      show('messages', true);
    });
    return el('article', { className: 'msg' },
      el('header', {}, el('div', {}, el('h2', {}, m.name), el('p', { className: 'help' }, `${m.kind}, ${when(m.at)}`)), el('div', { className: 'row' }, status, button('Delete', remove, { className: 'danger' }))),
      el('dl', {}, labels.filter(([k]) => m[k]).map(([k, l]) => [el('dt', {}, l), el('dd', {}, m[k])])));
  };
  const draw = () => {
    const shown = state.messages.filter((m) => filterBy === 'All' || m.status === filterBy);
    box.replaceChildren(...shown.map(card));
    if (!shown.length) box.append(el('p', {}, state.messages.length ? 'Nothing with this status.' : 'No applications yet. Anything sent through the Apply and Contact pages will appear here.'));
  };
  main.append(el('div', { className: 'bar' }, el('h1', {}, 'Applications and messages'), el('div', {}, filter, el('a', { className: 'button', href: '/api/messages.csv' }, 'Download for Excel'))), box);
  draw();
}

/* ---------- Password and versions ---------- */
function settings(main) {
  const input = (label, auto) => {
    const id = 'i' + ++ids, i = el('input', { id, type: 'password', autocomplete: auto, required: true });
    return [i, el('div', { className: 'f' }, el('label', { htmlFor: id }, label), i)];
  };
  const [now, nowField] = input('Current password', 'current-password'), [next, nextField] = input('New password, at least 10 characters', 'new-password');
  const onsubmit = guard(async (e) => {
    e.preventDefault();
    await call('POST', 'password', { current: now.value, next: next.value });
    state.firstLogin = false;
    now.value = next.value = '';
    toast('Password changed.');
  });
  const versions = el('div', { className: 'panel' }, el('h2', {}, 'Earlier versions'),
    el('p', { className: 'help' }, 'A copy is kept each time you save, up to 30. Restoring one changes all website content back to that moment. Applications are not affected.'));
  const pick = el('input', { type: 'file', accept: '.json', hidden: true, 'aria-label': 'Website copy' });
  const upload = button('Upload a copy', () => pick.click());
  pick.addEventListener('change', guard(async () => {
    const file = pick.files[0];
    if (!file || !confirm('Replace all content on this website with the content in this file?')) { pick.value = ''; return; }
    upload.disabled = true;
    upload.textContent = 'Uploading…';
    try {
      await call('POST', 'import', null, file);
      state = await call('GET', 'state');
      show('settings', true);
      toast('Done. Your website now has the content from that file.');
    } finally { pick.value = ''; upload.disabled = false; upload.textContent = 'Upload a copy'; }
  }));
  const copy = el('div', { className: 'panel' }, el('h2', {}, 'Copy your website'),
    el('p', { className: 'help' }, 'Download all content and photos as one file, to keep as a backup or to upload to your website on another server. It does not include applications or your password.'),
    el('div', { className: 'row' }, el('a', { className: 'button', href: '/api/export' }, 'Download a copy'), upload, pick));
  main.append(el('div', { className: 'bar' }, el('h1', {}, 'Password and versions')),
    el('form', { className: 'panel', onsubmit }, el('h2', {}, 'Change password'), nowField, nextField, el('div', {}, el('button', { className: 'primary' }, 'Change password'))), copy, versions);
  guard(async () => {
    const all = await call('GET', 'backups');
    if (!all.length) versions.append(el('p', {}, 'None yet.'));
    for (const n of all) {
      const at = new Date(n.replace(/^(.{10}T\d\d)-(\d\d)-(\d\d)-(\d{3}Z).*/, '$1:$2:$3.$4')).toLocaleString([], { dateStyle: 'medium', timeStyle: 'medium' });
      const restore = guard(async () => {
        if (!confirm(`Change the whole website back to how it was before ${at}?`)) return;
        await call('POST', 'restore', { name: n });
        state = await call('GET', 'state');
        show('settings', true);
        toast('Earlier version restored.');
      });
      versions.append(el('div', { className: 'version' }, el('span', {}, `Before the change on ${at}`), button('Restore', restore)));
    }
  })();
}

start();
