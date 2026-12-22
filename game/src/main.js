// TIDEWHEEL GP — race state, physics, AI, items and input.
// The hook: every lap the tide floods a different named corner, and inside
// the flood your kart becomes a little sail-boat — hull, sail, current and
// tacking replace wheels, grip and drifting until you reach dry asphalt.
import { CUPS, HARBOURS, KARTS, TIDES, ITEMS, POINTS } from "./data.js";
import { buildTrack, posAt, floodSector, inFlood, TRACK_W } from "./track.js";
import { drawWorld } from "./render.js";
import { drawHud, drawMenu, drawPodium, menuHit } from "./hud.js";
import { initAudio, engineSound, sfx } from "./audio.js";

const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 480;
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = W * s + "px"; cv.style.height = H * s + "px";
}
addEventListener("resize", fit); fit();

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const G = {
  screen: "menu", cup: 0, harbour: 0, kart: 0, tide: 0, raceInCup: 0,
  points: Array(8).fill(0), track: null, racers: [], boxes: [], slicks: [],
  particles: [], time: 0, countT: 0, banner: "", bannerT: 0, camS: 0, camLat: 0,
  shake: 0, finishedOrder: [], shot: null, alleyFound: false, msg: "",
};
const keys = {};
let pointer = { x: 640, y: 240, down: false };

function banner(text, dur = 3.2) { G.banner = text; G.bannerT = dur; }

export function setupRace() {
  seed = 1000 + G.harbour * 131 + G.tide * 17 + G.raceInCup * 7;
  G.track = buildTrack(HARBOURS[G.harbour]);
  G.time = 0; G.finishedOrder = []; G.slicks = []; G.particles = []; G.alleyFound = false;
  const order = KARTS.map((_, i) => i);
  // grid: chosen kart starts 4th, rivals fill the rest of the 2x4 grid
  const gridOrder = order.filter(i => i !== G.kart);
  gridOrder.splice(3, 0, G.kart);
  G.racers = gridOrder.map((ki, slot) => ({
    ki, isPlayer: ki === G.kart, slot,
    s: -22 - Math.floor(slot / 2) * 15, lat: slot % 2 === 0 ? -6.5 : 6.5,
    speed: 0, latV: 0, steer: 0, drift: 0, drifting: false, boostT: 0,
    spinT: 0, shieldT: 0, item: null, itemT: 0, finished: false, finishTime: 0,
    sailing: false, wasSailing: false, lane: (rnd() - 0.5) * 14, laneT: rnd() * 4,
    skill: 0.94 + rnd() * 0.1, wob: rnd() * 9, alleyMsg: false,
  }));
  G.boxes = [];
  for (let r = 0; r < 9; r++) for (const lat of [-8, 0, 8])
    G.boxes.push({ s: (r + 0.55) / 9 * G.track.len, lat, active: true, respawn: 0, spin: rnd() * 6 });
  const f = floodSector(HARBOURS[G.harbour], TIDES[G.tide], 1);
  banner(`LAP 1 — TIDE FLOODS ${f.name.toUpperCase()}`, 4);
}

export const player = () => G.racers.find(r => r.isPlayer);
export const lapOf = r => Math.max(1, Math.min(CUPS[G.cup].laps, Math.floor(r.s / G.track.len) + 1));
export function standings() {
  return [...G.racers].sort((a, b) =>
    (b.finished - a.finished) || (a.finished ? a.finishTime - b.finishTime : b.s - a.s));
}
export const positionOf = r => standings().indexOf(r) + 1;
export const floodNow = () => floodSector(HARBOURS[G.harbour], TIDES[G.tide], lapOf(player()));

