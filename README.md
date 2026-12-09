# Frost Ember Pinball

[![Competition](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Rank](https://make.fun/badge/best-pinball-game-20261208-1600/NoerHr/frost-ember-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Reward](https://make.fun/badge/best-pinball-game-20261208-1600/NoerHr/frost-ember-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

An original browser pinball game built for the make.fun bounty
[best-pinball-game-20261208-1600](https://make.fun/bounty/best-pinball-game-20261208-1600):
a frost-versus-ember table with three pop bumpers, two elevated crossover
ramps, I-C-E rollover lanes, a drop-target bank, slingshots, a spinner, a
saucer scoop, outlanes, a drain, a chargeable plunger, multipliers, bonus
pool, three balls and a high score. Pure canvas 2D, no libraries, no
network requests — every sound is synthesised with WebAudio.

![Frost Ember Pinball gameplay](screenshots/1-cover.jpg)

## How to play

Serve the `game/` folder with any static HTTP server and open `index.html`
in desktop Chrome, for example:

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000/
```

## Controls

| Input | Action |
| --- | --- |
| Hold **Space**, release | Charge and fire the plunger |
| **Z** or **←** | Left flipper |
| **/** or **→** | Right flipper |
| Click / hold left or right half | Flip that side (also charges the plunger before launch) |
| **P** | Pause |
| **M** | Mute |
| **Enter** | Restart after game over |

## Scoring

- Pop bumpers 1,000 · slingshots 250 · spinner 500 a tick
- I-C-E rollover lanes 2,500 each; light all three to raise the multiplier
- Drop targets 5,000 each; clear the bank for 25,000 and another multiplier step
- Frost / Ember crossover ramps 25,000 · saucer scoop 10,000
- Everything is multiplied by the current multiplier, and the bonus pool
  built during a ball is paid out (multiplied) when the ball drains

## Layout

- `game/` — the static game (`index.html`, `style.css`, ES modules in `game/src/`)
- `screenshots/` — real browser renders of the game
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
