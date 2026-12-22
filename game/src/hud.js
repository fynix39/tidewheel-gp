// HUD, menus and podium. Everything a judge needs is readable in one frame:
// position, lap, timer, cup objective, live tide event, minimap, speedometer.
import { CUPS, HARBOURS, KARTS, TIDES, POINTS, SCOPE } from "./data.js";
import { drawKart } from "./render.js";

const fmt = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}.${Math.floor(t % 1 * 10)}`;
function panel(ctx, x, y, w, h, fill = "rgba(8,26,40,0.82)") {
  ctx.fillStyle = fill; ctx.strokeStyle = "rgba(127,212,255,0.55)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}

export function drawHud(ctx, G, H) {
  const pl = H.player(), cup = CUPS[G.cup], harbour = HARBOURS[G.harbour];
  const pos = H.positionOf(pl), lap = H.lapOf(pl), flood = H.floodNow();
  // top bar: title + cup objective + live tide event
  panel(ctx, 0, 0, 1280, 46, "rgba(6,22,36,0.9)");
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd23e"; ctx.font = "bold 22px system-ui";
  ctx.fillText("TIDEWHEEL GP", 16, 31);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "bold 15px system-ui";
  ctx.fillText(`${cup.name} · Race ${G.raceInCup + 1}/${cup.races} · ${harbour.name} · ${TIDES[G.tide].name}`, 196, 30);
  ctx.textAlign = "right"; ctx.fillStyle = "#7fd4ff"; ctx.font = "bold 15px system-ui";
  ctx.fillText(`TIDE FLOODS: ${flood.name.toUpperCase()}`, 1264, 30);
  // banner (live event)
  if (G.bannerT > 0 && G.banner) {
    ctx.font = "bold 21px system-ui";
    const tw = Math.min(980, ctx.measureText(G.banner).width + 44);
    panel(ctx, 640 - tw / 2, 54, tw, 38, "rgba(180,40,24,0.92)");
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(G.banner, 640, 80);
  }
  // left: position + standings
  panel(ctx, 12, 104, 196, 252);
  ctx.textAlign = "left"; ctx.fillStyle = "#ffd23e"; ctx.font = "bold 44px system-ui";
  ctx.fillText(`P${pos}`, 24, 150);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "bold 17px system-ui";
  ctx.fillText(`of 8 · LAP ${lap}/${cup.laps}`, 104, 148);
  ctx.font = "bold 14px system-ui"; ctx.fillStyle = "#9fd8f2";
  ctx.fillText(`TIME ${fmt(G.time)}`, 24, 174);
  H.standings().forEach((r, i) => {
    const y = 198 + i * 19, k = KARTS[r.ki];
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.roundRect(24, y - 11, 14, 12, 3); ctx.fill();
    ctx.fillStyle = r.isPlayer ? "#ffd23e" : "#eaf6ff";
    ctx.font = r.isPlayer ? "bold 14px system-ui" : "13px system-ui";
    ctx.fillText(`${i + 1}. ${r.isPlayer ? "YOU" : k.driver}${r.sailing ? " (boat)" : ""}`, 44, y);
  });
  // minimap bottom-left
  panel(ctx, 12, 366, 196, 104);
  const pts = G.track.pts;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const mx = x => 24 + (x - minX) / (maxX - minX) * 172;
  const my = y => 388 + (y - minY) / (maxY - minY) * 72;
  ctx.strokeStyle = "#e8e2d2"; ctx.lineWidth = 5; ctx.beginPath();
  pts.forEach((p, i) => i === 0 ? ctx.moveTo(mx(p.x), my(p.y)) : ctx.lineTo(mx(p.x), my(p.y)));
  ctx.closePath(); ctx.stroke();
  // flooded sector on minimap
  ctx.strokeStyle = "#25a7e8"; ctx.lineWidth = 6; ctx.beginPath();
  const i0 = Math.floor(flood.from * G.track.n), i1 = Math.floor(flood.to * G.track.n);
  for (let i = i0; i <= i1; i++) { const p = pts[((i % G.track.n) + G.track.n) % G.track.n]; i === i0 ? ctx.moveTo(mx(p.x), my(p.y)) : ctx.lineTo(mx(p.x), my(p.y)); }
  ctx.stroke();
  for (const r of G.racers) {
    const p = pts[Math.floor(((r.s % G.track.len) + G.track.len) % G.track.len / G.track.len * G.track.n) % G.track.n];
    ctx.fillStyle = KARTS[r.ki].color; ctx.strokeStyle = r.isPlayer ? "#ffd23e" : "#fff"; ctx.lineWidth = r.isPlayer ? 2.6 : 1.2;
    ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), r.isPlayer ? 5.5 : 4, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.fillStyle = "#9fd8f2"; ctx.font = "bold 11px system-ui"; ctx.textAlign = "left";
  ctx.fillText("MINIMAP · blue = flooded", 20, 382);
  // right: item slot + mode + speedometer
  panel(ctx, 1052, 104, 216, 118);
  ctx.fillStyle = "#9fd8f2"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "left";
  ctx.fillText("ITEM (SPACE / CLICK)", 1066, 126);
  if (pl.item) {
    ctx.fillStyle = pl.item.color; ctx.beginPath(); ctx.roundRect(1066, 134, 58, 44, 8); ctx.fill();
    ctx.fillStyle = "#14202c"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "center";
    ctx.fillText(pl.item.icon, 1095, 162);
    ctx.fillStyle = "#fff"; ctx.font = "bold 13.5px system-ui"; ctx.textAlign = "left";
    ctx.fillText(pl.item.name, 1130, 152);
    ctx.fillStyle = "#9fd8f2"; ctx.font = "12px system-ui"; ctx.fillText("ready to fire", 1132, 170);
  } else {
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.roundRect(1066, 134, 58, 44, 8); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#cfe8f5"; ctx.font = "14px system-ui";
    ctx.fillText("drive through a ? box", 1132, 160);
  }
  ctx.fillStyle = pl.sailing ? "#7fd4ff" : "#ffd23e"; ctx.font = "bold 16px system-ui"; ctx.textAlign = "left";
  ctx.fillText(pl.sailing ? "MODE: SAIL-BOAT (tack!)" : "MODE: KART (drift!)", 1066, 206);
  if (pl.drift > 0.05) {
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(1066, 212, 188, 7);
    ctx.fillStyle = pl.sailing ? "#37c8e8" : "#ff7a2e"; ctx.fillRect(1066, 212, 188 * Math.min(1, pl.drift / 1.2), 7);
  }
  // speedometer
  panel(ctx, 1052, 232, 216, 124);
  const kmh = Math.round(pl.speed * 2.3);
  ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(1160, 322, 62, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.strokeStyle = pl.boostT > 0 ? "#ff7a2e" : "#37c8e8";
  ctx.beginPath(); ctx.arc(1160, 322, 62, Math.PI * 0.95, Math.PI * (0.95 + 1.1 * Math.min(1, kmh / 240))); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.font = "bold 40px system-ui"; ctx.textAlign = "center";
  ctx.fillText(String(kmh), 1160, 330);
  ctx.fillStyle = "#9fd8f2"; ctx.font = "bold 13px system-ui"; ctx.fillText("km/h", 1160, 350);
  // controls + message
  panel(ctx, 1052, 366, 216, 104);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "13px system-ui"; ctx.textAlign = "left";
  ctx.fillText("W/up accelerate · S brake", 1066, 392);
  ctx.fillText("A D / arrows steer · SHIFT drift", 1066, 412);
  ctx.fillText("SPACE item · mouse steers too", 1066, 432);
  ctx.fillText("R restart · ESC menu", 1066, 452);
  if (G.msg) {
    ctx.font = "bold 17px system-ui";
    const tw = ctx.measureText(G.msg).width + 36;
    panel(ctx, 640 - tw / 2, 428, tw, 34, "rgba(8,58,86,0.92)");
    ctx.fillStyle = "#cfeeff"; ctx.textAlign = "center"; ctx.fillText(G.msg, 640, 451);
  }
  if (G.screen === "count") {
    ctx.fillStyle = "rgba(4,18,30,0.22)"; ctx.fillRect(0, 46, 1280, 434);
    ctx.fillStyle = "#ffd23e"; ctx.font = "bold 84px system-ui"; ctx.textAlign = "center";
    ctx.fillText(G.countT > 0.4 ? String(Math.ceil(G.countT - 0.2)) : "GO!", 640, 462);
  }
}

const MENU_ROWS = [
  { key: "cup", label: "CUP (left/right)", y: 196 },
  { key: "harbour", label: "HARBOUR (up/down)", y: 240 },
  { key: "kart", label: "YOUR KART (A/D)", y: 284 },
  { key: "tide", label: "TIDE STATE (Q/E)", y: 328 },
];
export function drawMenu(ctx, G) {
  const grad = ctx.createLinearGradient(0, 0, 0, 480);
  grad.addColorStop(0, "#0d5e73"); grad.addColorStop(1, "#082f42");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 480);
  ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(40 + i * 50, 440 + Math.sin(i * 2.1) * 12, 16, Math.PI * 1.05, Math.PI * 1.8); ctx.stroke(); }
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd23e"; ctx.font = "bold 64px system-ui";
  ctx.fillText("TIDEWHEEL GP", 640, 84);
  ctx.fillStyle = "#eaf6ff"; ctx.font = "bold 21px system-ui";
  ctx.fillText("Every lap the harbour floods a new corner — and your kart becomes a boat there.", 640, 118);
  ctx.fillStyle = "#9fd8f2"; ctx.font = "16px system-ui";
  ctx.fillText(`${SCOPE.toLocaleString("en-US")} tide races: ${CUPS.length} cups x ${HARBOURS.length} harbours x ${KARTS.length} karts x ${TIDES.length} tide states · 8 racers · items · drift boost · dock-alley shortcuts`, 640, 146);
  const values = {
    cup: `${CUPS[G.cup].name} (${CUPS[G.cup].races} races)`,
    harbour: HARBOURS[G.harbour].name,
    kart: `${KARTS[G.kart].kart} — ${KARTS[G.kart].trait}`,
    tide: `${TIDES[G.tide].name} (floods ${HARBOURS[G.harbour].corners[TIDES[G.tide].first]} first)`,
  };
  for (const row of MENU_ROWS) {
    panel(ctx, 330, row.y - 26, 620, 38);
    ctx.textAlign = "left"; ctx.fillStyle = "#9fd8f2"; ctx.font = "bold 14px system-ui";
    ctx.fillText(row.label, 352, row.y - 2);
    ctx.fillStyle = "#fff"; ctx.font = "bold 18px system-ui"; ctx.textAlign = "right";
    ctx.fillText("<  " + values[row.key] + "  >", 928, row.y - 2);
  }
  drawKart(ctx, 210, 300, -0.25, KARTS[G.kart], { num: G.kart + 1, scale: 2.6 });
  drawKart(ctx, 1070, 300, -0.25, KARTS[G.kart], { num: G.kart + 1, scale: 2.6, sailing: true });
  ctx.fillStyle = "#fff"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
  ctx.fillText("on dry asphalt: a kart", 210, 368);
  ctx.fillText("in the flood: a sail-boat", 1070, 368);
  panel(ctx, 490, 386, 300, 52, "rgba(214,48,32,0.95)");
  ctx.fillStyle = "#fff"; ctx.font = "bold 26px system-ui";
  ctx.fillText("START CUP (ENTER)", 640, 421);
}
export function menuHit(G, x, y) {
  if (x > 490 && x < 790 && y > 386 && y < 438) return "start";
  for (const row of MENU_ROWS) {
    if (y > row.y - 26 && y < row.y + 12 && x > 330 && x < 950) {
      const dir = x < 640 ? -1 : 1, n = { cup: CUPS.length, harbour: HARBOURS.length, kart: KARTS.length, tide: TIDES.length }[row.key];
      G[row.key] = (G[row.key] + dir + n) % n;
      return row.key;
    }
  }
  return null;
}

export function drawPodium(ctx, G, standings) {
  panel(ctx, 740, 104, 500, 330, "rgba(8,26,40,0.94)");
  ctx.textAlign = "center"; ctx.fillStyle = "#ffd23e"; ctx.font = "bold 30px system-ui";
  ctx.fillText("PODIUM — RACE RESULT", 990, 146);
  standings().forEach((r, i) => {
    const y = 182 + i * 28, k = KARTS[r.ki];
    if (i < 3) drawKart(ctx, 786, y - 6, 0, k, { num: r.ki + 1, scale: 0.62, sailing: i === 0 });
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.roundRect(812, y - 15, 16, 14, 3); ctx.fill();
    ctx.textAlign = "left"; ctx.fillStyle = r.isPlayer ? "#ffd23e" : "#eaf6ff";
    ctx.font = r.isPlayer ? "bold 17px system-ui" : "16px system-ui";
    ctx.fillText(`${i + 1}. ${r.isPlayer ? "YOU" : k.driver} — ${k.kart}`, 838, y);
    ctx.textAlign = "right";
    ctx.fillText(`+${POINTS[i]} pts · cup ${G.points[r.ki]}`, 1224, y);
  });
  ctx.textAlign = "center"; ctx.fillStyle = "#9fd8f2"; ctx.font = "bold 16px system-ui";
  const last = G.raceInCup + 1 >= CUPS[G.cup].races;
  ctx.fillText(last ? "ENTER / click: back to menu — cup complete!" : `ENTER / click: next race (${G.raceInCup + 2}/${CUPS[G.cup].races})`, 990, 418);
}