function giveItem(r) {
  const pos = positionOf(r), roll = rnd();
  let id;
  if (pos >= 6) id = roll < 0.55 ? "bell" : roll < 0.8 ? "gull" : "shield";
  else if (pos <= 2) id = roll < 0.4 ? "tar" : roll < 0.7 ? "shield" : "anchor";
  else id = ITEMS[Math.floor(rnd() * ITEMS.length)].id;
  r.item = ITEMS.find(i => i.id === id);
  if (r.isPlayer) { sfx.pickup(); G.msg = `${r.item.name} ready — SPACE or click to use`; }
}
function useItem(r) {
  if (!r.item || r.spinT > 0) return;
  const id = r.item.id; r.item = null;
  if (id === "bell") { r.boostT = Math.max(r.boostT, 2.4); if (r.isPlayer) { sfx.bell(); sfx.boost(); } }
  if (id === "shield") r.shieldT = 7;
  if (id === "tar" || id === "anchor")
    G.slicks.push({ s: r.s - 9, lat: r.lat, big: id === "anchor", life: 25, owner: r.ki });
  if (id === "gull") for (const o of G.racers)
    if (o !== r && o.s > r.s && o.s - r.s < 130 && o.shieldT <= 0) { o.latV += (o.lat >= r.lat ? 1 : -1) * 16; o.speed *= 0.82; }
  if (r.isPlayer) G.msg = "";
}

