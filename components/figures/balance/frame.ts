import { cylinder, iso, pathOf, ring, translateAlong, type Flat, type Point3, type SolidPaths } from "@/components/iso/iso-kit";
import { prismY as prism } from "@/components/figures/prism";
import { BEAM, BEAM_Y, COIN_H, COIN_R, END, HOLE_GAP, HUB, HUB_R, HUB_Y, KNIFE_TIP, KNIFE_Y, PAN_TOP, PAN_Y, POINTER, POINTER_Y, P, RACK, RACK_COLS, RACK_H, STACKS, SWITCH, SWITCH_SPAN, ZP } from "./view";
import { DECISIONS, RACK as QUESTIONS } from "./model";

/**
 * The parts that move. The beam turns about the y axis, which no screen transform can do, so its
 * solids are rebuilt every frame as prisms along y from their side profiles. Pans and stirrups hang
 * level and only translate. This module ships to the client.
 */

type XZ = [number, number];
export const prismY = (profile: XZ[], y0: number, y1: number, projection = P, round = false) => prism(profile, y0, y1, projection, round);
const RADIANS = Math.PI / 180;

/** Turn a side-profile point about the centre knife. Positive tilt sends B's end (+x) down. */
export function turn([x, z]: XZ, tilt: number): XZ {
  const t = tilt * RADIANS;
  return [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t) + ZP];
}

const circle = ([cx, cz]: XZ, r: number, steps: number): XZ[] =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)] as XZ;
  });

const HUB_RING = circle(HUB, HUB_R, 28);
const KNIFE: XZ[] = [
  [-3, 2.6],
  [0, 0],
  [3, 2.6],
];
const endKnife = (side: number): XZ[] => [
  [side * END - 2.6, 7.6],
  [side * END + 2.6, 7.6],
  [side * END, KNIFE_TIP],
];
const NEEDLE: XZ[] = [
  [-0.8, 1.5],
  [0.8, 1.5],
  [0.12, -POINTER],
  [-0.12, -POINTER],
];
// lightening slots on the beam's front face, following its taper
const SLOTS: XZ[][] = [1, -1].map((side) =>
  (
    [
      [24, 4.6],
      [74, 6.1],
      [74, 7.0],
      [24, 9.4],
    ] as XZ[]
  ).map(([x, z]) => [side * x, z] as XZ),
);
const PINS: XZ[] = [
  [-19, 6.8],
  [19, 6.8],
  [-80, 6.5],
  [80, 6.5],
];

const onFront = (points: XZ[], y: number, tilt: number, closed = false) =>
  pathOf(
    points.map((p) => {
      const [x, z] = turn(p, tilt);
      return iso([x, y, z], P);
    }),
    closed,
  );

export interface BeamFrame {
  beam: SolidPaths;
  slots: string;
  pins: Flat[];
  knife: SolidPaths;
  knives: [SolidPaths, SolidPaths];
  hub: SolidPaths;
  hubRing: string;
  needle: SolidPaths;
  /** Where each stirrup hangs, as a screen transform from its rest position: [A (left), B (right)]. */
  hang: [string, string];
}

/** How far a pan has moved from its rest position at this tilt, in world units: [dx, 0, dz]. */
export function hangOf(tilt: number, side: 0 | 1): Point3 {
  const sign = side ? 1 : -1;
  const [x, z] = turn([sign * END, KNIFE_TIP], tilt);
  return [x - sign * END, 0, z - (ZP + KNIFE_TIP)];
}

export function beamFrame(tilt: number): BeamFrame {
  const rot = (points: XZ[]) => points.map((p) => turn(p, tilt));
  const hang = [translateAlong(P, hangOf(tilt, 0)), translateAlong(P, hangOf(tilt, 1))] as [string, string];
  return {
    beam: prismY(rot(BEAM), BEAM_Y[0], BEAM_Y[1]),
    slots: SLOTS.map((slot) => onFront(slot, BEAM_Y[1], tilt, true)).join(""),
    pins: PINS.map((p) => {
      const [x, z] = turn(p, tilt);
      return iso([x, BEAM_Y[1], z], P);
    }),
    knife: prismY(rot(KNIFE), BEAM_Y[0], BEAM_Y[1]),
    knives: [prismY(rot(endKnife(-1)), KNIFE_Y[0], KNIFE_Y[1]), prismY(rot(endKnife(1)), KNIFE_Y[0], KNIFE_Y[1])],
    hub: prismY(rot(HUB_RING), HUB_Y[0], HUB_Y[1], P, true),
    hubRing: onFront(circle(HUB, HUB_R - 1.6, 24), HUB_Y[1], tilt, true),
    needle: prismY(rot(NEEDLE), POINTER_Y[0], POINTER_Y[1]),
    hang,
  };
}

/** The selector's pointer line for a (fractional) position along its detents. */
export function switchAngle(position: number) {
  const step = SWITCH_SPAN / (DECISIONS.length - 1);
  return (-SWITCH_SPAN / 2 + position * step) * RADIANS;
}

export const KNOB_R = 6.4;
export const KNOB_Z: [number, number] = [1.5, 6.5];

export function knobPointer(position: number) {
  const a = switchAngle(position);
  const [cx, cy] = SWITCH;
  // angle 0 points to -y (back), increasing clockwise seen from above, like the kit's radialTicks
  const dir: [number, number] = [Math.sin(a), -Math.cos(a)];
  return pathOf([iso([cx + dir[0] * 1.2, cy + dir[1] * 1.2, KNOB_Z[1]], P), iso([cx + dir[0] * (KNOB_R - 1.2), cy + dir[1] * (KNOB_R - 1.2), KNOB_Z[1]], P)]);
}

/** A coin's offset while it drops onto its stack. */
export const dropOf = (lift: number) => translateAlong(P, [0, 0, lift]);

/** Where each question's token sits in the rack (screen points), row by row. */
export const HOLES: Flat[] = Array.from({ length: QUESTIONS }, (_, i) =>
  iso([RACK.x + 5.5 + (i % RACK_COLS) * HOLE_GAP, RACK.y + 5 + Math.floor(i / RACK_COLS) * HOLE_GAP, RACK_H], P),
);

/** The same holes in world space, for the tokens that fly from the rack to a pan. */
export const HOLE_AT: Point3[] = Array.from({ length: QUESTIONS }, (_, i) => [
  RACK.x + 5.5 + (i % RACK_COLS) * HOLE_GAP,
  RACK.y + 5 + Math.floor(i / RACK_COLS) * HOLE_GAP,
  RACK_H,
]);

/** Where coin `slot` rests on a pan at rest (stack slot % 4, level slot / 4), world space. */
export function slotAt(side: 0 | 1, slot: number): Point3 {
  const [dx, dy] = STACKS[slot % STACKS.length]!;
  return [(side ? END : -END) + dx, PAN_Y + dy, PAN_TOP + Math.floor(slot / STACKS.length) * COIN_H];
}

/** A coin built at the world origin; flying coins are this, translated. */
export const FLYING_COIN = {
  body: cylinder(0, 0, COIN_R, 0, COIN_H, P, 24),
  face: ring(0, 0, COIN_R - 1.2, COIN_H, P, 20),
};

export const placeAt = (point: Point3) => translateAlong(P, point);
