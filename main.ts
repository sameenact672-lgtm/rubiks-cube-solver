// Rubik's Cube solver, workB entry, final version.
//
// Strategy: Kociemba two-phase (the kit's twophase.mjs, cubejs-derived) run
// over all 24 whole-cube orientations, each in its normal and its inverse
// form (48 configurations). The first configuration takes a first solution of
// at most 22 moves; every configuration then runs an improving search that
// only accepts strictly shorter totals, under a shared per-cube node budget
// (7M nodes for each of the first three configurations, 2M for each later
// one, 38M per cube in total). The best solution found wins. All budgets are
// node counts, never the clock, so two runs on the same set answer byte for
// byte the same.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, deriveMoveMap, makeAxis } from './axes.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const SLICE_FIRST = 7000000;
const SLICE_REST = 2000000;
const CAP_PER_CUBE = 38000000;

function invertCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[cube.cp[i]] = i; inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[cube.ep[i]] = i; inv.eo[cube.ep[i]] = cube.eo[i]; }
  return inv;
}
const INV_POWER = [2, 1, 0];
const invertSeq = (moves) => moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + INV_POWER[m % 3]);

initTables();
const ids = readdirSync(I).sort();
const facelets = ids.map((id) => readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
if (facelets.length === 0) throw new Error('no instances in input dir');

const plain = ROTATIONS.map((r) => {
  const axis = makeAxis(r);
  return { axis, moveMap: deriveMoveMap(axis, facelets[0]), inverse: false };
});
const inverted = plain.map((c) => ({ ...c, inverse: true }));
const configs = [...plain.slice(0, 3), ...inverted.slice(0, 3), ...plain.slice(3), ...inverted.slice(3)];

for (let k = 0; k < ids.length; k++) {
  let best = null;
  let spent = 0;
  for (let ci = 0; ci < configs.length; ci++) {
    const cfg = configs[ci];
    if (best !== null && spent >= CAP_PER_CUBE) break;
    let cube = Cube.fromFacelets(cfg.axis.apply(facelets[k]));
    if (cube === null) throw new Error(`${ids[k]}/cube.txt names no cube`);
    if (cfg.inverse) cube = invertCube(cube);
    if (best === null) {
      const r = solve(cube, { maxLength: 22, first: true });
      spent += r.nodes;
      if (r.moves === null) throw new Error(`${ids[k]}: no solution`);
      const sol = cfg.inverse ? invertSeq(r.moves) : r.moves;
      best = sol.map((m) => cfg.moveMap[m]);
      continue;
    }
    const budget = Math.min(ci < 3 ? SLICE_FIRST : SLICE_REST, CAP_PER_CUBE - spent);
    if (budget <= 0) break;
    const a = solve(cube, { maxLength: best.length - 1, nodes: budget, first: false });
    spent += a.nodes;
    if (a.moves !== null) {
      const sol = cfg.inverse ? invertSeq(a.moves) : a.moves;
      best = sol.map((m) => cfg.moveMap[m]);
    }
  }
  mkdirSync(join(O, ids[k]), { recursive: true });
  writeFileSync(join(O, ids[k], 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
