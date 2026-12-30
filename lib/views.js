'use strict';
const { content: c } = require('./store');

/* ---------- Helpers ---------- */
// Every value placed in an html`` template is escaped unless it came from html`` itself.
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const out = (v) => (v == null || v === false || v === '' ? '' : Array.isArray(v) ? v.map(out).join('') : v instanceof Raw ? v.s : esc(v));
const html = (p, ...v) => new Raw(p.reduce((a, s, i) => a + out(v[i - 1]) + s));

const url = (u) => (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(u || '') ? u : '#');
const ext = (u) => (/^https?:/i.test(u) ? html` target="_blank" rel="noopener"` : '');
const digits = (s) => s.replace(/\D/g, '');
const tel = (s) => 'tel:' + s.replace(/[^\d+]/g, '');
const count = (s, d) => { const n = parseInt(s, 10); return n >= 0 ? n : d; };

// Picks readable text for whichever brand colours are chosen.
function on(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => { const n = parseInt(hex.slice(i, i + 2), 16) / 255; return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#0d1b26' : '#ffffff';
}

function inline(s) {
  return new Raw(esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, u) => `<a href="${url(u)}">${a}</a>`));
}
function rich(s) {
  const o = [];
  let para = [], items = [];
  const flush = () => {
    if (para.length) o.push(html`<p>${para.map((l, i) => html`${i ? html`<br>` : ''}${inline(l)}`)}</p>`);
    if (items.length) o.push(html`<ul>${items.map((l) => html`<li>${inline(l)}</li>`)}</ul>`);
    para = []; items = [];
  };
  for (const l of (s || '').split(/\r?\n/)) {
    if (!l.trim()) flush();
    else if (l.startsWith('## ')) { flush(); o.push(html`<h2>${inline(l.slice(3))}</h2>`); }
    else if (l.startsWith('- ')) { if (para.length) flush(); items.push(l.slice(2)); }
    else { if (items.length) flush(); para.push(l); }
  }
  flush();
  return o;
}

/* ---------- Shared pieces ---------- */
const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase();
const photo = (src, name, cls = '') => (src
  ? html`<img class="photo ${cls}" src="${src}" alt="${name}" loading="lazy">`
  : html`<div class="photo blank ${cls}" aria-hidden="true">${initials(name || '')}</div>`);
const cta = (cls = '') => c.site.ctaLabel && html`<a class="btn ${cls}" href="${url(c.site.ctaLink)}">${c.site.ctaLabel}</a>`;
const head = (h, i, extra) => html`<div class="head"><div><h2>${h}</h2>${i && html`<p>${i}</p>`}</div>${extra}</div>`;
const more = (href, text) => html`<a class="more" href="${href}">${text}</a>`;
const pageHead = (h, i, extra) => html`<div class="pagehead"><div class="wrap"><h1>${h}</h1>${i && html`<p>${i}</p>`}${extra}</div></div>`;

const mentorCard = (m, full) => html`<li class="person">${photo(m.photo, m.name)}<div>
  ${full ? html`<h2>${m.name}</h2>` : html`<h3>${m.name}</h3>`}${m.role && html`<p class="role">${m.role}</p>`}<p>${m.college}</p>
  ${full && m.quote && html`<blockquote>${m.quote}</blockquote>`}</div></li>`;

const advisors = () => c.advisors.items.length > 0 && html`<section class="wrap">${head(c.advisors.heading, c.advisors.intro)}
  <ul class="grid three">${c.advisors.items.map((a) => html`<li class="advisor">${photo(a.photo, a.name, 'small')}<h3>${a.name}</h3><p class="role">${a.role}</p><p>${a.org}</p>
  ${a.credentials && html`<ul class="creds">${a.credentials.split('\n').filter((l) => l.trim()).map((l) => html`<li>${l}</li>`)}</ul>`}</li>`)}</ul></section>`;

const steps = () => html`<section class="tint"><div class="wrap">${head(c.steps.heading, c.steps.intro)}
  <ol class="steps">${c.steps.items.map((s) => html`<li><h3>${s.title}</h3><p class="role">${s.time}</p><p>${s.text}</p></li>`)}</ol></div></section>`;

const programs = () => html`<section class="wrap">${head(c.programs.heading)}
  <ul class="grid three">${c.programs.items.map((p) => html`<li class="card program">${p.image && html`<img src="${p.image}" alt="" loading="lazy">`}<div><h3>${p.title}</h3><p>${p.text}</p>
  <dl>${p.format && html`<dt>Format</dt><dd>${p.format}</dd>`}${p.time && html`<dt>Time</dt><dd>${p.time}</dd>`}</dl></div></li>`)}</ul></section>`;

