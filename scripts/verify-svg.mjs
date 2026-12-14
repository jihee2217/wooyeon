import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createCanvas, loadImage, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;

const js = ts.transpileModule(fs.readFileSync('src/engine.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { example, createLayer, render, sceneToSVG, motifs, buildFreeformGeometry } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
);

// Build a complex scene exercising background patterns, scallops, rotation, freeform Bezier, and hidden layers
const s = example(0);
s.ratio = '3:2';
s.background = {
  ...s.background,
  bg: '#FFF8D6',
  pattern: '깅엄 체크',
  ink: '#FDEB38',
  cross: '#FBCB0C',
  spacing: 60,
  thickness: 20,
  visible: true,
};

const scallopEllipse = createLayer({
  name: '스캘럽 타원',
  boundary: '타원',
  scallopEnabled: true,
  boundarySize: 78,
  boundaryScallop: 22,
  boundaryLine: 6,
  border: '#4EB3E4',
  bg: '#C9DBF0',
  pattern: '장식 패턴',
  motif: '사탕',
  motifSize: 36,
  motifMirror: true,
  spacing: 90,
  ink: '#E03975',
  motifAccent: '#FFFFFF',
  rotation: 15,
});

const bezierGeom = buildFreeformGeometry(
  [
    { x: 350, y: 300, inX: -60, inY: 60, outX: 60, outY: -60 },
    { x: 550, y: 300, inX: -60, inY: -60, outX: 60, outY: 60 },
    { x: 450, y: 450, inX: 60, inY: 0, outX: -60, outY: 0 },
  ],
  900,
  600
);
const freeformLayer = createLayer({
  name: '자유형태',
  boundary: '자유형태',
  ...bezierGeom,
  boundaryLine: 5,
  border: '#222222',
  bg: '#F8C4B6',
  pattern: '핀도트',
  ink: '#F02134',
  spacing: 32,
  dot: 4,
});

const hiddenLayer = createLayer({
  name: '숨김',
  visible: false,
  boundary: '사각',
  bg: '#123456',
  border: '#654321',
});

s.layers = [scallopEllipse, freeformLayer, hiddenLayer];

const svg = sceneToSVG(s);
assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">'));
assert.ok(svg.endsWith('</svg>'));
assert.ok(svg.includes('<clipPath '));
assert.ok(!svg.includes('#123456')); // hidden layer excluded
assert.ok(!svg.includes('#654321'));

// Balanced <g> and </g> tags
const openG = (svg.match(/<g\b/g) || []).length;
const closeG = (svg.match(/<\/g>/g) || []).length;
assert.equal(openG, closeG);
assert.ok(openG >= 2);

// A motif save/restore must not close the layer clip after its first repetition.
assert.ok(svg.includes('<g clip-path="url(#artboard)">'));
const clipped = example(0);
clipped.background.visible = false;
clipped.ratio = '3:2';
clipped.layers = [createLayer({
  boundary: '타원', width: 450, height: 300, boundaryLine: 0,
  pattern: '장식 패턴', motif: '사탕', spacing: 50, motifSize: 44,
})];
const isolated = createCanvas(900, 600);
isolated.getContext('2d').drawImage(await loadImage(Buffer.from(sceneToSVG(clipped))), 0, 0);
const pixels = isolated.getContext('2d').getImageData(0, 0, 900, 600).data;
assert.equal(pixels[(300 * 900 + 450) * 4 + 3], 255);
for (let y = 0; y < 600; y++) {
  for (let x = 0; x < 900; x++) {
    if (((x - 450) / 225) ** 2 + ((y - 300) / 150) ** 2 > 1.05) {
      assert.equal(pixels[(y * 900 + x) * 4 + 3], 0, `Motif outside ellipse at ${x},${y}`);
    }
  }
}

// Every motif exports valid SVG without errors
for (const kind of motifs) {
  const ms = example(3);
  ms.layers = [
    createLayer({
      boundary: '사각',
      boundarySize: 80,
      pattern: '장식 패턴',
      motif: kind,
      motifSize: 40,
      spacing: 80,
    }),
  ];
  const msvg = sceneToSVG(ms);
  assert.ok(msvg.startsWith('<svg ') && msvg.endsWith('</svg>'));
  assert.equal((msvg.match(/<g\b/g) || []).length, (msvg.match(/<\/g>/g) || []).length);
}

// Rasterize SVG via @napi-rs/canvas and verify color parity at sample locations against Canvas render()
const canvasRef = createCanvas(900, 600);
render(canvasRef.getContext('2d'), s);
const svgImg = await loadImage(Buffer.from(svg));
const canvasSvg = createCanvas(900, 600);
canvasSvg.getContext('2d').drawImage(svgImg, 0, 0);

const px = (c, x, y) => Array.from(c.getContext('2d').getImageData(x, y, 1, 1).data);
for (const [x, y] of [
  [10, 10], // outside background
  [450, 320], // inside freeform layer
  [250, 300], // inside scalloped ellipse
]) {
  const a = px(canvasRef, x, y);
  const b = px(canvasSvg, x, y);
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs(a[i] - b[i]) <= 2, `Pixel mismatch at (${x},${y}) channel ${i}: ${a[i]} vs ${b[i]}`);
  }
}

console.log('PASS: vector SVG export (all motifs, scallops, cubic Beziers, hidden layers, balanced tags, raster pixel parity)');
