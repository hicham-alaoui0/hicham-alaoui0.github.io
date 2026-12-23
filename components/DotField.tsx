"use client";

import { useEffect, useRef } from "react";

/**
 * One grid of dots behind the whole page that answers the mouse.
 *
 * - Moving the mouse drags the dots along and leaves a trail that fades; when it rests, the page goes quiet again.
 * - Elements marked `data-dots="<shape>"` are placeholders: the dots inside them draw that shape (SHAPES below).
 *   "curve" is a fat-tailed density (GEV) whose centre follows the mouse; mouse height sets how wide it is.
 * - Sections marked `data-field="dark"` get white dots, everything else ink dots.
 * - Dots stay faint behind small text, so it is always easy to read.
 * - Cards marked `.dot-card` are opaque, so they get the same light from CSS (globals.css) at --mx / --my.
 *
 * The canvas is the size of the window and sits at -z-10: section backgrounds are layers at -z-20, so the root element
 * must be `isolate`. Nothing runs while the page is still, on touch screens, or with reduced motion.
 */

const GAP = 12; // distance between dots
const REACH = 120; // how far from the mouse dots react
const CORAL = "255,119,89";
const INK = "23,23,28";
const WHITE = "255,255,255";
const LEVELS = 20; // opacity steps, so dots can be drawn in a few batches

type Pen = CanvasRenderingContext2D;

