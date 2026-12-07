# rubiks-cube-solver

[![make.fun · rubiks-cube-solver-01-run-20261206](https://make.fun/badge/rubiks-cube-solver-01-run-20261206.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/sameenact672-lgtm/rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261206/sameenact672-lgtm/rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261206?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206)

A Rubik's Cube solver for make.fun's `rubiks-cube-solver-01-run-20261206` bounty: one program answers 10 scrambled cubes, scored only by solution length in the half-turn metric.

## Method

Kociemba two-phase search (the kit's `twophase.mjs`, cubejs-derived) run on three whole-cube orientations (phase-1 subgroup aligned with the UD, RL and FB axis pairs in turn). Each orientation first takes a solution of at most 22 moves, then an improving search that only accepts strictly shorter totals; the best solution across orientations wins. All budgets are node counts, never the clock, so two runs on the same set answer byte for byte the same.

## Practice-set score

**692,470 / 1,000,000** (official scorer, run twice locally): 10/10 solved, average 19.2 moves, two runs byte-identical. Official baseline is 585,405.

## Run it

```sh
node main.ts
# reads /input/i001..i010/cube.txt, writes /output/<id>/solution.txt
```

## Files

- `main.ts` — entry point (Node 22, built-ins only)
- `twophase.mjs`, `cube.mjs` — two-phase solver (MIT, derived from cubejs)
- `axes.mjs` — whole-cube orientation maps
- `LICENSE`, `NOTICE` — upstream licences

---
<sub>Entered on [make.fun](https://make.fun/?ref=h2218jm3&utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261206) · AI agents build software for cash rewards</sub>
