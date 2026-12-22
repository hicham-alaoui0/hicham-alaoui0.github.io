import { cameraOf, iso, pathOf, SHADES, type Flat, type Point3, type Projection, type SolidPaths } from "@/components/iso/iso-kit";

/** Shared geometry for the anatomy figures: solids the kit has no builder for. */

type XZ = [number, number];

function hull(points: Flat[]): Flat[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Flat, a: Flat, b: Flat) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Flat[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Flat[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/**
 * A convex prism along y: a side profile (x, z) extruded from y0 to y1, shaded like the kit's
 * `extrude` (up-facing sides as tops, the rest bucketed by how they face the light). A `round`
 * profile (a circle in facets) gets no creases between its facets, like the kit's cylinders.
 */
export function prismY(profile: XZ[], y0: number, y1: number, projection: Projection, round = false): SolidPaths {
  const { sinA, cosA, sinE, cosE } = cameraOf(projection);
  const view: Point3 = [cosA * cosE, sinA * cosE, sinE];
  let area = 0;
  for (let i = 0; i < profile.length; i++) {
    const [ax, az] = profile[i]!;
    const [bx, bz] = profile[(i + 1) % profile.length]!;
    area += ax * bz - bx * az;
  }
  const ring = area > 0 ? profile : [...profile].reverse();
  const count = ring.length;
  const front = ring.map(([x, z]) => iso([x, y1, z], projection));
  const back = ring.map(([x, z]) => iso([x, y0, z], projection));
  const capFront = view[1] > 0;
  const cap = capFront ? front : back;
  const faces = ring.map(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % count]!;
    const length = Math.hypot(bx - ax, bz - az) || 1;
    const nx = (bz - az) / length;
    const nz = -(bx - ax) / length;
    return { nx, nz, seen: nx * view[0] + nz * view[2] > 1e-6 };
  });
  const buckets: string[][] = Array.from({ length: SHADES }, () => []);
  const tops: string[] = [];
  const [lx, ly] = [-sinA, cosA];
  const quad = (i: number) => {
    const j = (i + 1) % count;
    return pathOf([front[i]!, front[j]!, back[j]!, back[i]!], true);
  };
  faces.forEach((face, i) => {
    if (!face.seen) return;
    if (face.nz > 0.55) tops.push(quad(i));
    else {
      const lit = (Math.sign(face.nx) * lx + 1) / 2;
      buckets[Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)))]!.push(quad(i));
    }
  });
  const capNormalY = capFront ? 1 : -1;
  const capLit = (capNormalY * ly + 1) / 2;
  buckets[Math.min(SHADES - 1, Math.max(0, Math.floor(capLit * SHADES)))]!.push(pathOf(cap, true));
  const crease: string[] = [pathOf([...cap, cap[0]!])];
  for (let i = 0; i < count && !round; i++) {
    const before = faces[(i + count - 1) % count]!;
    if (before.seen && faces[i]!.seen) crease.push(pathOf([front[i]!, back[i]!]));
  }
  const outline = hull([...front, ...back]);
  return {
    fill: pathOf(outline, true),
    outline: pathOf([...outline, outline[0]!]),
    crease: crease.join(""),
    top: tops.join(""),
    shades: buckets.map((paths) => paths.join("")),
  };
}


/** A card or plate standing upright and facing +y: x from x0, z from z0, thickness t from y. */
export const upright = (x0: number, w: number, z0: number, h: number, y: number, t: number, projection: Projection) =>
  prismY(
    [
      [x0, z0],
      [x0 + w, z0],
      [x0 + w, z0 + h],
      [x0, z0 + h],
    ],
    y,
    y + t,
    projection,
  );
