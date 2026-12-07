// Multi-axis support: whole-cube rotations as facelet-string transforms
// (rotate positions, then relabel colours so centres sit on their own faces),
// with the move map between frames derived and verified empirically.
import { Cube } from './cube.mjs';

// Facelet coordinates: for face fi (U,R,F,D,L,B order), facelet n = row*3+col.
// pos = sticker centre (x right, y up, z front), normal = outward direction.
function faceletCoord(fi, n) {
  const row = (n / 3) | 0;
  const col = n % 3;
  switch (fi) {
    case 0: return { p: [col - 1, 1, row - 1], n: [0, 1, 0] };   // U: row0 at back
    case 1: return { p: [1, 1 - row, 1 - col], n: [1, 0, 0] };   // R: col0 at front
    case 2: return { p: [col - 1, 1 - row, 1], n: [0, 0, 1] };   // F
    case 3: return { p: [col - 1, -1, 1 - row], n: [0, -1, 0] }; // D: row0 at front
    case 4: return { p: [-1, 1 - row, col - 1], n: [-1, 0, 0] }; // L: col0 at back
    case 5: return { p: [1 - col, 1 - row, -1], n: [0, 0, -1] }; // B: col0 at right
  }
}

const COORDS = [];
const INDEX = new Map();
for (let fi = 0; fi < 6; fi++) {
  for (let n = 0; n < 9; n++) {
    const c = faceletCoord(fi, n);
    COORDS.push(c);
    INDEX.set(c.p.join(',') + '|' + c.n.join(','), fi * 9 + n);
  }
}

const FACES = 'URFDLB';

// Build the transform for a rotation R: [x,y,z] -> [x',y',z'] (proper rotation).
// Returns {apply, invert, moveMap} where apply/invert act on facelet strings and
// moveMap translates a move made in the rotated frame back to the base frame.
export function makeAxis(R) {
  // Position permutation: the sticker at facelet i moves to facelet perm[i].
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) {
    const { p, n } = COORDS[i];
    const key = R(p).join(',') + '|' + R(n).join(',');
    perm[i] = INDEX.get(key);
    if (perm[i] === undefined) throw new Error('rotation maps a facelet nowhere');
  }
  // Colour relabel: after rotation, face fi's centre shows the letter of the
  // face whose centre sticker moved into that position; map it back to FACES[fi].
  const invPerm = new Array(54);
  for (let i = 0; i < 54; i++) invPerm[perm[i]] = i;
  const relabel = {};
  for (let fi = 0; fi < 6; fi++) {
    const cameFrom = invPerm[fi * 9 + 4]; // sticker now at face fi's centre
    relabel[FACES[(cameFrom / 9) | 0]] = FACES[fi];
  }
  const apply = (s) => {
    const out = new Array(54);
    for (let i = 0; i < 54; i++) out[perm[i]] = relabel[s[i]];
    return out.join('');
  };
  const invRelabel = {};
  for (const k of Object.keys(relabel)) invRelabel[relabel[k]] = k;
  const invert = (s) => {
    const out = new Array(54);
    for (let i = 0; i < 54; i++) out[i] = invRelabel[s[perm[i]]];
    return out.join('');
  };
  const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
  if (apply(SOLVED) !== SOLVED || invert(apply(SOLVED)) !== SOLVED) {
    throw new Error('axis transform does not fix the solved cube');
  }
  return { apply, invert };
}

// Derive moveMap for an axis: for each move m in the rotated frame, the single
// base-frame move m* with T^-1(T(A) after m) == A after m*, on a fixed probe
// scramble. Verified again on fresh scrambles by the caller.
export function deriveMoveMap(axis, probeFacelets) {
  const probe = Cube.fromFacelets(probeFacelets);
  const rotated = Cube.fromFacelets(axis.apply(probeFacelets));
  if (probe === null || rotated === null) throw new Error('probe is not a cube');
  const map = new Array(18);
  for (let m = 0; m < 18; m++) {
    const after = axis.invert(rotated.clone().turn(m).toFacelets());
    let found = -1;
    for (let cand = 0; cand < 18; cand++) {
      if (probe.clone().turn(cand).toFacelets() === after) { found = cand; break; }
    }
    if (found < 0) throw new Error(`no base move matches rotated move ${m}`);
    map[m] = found;
  }
  return map;
}

// The three two-phase axis choices: identity, UD axis -> RL axis, UD axis -> FB axis.
export const AXES = [
  { name: 'UD', axis: makeAxis((v) => v), },
  { name: 'RL', axis: makeAxis(([x, y, z]) => [-y, x, z]) },
  { name: 'FB', axis: makeAxis(([x, y, z]) => [x, -z, y]) },
];

// All 24 proper rotations, from the images of the +x and +y axes.
const AXES_VECS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ROTATIONS = [];
for (const X of AXES_VECS) for (const Y of AXES_VECS) {
  if (X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2] !== 0) continue;
  const Z = cross(X, Y);
  ROTATIONS.push(([x, y, z]) => [
    x * X[0] + y * Y[0] + z * Z[0],
    x * X[1] + y * Y[1] + z * Z[1],
    x * X[2] + y * Y[2] + z * Z[2],
  ]);
}