function stepRacer(r, dt) {
  const track = G.track, kart = KARTS[r.ki], laps = CUPS[G.cup].laps;
  const p = posAt(track, r.s, r.lat);
  const flood = floodSector(HARBOURS[G.harbour], TIDES[G.tide], lapOf(r));
  r.sailing = inFlood(p.frac, flood) && Math.abs(r.lat) < TRACK_W + 4;
  if (r.sailing && !r.wasSailing && r.isPlayer) { sfx.splash(); banner("YOU ARE A BOAT NOW — TACK WITH THE CURRENT!", 2.6); }
  if (!r.sailing && r.wasSailing && r.isPlayer) banner("DRY ASPHALT — WHEELS DOWN, DRIFT READY", 2.2);
  r.wasSailing = r.sailing;

  let steer = 0, throttle = 0, brake = 0, wantDrift = false;
  if (r.isPlayer && G.screen === "race") {
    throttle = (keys.ArrowUp || keys.KeyW) ? 1 : 0.25;
    brake = (keys.ArrowDown || keys.KeyS) ? 1 : 0;
    steer = ((keys.ArrowRight || keys.KeyD) ? 1 : 0) - ((keys.ArrowLeft || keys.KeyA) ? 1 : 0);
    if (pointer.down && pointer.y > 90) steer = Math.max(-1, Math.min(1, (pointer.x - W / 2) / 260));
    wantDrift = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyX);
  } else if (!r.isPlayer || G.screen !== "race") {
    // AI (also drives the player kart in demo/shot poses)
    r.laneT -= dt;
    if (r.laneT <= 0) { r.laneT = 2.5 + rnd() * 3.5; r.lane = (rnd() - 0.5) * (r.sailing ? 18 : 15); }
    let target = r.lane;
    for (const sl of G.slicks) {
      const ds = sl.s - r.s;
      if (ds > 0 && ds < 45 && Math.abs(sl.lat - r.lat) < 6) target = sl.lat + (r.lat >= sl.lat ? 10 : -10);
    }
    steer = Math.max(-1, Math.min(1, (target - r.lat) * 0.16));
    throttle = 1;
    wantDrift = Math.abs(steer) > 0.75 && p.curve > 0.012 && !r.sailing;
    if (r.item) { r.itemT += dt; if (r.itemT > 1.5 + r.wob % 3) { useItem(r); r.itemT = 0; } }
  }
  r.steer += (steer - r.steer) * Math.min(1, dt * 8);

  const alleyFrac = HARBOURS[G.harbour].alley;
  const inAlley = Math.abs(p.frac - alleyFrac) < 0.035 && r.lat > TRACK_W - 1;
  const offTrack = Math.abs(r.lat) > TRACK_W && !inAlley;
  let top = 74 * kart.speed;
  if (!r.isPlayer) top *= CUPS[G.cup].ai * r.skill;
  if (r.sailing) top *= 0.86;
  if (offTrack) top *= 0.45;
  if (inAlley) top *= 1.18;
  if (r.boostT > 0) top *= 1.38;
  // slow for sharp corners ahead unless drifting / tacking through them
  const ahead = posAt(track, r.s + 55, 0);
  if (!r.isPlayer) top *= 1 - Math.min(0.34, ahead.curve * 5.5);
  if (r.spinT > 0) { r.spinT -= dt; top = 8; }
  const accel = r.sailing ? 26 : 34;
  r.speed += Math.sign(top * throttle - r.speed) * Math.min(Math.abs(top * throttle - r.speed), accel * dt);
  if (brake) r.speed = Math.max(0, r.speed - 55 * dt);
  r.boostT = Math.max(0, r.boostT - dt);
  r.shieldT = Math.max(0, r.shieldT - dt);

  // lateral motion: grip on asphalt, current + tacking on water
  const latPower = (r.sailing ? 30 : 42) * kart.grip;
  r.latV += r.steer * latPower * dt * (0.35 + Math.min(1, r.speed / 60));
  if (r.sailing) {
    r.latV += TIDES[G.tide].current * 7 * dt; // the current shoves the hull sideways
    if (Math.sign(r.steer) === TIDES[G.tide].current && Math.abs(r.steer) > 0.4)
      r.speed = Math.min(top * 1.12, r.speed + 9 * dt); // tacking with the current = free speed
  }
  r.latV *= Math.exp(-dt * (r.sailing ? 1.1 : 2.4));
  r.lat += r.latV * dt;
  const latCap = inAlley || Math.abs(p.frac - alleyFrac) < 0.05 ? TRACK_W + 13 : TRACK_W + 7;
  if (Math.abs(r.lat) > latCap) { r.lat = Math.sign(r.lat) * latCap; r.latV *= -0.25; if (r.isPlayer && r.speed > 30) { G.shake = 0.25; sfx.bump(); } }
  if (inAlley && r.isPlayer && !r.alleyMsg) { r.alleyMsg = true; G.alleyFound = true; banner("DOCK ALLEY SHORTCUT — FULL BOOST LANE!", 2.6); sfx.boost(); }

  // drift (asphalt) / tack charge (water): hold drift while steering, release for boost
  r.drifting = wantDrift && Math.abs(r.steer) > 0.35 && r.speed > 32 && r.spinT <= 0;
  if (r.drifting) {
    r.drift = Math.min(1.6, r.drift + dt);
    if (r.isPlayer && rnd() < 0.7) spawnParticle(r, r.sailing ? "#bfefff" : "#ffb347");
  } else if (r.drift > 0.45) {
    r.boostT = Math.max(r.boostT, 0.7 + r.drift * 0.9);
    if (r.isPlayer) { sfx.boost(); G.msg = r.sailing ? "TACK BOOST!" : "DRIFT BOOST!"; }
    r.drift = 0;
  } else r.drift = Math.max(0, r.drift - dt * 2);

  const prevLap = lapOf(r);
  r.s += r.speed * dt;
  if (r.isPlayer && lapOf(r) > prevLap && !r.finished) {
    const f = floodNow();
    sfx.bell();
    banner(lapOf(r) === laps ? `FINAL LAP — TIDE FLOODS ${f.name.toUpperCase()}!` : `LAP ${lapOf(r)} — TIDE MOVES TO ${f.name.toUpperCase()}`, 3.6);
  }
  if (!r.finished && r.s >= laps * track.len) {
    r.finished = true; r.finishTime = G.time; G.finishedOrder.push(r);
    if (r.isPlayer) { sfx.fanfare(); banner(`FINISH — P${positionOf(r)}!`, 4); }
  }
  // item boxes
  for (const b of G.boxes) {
    if (!b.active) continue;
    let ds = b.s - (r.s % track.len); if (ds < -track.len / 2) ds += track.len; if (ds > track.len / 2) ds -= track.len;
    if (Math.abs(ds) < 5 && Math.abs(b.lat - r.lat) < 4 && !r.item) {
      b.active = false; b.respawn = 7; giveItem(r);
      if (r.isPlayer) for (let i = 0; i < 10; i++) spawnParticle(r, "#ffd23e");
    }
  }
  // slicks
  for (const sl of G.slicks) {
    if (sl.owner === r.ki && Math.abs(sl.s - r.s) < 20) continue;
    if (Math.abs(sl.s - r.s) < (sl.big ? 7 : 5) && Math.abs(sl.lat - r.lat) < (sl.big ? 6 : 4.5) && r.spinT <= 0) {
      if (r.shieldT > 0) { r.shieldT = 0; sl.life = 0; if (r.isPlayer) G.msg = "TIDE SHIELD SAVED YOU!"; }
      else { r.spinT = 1.4; r.speed *= 0.35; if (r.isPlayer) { sfx.spin(); G.shake = 0.4; G.msg = "TAR SLICK — SPINNING!"; } }
    }
  }
  if (r.boostT > 0 && rnd() < 0.85) spawnParticle(r, r.sailing ? "#9fe8ff" : "#ff7a2e");
  if (r.sailing && r.speed > 20 && rnd() < 0.6) spawnParticle(r, "#dff6ff");
}
function spawnParticle(r, color) {
  const p = posAt(G.track, r.s - 3, r.lat + (rnd() - 0.5) * 3);
  G.particles.push({ x: p.x, y: p.y, vx: -p.tx * 8 + (rnd() - 0.5) * 6, vy: -p.ty * 8 + (rnd() - 0.5) * 6, life: 0.55, color, size: 2 + rnd() * 3.4 });
}

