document.documentElement.classList.add('js');
const button = document.querySelector('.menu'), nav = document.getElementById('nav');
const toggle = (open) => { nav.classList.toggle('open', open); button.setAttribute('aria-expanded', open); };
button.addEventListener('click', () => toggle(!nav.classList.contains('open')));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggle(false); button.focus(); }
});
// After a form is sent back with mistakes, go straight to the first one.
document.querySelector('[aria-invalid]')?.focus();
