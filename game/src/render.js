// Canvas rendering: harbour water, docks and houses, the asphalt ribbon with
// kerbs, the flooded corner, item boxes, slicks, karts and boat-karts.
import { HARBOURS, KARTS } from "./data.js";
import { posAt, floodSector, inFlood, TRACK_W } from "./track.js";
import { TIDES } from "./data.js";

export const SCALE = 3.3;
let decorCache = {};
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function decor(G) {
  const key = G.harbour;
  if (decorCache[key]) return decorCache[key];
  const items = [], h = HARBOURS[G.harbour];
  for (let i = 0; i < 460; i++) {
    const ang = hash(i * 3 + key) * Math.PI * 2;
    const rad = 0.25 + hash(i * 7 + key) * 1.25;
    const x = Math.cos(ang) * h.a * rad, y = Math.sin(ang) * h.b * rad;
    let near = 1e9;
    for (let j = 0; j < G.track.n; j += 12) {
      const p = G.track.pts[j], d = Math.hypot(p.x - x, p.y - y);
      if (d < near) near = d;
    }
    if (near < TRACK_W + 15) continue;
    items.push({ x, y, kind: i % 5, r: hash(i * 11), near });
  }
  for (let sPos = 40; sPos < G.track.len; sPos += 85) {
    const side = (Math.floor(sPos / 85) % 2) ? 1 : -1;
    const p = posAt(G.track, sPos, side * (TRACK_W + 30 + hash(sPos) * 26));
    items.push({ x: p.x, y: p.y, kind: Math.floor(hash(sPos * 3) * 5), r: hash(sPos * 7), near: 99 });
  }
  decorCache[key] = items;
  return items;
}

