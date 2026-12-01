// Retro TV on the Filmmaking page: changing the channel changes the film.
// The channel guide buttons hold each film's Vimeo id; the dial, the +/−
// buttons, and the guide all call tune(). Without JavaScript the TV still
// plays channel 1 and every film's details stay listed below it.
(() => {
  const screen = document.getElementById('tv-screen');
  const player = document.getElementById('tv-player');
  const osd = document.getElementById('tv-osd');
  const knob = document.getElementById('tv-knob');
  const status = document.getElementById('tv-status');
  const guide = [...document.querySelectorAll('.guide-item')];
  const details = [...document.querySelectorAll('.tv-film')];
  if (!screen || !player || !guide.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const QUERY = '?dnt=1&title=0&byline=0&portrait=0&autoplay=1';
  const DIAL_ANGLES = [-50, 0, 50];
  let current = 0;
  let osdTimer, swapTimer, staticTimer;

  document.documentElement.classList.add('js-tv');

  function showDetails(i) {
    details.forEach((d) => d.classList.toggle('is-active', Number(d.dataset.channel) === i));
  }

  function flashOsd(text) {
    osd.textContent = text;
    osd.classList.add('is-visible');
    clearTimeout(osdTimer);
    osdTimer = setTimeout(() => osd.classList.remove('is-visible'), 1600);
  }

  function tune(i) {
    const n = guide.length;
    i = ((i % n) + n) % n;
    if (i === current) { flashOsd(`CH ${i + 1}`); return; }
    current = i;
    const item = guide[i];

    guide.forEach((g, k) => g.setAttribute('aria-pressed', String(k === i)));
    knob.style.setProperty('--knob', `${DIAL_ANGLES[i] ?? 0}deg`);
    showDetails(i);
    flashOsd(`CH ${i + 1}`);
    status.textContent = `Channel ${i + 1}: ${item.dataset.title}`;

    // A burst of static while the set "finds" the new station.
    clearTimeout(swapTimer); clearTimeout(staticTimer);
    screen.classList.add('is-tuning');
    swapTimer = setTimeout(() => {
      player.src = `https://player.vimeo.com/video/${item.dataset.vimeo}${QUERY}`;
      player.title = item.dataset.title;
    }, reduceMotion ? 0 : 260);
    staticTimer = setTimeout(() => screen.classList.remove('is-tuning'), reduceMotion ? 0 : 650);
  }

  guide.forEach((g) => g.addEventListener('click', () => tune(Number(g.dataset.channel))));
  knob.addEventListener('click', () => tune(current + 1));
  document.querySelectorAll('.tv-rocker button').forEach((b) =>
    b.addEventListener('click', () => tune(current + Number(b.dataset.step))));
  knob.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); tune(current + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); tune(current - 1); }
  });

  knob.style.setProperty('--knob', `${DIAL_ANGLES[0]}deg`);
  showDetails(0);
  flashOsd('CH 1');
})();
