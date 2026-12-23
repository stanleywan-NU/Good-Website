// The shape of a page being turned. Everything is in the page's own
// coordinates: the spine is the left edge (x = 0) and the corner you turn by is
// the bottom right one. Pull that corner to some point and the paper folds
// along the line halfway between where the corner was and where it is now.

export type Point = { x: number; y: number };

export type Curl = {
  flat: Point[]; // the part of the page still lying flat
  lifted: Point[]; // the part that has come up, where it used to lie
  flap: Point[]; // that same part folded over, showing its back
  onFold: boolean[]; // which edges of the flap run along the fold
  middle: Point; // the point on the fold halfway to the corner
  normal: Point; // across the fold, towards the old corner
  reach: number; // from the fold to the corner
};

// The paper is held along the spine, so the corner can't be pulled further
// from either end of the spine than the paper is long.
export function hold(p: Point, w: number, h: number): Point {
  let { x, y } = p;
  const pin = (cx: number, cy: number, r: number) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d > r) {
      x = cx + ((x - cx) * r) / d;
      y = cy + ((y - cy) * r) / d;
    }
  };
  pin(0, h, w);
  pin(0, 0, Math.hypot(w, h));
  return { x, y };
}

// Keeps the part of a polygon on one side of the fold.
function cut(shape: Point[], side: (p: Point) => number): Point[] {
  const out: Point[] = [];
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const da = side(a);
    const db = side(b);
    if (da <= 0) out.push(a);
    if (da < 0 !== db < 0 && da !== db) {
      const k = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    }
  });
  return out;
}

export function curl(w: number, h: number, corner: Point): Curl | null {
  const dx = w - corner.x;
  const dy = h - corner.y;
  const length = Math.hypot(dx, dy);
  if (length < 2) return null;
  const normal = { x: dx / length, y: dy / length };
  const middle = { x: (w + corner.x) / 2, y: (h + corner.y) / 2 };
  const past = (p: Point) => (p.x - middle.x) * normal.x + (p.y - middle.y) * normal.y;
  const page = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
  const flat = cut(page, past);
  const lifted = cut(page, (p) => -past(p));
  const flap = lifted.map((p) => {
    const d = past(p);
    return { x: p.x - 2 * d * normal.x, y: p.y - 2 * d * normal.y };
  });
  const onFold = lifted.map((p, i) => Math.abs(past(p)) < 0.5 && Math.abs(past(lifted[(i + 1) % lifted.length])) < 0.5);
  return { flat, lifted, flap, onFold, middle, normal, reach: length / 2 };
}

export const straight = (shape: Point[]) =>
  shape.length ? `M${shape.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z` : "";

// The flap's outline, with its free edges bowed a little, the way a bent sheet
// of paper looks. The fold itself stays straight.
export function bowed(shape: Point[], onFold: boolean[], bow: number) {
  if (!shape.length) return "";
  const cx = shape.reduce((sum, p) => sum + p.x, 0) / shape.length;
  const cy = shape.reduce((sum, p) => sum + p.y, 0) / shape.length;
  let d = `M${shape[0].x.toFixed(1)} ${shape[0].y.toFixed(1)}`;
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    if (onFold[i]) {
      d += `L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      return;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let ox = (b.y - a.y) / length;
    let oy = (a.x - b.x) / length;
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    if ((mx - cx) * ox + (my - cy) * oy < 0) {
      ox = -ox;
      oy = -oy;
    }
    const out = Math.min(bow, length * 0.07);
    d += `Q${(mx + ox * out).toFixed(1)} ${(my + oy * out).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  });
  return `${d}Z`;
}
