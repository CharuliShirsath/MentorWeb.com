document.documentElement.classList.add('js');
const button = document.querySelector('.menu'), nav = document.getElementById('nav');
const toggle = (open) => { nav.classList.toggle('open', open); button.setAttribute('aria-expanded', open); };
button.addEventListener('click', () => toggle(!nav.classList.contains('open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); button.focus(); }
});
// After a form is sent back with mistakes, go straight to the first one.
document.querySelector('[aria-invalid]')?.focus();

/* ---------- Motion ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const moving = document.documentElement.classList.contains('motion') && !calm.matches;

// Pause and play for the banner drawing.
const scene = document.querySelector('.scene');
scene?.querySelector('.pause')?.addEventListener('click', (e) => { e.target.textContent = scene.classList.toggle('stopped') ? 'Play' : 'Pause'; });

for (const box of document.querySelectorAll('.slider')) {
  const track = box.querySelector('.track'), controls = box.querySelector('.controls'), bar = box.querySelector('.progress span'), pause = box.querySelector('.pause');
  let playing = 'auto' in box.dataset && moving, over = false, seen = false;
  const end = () => track.scrollWidth - track.clientWidth;
  const go = (d) => {
    const step = track.children[1].offsetLeft - track.children[0].offsetLeft;
    let x = track.scrollLeft + d * step;
    if (d > 0 && track.scrollLeft >= end() - 4) x = 0;
    if (d < 0 && track.scrollLeft <= 4) x = end();
    track.scrollTo({ left: x, behavior: moving ? 'smooth' : 'auto' });
  };
  const play = (on) => { playing = on; if (pause) pause.textContent = on ? 'Pause' : 'Play'; };
  const update = () => {
    controls.hidden = end() < 5; // everything already fits
    const width = track.clientWidth / track.scrollWidth;
    bar.style.width = width * 100 + '%';
    bar.style.marginLeft = (track.scrollLeft / track.scrollWidth) * 100 + '%';
  };
  for (const b of box.querySelectorAll('[data-go]')) b.addEventListener('click', () => { play(false); go(+b.dataset.go); });
  if (pause && !moving) pause.remove();
  pause?.addEventListener('click', () => play(!playing));
  track.addEventListener('pointerdown', () => play(false));
  track.addEventListener('scroll', update, { passive: true });
  box.addEventListener('mouseenter', () => { over = true; });
  box.addEventListener('mouseleave', () => { over = false; });
  new ResizeObserver(update).observe(track);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: 0.4 }).observe(track);
  // Waits while someone is reading: pointer on the cards, keyboard inside them, or another tab open.
  setInterval(() => { if (playing && seen && !over && !document.hidden && !track.matches(':focus-within') && end() > 4) go(1); }, 4000);
}

if (moving) {
  // Cards further down the page arrive as you reach them.
  const watch = new IntersectionObserver((list) => {
    for (const { isIntersecting, target } of list) if (isIntersecting) { watch.unobserve(target); target.classList.add('arrive'); target.classList.remove('wait'); setTimeout(() => target.classList.remove('arrive'), 1600); }
  }, { threshold: 0.15 });
  for (const li of document.querySelectorAll('.benefits li, .steps li, .worries li, .program, .advisor')) {
    if (li.getBoundingClientRect().top < innerHeight) continue;
    li.style.setProperty('--i', [...li.parentNode.children].indexOf(li) % 4);
    li.classList.add('wait');
    watch.observe(li);
  }
  // Numbers count up once. The text you typed, such as "800+", is always what remains.
  const count = new IntersectionObserver((list) => {
    for (const { isIntersecting, target } of list) {
      if (!isIntersecting) continue;
      count.unobserve(target);
      const text = target.textContent, m = /^(\D*)(\d+)(\D*)$/.exec(text), start = performance.now();
      if (!m || +m[2] < 5) continue;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / 1300);
        target.textContent = t < 1 ? m[1] + Math.round(m[2] * (1 - (1 - t) ** 3)) + m[3] : text;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll('.stats dd').forEach((d) => count.observe(d));
}

/* ---------- Search and back to top ---------- */
for (const box of document.querySelectorAll('[data-search]')) {
  const input = box.querySelector('input'), note = box.querySelector('p'), items = [...document.querySelectorAll(box.dataset.search)];
  box.hidden = false;
  input.addEventListener('input', () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const i of items) { const text = i.textContent.toLowerCase(); i.hidden = !words.every((w) => text.includes(w)); if (!i.hidden) n++; }
    note.textContent = !words.length ? '' : n ? `${n} found` : 'Nothing found. Try a shorter word.';
  });
}
const top_ = document.querySelector('.totop');
top_.addEventListener('click', () => { scrollTo({ top: 0, behavior: moving ? 'smooth' : 'auto' }); document.querySelector('.brand').focus({ preventScroll: true }); });
addEventListener('scroll', () => { top_.hidden = scrollY < 900; }, { passive: true });
