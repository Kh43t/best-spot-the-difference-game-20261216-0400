# Lantern Atlas — Spot the Difference

[![make.fun bounty](https://img.shields.io/badge/make.fun-best--spot--the--difference--game-ffb84d)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

Six hand-painted places, eight quiet changes hidden in each. The two
panels sit side by side in wood-and-gold frames — click either one
where something changed, and a pulsing gold ring marks it on both.
Find all eight before the lanterns burn down.

![Kyoto Lantern Street, three differences found](screenshots/1-cover.jpg)

## The places

1. **Kyoto Lantern Street** — dusk canal, torii, paper lanterns, a cat
2. **Pirate Cove Sunset** — galleon at anchor, gold on the sand
3. **Alpine Village Snow** — chalets, a gondola, the aurora
4. **Desert Caravan Night** — camels crossing under a huge moon
5. **Coral Reef Lagoon** — a turtle, clownfish, sunken gold
6. **Parisian Café Morning** — dawn rooftops and café terraces

Every scene is painted procedurally on canvas at runtime — gradients,
glow, water reflections, layered silhouettes, drifting petals / snow /
fireflies / bubbles. No images, no libraries, no network.

## How to play

- **Click / tap** either panel where the pictures differ. Found
  differences get a gold ring and a check on both panels; the counter
  up top always shows how many are left.
- **Wrong clicks** cost 150 points and 5 seconds, and reset your combo.
- **Combos**: finds in quick succession earn +200, +400, … and the
  chime climbs a pentatonic ladder.
- **Hints** (3 per place, −200 points) ring one hiding difference.
- **Magnifier**: hold `Z` or toggle the button for a 2× brass lens.
- **Keyboard**: arrows / `WASD` aim the reticle, `Enter` marks,
  `Tab` switches panel, `H` hint, `R` restart, `P`/`Esc` pause,
  `M` mute, `1`–`6` jump to a place.
- Finish to earn 1–3 stars (accuracy + time left), unlock the next
  place, and bank a time bonus. Progress, stars and best scores are
  kept in `localStorage`.
- All sound is synthesised with WebAudio — chimes, buzzes, a fanfare
  and a soft ambient pad per place. No audio files.

Deep links work too: `?scene=4` opens the reef, `?scene=0&found=0,2,4`
stages a mid-game board.

## Code map

| File | Job |
| --- | --- |
| `game/index.html` | HUD, title screen, panels, overlays |
| `game/style.css` | Dark gallery wall, wood-gold frames, huge counter |
| `game/scenes.js` | The six places: difference data + one paint function each |
| `game/painter.js` | Shared canvas primitives (sky, glow, trees, lanterns, water, grain) |
| `game/audio.js` | WebAudio synth: chimes, buzz, fanfare, ambient pad |
| `game/engine.js` | State, timer, scoring, input, markers, particles, progress |
| `main.ts` | Copies `game/` + `screenshots/` to the output dir, writes `dossier.json` |

Run the entry build with:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/lantern-out node main.ts
```

Or just open `game/index.html` in a browser.

## License

MIT — see [LICENSE](LICENSE).
