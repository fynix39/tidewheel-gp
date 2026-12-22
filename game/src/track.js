// Parametric harbour track: a closed spline sampled once per race.
// Racers are addressed by (s = metres along the spline, lat = metres sideways
// from the centre line), which keeps AI, positions and the minimap honest.
export const TRACK_W = 15; // half-width of the asphalt, metres

export function buildTrack(h) {
  const N = 900, pts = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const r = 1 + h.w1 * Math.sin(3 * t + h.ph) + h.w2 * Math.sin(5 * t + h.ph * 2.1);
    pts.push({ x: Math.cos(t) * h.a * r, y: Math.sin(t) * h.b * r });
  }
  // cumulative length + tangents/normals
  let len = 0; const cum = [0];
  for (let i = 1; i <= N; i++) {
    const a = pts[i - 1], b = pts[i % N];
    len += Math.hypot(b.x - a.x, b.y - a.y); cum.push(len);
  }
  for (let i = 0; i < N; i++) {
    const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
    const dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1;
    pts[i].tx = dx / m; pts[i].ty = dy / m; pts[i].nx = -dy / m; pts[i].ny = dx / m;
    pts[i].curve = Math.abs(Math.atan2(b.y - pts[i].y, b.x - pts[i].x) - Math.atan2(pts[i].y - a.y, pts[i].x - a.x));
  }
  return { pts, cum, len, n: N };
}

// World position for spline distance s (any real, wraps) and lateral offset.
export function posAt(track, s, lat) {
  const L = track.len;
  let d = ((s % L) + L) % L;
  // binary search the segment
  let lo = 0, hi = track.n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (track.cum[mid + 1] < d) lo = mid + 1; else hi = mid; }
  const i = lo % track.n, p = track.pts[i], q = track.pts[(i + 1) % track.n];
  const seg = track.cum[i + 1] - track.cum[i] || 1, f = Math.min(1, Math.max(0, (d - track.cum[i]) / seg));
  const cx = p.x + (q.x - p.x) * f, cy = p.y + (q.y - p.y) * f;
  const tx = p.tx + (q.tx - p.tx) * f, ty = p.ty + (q.ty - p.ty) * f;
  const nx = p.nx + (q.nx - p.nx) * f, ny = p.ny + (q.ny - p.ny) * f;
  return { x: cx + nx * lat, y: cy + ny * lat, cx, cy, tx, ty, nx, ny, ang: Math.atan2(ty, tx), curve: p.curve, frac: d / L };
}

// The flooded sector for a lap: tide state picks the first corner, each lap
// the flood moves one named corner further round the harbour.
export function floodSector(harbour, tide, lap) {
  const corner = (tide.first + lap - 1) % 6;
  const centre = corner / 6 + 1 / 12;
  return { corner, name: harbour.corners[corner], from: centre - tide.span / 2, to: centre + tide.span / 2 };
}
export function inFlood(frac, flood) {
  let f = frac; if (f < flood.from - 0.5) f += 1;
  return f >= flood.from && f <= flood.to;
}