const dot = (c: Pen, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const poly = (c: Pen, ...p: number[]) => {
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fill();
};

/** Drawn in a 100 × 100 box. `accent()` switches to coral for whatever is drawn after it. */
const SHAPES: Record<string, (c: Pen, accent: () => void) => void> = {
  // work: one hub, five agents
  agents(c, accent) {
    const at = [0, 1, 2, 3, 4].map((i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      return [50 + 41 * Math.cos(a), 52 + 41 * Math.sin(a)];
    });
    c.lineWidth = 4.5;
    for (const [x, y] of at) {
      c.beginPath();
      c.moveTo(50, 52);
      c.lineTo(x, y);
      c.stroke();
    }
    for (const [x, y] of at) dot(c, x, y, 10);
    accent();
    dot(c, 50, 52, 13);
  },
  // experience: steps going up, the latest one in coral
  steps(c, accent) {
    [26, 46, 68].forEach((h, i) => c.fillRect(2 + i * 25, 98 - h, 21, h));
    accent();
    c.fillRect(77, 4, 21, 94);
  },
  // capabilities: a stack of layers
  layers(c, accent) {
    for (const y of [76, 54]) poly(c, 2, y, 50, y + 24, 98, y, 98, y - 10, 50, y + 14, 2, y - 10);
    accent();
    poly(c, 50, 1, 98, 23, 50, 45, 2, 23);
  },
  // services: done, and checked
  check(c, accent) {
    poly(c, 4, 54, 18, 40, 38, 60, 38, 88);
    accent();
    poly(c, 38, 60, 82, 14, 96, 28, 38, 88);
  },
  // contact: a message
  message(c, accent) {
    c.beginPath();
    c.roundRect(3, 12, 94, 62, 14);
    c.fill();
    poly(c, 20, 70, 48, 70, 20, 94);
    c.globalCompositeOperation = "destination-out";
    for (const x of [28, 50, 72]) dot(c, x, 43, 9);
    c.globalCompositeOperation = "source-over";
    accent();
    for (const x of [28, 50, 72]) dot(c, x, 43, 6.5);
  },
};

type Shape = {
  el: HTMLElement;
  kind: string;
  x: number;
  y: number; // from the top of the page
  w: number;
  h: number;
  shown: number; // 0 → 1 as it draws itself the first time it is on screen
  // pictograms: one pixel per dot, how full the dot is and whether it is coral
  n: number;
  fill?: Float32Array;
  hot?: Uint8Array;
  // the curve
  centre: number;
  spread: number;
};

/** Generalised extreme value density with a fat right tail, scaled so its peak is 1. */
const XI = 0.3;
const gev = (z: number) => {
  const s = 1 + XI * z;
  if (s <= 0) return 0;
  const t = s ** (-1 / XI);
  return (t ** (XI + 1) * Math.exp(-t)) / 0.3833;
};

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

function pictogram(kind: string, n: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  if (!c || !SHAPES[kind]) return {};
  c.scale(n / 100, n / 100);
  SHAPES[kind](c, () => (c.fillStyle = c.strokeStyle = "#f00"));
  const { data } = c.getImageData(0, 0, n, n);
  const fill = new Float32Array(n * n);
  const hot = new Uint8Array(n * n);
  for (let k = 0; k < n * n; k++) {
    fill[k] = data[k * 4 + 3] / 255;
    hot[k] = data[k * 4] > 127 ? 1 : 0;
  }
  return { fill, hot };
}

export default function DotField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const able = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");

    let stop = () => {};
    const start = () => {
      stop();
      if (able.matches) stop = run(canvas, ctx);
    };
    start();
    able.addEventListener("change", start);
    return () => {
      able.removeEventListener("change", start);
      stop();
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}

function run(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const root = document.documentElement;
  root.dataset.dots = "on"; // hides the plain CSS grid behind the hero

  let W = 0, H = 0, cols = 0, rows = 0;
  // per dot: warmth left by the mouse, offset from its place, speed
  let heat = new Float32Array(0), ox = heat, oy = heat, vx = heat, vy = heat;
  // per dot, rebuilt each frame from the shapes on screen
  let fill = heat, hot = new Uint8Array(0);
  let hush = heat; // 1 = leave the dot alone, towards 0 = keep it faint
  let shapes: Shape[] = [];
  let dark: { top: number; bottom: number }[] = [];
  let quiet: { x: number; y: number; w: number; h: number }[] = [];
  let cards: HTMLElement[] = [];

  // where the mouse is, and the slightly late point the dots react to
  let mx = -1, my = -1, px = -1, py = -1;
  let raf = 0, last = 0;

  // batches[colour][opacity step] = x, y, radius, x, y, radius, …
  const batches = [INK, WHITE, CORAL].map(() => Array.from({ length: LEVELS }, () => [] as number[]));

  function measure() {
    const w = root.clientWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w !== W || h !== H || canvas.width !== Math.round(w * dpr)) {
      W = w;
      H = h;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP);
      rows = Math.ceil(h / GAP);
      const n = cols * rows;
      [heat, ox, oy, vx, vy, fill, hush] = Array.from({ length: 7 }, () => new Float32Array(n));
      hot = new Uint8Array(n);
    }
    const top = window.scrollY;
    const before = shapes;
    shapes = [...document.querySelectorAll<HTMLElement>("[data-dots]:not(html)")].flatMap((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width) return [];
      const kind = el.dataset.dots ?? "";
      const n = kind === "curve" ? 0 : Math.round(r.width / GAP);
      const old = before.find((s) => s.el === el && s.n === n);
      return [{
        shown: 0, centre: 0.4, spread: 1, ...(old ?? (n ? pictogram(kind, n) : {})),
        el, kind, n, x: r.left, y: r.top + top, w: r.width, h: r.height,
      }];
    });
    dark = [...document.querySelectorAll("[data-field=dark]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + top, bottom: r.bottom + top };
    });
    // small text directly on the page (cards are opaque, so what is on them doesn't matter)
    quiet = [...document.querySelectorAll("main :is(h3, h4, p, li, dt, dd, .btn-secondary, .pill-outline), footer :is(h3, h4, p, li)")].flatMap((el) => {
      if (el.closest(".dot-card") || parseFloat(getComputedStyle(el).fontSize) > 20) return [];
      const r = el.getBoundingClientRect();
      return r.width ? [{ x: r.left, y: r.top + top, w: r.width, h: r.height }] : [];
    });
    cards = [...document.querySelectorAll<HTMLElement>(".dot-card")];
    wake();
  }

  /** Adds a shape's dots to `fill` / `hot`. Returns true while it is still moving. */
  function place(s: Shape, top: number, dt: number) {
    const y0 = s.y - top;
    if (y0 > H || y0 + s.h < 0) return false;
    let busy = false;
    if (s.shown < 1 && y0 + s.h * 0.35 < H) {
      s.shown = Math.min(1, s.shown + dt / 1.1);
      busy = true;
    }
    if (!s.shown) return false;
    const i0 = Math.max(0, Math.ceil(s.x / GAP - 0.5)), i1 = Math.min(cols, Math.ceil((s.x + s.w) / GAP - 0.5));
    const j0 = Math.max(0, Math.ceil(y0 / GAP - 0.5)), j1 = Math.min(rows, Math.ceil((y0 + s.h) / GAP - 0.5));

    if (s.kind === "curve") {
      const over = my >= y0 && my <= y0 + s.h;
      const centre = over ? clamp((mx - s.x) / s.w, 0.14, 0.78) : 0.4;
      const spread = over ? 0.78 + 0.5 * clamp((my - y0) / s.h) : 1;
      const k = 1 - Math.exp(-dt / 0.38);
      s.centre += (centre - s.centre) * k;
      s.spread += (spread - s.spread) * k;
      if (Math.abs(centre - s.centre) > 0.0005 || Math.abs(spread - s.spread) > 0.002) busy = true;
      const scale = clamp(s.w * 0.085, 60, 130) * s.spread;
      const peak = (s.h * 0.62 * (1 - (1 - s.shown) ** 3)) / s.spread;
      for (let i = i0; i < i1; i++) {
        const z = ((i + 0.5) * GAP - s.x - s.centre * s.w) / scale;
        const height = gev(z) * peak;
        for (let j = j0; j < j1; j++) {
          const above = y0 + s.h - (j + 0.5) * GAP; // from the baseline up
          const inside = clamp((height - above) / (GAP * 2.5) + 0.35);
          const key = j * cols + i;
          fill[key] = Math.max(fill[key], 0.05 * clamp(above / (s.h * 0.4)), inside * (0.5 + 0.3 * clamp(above / peak)));
          if (z > 2 && inside > 0) hot[key] = 1;
        }
      }
      return busy;
    }

    if (!s.fill || !s.hot) return busy;
    const { n } = s;
    for (let j = j0; j < j1; j++) {
      const v = ((j + 0.5) * GAP - y0) / GAP - 0.5;
      const b = clamp(Math.floor(v), 0, n - 1), b1 = Math.min(n - 1, b + 1), fv = clamp(v - b);
      for (let i = i0; i < i1; i++) {
        const u = ((i + 0.5) * GAP - s.x) / GAP - 0.5;
        const a = clamp(Math.floor(u), 0, n - 1), a1 = Math.min(n - 1, a + 1), fu = clamp(u - a);
        const f =
          (s.fill[b * n + a] * (1 - fu) + s.fill[b * n + a1] * fu) * (1 - fv) +
          (s.fill[b1 * n + a] * (1 - fu) + s.fill[b1 * n + a1] * fu) * fv;
        if (f < 0.04) continue;
        const key = j * cols + i;
        // draws itself from the bottom left to the top right
        fill[key] = f * 0.85 * clamp(s.shown * 2.4 - (u + n - v) / n * 0.7);
        hot[key] = s.hot[(fv < 0.5 ? b : b1) * n + (fu < 0.5 ? a : a1)];
      }
    }
    return busy;
  }

  /** Turns the dots down behind small text, with a soft edge. */
  function calm(q: { x: number; y: number; w: number; h: number }, top: number) {
    const EDGE = 30;
    const y0 = q.y - top;
    if (y0 - EDGE > H || y0 + q.h + EDGE < 0) return;
    const i0 = clamp(Math.floor((q.x - EDGE) / GAP), 0, cols), i1 = clamp(Math.ceil((q.x + q.w + EDGE) / GAP), 0, cols);
    const j0 = clamp(Math.floor((y0 - EDGE) / GAP), 0, rows), j1 = clamp(Math.ceil((y0 + q.h + EDGE) / GAP), 0, rows);
    for (let j = j0; j < j1; j++) {
      const y = (j + 0.5) * GAP, ey = Math.max(y0 - y, y - y0 - q.h, 0);
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * GAP, ex = Math.max(q.x - x, x - q.x - q.w, 0);
        const key = j * cols + i;
        hush[key] = Math.min(hush[key], 0.35 + 0.65 * clamp(Math.hypot(ex, ey) / EDGE));
      }
    }
  }

  /** The mouse went from (ax, ay) to (bx, by): warm the dots near that line and pull them along. */
  function brush(ax: number, ay: number, bx: number, by: number, dt: number) {
    const dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy;
    if (d2 < 0.02) return;
    const speed = Math.sqrt(d2) / dt; // px per second
    const warmth = clamp(0.3 + speed / 1400);
    const pull = Math.min(1, 1500 / speed) * 5.5;
    const i0 = clamp(Math.floor((Math.min(ax, bx) - REACH) / GAP), 0, cols), i1 = clamp(Math.ceil((Math.max(ax, bx) + REACH) / GAP), 0, cols);
    const j0 = clamp(Math.floor((Math.min(ay, by) - REACH) / GAP), 0, rows), j1 = clamp(Math.ceil((Math.max(ay, by) + REACH) / GAP), 0, rows);
    for (let j = j0; j < j1; j++) {
      const y = (j + 0.5) * GAP;
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) * GAP;
        const t = clamp(((x - ax) * dx + (y - ay) * dy) / d2);
        const ex = x - ax - t * dx, ey = y - ay - t * dy;
        const near = Math.exp((-(ex * ex + ey * ey) / (REACH * REACH)) * 4.5);
        if (near < 0.02) continue;
        const key = j * cols + i;
        heat[key] = Math.max(heat[key], near * warmth);
        vx[key] += dx * near * pull;
        vy[key] += dy * near * pull;
      }
    }
  }

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016);
    last = now;
    const top = window.scrollY;
    let busy = false;

    if (mx >= 0) {
      if (px < 0) [px, py] = [mx, my];
      const k = 1 - Math.exp(-dt / 0.05);
      const nx = px + (mx - px) * k, ny = py + (my - py) * k;
      brush(px, py, nx, ny, dt);
      px = nx;
      py = ny;
      if (Math.abs(mx - px) + Math.abs(my - py) > 0.3) busy = true;
      light();
    }

    fill.fill(0);
    hot.fill(0);
    hush.fill(1);
    for (const s of shapes) if (place(s, top, dt)) busy = true;
    for (const q of quiet) calm(q, top);

    const cool = Math.exp(-dt / 0.42);
    for (let j = 0, key = 0; j < rows; j++) {
      const y = (j + 0.5) * GAP;
      const tone = dark.some((d) => y + top >= d.top && y + top < d.bottom) ? 1 : 0;
      for (let i = 0; i < cols; i++, key++) {
        let h = heat[key];
        if (h) {
          h *= cool;
          heat[key] = h = h < 0.02 ? 0 : h;
          busy = true;
        }
        if (vx[key] || vy[key] || ox[key] || oy[key]) {
          // a damped spring back to its place in the grid
          vx[key] += (-130 * ox[key] - 11 * vx[key]) * dt;
          vy[key] += (-130 * oy[key] - 11 * vy[key]) * dt;
          ox[key] = clamp(ox[key] + vx[key] * dt, -18, 18);
          oy[key] = clamp(oy[key] + vy[key] * dt, -18, 18);
          if (Math.abs(ox[key]) + Math.abs(oy[key]) < 0.05 && Math.abs(vx[key]) + Math.abs(vy[key]) < 1) {
            ox[key] = oy[key] = vx[key] = vy[key] = 0;
          } else busy = true;
        }
        const v = Math.max(fill[key], h) * hush[key];
        if (v < 0.004) continue;
        const coral = hot[key] || h * hush[key] > 0.45;
        const alpha = (coral ? 0.35 + 0.5 * v : tone ? 0.13 + 0.33 * v : 0.12 + 0.22 * v) * clamp(v / 0.04);
        batches[coral ? 2 : tone][Math.min(LEVELS - 1, Math.floor(alpha * LEVELS))].push(
          (i + 0.5) * GAP + ox[key], y + oy[key], 0.8 + 2.7 * v
        );
      }
    }

    ctx.clearRect(0, 0, W, H);
    batches.forEach((steps, colour) =>
      steps.forEach((b, a) => {
        if (!b.length) return;
        ctx.fillStyle = `rgba(${[INK, WHITE, CORAL][colour]},${(a + 0.5) / LEVELS})`;
        ctx.beginPath();
        for (let k = 0; k < b.length; k += 3) {
          const x = b[k], y = b[k + 1], r = b[k + 2];
          if (r < 1.05) {
            ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8); // too small to look square, and far cheaper
            continue;
          }
          ctx.moveTo(x + r, y);
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
        b.length = 0;
      })
    );

    if (busy) wake();
    else last = 0;
  }

  /** Opaque cards: tell the one under the mouse where the mouse is. */
  function light() {
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      const on = px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
      if (on) {
        card.style.setProperty("--mx", `${px - r.left}px`);
        card.style.setProperty("--my", `${py - r.top}px`);
      }
      card.toggleAttribute("data-lit", on);
    }
  }

  function wake() {
    if (!raf) raf = requestAnimationFrame(frame);
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX;
    my = e.clientY;
    wake();
  };

  measure();
  const resized = new ResizeObserver(measure);
  resized.observe(document.body);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pointermove", move, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    resized.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("scroll", wake);
    window.removeEventListener("pointermove", move);
    ctx.clearRect(0, 0, W, H);
    delete root.dataset.dots;
    for (const card of cards) card.removeAttribute("data-lit");
  };
}
