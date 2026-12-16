# Mirror Isles — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Kh43t/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Kh43t/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

An entry for the [make.fun competition "Make the best spot the difference game"](https://make.fun/c/best-spot-the-difference-game-20261216-0400).

Two pictures, eight secrets. **Mirror Isles** is a spot-the-difference voyage
across five hand-painted scenes — every pixel drawn live in code with the
Canvas 2D API. No image files, no fonts, no libraries, no network: open
`game/index.html` and play.

## How to play

Each level shows two near-identical pictures side by side (panels **A** and
**B**). Eight differences are hiding between them — a sail that changed
colour, an owl that flew away, a camel that wandered into the oasis market.

- **Click either panel** where the pictures differ. A correct spot rings the
  difference in gold on *both* panels and scores points; longer streaks build
  a combo multiplier.
- **Wrong clicks** cost 25 points and reset your combo, so look before you tap.
- The counter at the top tracks how many differences are left, with progress
  dots for each one found.
- Finish a level to earn 1–3 stars based on mistakes and hints used, plus a
  speed bonus for fast eyes. Stars, best scores and unlocked levels are saved
  in `localStorage`.

## The five isles

1. **Harbor at Dusk** — a sunset port with a lighthouse, festival lanterns
   and a sailboat whose sail is not quite the same colour twice.
2. **The Firefly Hollow** — a magic forest cottage, glowing mushrooms, an
   owl, and a butterfly that only visits one picture.
3. **Neon Alley Rain** — a rain-slick alley of neon signs, puddle
   reflections, a vending machine and a very suspicious cat.
4. **Oasis Market** — desert tents, bunting, amphora jars, a patterned
   carpet and one uninvited camel.
5. **Aurora Village** — snow cabins under dancing aurora ribbons, a snowman,
   gift boxes and a deer in the clearing.

Every scene is procedural: layered gradients, seeded stars and particles
(identical in both panels, so only the real differences differ), glow,
reflections, grain and vignette — painted fresh each time the level loads.

## Controls

| Action | Mouse / touch | Keyboard |
| --- | --- | --- |
| Mark a difference | Click / tap either panel | Arrow keys or WASD move the reticle, Enter / Space marks |
| Hint (3 per level) | Hint button | `H` |
| Magnifier lens | Magnifier button, then hover | `Z` or `L` toggles |
| Pause | Pause button | `P` or `Esc` |
| Restart level | Restart button | `R` |
| Mute / unmute | Sound button | `M` |
| Choose level (title) | Click a level card | `1`–`5` |

## Features

- 5 richly detailed procedural scenes × 8 differences each
- Pulsing gold markers with check badges on both panels
- Combo scoring, wrong-click penalty, timer, speed bonus
- 3 hints per level (glowing ring on both panels), magnifier lens
- Full keyboard play with an on-screen reticle
- Synthesised WebAudio sound effects (no audio files)
- Star ratings, best scores and level unlocks saved locally
- Responsive 16:9 stage that scales crisply to any viewport (HiDPI aware)

## Tech

Static HTML/CSS/JS in `game/`. The entry point `main.ts` copies `game/` and
`screenshots/` into the output directory and writes `dossier.json` via the
vendored make.fun kit (`vendor/makefun-game.ts`).

Screenshot states can be reproduced with query parameters, e.g.
`game/index.html?shot=play&level=1&found=3` or `?shot=complete&level=1`.
