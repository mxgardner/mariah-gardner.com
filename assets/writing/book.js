// A flip-through book for the Creative Writing page.
//
// The pieces live in #book-source as ordinary HTML (readable without JS and
// by screen readers). This script paginates them into fixed-size pages —
// a cover, a contents page, then each piece starting on a fresh page — and
// shows them as a two-page spread (one page on narrow screens). Turning a
// page animates a paper leaf around the spine.
(() => {
  const stage = document.getElementById('book-stage');
  const source = document.getElementById('book-source');
  const controls = document.getElementById('book-controls');
  const prevBtn = document.getElementById('book-prev');
  const nextBtn = document.getElementById('book-next');
  const counter = document.getElementById('book-counter');
  if (!stage || !source) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TURN_MS = 720;
  const pieces = [...source.querySelectorAll('.piece')];

  let pages = [];        // array of { el, label, piece }
  let spread = false;    // two-page spread or single page
  let pos = 0;           // spread: index of the right-hand page (even); single: page index
  let busy = false;
  let pageW = 0, pageH = 0;

  // ── Pagination ───────────────────────────────────────────────────────────

  function makePage(kind = 'text') {
    const page = document.createElement('div');
    page.className = `book-page book-page-${kind}`;
    page.style.width = `${pageW}px`;
    page.style.height = `${pageH}px`;
    const body = document.createElement('div');
    body.className = 'page-body';
    page.append(body);
    // Text pages get their footer up front, so pagination measures the real space.
    if (kind === 'poem' || kind === 'prose' || kind === 'contents') {
      const folio = document.createElement('div');
      folio.className = 'page-folio';
      folio.innerHTML = '<span>&nbsp;</span><span>&nbsp;</span>'; // non-empty so it has its final height
      page.append(folio);
    }
    return { page, body };
  }

  // A hidden page in the stage, so measurements use the real styles.
  let measurer;
  function overflows(body) { return body.scrollHeight > body.clientHeight + 1; }

  function paginatePiece(piece, startNumber) {
    const kind = piece.classList.contains('piece-poem') ? 'poem' : 'prose';
    const title = piece.querySelector('h3').innerHTML;
    const out = [];
    let cur = null;

    const fresh = (withTitle) => {
      measurer.replaceChildren();
      cur = makePage(kind);
      measurer.append(cur.page);
      if (withTitle) {
        const h = document.createElement('h3');
        h.className = 'page-title';
        h.innerHTML = title;
        cur.body.append(h);
      }
      out.push(cur);
    };
    const fits = () => !overflows(cur.body);
    fresh(true);

    for (const block of piece.querySelectorAll(':scope > p')) {
      // data-page-break on a stanza or paragraph forces it onto a fresh page.
      if (block.hasAttribute('data-page-break') && cur.body.querySelector(':scope > p')) fresh(false);
      const node = block.cloneNode(true);
      cur.body.append(node);
      if (fits()) continue;
      node.remove();

      if (kind === 'poem') {
        // Keep a stanza whole if it fits on the next page; otherwise split by line.
        const lines = [...block.querySelectorAll('.line')];
        let i = 0;
        while (i < lines.length) {
          const part = document.createElement('p');
          part.className = 'stanza';
          cur.body.append(part);
          let added = 0;
          while (i < lines.length) {
            part.append(lines[i].cloneNode(true));
            if (!fits()) { part.lastChild.remove(); break; }
            i++; added++;
          }
          if (!added) part.remove();
          if (i < lines.length) fresh(false);
        }
      } else {
        // Split a paragraph at the last word that fits; continue on the next page.
        let words = block.innerHTML.split(/(?<=\s)/);
        let continued = false;
        while (words.length) {
          const part = document.createElement('p');
          if (continued) part.className = 'continued';
          cur.body.append(part);
          let lo = 0, hi = words.length;
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            part.innerHTML = words.slice(0, mid).join('');
            if (fits()) lo = mid; else hi = mid - 1;
          }
          part.innerHTML = words.slice(0, lo).join('');
          if (!lo) part.remove();
          words = words.slice(lo);
          if (words.length) { fresh(false); continued = true; }
        }
      }
    }

    return out.map((p, k) => {
      p.page.dataset.number = String(startNumber + k);
      addFolio(p.page, startNumber + k, piece.querySelector('h3').textContent);
      return { el: p.page, label: piece.querySelector('h3').textContent, piece };
    });
  }

  function addFolio(page, number, runningHead) {
    const [head, num] = page.querySelectorAll('.page-folio span');
    head.textContent = runningHead ?? '';
    num.textContent = String(number ?? '');
  }

  function coverPage() {
    const { page, body } = makePage('cover');
    body.innerHTML = `
      <p class="cover-kicker">Poems &amp; prose</p>
      <h3 class="cover-title">${source.dataset.title}</h3>
      <span class="cover-rule"></span>
      <p class="cover-author">${source.dataset.author}</p>`;
    return { el: page, label: 'Cover' };
  }

  function contentsPage(entries) {
    const { page, body } = makePage('contents');
    const list = entries.map((e) =>
      `<li><button type="button" data-goto="${e.index}"><span>${e.title}</span><i></i><b>${e.number}</b></button></li>`).join('');
    body.innerHTML = `<h3 class="page-title">Contents</h3><ol class="contents">${list}</ol>`;
    addFolio(page, '', '');
    return { el: page, label: 'Contents' };
  }

  function blankPage(kind = 'blank') {
    const { page } = makePage(kind);
    return { el: page, label: '' };
  }

  function endPage() {
    const { page, body } = makePage('end');
    body.innerHTML = '<p class="end-mark">✳</p><p class="end-note">Thank you for reading.</p>';
    return { el: page, label: 'The end' };
  }

  function build() {
    measureSize();
    measurer = document.createElement('div');
    measurer.className = 'book-measure';
    stage.append(measurer);

    const head = spread ? [coverPage(), blankPage('endpaper')] : [coverPage()];
    const first = head.length + 1; // index of the first page after Contents
    const body = [];
    const entries = [];
    let index = first;
    for (const piece of pieces) {
      const ps = paginatePiece(piece, index - first + 1);
      entries.push({ title: piece.querySelector('h3').textContent, number: index - first + 1, index });
      body.push(...ps);
      index += ps.length;
    }
    measurer.remove();

    pages = [...head, contentsPage(entries), ...body, endPage()];
    if (spread && pages.length % 2 === 1) pages.push(blankPage('endpaper'));
  }

  function measureSize() {
    const w = stage.clientWidth;
    spread = w >= 720;
    const maxByHeight = (window.innerHeight * 0.8) / 1.36; // keep the whole page on screen
    pageW = Math.floor(Math.min(spread ? Math.min(w, 960) / 2 : Math.min(w, 460), maxByHeight));
    pageH = Math.round(pageW * 1.36);
    stage.style.setProperty('--page-w', `${pageW}px`);
    stage.style.setProperty('--page-h', `${pageH}px`);
    stage.classList.toggle('is-spread', spread);
  }

  // ── Display ──────────────────────────────────────────────────────────────

  const clone = (i) => (pages[i] ? pages[i].el.cloneNode(true) : null);

  function slot(side, i) {
    const s = document.createElement('div');
    s.className = `book-slot book-slot-${side}`;
    const c = clone(i);
    if (c) s.append(c); else s.classList.add('is-empty');
    return s;
  }

  function render() {
    const book = document.createElement('div');
    book.className = 'book';
    if (spread) {
      book.append(slot('left', pos - 1), slot('right', pos));
      book.classList.toggle('is-closed', pos === 0);
    } else {
      book.append(slot('single', pos));
    }
    stage.replaceChildren(book);
    updateControls();
  }

  function updateControls() {
    const last = pages.length - 1;
    prevBtn.disabled = pos <= 0;
    nextBtn.disabled = spread ? pos + 1 > last : pos >= last;
    const shown = spread ? [pos - 1, pos] : [pos];
    const labels = [...new Set(shown.map((i) => pages[i]?.label).filter(Boolean))];
    counter.textContent = labels.join(' · ') || ' ';
  }

  function turn(dir) {
    if (busy) return;
    const step = spread ? 2 : 1;
    const target = pos + dir * step;
    if (target < 0 || (spread ? target - 1 > pages.length - 1 : target > pages.length - 1)) return;
    if (reduceMotion) { pos = target; render(); return; }

    busy = true;
    const book = stage.querySelector('.book');
    const leaf = document.createElement('div');
    leaf.className = 'book-leaf';
    const front = document.createElement('div');
    const back = document.createElement('div');
    front.className = 'leaf-face leaf-front';
    back.className = 'leaf-face leaf-back';
    leaf.append(front, back);

    let keyframes;
    if (spread && dir > 0) {
      // Right page lifts and lands on the left.
      leaf.classList.add('leaf-right');
      front.append(clone(pos) ?? document.createElement('div'));
      const b = clone(target - 1); if (b) back.append(b);
      book.querySelector('.book-slot-right').replaceChildren(...(clone(target) ? [clone(target)] : []));
      keyframes = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }];
    } else if (spread) {
      leaf.classList.add('leaf-left');
      front.append(clone(pos - 1) ?? document.createElement('div'));
      const b = clone(target); if (b) back.append(b);
      book.querySelector('.book-slot-left').replaceChildren(...(clone(target - 1) ? [clone(target - 1)] : []));
      keyframes = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }];
    } else if (dir > 0) {
      leaf.classList.add('leaf-single');
      front.append(clone(pos));
      book.querySelector('.book-slot-single').replaceChildren(clone(target));
      keyframes = [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-180deg)' }];
    } else {
      leaf.classList.add('leaf-single');
      front.append(clone(target));
      keyframes = [{ transform: 'rotateY(-180deg)' }, { transform: 'rotateY(0deg)' }];
    }
    if (spread) book.classList.toggle('is-closed', target === 0);
    book.append(leaf);
    const anim = leaf.animate(keyframes, { duration: TURN_MS, easing: 'cubic-bezier(.45, .05, .25, 1)' });
    anim.onfinish = () => { pos = target; busy = false; render(); };
  }

  function goToPage(index) {
    if (busy) return;
    pos = spread ? index + (index % 2) : index;
    render();
  }

  // ── Input ────────────────────────────────────────────────────────────────

  prevBtn.addEventListener('click', () => turn(-1));
  nextBtn.addEventListener('click', () => turn(1));

  let swiped = false;
  stage.addEventListener('click', (e) => {
    if (swiped) { swiped = false; return; }
    const go = e.target.closest('[data-goto]');
    if (go) { goToPage(Number(go.dataset.goto)); return; }
    const r = stage.getBoundingClientRect();
    turn(e.clientX - r.left < r.width / 2 ? -1 : 1);
  });

  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const r = stage.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return; // only while the book is on screen
    if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); }
  });

  let startX = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) { swiped = true; turn(dx < 0 ? 1 : -1); }
  });

  // ── Setup ────────────────────────────────────────────────────────────────

  function setup() {
    const keepPiece = pages[pos]?.piece;
    build();
    if (keepPiece) {
      const i = pages.findIndex((p) => p.piece === keepPiece);
      pos = i < 0 ? 0 : (spread ? i + (i % 2) : i);
    } else {
      pos = Math.min(pos, pages.length - 1);
      if (spread) pos += pos % 2;
    }
    render();
  }

  document.documentElement.classList.add('js-book');
  controls.hidden = false;
  const start = () => setup();
  (document.fonts?.ready ?? Promise.resolve()).then(start);

  let lastW = stage.clientWidth;
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (Math.abs(stage.clientWidth - lastW) < 8) return;
      lastW = stage.clientWidth;
      if (!busy) setup();
    }, 200);
  });
})();
