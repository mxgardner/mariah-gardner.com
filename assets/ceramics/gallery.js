// Ceramics gallery: open any photo full size in a <dialog>, step through
// with the arrows (buttons or keys), close with Esc, × or a click outside.
// Also plays the glaze "glint" across the hero photo once it's in view.
(() => {
  const buttons = [...document.querySelectorAll('.tile-btn[data-full]')]
    .sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index))
    .filter((b, i, all) => all.findIndex((x) => x.dataset.index === b.dataset.index) === i);
  const dialog = document.getElementById('lightbox');
  if (!dialog || !buttons.length || typeof dialog.showModal !== 'function') return;

  const img = document.getElementById('lb-img');
  const title = document.getElementById('lb-title');
  const meta = document.getElementById('lb-meta');
  const note = document.getElementById('lb-note');
  let current = 0;
  let opener = null;

  function show(i) {
    current = (i + buttons.length) % buttons.length;
    const b = buttons[current];
    const thumb = b.querySelector('img');
    img.src = b.dataset.full;
    img.alt = thumb.alt;
    title.textContent = b.dataset.title;
    meta.textContent = b.dataset.meta;
    note.textContent = b.dataset.note;
  }

  document.querySelectorAll('.tile-btn[data-full]').forEach((b) => b.addEventListener('click', () => {
    opener = b;
    show(Number(b.dataset.index));
    dialog.showModal();
  }));
  dialog.querySelector('.lb-prev').addEventListener('click', () => show(current - 1));
  dialog.querySelector('.lb-next').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  });
  // Clicking the dark backdrop (the dialog itself, not its contents) closes it.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { opener?.focus(); });

  // Swipe between photos on touch screens.
  let startX = null;
  dialog.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  dialog.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
  });

  // One glint across the hero when it first comes into view.
  const hero = document.querySelector('.hero-btn');
  if (hero && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setTimeout(() => hero.classList.add('is-glinting'), 400);
      io.disconnect();
    }, { threshold: 0.5 });
    io.observe(hero);
  }
})();
