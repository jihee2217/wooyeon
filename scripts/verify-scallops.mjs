import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createCanvas } from '@napi-rs/canvas';

const js = ts.transpileModule(fs.readFileSync('src/engine.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { example, createLayer, render, boundary } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
);

const ellipses = [];
boundary(
  {
    beginPath() {},
    closePath() {},
    moveTo() {},
    ellipse(...args) {
      ellipses.push(args);
    },
  },
  640,
  480,
  '연속 스캘럽',
  0,
  24
);
assert.ok(ellipses.length > 4);
for (const e of ellipses) assert.deepEqual(e.slice(2, 4), ellipses[0].slice(2, 4));

const sheet = createCanvas(1200, 650);
const ctx = sheet.getContext('2d');
ctx.fillStyle = '#eee';
ctx.fillRect(0, 0, 1200, 650);

for (const [i, shape] of ['사각', '타원'].entries()) {
  const s = example(3);
  s.ratio = '3:2';
  s.background = { ...s.background, bg: '#ECECEC', pattern: '없음' };
  const layer = createLayer({
    boundary: shape,
    scallopEnabled: true,
    boundarySize: 80,
    boundaryScallop: 24,
    boundaryLine: 6,
  });
  s.layers = [layer];

  const draw = (scale = 1) => {
    const c = createCanvas(900 * scale, 600 * scale);
    const cc = c.getContext('2d');
    cc.scale(scale, scale);
    render(cc, s);
    return c;
  };
  const c = draw();
  ctx.drawImage(c, i * 600, 100, 600, 400);
  const before = c.toBuffer('image/png');
  layer.scallopEnabled = false;
  assert.notDeepEqual(before, draw().toBuffer('image/png'));
  layer.scallopEnabled = true;
  layer.boundaryScallop = 40;
  assert.notDeepEqual(before, draw().toBuffer('image/png'));

  const hi = draw(3);
  const lo = draw();
  for (const [x, y] of [
    [450, 300],
    [0, 0],
    [200, 300],
  ]) {
    assert.deepEqual(
      Array.from(lo.getContext('2d').getImageData(x, y, 1, 1).data),
      Array.from(hi.getContext('2d').getImageData(x * 3 + 1, y * 3 + 1, 1, 1).data)
    );
  }
}
console.log('PASS: identical radii for edge and corner lobes; square and ellipse options toggle and resize independently; 3x export parity');