export function drawKart(ctx, x, y, ang, kart, opts = {}) {
  const s = opts.scale || 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(1.5, 3, 15, 8.5, 0, 0, 7); ctx.fill();
  if (opts.sailing) {
    // hull + sail: the kart has become a little harbour boat
    ctx.fillStyle = kart.dark;
    ctx.beginPath(); ctx.moveTo(19, 0); ctx.lineTo(7, 8); ctx.lineTo(-14, 7); ctx.lineTo(-14, -7); ctx.lineTo(7, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.moveTo(16.5, 0); ctx.lineTo(5, 6); ctx.lineTo(-11.5, 5.4); ctx.lineTo(-11.5, -5.4); ctx.lineTo(5, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -17); ctx.stroke();
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(0, -2); ctx.lineTo(-13, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = kart.color;
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(9, -3); ctx.lineTo(0, -3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffe9c9"; ctx.beginPath(); ctx.arc(-4, 0, 4.4, 0, 7); ctx.fill();
    ctx.fillStyle = kart.dark; ctx.beginPath(); ctx.arc(-4, 0, 4.4, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  } else {
    // wheels
    ctx.fillStyle = "#191b1f";
    for (const [wx, wy] of [[9, -9], [9, 9], [-10, -9.5], [-10, 9.5]]) {
      ctx.save(); ctx.translate(wx, wy); ctx.rotate(opts.steer ? opts.steer * 0.4 : 0);
      ctx.fillRect(-4.4, -2.6, 8.8, 5.2); ctx.restore();
    }
    // body
    ctx.fillStyle = kart.color;
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.quadraticCurveTo(15, -7.5, 6, -8); ctx.lineTo(-9, -8.4);
    ctx.quadraticCurveTo(-15, -8, -15, 0); ctx.quadraticCurveTo(-15, 8, -9, 8.4);
    ctx.lineTo(6, 8); ctx.quadraticCurveTo(15, 7.5, 16, 0); ctx.fill();
    ctx.fillStyle = kart.dark; ctx.fillRect(-15.5, -9.5, 4.5, 19); // spoiler
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath(); ctx.moveTo(15.5, 0); ctx.lineTo(6, -3.4); ctx.lineTo(6, 3.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#20242c"; ctx.beginPath(); ctx.ellipse(-3, 0, 6.4, 5.2, 0, 0, 7); ctx.fill(); // seat
    ctx.fillStyle = "#ffe9c9"; ctx.beginPath(); ctx.arc(-3.5, 0, 4.6, 0, 7); ctx.fill(); // helmet
    ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(-3.5, 0, 4.6, Math.PI * 0.85, Math.PI * 1.95); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 8px system-ui"; ctx.textAlign = "center";
    ctx.fillText(String(opts.num || ""), 9.5, 3);
  }
  if (opts.shield) {
    ctx.strokeStyle = "rgba(80,220,255,0.9)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

export function drawWorld(ctx, G) {
  const h = HARBOURS[G.harbour], track = G.track;
  const cam = posAt(track, G.camS, G.camLat);
  const SC = SCALE * (G.zoom || 1);
  const toX = wx => 640 + (wx - cam.x) * SC;
  const toY = wy => 240 + (wy - cam.y) * SC;
  // sea
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, h.sea); grad.addColorStop(1, "#082f42");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 480);
  // wave sparkles (deterministic grid in world space)
  ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2;
  const gx = Math.floor((cam.x - 220) / 46), gy = Math.floor((cam.y - 90) / 46);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
    const wx = (gx + i) * 46 + hash(gx + i + (gy + j) * 31) * 26;
    const wy = (gy + j) * 46 + hash(gy + j + (gx + i) * 17) * 26;
    ctx.beginPath(); ctx.arc(toX(wx), toY(wy), 7, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke();
  }
  // harbour decor: sandbanks, docks, houses, cranes, moored boats
  for (const d of decor(G)) {
    const x = toX(d.x), y = toY(d.y);
    if (x < -90 || x > 1370 || y < -90 || y > 570) continue;
    if (d.kind === 0) { // sandbank
      ctx.fillStyle = h.sand; ctx.beginPath(); ctx.ellipse(x, y, 42 + d.r * 36, 20 + d.r * 16, d.r * 3, 0, 7); ctx.fill();
      ctx.fillStyle = "#3f9e4d"; ctx.beginPath(); ctx.ellipse(x, y - 4, 26 + d.r * 20, 12 + d.r * 9, d.r * 3, 0, 7); ctx.fill();
    } else if (d.kind === 1) { // dock planks
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.r * 3);
      ctx.fillStyle = h.dock; ctx.fillRect(-34, -7, 68, 14);
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      for (let k = -30; k < 34; k += 9) ctx.fillRect(k, -7, 2, 14);
      ctx.restore();
    } else if (d.kind === 2) { // harbour house
      ctx.fillStyle = ["#f2e3c6", "#e8b4a0", "#bcd6e8", "#f6d98b"][Math.floor(d.r * 4)];
      ctx.fillRect(x - 17, y - 13, 34, 26);
      ctx.fillStyle = ["#b5442e", "#7a4a8c", "#2e6b8a"][Math.floor(d.r * 3)];
      ctx.beginPath(); ctx.moveTo(x - 20, y - 13); ctx.lineTo(x, y - 27); ctx.lineTo(x + 20, y - 13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#33414f"; ctx.fillRect(x - 4, y - 2, 8, 15);
    } else if (d.kind === 3) { // moored boat
      ctx.save(); ctx.translate(x, y); ctx.rotate(d.r * 6);
      ctx.fillStyle = "#f4f1e6"; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(4, 7); ctx.lineTo(-16, 6); ctx.lineTo(-19, 0); ctx.lineTo(-16, -6); ctx.lineTo(4, -7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#c0392b"; ctx.fillRect(-8, -3, 12, 6);
      ctx.restore();
    } else { // crane / lighthouse post
      ctx.fillStyle = "#e8e2d2"; ctx.fillRect(x - 5, y - 26, 10, 34);
      ctx.fillStyle = "#d8402e"; ctx.fillRect(x - 5, y - 26, 10, 8); ctx.fillRect(x - 5, y - 10, 10, 8);
      ctx.fillStyle = "#ffd23e"; ctx.beginPath(); ctx.arc(x, y - 31, 6, 0, 7); ctx.fill();
    }
  }
  // track ribbon: segments near the camera
  const flood = floodSector(h, TIDES[G.tide], Math.max(1, Math.min(3, Math.floor((G.racers.find(r => r.isPlayer)?.s || 0) / track.len) + 1)));
  const stepM = 7, from = G.camS - 300, to = G.camS + 330;
  const ribbon = (halfW, style) => {
    ctx.fillStyle = style; ctx.beginPath();
    for (let s = from; s <= to; s += stepM) { const p = posAt(track, s, -halfW); const x = toX(p.x), y = toY(p.y); s === from ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    for (let s = to; s >= from; s -= stepM) { const p = posAt(track, s, halfW); ctx.lineTo(toX(p.x), toY(p.y)); }
    ctx.closePath(); ctx.fill();
  };
  ribbon(TRACK_W + 4.5, h.sand);            // sandy shoulder
  ribbon(TRACK_W + 1.6, "#e8e2d2");          // kerb base
  // kerb stripes
  for (let s = Math.floor(from / 14) * 14; s < to; s += 14) {
    if (Math.floor(s / 14) % 2) continue;
    for (const side of [-1, 1]) {
      const a = posAt(track, s, side * (TRACK_W + 0.8)), b = posAt(track, s + 14, side * (TRACK_W + 0.8));
      ctx.strokeStyle = "#d8402e"; ctx.lineWidth = 1.7 * SCALE;
      ctx.beginPath(); ctx.moveTo(toX(a.x), toY(a.y)); ctx.lineTo(toX(b.x), toY(b.y)); ctx.stroke();
    }
  }
  ribbon(TRACK_W, "#3c4149");                // asphalt
  // dock-alley shortcut lane
  const alleyC = h.alley * track.len;
  ctx.fillStyle = h.dock; ctx.beginPath();
  for (let s = alleyC - 0.035 * track.len; s <= alleyC + 0.035 * track.len; s += stepM) { const p = posAt(track, s, TRACK_W); const x = toX(p.x), y = toY(p.y); s <= alleyC - 0.035 * track.len + 1 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  for (let s = alleyC + 0.035 * track.len; s >= alleyC - 0.035 * track.len; s -= stepM) { const p = posAt(track, s, TRACK_W + 12); ctx.lineTo(toX(p.x), toY(p.y)); }
  ctx.closePath(); ctx.fill();
  const ap = posAt(track, alleyC, TRACK_W + 6);
  ctx.save(); ctx.translate(toX(ap.x), toY(ap.y)); ctx.rotate(ap.ang);
  ctx.fillStyle = "#ffd23e"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
  ctx.fillText("DOCK ALLEY >>", 0, 5); ctx.restore();
  // centre dashes
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3; ctx.setLineDash([16, 20]);
  ctx.beginPath();
  for (let s = from; s <= to; s += stepM) { const p = posAt(track, s, 0); const x = toX(p.x), y = toY(p.y); s === from ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke(); ctx.setLineDash([]);
  // flooded corner overlay
  const fFrom = flood.from * track.len, fTo = flood.to * track.len;
  for (let lapBase = -track.len; lapBase <= 3 * track.len; lapBase += track.len) {
    const a = lapBase + fFrom, b = lapBase + fTo;
    if (b < from || a > to) continue;
    ctx.fillStyle = "rgba(24,140,205,0.62)"; ctx.beginPath();
    for (let s = a; s <= b; s += stepM) { const p = posAt(track, s, -TRACK_W - 2); const x = toX(p.x), y = toY(p.y); s === a ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    for (let s = b; s >= a; s -= stepM) { const p = posAt(track, s, TRACK_W + 2); ctx.lineTo(toX(p.x), toY(p.y)); }
    ctx.closePath(); ctx.fill();
    // wave arcs + buoys + sign
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.4;
    for (let s = a + 12; s < b; s += 26) for (const lat of [-9, 0, 9]) {
      const p = posAt(track, s + (lat === 0 ? 9 : 0), lat);
      ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 9, Math.PI * 1.05, Math.PI * 1.8); ctx.stroke();
    }
    for (let s = a + 8; s < b; s += 34) for (const side of [-1, 1]) {
      const p = posAt(track, s, side * (TRACK_W + 1));
      ctx.fillStyle = "#ff7a2e"; ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(toX(p.x) - 6, toY(p.y) - 2, 12, 4);
    }
    const sp = posAt(track, a + 6, -TRACK_W - 9);
    ctx.save(); ctx.translate(toX(sp.x), toY(sp.y));
    ctx.fillStyle = "#083a56"; ctx.strokeStyle = "#7fd4ff"; ctx.lineWidth = 2;
    const label = "FLOODED: " + flood.name.toUpperCase();
    ctx.font = "bold 16px system-ui"; const tw = ctx.measureText(label).width + 22;
    ctx.beginPath(); ctx.roundRect(-tw / 2, -17, tw, 34, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#cfeeff"; ctx.textAlign = "center"; ctx.fillText(label, 0, 6);
    ctx.restore();
  }
  // start / finish line + gantry (each lap line)
  for (let lapBase = 0; lapBase <= 3 * track.len; lapBase += track.len) {
    if (lapBase < from - 40 || lapBase > to + 40) continue;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 2; j++) {
      const p = posAt(track, lapBase + j * 3 - 3, -TRACK_W + (i + 0.5) * (TRACK_W * 2 / 10));
      ctx.save(); ctx.translate(toX(p.x), toY(p.y)); ctx.rotate(p.ang);
      ctx.fillStyle = (i + j) % 2 ? "#14161a" : "#f4f1e6";
      ctx.fillRect(-5, -5, 10, 10); ctx.restore();
    }
    const g1 = posAt(track, lapBase, -TRACK_W - 5), g2 = posAt(track, lapBase, TRACK_W + 5);
    ctx.strokeStyle = "#22303c"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(toX(g1.x), toY(g1.y)); ctx.lineTo(toX(g2.x), toY(g2.y)); ctx.stroke();
    const gm = posAt(track, lapBase, 0);
    ctx.save(); ctx.translate(toX(gm.x), toY(gm.y));
    ctx.fillStyle = "rgba(8,26,40,0.88)"; ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 2;
    ctx.font = "bold 16px system-ui"; const gtw = ctx.measureText("FINISH").width + 26;
    ctx.beginPath(); ctx.roundRect(-gtw / 2, -15, gtw, 30, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd23e"; ctx.textAlign = "center"; ctx.fillText("FINISH", 0, 6);
    ctx.restore();
  }
  // slicks
  for (const sl of G.slicks) {
    const p = posAt(track, sl.s, sl.lat), x = toX(p.x), y = toY(p.y);
    if (x < -60 || x > 1340 || y < -60 || y > 540) continue;
    ctx.fillStyle = "rgba(18,18,24,0.88)";
    ctx.beginPath(); ctx.ellipse(x, y, sl.big ? 30 : 22, sl.big ? 17 : 13, p.ang, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.ellipse(x - 6, y - 4, 9, 4, p.ang, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffd23e"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "center";
    ctx.fillText(sl.big ? "ANCHOR" : "TAR", x, y + 4);
  }
  // item boxes
  for (const b of G.boxes) {
    if (!b.active) continue;
    for (let lapBase = 0; lapBase <= 2 * track.len; lapBase += track.len) {
      const p = posAt(track, lapBase + b.s, b.lat), x = toX(p.x), y = toY(p.y);
      if (x < -50 || x > 1330 || y < -50 || y > 530) continue;
      const bob = Math.sin(G.time * 3 + b.spin) * 2.5;
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(G.time * 2 + b.spin) * 0.18);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.ellipse(0, 15 - bob, 15, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffb400"; ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(-14, -14, 28, 28, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7a4d00"; ctx.font = "bold 19px system-ui"; ctx.textAlign = "center";
      ctx.fillText("?", 0, 7);
      ctx.restore();
    }
  }
  // particles
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life * 1.7);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), p.size * 1.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // karts, far side first
  const sorted = [...G.racers].sort((a, b) => a.s - b.s);
  for (const r of sorted) {
    const p = posAt(track, r.s, r.lat), x = toX(p.x), y = toY(p.y);
    if (x < -80 || x > 1360 || y < -80 || y > 560) continue;
    const kart = KARTS[r.ki];
    if (r.boostT > 0) { // boost flames / bow wave
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.ang);
      ctx.fillStyle = r.sailing ? "rgba(160,230,255,0.85)" : "rgba(255,122,46,0.9)";
      ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-38 - Math.random() * 8, 0); ctx.lineTo(-16, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath(); ctx.moveTo(-16, -3.4); ctx.lineTo(-28, 0); ctx.lineTo(-16, 3.4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    const spinAng = r.spinT > 0 ? (1.4 - r.spinT) * 9 : 0;
    drawKart(ctx, x, y, p.ang + r.steer * (r.drifting ? 0.55 : 0.16) + spinAng, kart,
      { sailing: r.sailing, steer: r.steer, num: r.ki + 1, shield: r.shieldT > 0, scale: 1.34 });
    // name label (suppressed for rivals in the zoomed-out grid shot)
    if ((G.zoom || 1) < 0.9 && !r.isPlayer) continue;
    ctx.font = r.isPlayer ? "bold 14px system-ui" : "bold 12px system-ui";
    const label = r.isPlayer ? "YOU" : kart.driver;
    const tw = ctx.measureText(label).width + 12;
    ctx.fillStyle = r.isPlayer ? "#e63b2e" : "rgba(10,24,36,0.78)";
    const ly = y - 46 - (r.slot % 2) * 20;
    ctx.beginPath(); ctx.roundRect(x - tw / 2, ly, tw, 19, 6); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(label, x, ly + 14);
    if (r.isPlayer) {
      ctx.fillStyle = "#ffd23e";
      ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x - 7, y - 33); ctx.lineTo(x + 7, y - 33); ctx.closePath(); ctx.fill();
    }
  }
}
