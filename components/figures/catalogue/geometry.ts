import {
  corners,
  cylinder,
  insetPlan,
  knurl,
  pathOf,
  planOutline,
  ring,
  sideMatrix,
  sideSeam,
  slabOf,
  type Flat,
  type Plan,
  type Point3,
} from "@/components/iso/iso-kit";
import { upright as uprightY } from "@/components/figures/prism";
import {
  BASE,
  BASE_H,
  CARD_H,
  CARD_T,
  CARD_W,
  cardY,
  FLOOR,
  FOOT_H,
  P,
  PAPER,
  PRINTER,
  PRINTER_H,
  Q_CARD,
  R_CARD,
  RACK_CARD,
  RACK_STEP,
  RACK_W,
  RACK_X,
  rackY,
  rackZ,
  STAND,
  STAND_H,
  TRAY_CARDS,
  TRAY_H,
  TRAYS,
  WALL,
  at,
} from "./view";

/** Every static path of the catalogue bench, computed once (on the server). */

const solid = (plan: Plan, z: number, h: number, steps = 4, bevel = 0) => slabOf(plan, z, h, P, steps, bevel);
const round = (cx: number, cy: number, r: number, z: number, h: number, steps = 28, bevel = 0) => cylinder(cx, cy, r, z, h, P, steps, bevel);
const segment = (a: Point3, b: Point3) => pathOf([at(a), at(b)]);
const join = (paths: string[]) => paths.join("");
const upright = (x0: number, w: number, z0: number, h: number, y: number, t: number) => uprightY(x0, w, z0, h, y, t, P);
/** A closed outline on a face that looks toward +y. */
const onFace = (points: [number, number][], y: number) => pathOf(points.map(([x, z]) => at([x, y, z])), true);
/** Rule lines that stand for printed text on a +y face, from (x, z) down. */
const rules = (x: number, z: number, y: number, widths: number[], gap = 2.6) => join(widths.map((w, i) => segment([x, y, z - i * gap], [x + w, y, z - i * gap])));

/* ── bench ────────────────────────────────────────────────────────── */

const FRONT = BASE.y + BASE.d;
const NAME = { x: -54, w: 60, z: -7.2, h: 5.4 };

export const BASE_ART = {
  halo: solid(BASE, -BASE_H - FOOT_H, BASE_H).fill,
  feet: corners(BASE, 18).map(([x, y]) => [round(x, y, 7.4, -BASE_H - FOOT_H, 1.6), round(x, y, 5.6, -BASE_H - FOOT_H + 1.6, FOOT_H - 1.6)]),
  slab: solid(BASE, -BASE_H, BASE_H, 8, 1.6),
  groove: planOutline(insetPlan(BASE, 5), 0, P),
  screws: corners(BASE, 9).map(([x, y]) => at([x, y, 0])),
  screwRings: join(corners(BASE, 9).map(([x, y]) => ring(x, y, 2.2, 0, P, 16))),
  name: upright(NAME.x, NAME.w, NAME.z, NAME.h, FRONT, 0.6),
  nameRules: rules(NAME.x + 7, NAME.z + NAME.h - 2, FRONT + 0.6, [36, 24]),
  nameScrews: [at([NAME.x + 2.8, FRONT + 0.6, NAME.z + NAME.h / 2]), at([NAME.x + NAME.w - 2.8, FRONT + 0.6, NAME.z + NAME.h / 2])],
};

/* ── question stand ──────────────────────────────────────────────── */

const slot = (x: number, w: number, y: number) => planOutline({ x: x - 1, y: y - 0.6, w: w + 2, d: CARD_T + 1.2, r: 0.5 }, STAND_H, P, 2);

