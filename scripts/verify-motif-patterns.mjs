import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createCanvas, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;

const js = ts.transpileModule(fs.readFileSync('src/engine.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { example, createLayer, render, pattern, motifs, motifPositions, drawPatternMotif } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
);

for (const arrangement of ['직교', '엇갈림']) {
  const pos = motifPositions(800, 600, 80, arrangement).filter(p => p.x >= 0 && p.x <= 800);
  for (const p of pos) {
    assert.ok(pos.some(q => Math.abs(q.x - (800 - p.x)) < 0.001 && q.y === p.y));
    assert.ok(pos.some(q => q.x === p.x && q.y === 600 - p.y));
  }
}

for (const kind of motifs) {
  const c = createCanvas(200, 200);
  drawPatternMotif(c.getContext('2d'), kind, 100, 100, 100, '#F02134', '#0283B2');
  assert.ok(c.getContext('2d').getImageData(0, 0, 200, 200).data.some(x => x));
}

const s = example(3);
s.background = {
  ...s.background,
  pattern: '장식 패턴',
  motif: '하트',
  ink: '#E03975',
  motifSize: 40,
  motifAccent: '#0283B2',
  spacing: 80,
  arrangement: '직교',
};
s.layers = [
  createLayer({
    pattern: '장식 패턴',
    motif: '리본',
    motifSize: 40,
    motifAccent: '#0283B2',
    spacing: 80,
    arrangement: '직교',
    boundary: '타원',
    scallopEnabled: true,
    boundarySize: 80,
  }),
];

const draw = (scale = 1) => {
  const c = createCanvas(800 * scale, 800 * scale);
  const cc = c.getContext('2d');
  cc.scale(scale, scale);
  render(cc, s);
  return c;
};
const a = draw();
const backgroundSnapshot = s.background;
const pts = JSON.stringify(motifPositions(800, 800, s.layers[0].spacing, s.layers[0].arrangement));
s.layers[0].ink = '#FDEB38';
const b = draw();
assert.notDeepEqual(a.toBuffer('image/png'), b.toBuffer('image/png'));
assert.equal(s.background, backgroundSnapshot);
assert.equal(pts, JSON.stringify(motifPositions(800, 800, s.layers[0].spacing, s.layers[0].arrangement)));
const hi = draw(3);
for (const [x, y] of [
  [400, 400],
  [400, 410],
  [0, 0],
  [20, 20],
]) {
  assert.deepEqual(
    Array.from(b.getContext('2d').getImageData(x, y, 1, 1).data),
    Array.from(hi.getContext('2d').getImageData(x * 3 + 1, y * 3 + 1, 1, 1).data)
  );
}
console.log(
  'PASS: 10 motifs render; centered symmetric grid and stagger; independent background/layer motif settings; recoloring preserves positions; 3x PNG color parity'
);

const flower = (kind, accent) => {
  const c = createCanvas(200, 200);
  drawPatternMotif(c.getContext('2d'), kind, 100, 100, 150, '#FFA713', accent);
  return c.toBuffer('image/png');
};
assert.deepEqual(flower('들꽃', '#FF0000'), flower('들꽃', '#0000FF'));
assert.notDeepEqual(flower('둥근 꽃', '#FF0000'), flower('둥근 꽃', '#0000FF'));
assert.notDeepEqual(flower('들꽃', '#FFFFFF'), flower('둥근 꽃', '#FFFFFF'));
console.log('PASS: slender flower has no center-color disk; round flower has an independently recolorable center');

const irregular = motifPositions(800, 600, 80, '불규칙');
assert.deepEqual(irregular, motifPositions(800, 600, 80, '불규칙'));
assert.ok(irregular.every(p => Math.abs(p.rotation) <= 25));
assert.ok(irregular.some(p => p.rotation > 10) && irregular.some(p => p.rotation < -10));
for (const arrangement of ['직교', '엇갈림']) {
  assert.ok(motifPositions(800, 600, 80, arrangement).every(p => p.rotation === 0));
}
console.log('PASS: deterministic irregular rotations within ±25 degrees; regular and staggered layouts remain upright');
