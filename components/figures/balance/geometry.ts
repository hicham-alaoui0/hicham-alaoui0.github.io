import {
  corners,
  cylinder,
  insetPlan,
  iso,
  knurl,
  onTop,
  pathOf,
  planOutline,
  ring,
  sideArc,
  sideMatrix,
  sideSeam,
  topMatrix,
  slabOf,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/iso/iso-kit";
import { prismY, turn, KNOB_R, KNOB_Z, switchAngle } from "./frame";
import { DECISIONS, MARKS, MOST_TILT, RACK as QUESTIONS, SLOTS } from "./model";
import {
  BASE,
  BASE_H,
  BEARING,
  BEARING_H,
  COUNTER,
  COUNTER_H,
  WINDOWS,
  COIN_H,
  COIN_R,
  COLLAR_R,
  COLUMN_R,
  END,
  FOOT_H,
  HOLE_GAP,
  KNIFE_TIP,
  P,
  PAN_H,
  PAN_R,
  PAN_TOP,
  PAN_Y,
  POINTER,
  RACK,
  RACK_COLS,
  RACK_H,
  SCALE,
  SCALE_Y,
  SPREAD_Z,
  STACKS,
  STOP_TOP,
  SWITCH,
  ZP,
  at,
} from "./view";

/** Every static path, computed once (on the server). */

const solid = (plan: Plan, z: number, h: number, steps = 6, bevel = 0) => slabOf(plan, z, h, P, steps, bevel);
const round = (cx: number, cy: number, r: number, z: number, h: number, steps = 32, bevel = 0) => cylinder(cx, cy, r, z, h, P, steps, bevel);
const segment = (a: Point3, b: Point3) => pathOf([at(a), at(b)]);
const join = (paths: string[]) => paths.join("");

/* ── base ─────────────────────────────────────────────────────────── */

const FRONT = BASE.y + BASE.d;
const LABEL = { x: -22, w: 64, z: -7.4, h: 5.6 };
const VIAL: [number, number] = [70, 70];

export const BASE_ART = {
  halo: solid(BASE, -BASE_H - FOOT_H, BASE_H).fill,
  feet: corners(BASE, 18).map(([x, y]) => [round(x, y, 7.4, -BASE_H - FOOT_H, 1.6, 28), round(x, y, 5.6, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6, 28)]),
  footKnurls: join(corners(BASE, 18).map(([x, y]) => knurl(x, y, 5.6, -BASE_H - FOOT_H + 1.6, -BASE_H, 22, P))),
  slab: solid(BASE, -BASE_H, BASE_H, 8, 1.6),
  groove: planOutline(insetPlan(BASE, 5), 0, P),
  screws: corners(BASE, 9).map(([x, y]) => at([x, y, 0])),
  screwRings: join(corners(BASE, 9).map(([x, y]) => ring(x, y, 2.2, 0, P, 16))),
  // a name plate screwed to the front edge
  label: prismY(
    [
      [LABEL.x, LABEL.z],
      [LABEL.x + LABEL.w, LABEL.z],
      [LABEL.x + LABEL.w, LABEL.z + LABEL.h],
      [LABEL.x, LABEL.z + LABEL.h],
    ],
    FRONT,
    FRONT + 0.6,
  ),
  labelRule: join(
    [0, 1].map((row) => segment([LABEL.x + 7, FRONT + 0.6, LABEL.z + LABEL.h - 2 - row * 1.8], [LABEL.x + [44, 30][row]!, FRONT + 0.6, LABEL.z + LABEL.h - 2 - row * 1.8])),
  ),
  labelScrews: [at([LABEL.x + 2.8, FRONT + 0.6, LABEL.z + LABEL.h / 2]), at([LABEL.x + LABEL.w - 2.8, FRONT + 0.6, LABEL.z + LABEL.h / 2])],
  vial: round(VIAL[0], VIAL[1], 5.2, 0, 2.2, 32, 0.4),
  vialBand: sideArc(VIAL[0], VIAL[1], 5.2, 1.1, P, 24),
  vialGlass: ring(VIAL[0], VIAL[1], 3.4, 2.2, P, 28),
  vialMark: ring(VIAL[0], VIAL[1], 1.7, 2.2, P, 20),
  bubble: [at([VIAL[0], VIAL[1], 2.2])],
};

/* ── stops under the pans ─────────────────────────────────────────── */

export const STOP_ART = [-1, 1].map((side) => {
  const x = side * END;
  return {
    collar: round(x, PAN_Y, 6.4, 0, 2, 28, 0.4),
    post: round(x, PAN_Y, 2.6, 2, STOP_TOP - 4, 20),
    postSeam: sideArc(x, PAN_Y, 2.6, STOP_TOP / 2, P, 14),
    pad: round(x, PAN_Y, 6, STOP_TOP - 2, 2, 28, 0.4),
    padRing: ring(x, PAN_Y, 4.2, STOP_TOP, P, 28),
  };
});

/* ── column, bearing ──────────────────────────────────────────────── */

const BRACKET: Plan = { x: -4, y: 3.4, w: 8, d: SCALE_Y[0] - 3.4, r: 0.8 };

export const COLUMN_ART = {
  collar: round(0, 0, COLLAR_R, 0, 4, 40, 0.6),
  collarScrews: [0, 1, 2, 3].map((i) => {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    return at([Math.cos(a) * 7, Math.sin(a) * 7, 4]);
  }),
  post: round(0, 0, COLUMN_R, 4, ZP - BEARING_H - 4, 32),
  seams: join([30, 66, ZP - BEARING_H - 8].map((z) => sideArc(0, 0, COLUMN_R, z, P, 20))),
  bracket: solid(BRACKET, SCALE.z + SCALE.h - 6, 4, 2),
  bearing: solid(BEARING, ZP - BEARING_H, BEARING_H, 4, 0.5),
  bearingSeam: planOutline(insetPlan(BEARING, 1.4), ZP - BEARING_H + 1.4, P, 4),
  agate: planOutline({ x: -4.5, y: -3, w: 9, d: 6, r: 1 }, ZP, P, 4),
};

/* ── the scale behind the pointer, calibrated in p ───────────────── */

const FACE = SCALE_Y[1];
const R0 = POINTER - 0.5;
const onScale = (tilt: number, r: number): Flat => {
  // where the needle tip sits at this tilt, at radius r from the centre knife
  const [x, z] = turn([0, -r], tilt);
  return iso([x, FACE, z], P);
};
const arc = (from: number, to: number, r: number) => {
  const points: Flat[] = [];
  for (let i = 0; i <= 24; i++) points.push(onScale(from + ((to - from) * i) / 24, r));
  return pathOf(points);
};
const SHORT = 4;
const LONG = 8.4;
const ZERO = 5;
const tick = (tilt: number, long: boolean, length = long ? LONG : SHORT) => pathOf([onScale(tilt, R0), onScale(tilt, R0 + length)]);
/** A filled band between two radii, from one tilt to another: the zone past p = 0.05. */
const band = (from: number, to: number, r0: number, r1: number) => {
  const outer: Flat[] = [];
  const inner: Flat[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = from + ((to - from) * i) / 16;
    outer.push(onScale(t, r1));
    inner.push(onScale(t, r0));
  }
  return pathOf([...outer, ...inner.reverse()], true);
};
const THRESHOLD_TILT = MARKS.find((m) => m.major)!.tilt;
/** A transform that lays text flat on the scale's face with its baseline centred at (tilt, r). */
const textAt = (tilt: number, r: number) => {
  const [x, z] = turn([0, -r], tilt);
  return sideMatrix([x, FACE], z, P, "left");
};

export const SCALE_ART = {
  plate: prismY(
    [
      [SCALE.x, SCALE.z],
      [SCALE.x + SCALE.w, SCALE.z],
      [SCALE.x + SCALE.w, SCALE.z + SCALE.h],
      [SCALE.x, SCALE.z + SCALE.h],
    ],
    SCALE_Y[0],
    SCALE_Y[1],
  ),
  rule: arc(-MOST_TILT, MOST_TILT, R0),
  minor: join(MARKS.filter((m) => !m.major && m.tilt < MOST_TILT).flatMap((m) => [tick(m.tilt, false), tick(-m.tilt, false)])),
  // the 0.05 marks and the ends of travel (p = 0.001)
  major: join([THRESHOLD_TILT, -THRESHOLD_TILT, MOST_TILT, -MOST_TILT].map((t) => tick(t, true))),
  zero: tick(0, false, ZERO),
  // beyond 0.05 on either side: a shaded band, closed by a second rule joining the long marks
  zoneFill: band(THRESHOLD_TILT, MOST_TILT, R0, R0 + LONG) + band(-THRESHOLD_TILT, -MOST_TILT, R0, R0 + LONG),
  zone: arc(THRESHOLD_TILT, MOST_TILT, R0 + LONG) + arc(-THRESHOLD_TILT, -MOST_TILT, R0 + LONG),
  screws: [
    at([SCALE.x + 2.6, FACE, SCALE.z + SCALE.h - 2.6]),
    at([SCALE.x + SCALE.w - 2.6, FACE, SCALE.z + SCALE.h - 2.6]),
  ],
  // words printed on the scale: the middle reads as luck, the shaded bands as real
  luck: textAt(0, R0 - 2.4),
  // under each shaded band
  real: [textAt(-(THRESHOLD_TILT + MOST_TILT) / 2, R0 + LONG + 5.2), textAt((THRESHOLD_TILT + MOST_TILT) / 2, R0 + LONG + 5.2)],
};

/* ── pans, hung at rest; the live code moves each assembly with its stirrup ─ */

const LUGS = [90, 210, 330].map((deg) => (deg * Math.PI) / 180);

function panArt(side: number) {
  const x = side * END;
  const lugAt = (a: number, r: number, z: number): Point3 => [x + Math.cos(a) * r, PAN_Y + Math.sin(a) * r, z];
  const chains = LUGS.map((a) => ({
    // the top end lands well inside the spreader's underside, so the spreader's body covers it
    d: segment(lugAt(a, PAN_R - 1.6, PAN_TOP + 1.4), lugAt(a, 1.2, SPREAD_Z)),
    near: Math.sin(a) > 0,
  }));
  return {
    stirrup: solid({ x: x - 4.5, y: 2.2, w: 9, d: 8.2, r: 1 }, ZP + KNIFE_TIP, 2.2, 3, 0.4),
    stirrupScrews: [at([x - 2.6, 8.2, ZP + KNIFE_TIP + 2.2]), at([x + 2.6, 8.2, ZP + KNIFE_TIP + 2.2])],
    rod: solid({ x: x - 0.7, y: PAN_Y - 0.7, w: 1.4, d: 1.4, r: 0.6 }, SPREAD_Z + 2, ZP + KNIFE_TIP - SPREAD_Z - 2, 3),
    spreader: round(x, PAN_Y, 2.6, SPREAD_Z, 2, 20),
    backChains: join(chains.filter((c) => !c.near).map((c) => c.d)),
    frontChains: join(chains.filter((c) => c.near).map((c) => c.d)),
    lugsBack: LUGS.filter((a) => Math.sin(a) <= 0).map((a) => {
      const [lx, ly] = lugAt(a, PAN_R - 1.6, 0);
      return solid({ x: lx - 1.2, y: ly - 1.2, w: 2.4, d: 2.4, r: 0.6 }, PAN_TOP, 1.4, 2);
    }),
    lugsFront: LUGS.filter((a) => Math.sin(a) > 0).map((a) => {
      const [lx, ly] = lugAt(a, PAN_R - 1.6, 0);
      return solid({ x: lx - 1.2, y: ly - 1.2, w: 2.4, d: 2.4, r: 0.6 }, PAN_TOP, 1.4, 2);
    }),
    pan: round(x, PAN_Y, PAN_R, PAN_TOP - PAN_H, PAN_H, 64, 0.8),
    // the version's letter, engraved near the front of the pan, clear of the coin stacks
    letter: topMatrix([x + Math.cos((75 * Math.PI) / 180) * 18, PAN_Y + Math.sin((75 * Math.PI) / 180) * 18], PAN_TOP, P, "x"),
    panRing: ring(x, PAN_Y, PAN_R - 3, PAN_TOP, P, 56),
    // coin k sits on stack k % 4 at level floor(k / 4); stacks are drawn far to near
    coins: Array.from({ length: SLOTS }, (_, k) => {
      const [dx, dy] = STACKS[k % STACKS.length]!;
      const level = Math.floor(k / STACKS.length);
      const z = PAN_TOP + level * COIN_H;
      return {
        body: round(x + dx, PAN_Y + dy, COIN_R, z, COIN_H, 24),
        face: ring(x + dx, PAN_Y + dy, COIN_R - 1.2, z + COIN_H, P, 20),
      };
    }),
  };
}

export const PAN_ART = [panArt(-1), panArt(1)];

/** Painter's order of the coins on one pan: by stack depth (far first), then bottom to top. */
export const COIN_ORDER = (() => {
  const depth = (k: number) => {
    const [dx, dy] = STACKS[k % STACKS.length]!;
    return dx * Math.cos((60 * Math.PI) / 180) + dy * Math.sin((60 * Math.PI) / 180);
  };
  return Array.from({ length: SLOTS }, (_, k) => k).sort((a, b) => depth(a) - depth(b) || a - b);
})();

/* ── the question rack ───────────────────────────────────────────── */

export const RACK_ART = {
  tray: solid(RACK, 0, RACK_H, 4, 0.6),
  recess: planOutline(insetPlan(RACK, 2.2), RACK_H, P, 4),
  holes: join(
    Array.from({ length: QUESTIONS }, (_, i) => {
      const col = i % RACK_COLS;
      const row = Math.floor(i / RACK_COLS);
      return ring(RACK.x + 5.5 + col * HOLE_GAP, RACK.y + 5 + row * HOLE_GAP, 1.7, RACK_H, P, 14);
    }),
  ),
};

/* ── the tally counter ───────────────────────────────────────────── */

const FACE_Y = COUNTER.y + COUNTER.d;
const facePath = (points: [number, number][], y: number) => pathOf(points.map(([x, z]) => at([x, y, z])), true);
const rect = (x: number, z: number, w: number, h: number): [number, number][] => [
  [x, z],
  [x + w, z],
  [x + w, z + h],
  [x, z + h],
];

export const COUNTER_ART = {
  box: solid(COUNTER, 0, COUNTER_H, 4, 0.6),
  seam: sideSeam(COUNTER, 2.6, P, 4),
  screws: corners(COUNTER, 3).map(([x, y]) => at([x, y, COUNTER_H])),
  button: round(COUNTER.x + 8, COUNTER.y + 7, 2.6, COUNTER_H, 2.4, 24, 0.3),
  buttonCollar: ring(COUNTER.x + 8, COUNTER.y + 7, 3.6, COUNTER_H, P, 24),
  // each window is a recess: the opening on the face, its floor 1 unit back, and the top wall between them
  windows: WINDOWS.map(({ x, z, w, h }) => ({
    floor: facePath(rect(x - w / 2, z - h / 2, w, h), FACE_Y - 1),
    wall: pathOf(
      [at([x - w / 2, FACE_Y, z + h / 2]), at([x + w / 2, FACE_Y, z + h / 2]), at([x + w / 2, FACE_Y - 1, z + h / 2]), at([x - w / 2, FACE_Y - 1, z + h / 2])],
      true,
    ),
    edge: facePath(rect(x - w / 2, z - h / 2, w, h), FACE_Y),
    // digits sit on the floor; the baseline is half a cap height below the centre
    digits: sideMatrix([x, FACE_Y - 1], z - 1.7, P, "left"),
  })),
  // A and B, printed beside their windows
  letters: [WINDOWS[0]!.x - WINDOWS[0]!.w / 2 - 2.3, WINDOWS[1]!.x - WINDOWS[1]!.w / 2 - 3.5].map((x) => sideMatrix([x, FACE_Y], WINDOWS[0]!.z - 1.2, P, "left")),
};

/* ── the selector switch ─────────────────────────────────────────── */

const [SX, SY] = SWITCH;
const DIAL_R = 12.5;

export const SWITCH_ART = {
  plate: round(SX, SY, DIAL_R, 0, 1.5, 48, 0.5),
  detents: DECISIONS.map((_, i) => {
    const a = switchAngle(i);
    return at([SX + Math.sin(a) * 10, SY - Math.cos(a) * 10, 1.5]);
  }),
  // a short tick at the first detent: where the answer-model comparison sits
  home: (() => {
    const a = switchAngle(0);
    return pathOf([at([SX + Math.sin(a) * 11, SY - Math.cos(a) * 11, 1.5]), at([SX + Math.sin(a) * 12.4, SY - Math.cos(a) * 12.4, 1.5])]);
  })(),
  skirt: round(SX, SY, KNOB_R + 0.8, KNOB_Z[0], 1.2, 40),
  knob: round(SX, SY, KNOB_R, KNOB_Z[0] + 1.2, KNOB_Z[1] - KNOB_Z[0] - 1.2, 40, 0.5),
  knurl: knurl(SX, SY, KNOB_R, KNOB_Z[0] + 1.2, KNOB_Z[1], 40, P),
  cap: ring(SX, SY, KNOB_R - 1.6, KNOB_Z[1], P, 32),
};