function step(dt) {
  if (G.screen === "count") {
    G.countT -= dt;
    const n = Math.ceil(G.countT);
    if (n !== G.lastCount && n >= 0) { G.lastCount = n; sfx.count(n === 0); }
    if (G.countT <= 0) { G.screen = "race"; banner("GO! — FIRST TO THE FINISH, MIND THE TIDE", 2.4); }
    return;
  }
  if (G.screen !== "race" && G.screen !== "podium") return;
  G.time += dt;
  for (const r of G.racers) stepRacer(r, dt);
  // gentle kart-to-kart contact
  for (let i = 0; i < G.racers.length; i++) for (let j = i + 1; j < G.racers.length; j++) {
    const a = G.racers[i], b = G.racers[j], ds = a.s - b.s, dl = a.lat - b.lat;
    if (Math.abs(ds) < 6 && Math.abs(dl) < 4.4) {
      const push = (4.4 - Math.abs(dl)) * 0.5 * Math.sign(dl || 1);
      a.lat += push; b.lat -= push;
      const slow = Math.min(a.speed, b.speed);
      if (a.s < b.s) a.speed = Math.min(a.speed, slow + 4); else b.speed = Math.min(b.speed, slow + 4);
    }
  }
  for (const b of G.boxes) if (!b.active) { b.respawn -= dt; if (b.respawn <= 0) b.active = true; }
  G.slicks = G.slicks.filter(s => (s.life -= dt) > 0);
  G.particles = G.particles.filter(p => (p.life -= dt) > 0);
  for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; }
  const pl = player();
  G.camS += (pl.s + 26 - G.camS) * Math.min(1, dt * 5);
  G.camLat += (pl.lat * 0.55 - G.camLat) * Math.min(1, dt * 4);
  G.bannerT = Math.max(0, G.bannerT - dt);
  G.shake = Math.max(0, G.shake - dt);
  engineSound(Math.min(1, pl.speed / 95), pl.sailing);
  if (G.screen === "race" && pl.finished && G.time - pl.finishTime > 2.2) finishRace();
}
function finishRace() {
  const order = standings();
  order.forEach((r, i) => G.points[r.ki] += POINTS[i]);
  G.screen = "podium";
}
export function nextRace() {
  G.raceInCup++;
  if (G.raceInCup >= CUPS[G.cup].races) { G.raceInCup = 0; G.points = Array(8).fill(0); G.screen = "menu"; return; }
  G.harbour = (G.harbour + 1) % HARBOURS.length;
  G.tide = (G.tide + 1) % TIDES.length;
  setupRace(); G.screen = "count"; G.countT = 3.2; G.lastCount = 4;
}
function startCup() {
  G.points = Array(8).fill(0); G.raceInCup = 0;
  setupRace(); G.screen = "count"; G.countT = 3.2; G.lastCount = 4;
  G.camS = player().s + 26; G.camLat = 0;
}

