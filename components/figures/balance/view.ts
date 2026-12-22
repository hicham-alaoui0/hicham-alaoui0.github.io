import { boxCorners, fitProjection, iso, type Plan, type Point3 } from "@/components/iso/iso-kit";
import { MOST_TILT } from "./model";

/** World layout of the balance. Units are about 1 px of the real thing; x along the beam, y toward the front, z up. */

export const WIDTH = 640;
export const HEIGHT = 390;
export const AZIMUTH = 60;

export const BASE: Plan = { x: -136, y: -26, w: 272, d: 108, r: 10 };
export const BASE_H = 9;
export const FOOT_H = 5;

/** The centre knife's edge, on the bearing at the top of the column. The beam turns about it. */
export const ZP = 112;
export const BEARING: Plan = { x: -9, y: -7, w: 18, d: 14, r: 2 };
export const BEARING_H = 6;
export const COLUMN_R = 5.2;
export const COLLAR_R = 9;

/** Beam side profile around the pivot (x, z), and how deep it is. */
export const BEAM: [number, number][] = [
  [-90, 5.4],
  [-14, 2.5],
  [14, 2.5],
  [90, 5.4],
  [90, 7.6],
  [14, 11],
  [-14, 11],
  [-90, 7.6],
];
export const BEAM_Y: [number, number] = [-1.8, 1.8];
export const HUB: [number, number] = [0, 6.5];
export const HUB_R = 5;
export const HUB_Y: [number, number] = [-3, 10.6];

/** End knives point up; each pan's stirrup rests on one. */
export const END = 84;
export const KNIFE_TIP = 10.2;
export const KNIFE_Y: [number, number] = [1.8, 7.6];

/** The pointer hangs from the hub in front of the column and reads the scale near its foot. */
export const POINTER = 80;
export const POINTER_Y: [number, number] = [10.6, 11.6];
export const SCALE_Y: [number, number] = [6.2, 7.6];
export const SCALE: { x: number; z: number; w: number; h: number } = { x: -26, z: ZP - POINTER - 16, w: 52, h: 32 };

export const PAN_Y = 8.8;
export const PAN_R = 22;
export const PAN_H = 2.2;
export const PAN_TOP = 36;
export const SPREAD_Z = PAN_TOP + 30;
/** Each stop sits just below where its pan is at full travel. */
export const STOP_TOP = Math.floor(PAN_TOP - PAN_H - END * Math.sin((MOST_TILT * Math.PI) / 180) - 1);

export const COIN_R = 4.4;
export const COIN_H = 1.4;
/** Four stacks of five on each pan, enough for the most coins any comparison puts there (20). */
export const STACKS: [number, number][] = [
  [-6.2, -6.2],
  [6.2, -6.2],
  [-6.2, 6.2],
  [6.2, 6.2],
];

/** The question rack: one hole per dev question, 18 × 7 = 126. */
export const RACK: Plan = { x: -48, y: 33, w: 96, d: 40, r: 3 };
export const RACK_H = 3;
export const RACK_COLS = 18;
export const RACK_ROWS = 7;
export const HOLE_GAP = 5;

export const SWITCH: [number, number] = [102, 58];

/** A tally counter: two windows counting the coins on A's pan and on B's. */
export const COUNTER: Plan = { x: -120, y: 46, w: 42, d: 18, r: 2 };
export const COUNTER_H = 12;
export const WINDOWS = [-109, -89].map((x) => ({ x, z: 6.6, w: 13, h: 6.6 }));
export const SWITCH_SPAN = 240;

export const P = fitProjection(
  [
    ...boxCorners(BASE, -BASE_H - FOOT_H, 0),
    ...boxCorners({ x: -100, y: -4, w: 200, d: 16, r: 0 }, ZP - 18, ZP + 36),
  ],
  WIDTH,
  HEIGHT,
  { pad: 28, azimuth: AZIMUTH },
);

export const at = (point: Point3) => iso(point, P);
