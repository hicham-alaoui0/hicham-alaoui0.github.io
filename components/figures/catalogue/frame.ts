import { pathOf, translateAlong, type Flat, type Point3, type SolidPaths } from "@/components/iso/iso-kit";
import { upright } from "@/components/figures/prism";
import { REPLAYS, type ListName, type Replay } from "./model";
import { CARD_T, CARD_W, cardY, FLOOR, lift, P, PAPER, PRINTER_H, RACK_CARD, rackY, rackZ, rankSlot, TRAYS, at } from "./view";

/** The parts that move: lifted cards, flying cards and the printed slip. This module ships to the client. */

export const raise = (z: number) => translateAlong(P, [0, 0, z]);
export const placeAt = (point: Point3) => translateAlong(P, point);

/** Which tray (0 keyword, 1 meaning) and which wording (0 question, 1 rewrite) each list belongs to. */
export const LISTS: { name: ListName; tray: 0 | 1; pass: 0 | 1 }[] = [
  { name: "keyword", tray: 0, pass: 0 },
  { name: "meaning", tray: 1, pass: 0 },
  { name: "keywordRewrite", tray: 0, pass: 1 },
  { name: "meaningRewrite", tray: 1, pass: 1 },
];

/** World corner (low x, front y, bottom z) of a tray card lifted to rank `rank`, or resting in slot `slot`. */
const trayCorner = (tray: 0 | 1, slot: number, up: number): Point3 => {
  const plan = TRAYS[tray]!;
  return [plan.x + (plan.w - CARD_W) / 2, cardY(slot), FLOOR + up];
};
const rackCorner = (rank: number): Point3 => [RACK_CARD.x, rackY(rank) - CARD_T / 2, rackZ(rank)];

/** Where each of the six fused cards takes off: the raised card a search showed it as, or the front of a tray. */
export function flightsOf(r: Replay): { from: Point3; to: Point3 }[] {
  return r.tray.map((card, i) => {
    for (const list of LISTS) {
      const k = r.lists[list.name].findIndex((c) => c.chunk === card.chunk);
      if (k >= 0) return { from: trayCorner(list.tray, rankSlot(k + 1), lift(k + 1)), to: rackCorner(i + 1) };
    }
    const first = LISTS.find((l) => card.lists.includes(l.name)) ?? LISTS[0]!;
    return { from: trayCorner(first.tray, 9, 0), to: rackCorner(i + 1) };
  });
}

/** A rack card built at the world origin; flying cards are this, translated. */
export const FLYING_CARD = {
  body: upright(0, RACK_CARD.w, 0, RACK_CARD.h, 0, CARD_T, P),
  label: (() => {
    const o = at([0, 0, 0]);
    const x = at([1, 0, 0]);
    const z = at([0, 0, 1]);
    const p = at([2.6, CARD_T, RACK_CARD.h - 4.6]);
    const m = (v: number) => Math.round(v * 1000) / 1000;
    return `matrix(${m(x[0] - o[0])} ${m(x[1] - o[1])} ${m(o[0] - z[0])} ${m(o[1] - z[1])} ${m(p[0])} ${m(p[1])})`;
  })(),
};

/* ── the printed slip ────────────────────────────────────────────── */

const FACE = PAPER.y + PAPER.t;
const LINE_GAP = 3;

/** How tall the slip is once printed: a line per ~90 characters of answer, and a citation line under them. */
export function slipHeight(r: Replay) {
  return r.refused ? 20 : 8 + linesOf(r) * LINE_GAP + 4 + r.cited.length * 3.2;
}
export const linesOf = (r: Replay) => Math.max(3, Math.min(8, Math.round(r.answer.length / 90)));

export function paper(height: number): SolidPaths {
  return upright(PAPER.x, PAPER.w, PRINTER_H - 0.6, Math.max(0.01, height) + 0.6, PAPER.y, PAPER.t, P);
}

/** Text stand-ins and the citation line for one replay, drawn on a full-height slip; the live code slides them up. */
export function slipOf(r: Replay) {
  const top = PRINTER_H + slipHeight(r);
  const widths = [31, 29, 32, 26, 30, 32, 28, 22];
  const n = linesOf(r);
  const lines = r.refused
    ? ""
    : widths
        .slice(0, n)
        .map((w, i) => {
          const width = i === n - 1 ? Math.min(w, 18) : w;
          return pathOf([at([PAPER.x + 3, FACE, top - 4 - i * LINE_GAP]), at([PAPER.x + 3 + width, FACE, top - 4 - i * LINE_GAP])]);
        })
        .join("");
  const textAt = (x: number, z: number) => {
    const o = at([x, FACE, z]);
    const ex = at([x + 1, FACE, z]);
    const ez = at([x, FACE, z + 1]);
    const m = (v: number) => Math.round(v * 1000) / 1000;
    return `matrix(${m(ex[0] - o[0])} ${m(ex[1] - o[1])} ${m(o[0] - ez[0])} ${m(o[1] - ez[1])} ${m(o[0])} ${m(o[1])})`;
  };
  return {
    lines,
    final: slipHeight(r),
    cite: textAt(PAPER.x + 3, top - 4 - n * LINE_GAP - 3.4),
    citeGap: 3.2,
    big: textAt(PAPER.x + PAPER.w / 2, top - 11),
  };
}

export const SLIPS = REPLAYS.map(slipOf);

/** The slip's window: the paper face above the slot, so text still inside the printer doesn't show. */
export const SLIP_CLIP: string = pathOf(
  [
    [PAPER.x - 0.5, PRINTER_H],
    [PAPER.x + PAPER.w + 0.5, PRINTER_H],
    [PAPER.x + PAPER.w + 0.5, PRINTER_H + PAPER.most + 2],
    [PAPER.x - 0.5, PRINTER_H + PAPER.most + 2],
  ].map(([x, z]) => at([x!, FACE, z!])) as Flat[],
  true,
);