// ---------- deterministic screenshot poses (?shot=cover|grid|items|finish) ----------
function pose(name) {
  G.shot = name; G.cup = 2; G.harbour = 0; G.kart = 0; G.tide = 0; G.raceInCup = 1;
  G.points = [25, 22, 19, 16, 12, 9, 6, 3];
  setupRace(); G.screen = "race";
  const L = G.track.len, pl = player();
  const place = (r, s, lat, speed) => { r.s = s; r.lat = lat; r.speed = speed; };
  if (name === "grid") {
    G.time = 0; G.screen = "count"; G.countT = 2.4;
    G.camS = -24; G.camLat = 0; G.zoom = 0.68;
    banner("GULLWING HARBOUR — 8 KARTS ON THE GRID", 9);
  } else if (name === "cover") {
    // Lap 2, player P3 in a bunched pack sailing into the flooded corner,
    // item boxes ahead, drift/tack boost lit.
    const flood = floodSector(HARBOURS[0], TIDES[0], 2);
    const base = L + flood.from * L + 150;
    G.time = 74.6;
    const others = G.racers.filter(r => !r.isPlayer);
    place(others[0], base + 58, -7, 66); place(others[1], base + 34, 6, 64);
    place(pl, base, -2, 71); pl.boostT = 1.6; pl.drift = 1.1; pl.item = ITEMS[0];
    place(others[2], base - 16, 8, 68); place(others[3], base - 30, -9, 65);
    place(others[4], base - 52, 3, 63); place(others[5], base - 108, -1, 62);
    place(others[6], base - 84, -4, 60);
    G.camS = pl.s + 30; G.camLat = 0;
    banner(`LAP 2 — TIDE FLOODS ${flood.name.toUpperCase()} — KARTS BECOME BOATS!`, 9);
    G.msg = "TACK BOOST! Harbour Bell Boost ready";
    for (let i = 0; i < 46; i++) { const r = G.racers[i % 8]; spawnParticle(r, i % 3 ? "#dff6ff" : "#ff7a2e"); }
  } else if (name === "items") {
    const alleyS = HARBOURS[0].alley * L;
    G.time = 41.2;
    const others = G.racers.filter(r => !r.isPlayer);
    place(pl, alleyS - 40, 19, 76); pl.drifting = true; pl.drift = 1.3; pl.steer = 0.8; pl.boostT = 0.9; pl.item = ITEMS[2];
    place(others[0], alleyS + 18, -5, 66); place(others[1], alleyS - 72, -8, 64);
    place(others[2], alleyS - 96, 6, 62); place(others[3], alleyS + 58, 7, 63);
    place(others[4], alleyS - 160, -3, 60); place(others[5], alleyS + 130, -8, 61);
    place(others[6], alleyS - 205, 9, 59);
    G.slicks.push({ s: alleyS - 18, lat: -4, big: false, life: 20, owner: 5 });
    G.camS = pl.s + 34; G.camLat = 4;
    banner("ITEM BOXES AHEAD — DOCK ALLEY SHORTCUT ON THE RIGHT", 9);
    G.msg = "DRIFT BOOST CHARGED — Tide Shield ready";
    for (let i = 0; i < 34; i++) spawnParticle(pl, i % 2 ? "#ffb347" : "#ff7a2e");
  } else if (name === "finish") {
    G.time = 118.4;
    const others = G.racers.filter(r => !r.isPlayer);
    place(pl, 3 * L + 16, -2, 78); pl.finished = true; pl.finishTime = 118.4; pl.boostT = 1.2;
    place(others[0], 3 * L - 26, 6, 70); place(others[1], 3 * L - 52, -8, 68);
    place(others[2], 3 * L - 84, 3, 66); place(others[3], 3 * L - 122, -5, 64);
    place(others[4], 3 * L - 164, 8, 62); place(others[5], 3 * L - 210, -9, 60);
    place(others[6], 3 * L - 258, 1, 58);
    G.finishedOrder = [pl]; G.screen = "podium"; standings().forEach((r,i)=>G.points[r.ki]+=POINTS[i]);
    G.camS = pl.s - 6; G.camLat = 0;
    banner("FINISH — P1! YOU CROSSED FIRST", 9);
    for (let i = 0; i < 70; i++) spawnParticle(pl, ["#ffd23e", "#e63b2e", "#37c8e8", "#7be495"][i % 4]);
  }
  for (const r of G.racers) {
    const p = posAt(G.track, r.s, r.lat);
    r.sailing = inFlood(p.frac, floodSector(HARBOURS[G.harbour], TIDES[G.tide], lapOf(r)));
  }
}