export const STAND_ART = {
  block: solid(STAND, 0, STAND_H, 4, 0.6),
  seam: sideSeam(STAND, 1.6, P, 4),
  slots: slot(Q_CARD.x, Q_CARD.w, Q_CARD.y) + slot(R_CARD.x, R_CARD.w, R_CARD.y),
  screws: [at([STAND.x + 2.6, STAND.y + 2.6, STAND_H]), at([STAND.x + STAND.w - 2.6, STAND.y + STAND.d - 2.6, STAND_H])],
  // both cards are drawn whole and standing; the live code slides them down into their slots
  question: upright(Q_CARD.x, Q_CARD.w, Q_CARD.z, Q_CARD.h, Q_CARD.y, CARD_T),
  questionRules: rules(Q_CARD.x + 3, Q_CARD.z + Q_CARD.h - 4, Q_CARD.y + CARD_T, [20, 22, 14]),
  questionMark: sideMatrix([Q_CARD.x + 3, Q_CARD.y + CARD_T], Q_CARD.z + Q_CARD.h - 7.8 - 3 * 2.6, P, "left"),
  rewrite: upright(R_CARD.x, R_CARD.w, R_CARD.z, R_CARD.h, R_CARD.y, CARD_T),
  rewriteRules: rules(R_CARD.x + 3, R_CARD.z + R_CARD.h - 4, R_CARD.y + CARD_T, [22, 21, 22, 20, 22, 16, 21, 12]),
};

/* ── search trays ────────────────────────────────────────────────── */

function trayArt(plan: Plan) {
  const { x, y, w, d } = plan;
  const front = y + d;
  const cx = x + w / 2;
  return {
    floor: solid(plan, 0, FLOOR, 4),
    back: solid({ x, y, w, d: WALL, r: 0.6 }, FLOOR, TRAY_H - FLOOR, 2, 0.4),
    left: solid({ x, y: y + WALL, w: WALL, d: d - WALL * 2, r: 0.4 }, FLOOR, TRAY_H - FLOOR, 2, 0.4),
    right: solid({ x: x + w - WALL, y: y + WALL, w: WALL, d: d - WALL * 2, r: 0.4 }, FLOOR, TRAY_H - FLOOR, 2, 0.4),
    front: solid({ x, y: front - WALL, w, d: WALL, r: 0.6 }, FLOOR, TRAY_H - FLOOR, 2, 0.4),
    // the catalogue rod runs through the cards' lower holes and ends in a knob on the front wall
    rod: solid({ x: x + w - 8.9, y: y + WALL, w: 1.8, d: d - WALL, r: 0.8 }, 3.4, 1.8, 3),
    knob: upright(x + w - 10.2, 4.4, 2.2, 4.4, front, 1.6),
    holder: upright(x + 3, 24, 2.2, 5.4, front, 0.5),
    labelAt: sideMatrix([x + 15, front + 0.5], 3.4, P, "left"),
    screws: [at([x + 2.4, y + 0.8, TRAY_H]), at([x + w - 2.4, y + 0.8, TRAY_H]), at([x + 2.4, front - 0.8, TRAY_H]), at([x + w - 2.4, front - 0.8, TRAY_H])],
    // ten cards at rest, back to front; the live code lifts the ones a search finds
    cards: Array.from({ length: TRAY_CARDS }, (_, i) => {
      const cy = cardY(i);
      const x0 = x + (w - CARD_W) / 2;
      const face = cy + CARD_T;
      const top = FLOOR + CARD_H;
      return {
        body: upright(x0, CARD_W, FLOOR, CARD_H, cy, CARD_T),
        hole: onFace(
          Array.from({ length: 10 }, (_, k) => {
            const a = (k / 10) * Math.PI * 2;
            return [x + w - 8 + Math.cos(a) * 1.4, 4.3 + Math.sin(a) * 1.4] as [number, number];
          }),
          face,
        ),
        stripe: onFace(
          [
            [x0 + 0.5, top - 2.4],
            [x0 + CARD_W - 0.5, top - 2.4],
            [x0 + CARD_W - 0.5, top - 0.5],
            [x0 + 0.5, top - 0.5],
          ],
          face,
        ),
        label: sideMatrix([x0 + 2.6, face], top - 6, P, "left"),
        star: sideMatrix([x0 + CARD_W - 2.6, face], top - 6, P, "left"),
      };
    }),
  };
}

export const TRAY_ART = TRAYS.map(trayArt);

/* ── TOP 6 rack ──────────────────────────────────────────────────── */

const ranks = [6, 5, 4, 3, 2, 1];

