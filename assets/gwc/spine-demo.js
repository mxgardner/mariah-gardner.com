// Interactive figure for the GWC website page: one koi from the site, ported
// from p5.js (Chain.jsx + fish.jsx) to plain canvas. The head follows the
// pointer (or wanders on its own); every other joint is pulled along behind it
// with a limited bend, and the body, fins, and tail are drawn from the joints.
//
// The chain and fish drawing are adapted from argonaut's animal-proc-anim
// (https://github.com/argonautcode/animal-proc-anim), used under the MIT license:
//
//   Copyright (c) 2024 argonaut
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy
//   of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights
//   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is
//   furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in
//   all copies or substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//   SOFTWARE.
(() => {
  const canvas = document.getElementById('spine-canvas');
  const toggle = document.getElementById('spine-toggle');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TAU = Math.PI * 2;
  const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  let W = 0, H = 0, scale = 0.42;
  let showSkeleton = false;

  // ── Spine: a chain of joints that follows its head (Chain.jsx) ────────────
  const JOINTS = 12;
  const BEND = Math.PI / 8; // max bend between neighbouring joints
  let link = 64 * scale;
  const joints = [];
  const angles = [];

  function resolve(tx, ty) {
    angles[0] = Math.atan2(ty - joints[0].y, tx - joints[0].x);
    joints[0] = { x: tx, y: ty };
    for (let i = 1; i < JOINTS; i++) {
      const cur = Math.atan2(joints[i - 1].y - joints[i].y, joints[i - 1].x - joints[i].x);
      angles[i] = angles[i - 1] + clamp(wrap(cur - angles[i - 1]), -BEND, BEND);
      joints[i] = {
        x: joints[i - 1].x - Math.cos(angles[i]) * link,
        y: joints[i - 1].y - Math.sin(angles[i]) * link,
      };
    }
  }

  // ── Koi drawn around the spine (fish.jsx) ────────────────────────────────
  const BASE_WIDTH = [68, 81, 84, 83, 77, 64, 51, 38, 32, 19];
  let widths = [];
  const px = (i, off, len = 0) => joints[i].x + Math.cos(angles[i] + off) * (widths[i] + len);
  const py = (i, off, len = 0) => joints[i].y + Math.sin(angles[i] + off) * (widths[i] + len);

  // Closed Catmull-Rom curve through points, like p5's curveVertex shapes.
  function smoothClosed(pts) {
    const n = pts.length;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      ctx.bezierCurveTo(
        p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6,
        p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6,
        p2.x, p2.y,
      );
    }
    ctx.closePath();
  }

  function fin(i, off, rot, w, h) {
    ctx.beginPath();
    ctx.ellipse(px(i, off), py(i, off), w / 2, h / 2, rot, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }

  const BODY = '#ffffff', FIN = '#ffc8dc', SPOT = '#ff5f7d', LINE = 'rgba(80,20,40,.7)';

  function drawFish() {
    const a = angles, j = joints, s = scale;
    const headToMid1 = wrap(a[6] - a[0]);
    const headToMid2 = wrap(a[7] - a[0]);
    const headToTail = headToMid1 + wrap(a[11] - a[6]); // how curved the body is

    ctx.lineWidth = 1;
    ctx.strokeStyle = LINE;
    ctx.fillStyle = FIN;
    // Pectoral and ventral fins, pinned to joints 3 and 7.
    fin(3, Math.PI / 3, a[2] - Math.PI / 4, 160 * s, 64 * s);
    fin(3, -Math.PI / 3, a[2] + Math.PI / 4, 160 * s, 64 * s);
    fin(7, Math.PI / 2, a[6] - Math.PI / 4, 96 * s, 32 * s);
    fin(7, -Math.PI / 2, a[6] + Math.PI / 4, 96 * s, 32 * s);

    // Tail: flares in proportion to how much the body is bent.
    const tail = [];
    for (let i = 8; i < 12; i++) {
      const tw = 1.5 * headToTail * (i - 8) * (i - 8) * s;
      tail.push({ x: j[i].x + Math.cos(a[i] - Math.PI / 2) * tw, y: j[i].y + Math.sin(a[i] - Math.PI / 2) * tw });
    }
    for (let i = 11; i >= 8; i--) {
      const tw = clamp(headToTail * 6 * s, -13 * s, 13 * s);
      tail.push({ x: j[i].x + Math.cos(a[i] + Math.PI / 2) * tw, y: j[i].y + Math.sin(a[i] + Math.PI / 2) * tw });
    }
    smoothClosed(tail);
    ctx.fill();
    ctx.stroke();

    // Body outline traced down one side of the spine and back up the other.
    const body = [];
    for (let i = 0; i < 10; i++) body.push({ x: px(i, Math.PI / 2), y: py(i, Math.PI / 2) });
    body.push({ x: px(9, Math.PI), y: py(9, Math.PI) });
    for (let i = 9; i >= 0; i--) body.push({ x: px(i, -Math.PI / 2), y: py(i, -Math.PI / 2) });
    body.push({ x: px(0, -Math.PI / 6), y: py(0, -Math.PI / 6) });
    body.push({ x: px(0, 0, 4 * s), y: py(0, 0, 4 * s) });
    body.push({ x: px(0, Math.PI / 6), y: py(0, Math.PI / 6) });
    ctx.fillStyle = BODY;
    smoothClosed(body);
    ctx.fill();
    ctx.stroke();

    // Koi spots ride on their joints and turn with them.
    ctx.fillStyle = SPOT;
    for (const spot of [{ t: 0.1, w: 145, h: 100 }, { t: 0.48, w: 110, h: 80 }, { t: 0.76, w: 60, h: 45 }]) {
      const k = Math.floor(spot.t * (JOINTS - 1));
      const off = 0.4 * widths[k];
      const w = spot.w * s, h = spot.h * s;
      ctx.save();
      ctx.translate(j[k].x + Math.cos(a[k] - Math.PI / 2) * off, j[k].y + Math.sin(a[k] - Math.PI / 2) * off);
      ctx.rotate(a[k]);
      ctx.beginPath();
      ctx.moveTo(-w * 0.4, 0);
      ctx.bezierCurveTo(-w * 0.6, -h * 0.3, -w * 0.1, -h * 0.6, w * 0.2, -h * 0.3);
      ctx.bezierCurveTo(w * 0.6, -h * 0.1, w * 0.5, h * 0.3, w * 0.1, h * 0.4);
      ctx.bezierCurveTo(-w * 0.3, h * 0.6, -w * 0.5, h * 0.2, -w * 0.4, 0);
      ctx.fill();
      ctx.restore();
    }

    // Eyes.
    ctx.fillStyle = '#000';
    for (const side of [1, -1]) {
      ctx.beginPath();
      ctx.arc(px(0, side * Math.PI / 2, -18 * s), py(0, side * Math.PI / 2, -18 * s), 12 * s, 0, TAU);
      ctx.fill();
    }

    // Dorsal fin: lifts to the outside of a turn.
    ctx.fillStyle = FIN;
    ctx.beginPath();
    ctx.moveTo(j[4].x, j[4].y);
    ctx.bezierCurveTo(j[5].x, j[5].y, j[6].x, j[6].y, j[7].x, j[7].y);
    ctx.bezierCurveTo(
      j[6].x + Math.cos(a[6] + Math.PI / 2) * headToMid2 * 16 * s, j[6].y + Math.sin(a[6] + Math.PI / 2) * headToMid2 * 16 * s,
      j[5].x + Math.cos(a[5] + Math.PI / 2) * headToMid1 * 16 * s, j[5].y + Math.sin(a[5] + Math.PI / 2) * headToMid1 * 16 * s,
      j[4].x, j[4].y,
    );
    ctx.fill();
    ctx.stroke();
  }

  function drawSkeleton() {
    ctx.strokeStyle = 'rgba(11,11,11,.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    joints.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    joints.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, i === 0 ? 5 : 3.5, 0, TAU);
      ctx.fillStyle = i === 0 ? '#6b0f1a' : '#0b0b0b';
      ctx.fill();
      if (i < widths.length) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, widths[i], 0, TAU);
        ctx.strokeStyle = 'rgba(11,11,11,.22)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    });
  }

  function drawWater(t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#5ac8d2');
    g.addColorStop(1, '#005a6e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Ripples: two sine waves added together, drifting over time.
    ctx.strokeStyle = 'rgba(255,255,255,.14)';
    ctx.lineWidth = 1.2;
    for (let y = 30; y < H + 60; y += 90) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const wave = Math.sin(x * 0.015 + t * 0.01 + y * 0.02) * 14 + Math.sin(x * 0.03 + t * 0.02) * 7;
        x ? ctx.lineTo(x, y + wave) : ctx.moveTo(x, y + wave);
      }
      ctx.stroke();
    }
  }

  // ── Motion: follow the pointer, otherwise wander (SketchFish.jsx) ────────
  let pointer = null;
  let head = { x: 0, y: 0 };
  let vel = { x: 1, y: 0 };
  let wander = 0;
  let frame = 0;

  function step() {
    if (pointer) {
      const dx = pointer.x - head.x, dy = pointer.y - head.y;
      const d = Math.hypot(dx, dy);
      const speed = Math.min(d * 0.08, 6);
      if (d > 1) { vel = { x: (dx / d) * speed, y: (dy / d) * speed }; }
    } else {
      wander += (Math.random() - 0.5) * 0.16;
      vel.x += Math.cos(wander) * 0.15;
      vel.y += Math.sin(wander) * 0.15;
      const v = Math.hypot(vel.x, vel.y), max = 2.2;
      if (v > max) { vel.x *= max / v; vel.y *= max / v; }
      // Turn back before reaching the edge.
      const m = 70;
      if ((head.x < m && vel.x < 0) || (head.x > W - m && vel.x > 0)) { vel.x *= -1; wander = Math.PI - wander; }
      if ((head.y < m && vel.y < 0) || (head.y > H - m && vel.y > 0)) { vel.y *= -1; wander = -wander; }
    }
    head = { x: head.x + vel.x, y: head.y + vel.y };
    resolve(head.x, head.y);
  }

  function render() {
    drawWater(frame);
    drawFish();
    if (showSkeleton) drawSkeleton();
  }

  function size() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = clamp(W / 1400, 0.24, 0.42);
    link = 64 * scale;
    widths = BASE_WIDTH.map((w) => w * scale);
  }

  function init() {
    size();
    head = { x: W * 0.62, y: H * 0.5 };
    joints.length = 0; angles.length = 0;
    for (let i = 0; i < JOINTS; i++) { joints.push({ x: head.x - i * link, y: head.y }); angles.push(0); }
    // Settle into a gentle curve for the first frame.
    for (let k = 0; k < 40; k++) resolve(head.x, head.y + Math.sin(k / 6) * 3);
    render();
  }

  const toLocal = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointermove', (e) => { pointer = toLocal(e); if (reduceMotion) { step(); render(); } });
  canvas.addEventListener('pointerdown', (e) => { pointer = toLocal(e); });
  canvas.addEventListener('pointerleave', () => { pointer = null; });
  canvas.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') pointer = null; });

  toggle?.addEventListener('click', () => {
    showSkeleton = !showSkeleton;
    toggle.setAttribute('aria-pressed', String(showSkeleton));
    toggle.textContent = showSkeleton ? 'Hide skeleton' : 'Show skeleton';
    if (reduceMotion) render();
  });

  let running = false;
  function loop() {
    if (!running) return;
    frame++;
    step();
    render();
    requestAnimationFrame(loop);
  }
  // Only animate while the figure is on screen.
  if (!reduceMotion && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      const was = running;
      running = entry.isIntersecting;
      if (running && !was) requestAnimationFrame(loop);
    }).observe(canvas);
  }

  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(init, 150); });
  init();
})();
