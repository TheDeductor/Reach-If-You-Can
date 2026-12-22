export interface IsoPoint {
  x: number;
  y: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface IsoCollider {
  id: string;
  x: number;
  y: number;
  w: number;
  d: number;
}

export const TILE_HALF_W = 32;
export const TILE_HALF_H = 16;

export function isoToScreen(x: number, y: number): ScreenPoint {
  return {
    x: (x - y) * TILE_HALF_W,
    y: (x + y) * TILE_HALF_H,
  };
}

/**
 * Inverse projection so screen-space (WASD / Arrow) motion maps cleanly
 * to exact isometric world coordinates (W = straight UP on screen).
 */
export function screenDeltaToIso(sx: number, sy: number): IsoPoint {
  return {
    x: sx / (TILE_HALF_W * 2) + sy / (TILE_HALF_H * 2),
    y: sy / (TILE_HALF_H * 2) - sx / (TILE_HALF_W * 2),
  };
}

function pts(points: readonly ScreenPoint[]): string {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export interface IsoBoxPolygons {
  shadow: string;
  top: string;
  left: string;
  right: string;
  baseCenter: ScreenPoint;
  topCenter: ScreenPoint;
  depth: number;
}

export function isoBoxPolygons(
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
): IsoBoxPolygons {
  const b0 = isoToScreen(x, y);
  const b1 = isoToScreen(x + w, y);
  const b2 = isoToScreen(x + w, y + d);
  const b3 = isoToScreen(x, y + d);

  const t0 = { x: b0.x, y: b0.y - h };
  const t1 = { x: b1.x, y: b1.y - h };
  const t2 = { x: b2.x, y: b2.y - h };
  const t3 = { x: b3.x, y: b3.y - h };

  // Soft cast shadow shifted slightly down-right on ground plane
  const shOffX = Math.min(26, h * 0.45);
  const shOffY = Math.min(13, h * 0.22);
  const shadow = pts([
    b1,
    { x: b1.x + shOffX, y: b1.y + shOffY },
    { x: b2.x + shOffX, y: b2.y + shOffY },
    { x: b3.x + shOffX, y: b3.y + shOffY },
    b3,
    b2,
  ]);

  return {
    shadow,
    top: pts([t0, t1, t2, t3]),
    left: pts([b3, b2, t2, t3]),
    right: pts([b2, b1, t1, t2]),
    baseCenter: isoToScreen(x + w / 2, y + d / 2),
    topCenter: {
      x: isoToScreen(x + w / 2, y + d / 2).x,
      y: isoToScreen(x + w / 2, y + d / 2).y - h,
    },
    depth: x + w / 2 + (y + d / 2),
  };
}

export function isoGroundQuad(x: number, y: number, w: number, d: number): string {
  return pts([
    isoToScreen(x, y),
    isoToScreen(x + w, y),
    isoToScreen(x + w, y + d),
    isoToScreen(x, y + d),
  ]);
}

export function distance2D(a: IsoPoint, b: IsoPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function polylineLength(points: readonly IsoPoint[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    if (prev && curr) {
      len += distance2D(prev, curr);
    }
  }
  return len;
}

export function samplePolyline(points: readonly IsoPoint[], tRaw: number): IsoPoint {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length === 1) return points[0]!;
  const t = Math.max(0, Math.min(1, tRaw));
  const total = polylineLength(points);
  if (total === 0) return points[0]!;

  let target = total * t;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const segLen = distance2D(a, b);
    if (target <= segLen || i === points.length - 1) {
      const ratio = segLen === 0 ? 0 : Math.min(1, target / segLen);
      return {
        x: a.x + (b.x - a.x) * ratio,
        y: a.y + (b.y - a.y) * ratio,
      };
    }
    target -= segLen;
  }
  return points[points.length - 1]!;
}

export function clampWorld(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function collidesAny(
  x: number,
  y: number,
  radius: number,
  colliders: readonly IsoCollider[],
): boolean {
  for (const c of colliders) {
    const nearestX = Math.max(c.x, Math.min(x, c.x + c.w));
    const nearestY = Math.max(c.y, Math.min(y, c.y + c.d));
    const dx = x - nearestX;
    const dy = y - nearestY;
    if (dx * dx + dy * dy < radius * radius) {
      return true;
    }
  }
  return false;
}

export function resolveSlideCollision(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  radius: number,
  colliders: readonly IsoCollider[],
  worldMin = 1.2,
  worldMax = 30.8,
): IsoPoint {
  let x = clampWorld(nextX, worldMin, worldMax);
  let y = clampWorld(nextY, worldMin, worldMax);

  if (!collidesAny(x, y, radius, colliders)) {
    return { x, y };
  }
  if (!collidesAny(x, prevY, radius, colliders)) {
    return { x, y: clampWorld(prevY, worldMin, worldMax) };
  }
  if (!collidesAny(prevX, y, radius, colliders)) {
    return { x: clampWorld(prevX, worldMin, worldMax), y };
  }
  return {
    x: clampWorld(prevX, worldMin, worldMax),
    y: clampWorld(prevY, worldMin, worldMax),
  };
}