export const RACK_ART = {
  // steps back to front: the back ones are taller and stand behind
  steps: ranks.map((r) => ({ rank: r, paths: solid({ x: RACK_X, y: rackY(r) - RACK_STEP / 2, w: RACK_W, d: RACK_STEP, r: r === 1 ? 1.2 : 0.4 }, 0, rackZ(r), 2, 0.4) })),
  grooves: join(ranks.map((r) => planOutline({ x: RACK_CARD.x - 1, y: rackY(r) - 0.9, w: RACK_CARD.w + 2, d: CARD_T + 1.8, r: 0.4 }, rackZ(r), P, 2))),
  labelAt: sideMatrix([RACK_X + RACK_W / 2, rackY(1) + RACK_STEP / 2], 1.1, P, "left"),
  cards: ranks.map((r) => {
    const y = rackY(r) - CARD_T / 2;
    const face = y + CARD_T;
    const z0 = rackZ(r);
    const top = z0 + RACK_CARD.h;
    return {
      rank: r,
      body: upright(RACK_CARD.x, RACK_CARD.w, z0, RACK_CARD.h, y, CARD_T),
      label: sideMatrix([RACK_CARD.x + 2.6, face], top - 4.6, P, "left"),
      star: sideMatrix([RACK_CARD.x + RACK_CARD.w - 2.6, face], top - 4.6, P, "left"),
      tag: sideMatrix([RACK_CARD.x + RACK_CARD.w - 2.4, face], top - 9, P, "left"),
      // which searches found it: keyword, keyword (rewrite), meaning, meaning (rewrite)
      dots: [0, 1, 2, 3].map((j) => at([RACK_CARD.x + 3.6 + j * 3.4, face, top - 7.9])) as Flat[],
      rules: rules(RACK_CARD.x + 2.6, z0 + 5.4, face, [24, 18], 2.4),
    };
  }),
};

/* ── ANSWER printer ──────────────────────────────────────────────── */

const SIDE_X = PRINTER.x + PRINTER.w;
const vent = (y: number) =>
  pathOf(
    (
      [
        [y, 6],
        [y + 2, 6],
        [y + 2, 14],
        [y, 14],
      ] as [number, number][]
    ).map(([vy, vz]) => at([SIDE_X, vy, vz])),
    true,
  );

export const PRINTER_ART = {
  body: solid(PRINTER, 0, PRINTER_H, 6, 0.8),
  seam: sideSeam(PRINTER, 5, P, 6),
  lid: planOutline(insetPlan(PRINTER, 3), PRINTER_H, P, 4),
  slot: planOutline({ x: PAPER.x - 2, y: PAPER.y - 1, w: PAPER.w + 4, d: PAPER.t + 2, r: 0.6 }, PRINTER_H, P, 2),
  slotInner: planOutline({ x: PAPER.x - 1, y: PAPER.y - 0.4, w: PAPER.w + 2, d: PAPER.t + 0.8, r: 0.3 }, PRINTER_H, P, 2),
  panel: upright(PRINTER.x + 8, 40, 4, 9, PRINTER.y + PRINTER.d, 0.5),
  labelAt: sideMatrix([PRINTER.x + 28, PRINTER.y + PRINTER.d + 0.5], 7.4, P, "left"),
  led: [at([PRINTER.x + 44, PRINTER.y + PRINTER.d + 0.5, 8.6])],
  ledRing: onFace(
    Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return [PRINTER.x + 44 + Math.cos(a) * 1.5, 8.6 + Math.sin(a) * 1.5] as [number, number];
    }),
    PRINTER.y + PRINTER.d + 0.5,
  ),
  vents: join([-18, -13, -8, -3, 2].map(vent)),
  knob: round(PRINTER.x + PRINTER.w - 7, PRINTER.y + 7, 3.2, PRINTER_H, 3.4, 28, 0.3),
  knobKnurl: knurl(PRINTER.x + PRINTER.w - 7, PRINTER.y + 7, 3.2, PRINTER_H, PRINTER_H + 3.4, 28, P),
  screws: corners(PRINTER, 2.4).map(([x, y]) => at([x, y, PRINTER_H])),
};