const storyCard = (s) => html`<li class="card story"><blockquote>${s.quote}</blockquote>
  <div class="by">${photo(s.photo, s.name, 'avatar')}<div><strong>${s.name}</strong><span>${s.detail}</span></div></div>
  ${s.body && more('/stories/' + encodeURIComponent(s.slug), `Read the story of ${s.name}`)}</li>`;

const faqList = (items) => html`<div class="faqs">${items.map((f) => html`<details><summary>${f.q}</summary><div class="prose">${rich(f.a)}</div></details>`)}</div>`;
const faqs = (items, link) => html`<section class="wrap split">${head(c.faqs.heading, c.faqs.intro, link)}${faqList(items)}</section>`;

// A row of cards that slides. Without JavaScript it is still a row you can scroll.
const arrow = (d) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const slider = (name, cards, cls) => html`<div class="slider ${cls}"${c.motion.autoplay && html` data-auto`}><ul class="track" tabindex="0" aria-label="${name}">${cards}</ul>
  <div class="controls" hidden><div class="progress" aria-hidden="true"><span></span></div>${c.motion.autoplay && html`<button type="button" class="pause">Pause</button>`}
  <button type="button" class="round" data-go="-1" aria-label="Previous: ${name}">${arrow('M15 5l-7 7 7 7')}</button><button type="button" class="round" data-go="1" aria-label="Next: ${name}">${arrow('M9 5l7 7-7 7')}</button></div></div>`;

// A search box for a list on the same page. site.js shows it and does the filtering.
const search = (label, target, items) => items.length > 3 && html`<div class="search" data-search="${target}" hidden><label for="q">${label}</label><input type="search" id="q" autocomplete="off"><p role="status"></p></div>`;

// Shown until a banner photo is added: a student and a mentor talk, then the week gets planned.
const drawing = () => html`<div class="scene"><svg viewBox="0 0 1160 580" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <g class="person-a"><circle cx="300" cy="330" r="52"/><path d="M190 580c0-108 46-172 110-172s110 64 110 172v20H190z"/></g>
  <g class="person-b"><circle cx="860" cy="330" r="52"/><path d="M750 580c0-108 46-172 110-172s110 64 110 172v20H750z"/></g>
  <g class="talk one"><path d="M210 128h170a22 22 0 0 1 22 22v62a22 22 0 0 1-22 22h-54l-22 26-8-26h-86a22 22 0 0 1-22-22v-62a22 22 0 0 1 22-22z"/><path class="line" d="M222 166h146M222 196h92"/></g>
  <g class="talk two"><path d="M780 128h170a22 22 0 0 1 22 22v62a22 22 0 0 1-22 22h-86l-8 26-22-26h-54a22 22 0 0 1-22-22v-62a22 22 0 0 1 22-22z"/><path class="line" d="M792 166h146M792 196h112"/></g>
  <g class="plan"><rect x="452" y="136" width="256" height="356" rx="22"/><path class="top-line" d="M484 184h112"/>
  ${[0, 1, 2, 3, 4].map((i) => html`<g transform="translate(484 ${226 + i * 50})"><rect class="box" width="30" height="30" rx="9"/><path class="task" d="M50 15h${[128, 96, 138, 108, 120][i]}"/><path class="tick" style="--i:${i}" pathLength="1" d="M8 16l5 6 10-13"/></g>`)}</g>
  </svg>${c.motion.animate && html`<button type="button" class="pause">Pause</button>`}</div>`;