// ---------- input ----------
addEventListener("keydown", e => {
  keys[e.code] = true; initAudio();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.code === "Space" && G.screen === "race") useItem(player());
  if (e.code === "Enter") {
    if (G.screen === "menu") startCup();
    else if (G.screen === "podium") nextRace();
  }
  if (G.screen === "menu") {
    if (e.code === "ArrowLeft") G.cup = (G.cup + CUPS.length - 1) % CUPS.length;
    if (e.code === "ArrowRight") G.cup = (G.cup + 1) % CUPS.length;
    if (e.code === "ArrowUp") G.harbour = (G.harbour + HARBOURS.length - 1) % HARBOURS.length;
    if (e.code === "ArrowDown") G.harbour = (G.harbour + 1) % HARBOURS.length;
    if (e.code === "KeyA") G.kart = (G.kart + KARTS.length - 1) % KARTS.length;
    if (e.code === "KeyD") G.kart = (G.kart + 1) % KARTS.length;
    if (e.code === "KeyQ") G.tide = (G.tide + TIDES.length - 1) % TIDES.length;
    if (e.code === "KeyE") G.tide = (G.tide + 1) % TIDES.length;
  }
  if (e.code === "KeyR" && (G.screen === "race" || G.screen === "podium")) startCup();
  if (e.code === "Escape") G.screen = "menu";
});
addEventListener("keyup", e => keys[e.code] = false);
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
cv.addEventListener("pointerdown", e => {
  initAudio(); pointer = { ...toGame(e), down: true };
  if (G.screen === "menu") { const hit = menuHit(G, pointer.x, pointer.y); if (hit === "start") startCup(); }
  else if (G.screen === "race") useItem(player());
  else if (G.screen === "podium") nextRace();
});
cv.addEventListener("pointermove", e => { const p = toGame(e); pointer.x = p.x; pointer.y = p.y; });
addEventListener("pointerup", () => pointer.down = false);

const q = new URLSearchParams(location.search);
if (q.get("shot")) pose(q.get("shot")); else { setupRace(); G.screen = "menu"; }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!G.shot) step(dt);
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - 0.5) * 8 * G.shake, (Math.random() - 0.5) * 8 * G.shake);
  if (G.screen === "menu") drawMenu(ctx, G);
  else {
    drawWorld(ctx, G);
    drawHud(ctx, G, { player, lapOf, standings, positionOf, floodNow });
    if (G.screen === "podium") drawPodium(ctx, G, standings);
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
