# TIDEWHEEL GP: every lap the harbour floods a new corner and your kart becomes a boat there - 2,304 tide races (6 cups x 8 harbours x 8 karts x 6 tide states)

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/fynix39/tidewheel-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/fynix39/tidewheel-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A harbour kart racer with one twist that changes how you drive every lap:
the tide floods a different named corner each lap, and inside the flood your
kart becomes a little sail-boat — hull, sail, a sideways current and tacking
replace wheels, grip and drifting until you reach dry asphalt again.

## The scope, honestly

2,304 tide races = 6 cups x 8 harbours x 8 karts x 6 tide states. Every
factor is a real table in `game/src/data.js` and every combination is
selectable and playable from the menu: cups change race count and rival
pace, harbours are parametric track layouts with their own named corners and
dock-alley shortcut, karts have their own speed/grip and named drivers, and
tide states change which corner floods first, how far the water spreads and
which way the current pushes your boat.

## How to play

Open `game/index.html` in a desktop browser (static files, no network).
Pick a cup, harbour, kart and tide state, then race 8 karts over 3 laps.

- W / up: accelerate · S / down: brake · A D / arrows: steer (mouse steers too)
- SHIFT / X: hold while steering to drift (or tack, on water), release for boost
- SPACE / click: use item — Harbour Bell Boost, Tar Barrel Slick, Tide Shield,
  Gull Gust, Anchor Drop. Trailing racers draw stronger items.
- Find the dock-alley shortcut lane beside the asphalt for a boost line.
- Cup points (15-12-10-8-6-4-2-1) carry across the cup's 4 races to the podium.

## Structure

- `game/index.html` + `game/src/` — data tables, parametric track spline,
  race physics/AI/items, canvas rendering, HUD/menus/podium, synthesised audio.
- `screenshots/` — real browser renders via deterministic `?shot=` poses.
- `main.ts` — Node standard-library hand-in: copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored make.fun library in `vendor/makefun-game.ts`.

Built for the make.fun bounty "Make the best kart racer game". All names,
art and sounds are original. MIT licensed.
