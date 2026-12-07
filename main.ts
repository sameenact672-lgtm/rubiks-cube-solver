// Rubik's Cube solver, workB entry, last-round version.
//
// Strategy: Kociemba two-phase (the kit's twophase.mjs, cubejs-derived) with
// two search schemes per cube, keeping the best solution found:
//   scheme A: the three axis orientations (UD, RL, FB), a first solution of
//     at most 22 moves, then an improving search at 8M nodes per axis that
//     only accepts strictly shorter totals;
//   scheme B: all 24 whole-cube orientations in normal and inverse form
//     (48 configurations), trimmed slices (5M nodes for the first three
//     configurations, 1.5M for the rest, 25M fresh nodes per cube).
// All budgets are node counts, never the clock, so two runs on the same set
// answer byte for byte the same.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { AXES, ROTATIONS, makeAxis, deriveMoveMap } from './axes.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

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
const configsB = [...plain.slice(0, 3), ...inverted.slice(0, 3), ...plain.slice(3), ...inverted.slice(3)];
const configsA = AXES.map(({ axis }) => ({ axis, moveMap: deriveMoveMap(axis, facelets[0]), inverse: false }));
const toBase = (cfg, moves) => (cfg.inverse ? invertSeq(moves) : moves).map((m) => cfg.moveMap[m]);

for (let k = 0; k < ids.length; k++) {
  let best = null;
  for (const cfg of configsA) {
    const cube = Cube.fromFacelets(cfg.axis.apply(facelets[k]));
    if (cube === null) throw new Error(`${ids[k]}/cube.txt names no cube`);
    if (best === null) {
      const r = solve(cube, { maxLength: 22, first: true });
      if (r.moves === null) throw new Error(`${ids[k]}: no solution`);
      best = toBase(cfg, r.moves);
    }
    const a = solve(cube, { maxLength: best.length - 1, nodes: 8000000, first: false });
    if (a.moves !== null) best = toBase(cfg, a.moves);
  }
  let spentB = 0;
  for (let ci = 0; ci < configsB.length; ci++) {
    const cfg = configsB[ci];
    if (spentB >= 25000000) break;
    let cube = Cube.fromFacelets(cfg.axis.apply(facelets[k]));
    if (cfg.inverse) cube = invertCube(cube);
    const budget = Math.min(ci < 3 ? 5000000 : 1500000, 25000000 - spentB);
    if (budget <= 0) break;
    const a = solve(cube, { maxLength: best.length - 1, nodes: budget, first: false });
    spentB += a.nodes;
    if (a.moves !== null) best = toBase(cfg, a.moves);
  }
  mkdirSync(join(O, ids[k]), { recursive: true });
  writeFileSync(join(O, ids[k], 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