/* ---------- Page frame ---------- */
function layout({ title, description, path, body, noCta, status }) {
  const s = c.site, k = c.contact;
  const columns = [...new Set(c.menu.footer.map((l) => l.column))];
  const socials = [['Instagram', k.instagram], ['YouTube', k.youtube], ['Facebook', k.facebook], ['LinkedIn', k.linkedin]].filter((i) => i[1]);
  const brand = html`<a class="brand" href="/">${s.logo ? html`<img src="${s.logo}" alt="">` : html`<span class="mark" aria-hidden="true">${initials(s.name).slice(0, 1)}</span>`}<span>${s.name}</span></a>`;
  const page = html`<html lang="en"${c.motion.animate && html` class="motion"`}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title ? `${title} | ${s.name}` : s.name}</title>
<meta name="description" content="${description || s.description}">
<meta property="og:title" content="${title || s.name}"><meta property="og:description" content="${description || s.description}">
<meta name="theme-color" content="${s.dark}">${s.logo && html`<link rel="icon" href="${s.logo}">`}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap">
<link rel="stylesheet" href="/public/site.css">
<style>:root{--dark:${s.dark};--on-dark:${on(s.dark)};--accent:${s.accent};--on-accent:${on(s.accent)}}</style></head><body>
<a class="skip" href="#main">Skip to content</a>${s.announcement && html`<p class="announce">${s.announcement}</p>`}
<header class="top"><div class="wrap">${brand}<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${c.menu.header.map((l) => html`<a href="${url(l.link)}"${ext(l.link)}${l.link === path && html` aria-current="page"`}>${l.label}</a>`)}${cta('small')}</nav></div></header>
<main id="main">${body}${!noCta && c.finalCta.show && html`<section class="closing"><div class="wrap"><h2>${c.finalCta.heading}</h2><p>${c.finalCta.text}</p>${cta()}${c.finalCta.note && html`<p class="note">${c.finalCta.note}</p>`}</div></section>`}</main>
<footer><div class="wrap cols"><div>${brand}<p class="tag">${s.tagline}</p><p>${s.footerText}</p></div>
${columns.map((col) => html`<nav aria-label="${col}"><h2>${col}</h2>${c.menu.footer.filter((l) => l.column === col).map((l) => html`<a href="${url(l.link)}"${ext(l.link)}>${l.label}</a>`)}</nav>`)}</div>
<div class="wrap base"><p>${s.copyright}</p><p>${k.email && html`<a href="mailto:${k.email}">${k.email}</a>`}${k.phone && html`<a href="${tel(k.phone)}">${k.phone}</a>`}${socials.map(([n, u]) => html`<a href="${url(u)}"${ext(u)}>${n}</a>`)}</p></div></footer>
${k.whatsapp && html`<a class="wa" href="https://wa.me/${digits(k.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`}
<button type="button" class="totop" aria-label="Back to top" hidden>${arrow('M5 15l7-7 7 7')}</button>
<script src="/public/site.js" defer></script></body></html>`;
  return { status: status || 200, body: '<!DOCTYPE html>' + page };
}

/* ---------- Home ---------- */
function home() {
  const h = c.hero, f = c.founder, m = c.mentors, s = c.stories, q = c.faqs;
  const results = c.results.items.filter((i) => i.image);
  return layout({ path: '/', body: html`
<section class="hero"><div class="wrap">${h.eyebrow && html`<p class="eyebrow">${h.eyebrow}</p>`}<h1>${h.title}</h1><p class="lead">${h.text}</p>
  ${h.points.length > 0 && html`<ul class="points">${h.points.map((p) => html`<li>${p.text}</li>`)}</ul>`}
  <div class="actions">${cta()}${h.secondLabel && html`<a class="btn ghost" href="${url(h.secondLink)}">${h.secondLabel}</a>`}</div>
  ${h.note && html`<p class="note">${h.note}</p>`}</div></section>
<div class="wrap heroimg">${h.image ? html`<img src="${h.image}" alt="">` : drawing()}</div>
${h.stats.length > 0 && html`<dl class="wrap stats">${h.stats.map((i) => html`<div><dt>${i.label}</dt><dd>${i.value}</dd></div>`)}</dl>`}
${c.worries.show && html`<section class="wrap split">${head(c.worries.heading, c.worries.intro)}<ul class="worries">${c.worries.items.map((i) => html`<li>${i.text}</li>`)}</ul></section>`}
${c.benefits.show && html`<section class="tint"><div class="wrap">${head(c.benefits.heading)}<ul class="grid three benefits">${c.benefits.items.map((i) => html`<li><h3>${i.title}</h3><p>${i.text}</p></li>`)}</ul></div></section>`}
${f.show && html`<section class="wrap founder"><figure>${photo(f.photo, f.name, 'tall')}<figcaption><strong>${f.name}</strong> ${f.role}</figcaption></figure>
  <div><h2>${f.heading}</h2><div class="prose">${rich(f.body)}</div>${f.promises.length > 0 && html`<div class="promises"><h3>${f.promisesHeading}</h3><ul>${f.promises.map((p) => html`<li>${p.text}</li>`)}</ul></div>`}</div></section>`}
${c.results.show && results.length > 0 && html`<section class="results"><div class="wrap">${head(c.results.heading)}</div>
  <ul tabindex="0" aria-label="${c.results.heading}">${results.map((i) => html`<li><img src="${i.image}" alt="${i.caption || 'Student result'}" loading="lazy">${i.caption && html`<p>${i.caption}</p>`}</li>`)}</ul></section>`}
${m.show && m.items.length > 0 && html`<section class="tint"><div class="wrap">${head(m.heading, m.intro, more('/mentors', 'See all mentors'))}${slider(m.heading, m.items.slice(0, count(m.homeCount, 8)).map((i) => mentorCard(i)), 'of-three')}</div></section>`}
${c.advisors.show && advisors()}
${c.steps.show && steps()}
${s.show && s.items.length > 0 && html`<section class="wrap">${head(s.heading, s.intro, more('/stories', 'See all stories'))}${slider(s.heading, s.items.slice(0, count(s.homeCount, 3)).map(storyCard), 'of-two')}</section>`}
${c.programs.show && programs()}
${q.show && q.items.length > 0 && faqs(q.items.slice(0, count(q.homeCount, 5)), more('/faqs', 'See all questions'))}` });
}

/* ---------- Forms ---------- */
// One form field, with its error message tied to it for screen readers.
function field(o, name, label, { type = 'text', required, options, area, auto } = {}) {
  const v = o.values[name] || '', e = o.errors[name], id = 'f-' + name;
  const attrs = html` id="${id}" name="${name}"${required && html` required`}${auto && html` autocomplete="${auto}"`}${e && html` aria-invalid="true" aria-describedby="${id}-e"`}`;
  let input;
  if (options) input = html`<select${attrs}><option value="">Choose one</option>${options.map((i) => html`<option${i === v && html` selected`}>${i}</option>`)}</select>`;
  else if (area) input = html`<textarea${attrs} rows="5" maxlength="4000">${v}</textarea>`;
  else input = html`<input type="${type}"${attrs} value="${v}" maxlength="200">`;
  return html`<div class="field"><label for="${id}">${label}${!required && html` <span>optional</span>`}</label>${input}${e && html`<p class="error" id="${id}-e">${e}</p>`}</div>`;
}
const trap = html`<div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>`;
const formError = (o) => o.errors.form && html`<p class="error" role="alert">${o.errors.form}</p>`;
const EMPTY = { values: {}, errors: {} };

function join(o = EMPTY) {
  const j = c.join;
  return layout({ title: j.heading, description: j.intro, path: '/join', noCta: true, status: o.status, body: html`${pageHead(j.heading, j.intro)}<section class="wrap formpage">
${o.sent ? html`<div class="sent" role="status"><h2>Application sent</h2><p>${j.thanks}</p></div>` : html`<form method="post" action="/join" class="card">${formError(o)}${trap}
${field(o, 'name', 'Full name', { required: true, auto: 'name' })}
${field(o, 'stage', 'I am a', { required: true, options: j.stages.map((i) => i.text) })}
${field(o, 'phone', 'Phone or WhatsApp number', { type: 'tel', required: true, auto: 'tel' })}
${field(o, 'email', 'Email', { type: 'email', auto: 'email' })}
${field(o, 'city', 'City or district', { required: true })}
${field(o, 'topic', 'Where do you need help?', { options: j.topics.map((i) => i.text) })}
${field(o, 'message', 'What should your mentor know?', { area: true })}
<div class="field check"><label><input type="checkbox" name="consent" value="yes" required${o.values.consent && html` checked`}> <span>${j.consent || 'You may contact me about this application.'}</span></label>${o.errors.consent && html`<p class="error">${o.errors.consent}</p>`}</div>
<div><button class="btn">${j.submitLabel || 'Send application'}</button></div></form>`}
<aside><h2>${j.nextHeading}</h2><ol class="next">${j.next.map((n) => html`<li><h3>${n.title}</h3><p>${n.text}</p></li>`)}</ol></aside></section>` });
}

function contact(o = EMPTY) {
  const k = c.contact;
  const ways = [
    ['Email', k.email, 'mailto:' + k.email], ['Phone', k.phone, tel(k.phone)],
    ['WhatsApp', k.whatsapp && '+' + digits(k.whatsapp), 'https://wa.me/' + digits(k.whatsapp)],
    ['Instagram', k.instagram && 'Follow us', k.instagram], ['YouTube', k.youtube && 'Watch our videos', k.youtube],
    ['Facebook', k.facebook && 'Visit our page', k.facebook], ['LinkedIn', k.linkedin && 'Connect with us', k.linkedin],
  ].filter((w) => w[1]);
  return layout({ title: k.heading, description: k.intro, path: '/contact', noCta: true, status: o.status, body: html`${pageHead(k.heading, k.intro)}<section class="wrap formpage">
${o.sent ? html`<div class="sent" role="status"><h2>Message sent</h2><p>Thank you. We will reply as soon as we can.</p></div>` : html`<form method="post" action="/contact" class="card">${formError(o)}${trap}
${field(o, 'name', 'Full name', { required: true, auto: 'name' })}
${field(o, 'email', 'Email', { type: 'email', required: true, auto: 'email' })}
${field(o, 'phone', 'Phone', { type: 'tel', auto: 'tel' })}
${field(o, 'stage', 'I am a', { required: true, options: ['Student', 'Parent or guardian', 'Future mentor', 'Someone else'] })}
${field(o, 'message', 'Message', { required: true, area: true })}
<div><button class="btn">Send message</button></div></form>`}
<aside><h2>Reach us directly</h2><dl class="ways">${ways.map(([n, v, u]) => html`<dt>${n}</dt><dd><a href="${url(u)}"${ext(u)}>${v}</a></dd>`)}${k.address && html`<dt>Address</dt><dd class="pre">${k.address}</dd>`}</dl></aside></section>` });
}

/* ---------- Everything else ---------- */
const article = (o) => layout({ title: o.title, description: o.intro, path: o.path, body: html`${pageHead(o.title, o.intro, o.back)}
<article class="wrap article">${o.image && html`<img src="${o.image}" alt="">`}<div class="prose">${rich(o.body)}</div>${o.file && html`<p><a class="btn" href="${o.file}" target="_blank" rel="noopener">Download PDF</a></p>`}</article>${o.after}` });

const listPage = (path, title, description, body) => layout({ title, description, path, body: html`${pageHead(title, description)}${body}` });

function page(p) {
  switch (p) {
    case '/': return home();
    case '/join': return join();
    case '/contact': return contact();
    case '/mentorship': return listPage(p, c.programs.pageHeading, c.programs.pageIntro, html`${programs()}${steps()}`);
    case '/mentors': return listPage(p, c.mentors.heading, c.mentors.intro, html`<section class="wrap">${search('Search by name or college', '.person', c.mentors.items)}<ul class="grid three">${c.mentors.items.map((m) => mentorCard(m, true))}</ul></section>`);
    case '/stories': return listPage(p, c.stories.heading, c.stories.intro, html`<section class="wrap"><ul class="grid three">${c.stories.items.map(storyCard)}</ul></section>`);
    case '/faqs': return listPage(p, c.faqs.heading, c.faqs.intro, html`<section class="wrap narrow">${search('Search the questions', '.faqs details', c.faqs.items)}${faqList(c.faqs.items)}</section>`);
    case '/resources': return listPage(p, c.resources.heading, c.resources.intro, html`<section class="wrap"><ul class="rows">${c.resources.items.map((r) => html`<li><p class="role">${r.type}</p><div><h2><a href="/resources/${encodeURIComponent(r.slug)}">${r.title}</a></h2><p>${r.text}</p></div></li>`)}</ul></section>`);
  }
  const parts = p.slice(1).split('/'), [a, b] = parts;
  if (parts.length === 2 && a === 'stories') {
    const s = c.stories.items.find((i) => i.slug === b && i.body);
    if (s) return article({ title: s.title || s.name, intro: [s.name, s.detail].filter(Boolean).join(', '), image: s.photo, body: s.body, path: p, back: more('/stories', 'All stories') });
  }
  if (parts.length === 2 && a === 'resources') {
    const r = c.resources.items.find((i) => i.slug === b);
    if (r) return article({ title: r.title, intro: r.text, body: r.body, file: r.file, path: p, back: more('/resources', 'All resources') });
  }
  if (parts.length === 1) {
    const g = c.pages.items.find((i) => i.slug === a);
    if (g) return article({ ...g, path: p, after: g.extra === 'Advisors' ? advisors() : g.extra === 'FAQs' && faqs(c.faqs.items) });
  }
  return layout({ title: 'Page not found', path: p, noCta: true, status: 404, body: pageHead('Page not found', 'This page may have been moved or renamed.', more('/', 'Go to the home page')) });
}
module.exports = { page, join, contact };
