// TIDEWHEEL GP — all content tables. The combinatorial scope in the title is
// exactly these tables multiplied: 6 cups x 8 harbours x 8 karts x 6 tide states.
export const CUPS = [
  { name: "Breakwater Cup", races: 4, laps: 3, ai: 0.92 },
  { name: "Gullwing Cup", races: 4, laps: 3, ai: 0.96 },
  { name: "Lantern Cup", races: 4, laps: 3, ai: 1.0 },
  { name: "Stormglass Cup", races: 4, laps: 3, ai: 1.04 },
  { name: "Moonpool Cup", races: 4, laps: 3, ai: 1.08 },
  { name: "Admiral's Tide Cup", races: 4, laps: 3, ai: 1.12 },
];
// Each harbour is a parametric layout: radius waves around a harbour basin,
// its own palette, named corners (the tide floods one named corner per lap)
// and a dock-alley shortcut sector.
export const HARBOURS = [
  { name: "Gullwing Harbour", a: 520, b: 340, w1: 0.16, w2: 0.07, ph: 0.4, sea: "#0d5e73", sand: "#e8cf9a", dock: "#8a5a33", corners: ["Gullwing Corner", "Crabpot Bend", "Lantern Straight", "Netloft Hairpin", "Buoy Channel", "Ferry Slip"], alley: 0.62 },
  { name: "Saltmarsh Docks", a: 560, b: 300, w1: 0.22, w2: 0.05, ph: 1.7, sea: "#14665e", sand: "#dcc98f", dock: "#75502e", corners: ["Reedbed Sweep", "Eel Trap Corner", "Saltpan Straight", "Mudflat Hairpin", "Heron Channel", "Oyster Slip"], alley: 0.3 },
  { name: "Emberport Basin", a: 480, b: 370, w1: 0.12, w2: 0.11, ph: 2.9, sea: "#274b73", sand: "#e3c493", dock: "#6e4a2f", corners: ["Kiln Corner", "Ashfall Bend", "Ember Straight", "Forge Hairpin", "Coal Channel", "Barge Slip"], alley: 0.78 },
  { name: "Moonpool Marina", a: 540, b: 330, w1: 0.19, w2: 0.09, ph: 4.1, sea: "#123f6e", sand: "#e9d7a8", dock: "#7d5636", corners: ["Moonpool Corner", "Tideclock Bend", "Starfish Straight", "Pearl Hairpin", "Lagoon Channel", "Yacht Slip"], alley: 0.45 },
  { name: "Foghorn Reach", a: 580, b: 290, w1: 0.14, w2: 0.13, ph: 5.3, sea: "#2c5f6b", sand: "#d9c48d", dock: "#83603a", corners: ["Foghorn Corner", "Gull Rock Bend", "Mistral Straight", "Wreck Hairpin", "Deep Channel", "Lifeboat Slip"], alley: 0.15 },
  { name: "Coral Steps Port", a: 500, b: 360, w1: 0.25, w2: 0.04, ph: 0.9, sea: "#0e7a7d", sand: "#f0dcae", dock: "#8a5a33", corners: ["Coral Corner", "Anemone Bend", "Shell Straight", "Lagoon Hairpin", "Reef Channel", "Dinghy Slip"], alley: 0.55 },
  { name: "Ironquay Terminal", a: 550, b: 320, w1: 0.1, w2: 0.16, ph: 3.6, sea: "#1d4e63", sand: "#cfc09a", dock: "#5f4630", corners: ["Crane Corner", "Rivet Bend", "Container Straight", "Drydock Hairpin", "Ore Channel", "Tug Slip"], alley: 0.7 },
  { name: "Aurora Fjord Quay", a: 530, b: 350, w1: 0.18, w2: 0.08, ph: 6.0, sea: "#17456b", sand: "#e6d3a3", dock: "#75502e", corners: ["Aurora Corner", "Icefall Bend", "Fjord Straight", "Glacier Hairpin", "Narwhal Channel", "Kayak Slip"], alley: 0.38 },
];
// 8 karts / racers. Choosing one makes the other seven your rivals.
export const KARTS = [
  { driver: "You", kart: "Tidewheel No.7", color: "#e63b2e", dark: "#8f1d14", speed: 1.0, grip: 1.0, trait: "all-rounder" },
  { driver: "Mara Voss", kart: "Brine Runner", color: "#2470d8", dark: "#123f7d", speed: 1.02, grip: 0.94, trait: "brave on flooded corners" },
  { driver: "Old Fenwick", kart: "Crabpot Classic", color: "#f2a007", dark: "#9a6400", speed: 0.97, grip: 1.08, trait: "never wastes a drift" },
  { driver: "Pia Solano", kart: "Lantern Dart", color: "#e5449b", dark: "#8c2060", speed: 1.04, grip: 0.9, trait: "fastest off the grid" },
  { driver: "Captain Ilya", kart: "Stormglass", color: "#12a594", dark: "#07685c", speed: 1.0, grip: 1.02, trait: "sails the current perfectly" },
  { driver: "Bram Tiller", kart: "Tar Barrel", color: "#7b4fd0", dark: "#472a7d", speed: 0.99, grip: 0.98, trait: "loves a slick ambush" },
  { driver: "Suki Amari", kart: "Paper Sail", color: "#f4f1e6", dark: "#9b9583", speed: 1.01, grip: 1.05, trait: "tacks like a dancer" },
  { driver: "Nix Calder", kart: "Foghorn Fury", color: "#2e3138", dark: "#101216", speed: 1.03, grip: 0.92, trait: "shortcut hunter" },
];
// 6 tide states: which corner floods first, how far the water spreads, and
// which way the current pushes a boat-kart while it sails.
export const TIDES = [
  { name: "First Flood", first: 0, span: 0.13, current: 1 },
  { name: "Cross Current", first: 2, span: 0.15, current: -1 },
  { name: "High Water", first: 4, span: 0.17, current: 1 },
  { name: "Ebb Rush", first: 1, span: 0.12, current: -1 },
  { name: "Double Surge", first: 3, span: 0.19, current: 1 },
  { name: "Moon Tide", first: 5, span: 0.16, current: -1 },
];
export const ITEMS = [
  { id: "bell", name: "Harbour Bell Boost", icon: "BELL", color: "#ffd23e" },
  { id: "tar", name: "Tar Barrel Slick", icon: "TAR", color: "#3a3f4a" },
  { id: "shield", name: "Tide Shield", icon: "SHLD", color: "#37c8e8" },
  { id: "gull", name: "Gull Gust", icon: "GULL", color: "#ffffff" },
  { id: "anchor", name: "Anchor Drop", icon: "ANCH", color: "#b08968" },
];
export const POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
export const SCOPE = CUPS.length * HARBOURS.length * KARTS.length * TIDES.length; // 2304
