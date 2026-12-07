// Rubik's Cube solver, workB entry, round 1.
//
// Strategy: Kociemba two-phase (the kit's twophase.mjs, cubejs-derived) run on
// three whole-cube orientations (the phase-1 subgroup aligned with the UD, RL
// and FB axis pairs in turn). Each orientation first takes a first solution of
// at most 22 moves, then an improving search that only accepts strictly
// shorter totals; the best solution across orientations wins. All budgets are
// node counts, never the clock, so two runs on the same set answer byte for
// byte the same.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { AXES, deriveMoveMap } from './axes.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODES_PER_AXIS = 10000000;

initTables();
const ids = readdirSync(I).sort();
const facelets = ids.map((id) => readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
const prepared = AXES.map(({ axis }) => ({ axis, moveMap: deriveMoveMap(axis, facelets[0]) }));

for (let k = 0; k < ids.length; k++) {
  let best = null;
  for (const { axis, moveMap } of prepared) {
    const cube = Cube.fromFacelets(axis.apply(facelets[k]));
    if (cube === null) throw new Error(`${ids[k]}/cube.txt names no cube`);
    if (best === null) {
      const r = solve(cube, { maxLength: 22, first: true });
      if (r.moves === null) throw new Error(`${ids[k]}: no solution`);
      best = r.moves.map((m) => moveMap[m]);
    }
    const a = solve(cube, { maxLength: best.length - 1, nodes: NODES_PER_AXIS, first: false });
    if (a.moves !== null) best = a.moves.map((m) => moveMap[m]);
  }
  mkdirSync(join(O, ids[k]), { recursive: true });
  writeFileSync(join(O, ids[k], 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
