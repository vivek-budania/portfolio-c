const companion = document.querySelector('.portfolio-companion');
const summary = companion.querySelector('summary');

companion.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !companion.open) return;
  companion.open = false;
  summary.focus({ preventScroll: true });
});

companion.querySelector('a').addEventListener('click', () => {
  companion.open = false;
  document.getElementById('contact').focus({ preventScroll: true });
});
