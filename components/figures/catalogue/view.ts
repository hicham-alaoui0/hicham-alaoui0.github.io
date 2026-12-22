import { boxCorners, fitProjection, iso, type Plan, type Point3 } from "@/components/iso/iso-kit";

/**
 * World layout of the catalogue bench, left to right: the question stand, the KEYWORD and MEANING card trays,
 * the TOP 6 rack and the ANSWER printer. Units are about 1 px; x along the bench, y toward the front, z up.
 */

export const WIDTH = 680;
export const HEIGHT = 300;
export const AZIMUTH = 66;

export const BASE: Plan = { x: -184, y: -46, w: 290, d: 76, r: 10 };
export const BASE_H = 9;
export const FOOT_H = 5;

/* question stand: a slotted block; the question card stands in the front slot, its rewrite in the back one */
export const STAND: Plan = { x: -172, y: -2, w: 36, d: 14, r: 2 };
export const STAND_H = 5;
export const Q_CARD = { x: -170, w: 28, y: 7.6, z: 2, h: 20 };
export const R_CARD = { x: -164, w: 28, y: 1.6, z: 2, h: 26 };

/* the two search trays */
export const TRAYS: Plan[] = [
  { x: -126, y: -38, w: 40, d: 56, r: 2 },
  { x: -78, y: -38, w: 40, d: 56, r: 2 },
];
export const TRAY_H = 9;
export const WALL = 1.6;
export const FLOOR = 1.2;
export const TRAY_CARDS = 10;
export const CARD_W = 32;
export const CARD_H = 21;
export const CARD_T = 0.7;
export const cardY = (i: number) => -34 + i * 5;
/** Rank r (1..5) stands in every other slot from the back, and lifts higher the better it ranks. */
export const rankSlot = (rank: number) => (rank - 1) * 2;
export const lift = (rank: number) => 6 + (5 - rank) * 2.6;

/* the TOP 6 rack: six steps, rank 1 at the front and lowest */
export const RACK_X = -28;
export const RACK_W = 44;
export const RACK_STEP = 8.4;
export const rackY = (rank: number) => 14 - (rank - 1) * RACK_STEP;
export const rackZ = (rank: number) => 4 + (rank - 1) * 5.4;
export const RACK_CARD = { x: -22, w: 32, h: 16 };

/* the ANSWER printer */
export const PRINTER: Plan = { x: 32, y: -26, w: 56, d: 40, r: 4 };
export const PRINTER_H = 18;
export const PAPER = { x: 42, w: 36, y: -6, t: 0.6, most: 36 };

export const P = fitProjection(
  [...boxCorners(BASE, -BASE_H - FOOT_H, 0), ...boxCorners({ x: PAPER.x, y: PAPER.y, w: PAPER.w, d: 1, r: 0 }, 0, PRINTER_H + PAPER.most + 2), [-150, 10, 30]],
  WIDTH,
  HEIGHT,
  { pad: 18, azimuth: AZIMUTH },
);

export const at = (point: Point3) => iso(point, P);
