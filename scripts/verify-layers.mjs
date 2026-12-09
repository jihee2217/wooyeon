import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createCanvas, Path2D } from '@napi-rs/canvas';
globalThis.Path2D = Path2D;

const js = ts.transpileModule(fs.readFileSync('src/engine.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const {
  example,
  createLayer,
  migrateScene,
  render,
  hitTestLayer,
  hitTestHandle,
  layerBounds,
  buildFreeformGeometry,
} = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

const pixel = (c, x, y) => Array.from(c.getContext('2d').getImageData(x, y, 1, 1).data);

// 1. Stacked layers render in order & visibility toggles cleanly
const s = example(3);
s.background = { ...s.background, bg: '#112233', pattern: '없음', visible: true };
const bottom = createLayer({
  name: '아래',
  boundary: '사각',
  boundarySize: 70,
  boundaryLine: 0,
  bg: '#FF0000',
  pattern: '없음',
});
const top = createLayer({
  name: '위',
  boundary: '사각',
  boundarySize: 40,
  boundaryLine: 0,
  bg: '#00FF00',
  pattern: '없음',
});
s.layers = [bottom, top];

const c1 = createCanvas(800, 800);
render(c1.getContext('2d'), s);
assert.deepEqual(pixel(c1, 400, 400), [0, 255, 0, 255]); // top layer covers center
assert.deepEqual(pixel(c1, 160, 400), [255, 0, 0, 255]); // bottom layer visible around top
assert.deepEqual(pixel(c1, 20, 20), [17, 34, 51, 255]); // background visible outside both

// Reordering puts bottom on top
s.layers = [top, bottom];
const c2 = createCanvas(800, 800);
render(c2.getContext('2d'), s);
assert.deepEqual(pixel(c2, 400, 400), [255, 0, 0, 255]);

// Hiding top-most layer reveals layer underneath
bottom.visible = false;
const c3 = createCanvas(800, 800);
render(c3.getContext('2d'), s);
assert.deepEqual(pixel(c3, 400, 400), [0, 255, 0, 255]);

// Hiding background leaves transparent pixels
s.background.visible = false;
const c4 = createCanvas(800, 800);
render(c4.getContext('2d'), s);
assert.deepEqual(pixel(c4, 20, 20), [0, 0, 0, 0]);

// 2. Offset, explicit width/height, rotation, and hit-testing
const moved = createLayer({
  name: '이동',
  boundary: '타원',
  width: 200,
  height: 100,
  offsetX: 150,
  offsetY: -100,
  rotation: 90,
  boundaryLine: 0,
  bg: '#0000FF',
  pattern: '없음',
});
s.background.visible = true;
s.layers = [moved];
const c5 = createCanvas(800, 800);
const ctx5 = c5.getContext('2d');
render(ctx5, s);
// Center of moved layer is (550, 300); rotated 90 deg so height=100 becomes horizontal span +/-50, width=200 becomes vertical span +/-100
assert.deepEqual(pixel(c5, 550, 300), [0, 0, 255, 255]);
assert.deepEqual(pixel(c5, 550, 385), [0, 0, 255, 255]); // inside rotated width
assert.deepEqual(pixel(c5, 620, 300), [17, 34, 51, 255]); // outside rotated height

assert.equal(hitTestLayer(s, 550, 385, ctx5)?.id, moved.id);
assert.equal(hitTestLayer(s, 620, 300, ctx5), null);
assert.equal(hitTestLayer(s, 100, 100, ctx5), null);

// Handle hit testing respects rotation (top stem rotated 90 deg -> points right (+x))
const b = layerBounds(moved, 800, 800);
assert.equal(hitTestHandle(moved, 800, 800, b.cx + b.height / 2 + 30, b.cy), 'rotate');
assert.equal(hitTestHandle(moved, 800, 800, b.cx + b.height / 2, b.cy + b.width / 2), 'resize-corner');

// 3. Legacy scene migration preserves boundary + outside + inside
const legacy = {
  ratio: '1:1',
  bg: '#ABCDEF',
  pattern: '핀도트',
  ink: '#FF0000',
  cross: '#00FF00',
  spacing: 40,
  dot: 4,
  arrangement: '직교',
  direction: '세로',
  thickness: 20,
  boundary: '타원',
  border: '#123456',
  boundarySize: 75,
  boundaryLine: 6,
  outside: {
    bg: '#FEDBCA',
    pattern: '없음',
    ink: '#000000',
    cross: '#000000',
    spacing: 40,
    dot: 3,
    arrangement: '직교',
    direction: '세로',
    thickness: 20,
  },
  items: [],
};
const migrated = migrateScene(legacy);
assert.equal(migrated.background.bg, '#FEDBCA');
assert.equal(migrated.layers.length, 1);
assert.equal(migrated.layers[0].boundary, '타원');
assert.equal(migrated.layers[0].bg, '#ABCDEF');
assert.equal(migrated.layers[0].border, '#123456');

const cm = createCanvas(800, 800);
render(cm.getContext('2d'), migrated);
assert.deepEqual(pixel(cm, 400, 400), [255, 0, 0, 255]); // center dot of inside layer
assert.deepEqual(pixel(cm, 20, 20), [254, 219, 202, 255]); // outside background

// 4. Freeform polygon & smooth closed curve geometry, rendering, and hit-testing
const geom = buildFreeformGeometry(
  [
    { x: 400, y: 200 },
    { x: 600, y: 600 },
    { x: 200, y: 600 },
  ],
  800,
  800
);
assert.equal(geom.width, 400);
assert.equal(geom.height, 400);
assert.equal(geom.offsetX, 0);
assert.equal(geom.offsetY, 0);

const freeLayer = createLayer({
  name: '자유형태 1',
  boundary: '자유형태',
  freeformSmooth: false,
  ...geom,
  boundaryLine: 0,
  bg: '#00AA55',
  pattern: '없음',
});
const fsScene = example(3);
fsScene.background = { ...fsScene.background, bg: '#FFFFFF', pattern: '없음' };
fsScene.layers = [freeLayer];

const cf = createCanvas(800, 800);
const ctxf = cf.getContext('2d');
render(ctxf, fsScene);
assert.deepEqual(pixel(cf, 400, 450), [0, 170, 85, 255]); // inside triangle
assert.deepEqual(pixel(cf, 220, 220), [255, 255, 255, 255]); // outside triangle in bounding box top-left corner
assert.equal(hitTestLayer(fsScene, 400, 450, ctxf)?.id, freeLayer.id);
assert.equal(hitTestLayer(fsScene, 220, 220, ctxf), null);

// Smooth curve variant renders differently near vertices and survives migrateScene
const polyBuf = cf.toBuffer('image/png');
freeLayer.freeformSmooth = true;
const cfSmooth = createCanvas(800, 800);
render(cfSmooth.getContext('2d'), fsScene);
assert.notDeepEqual(polyBuf, cfSmooth.toBuffer('image/png'));
const roundTripped = migrateScene(JSON.parse(JSON.stringify(fsScene)));
assert.equal(roundTripped.layers[0].boundary, '자유형태');
assert.equal(roundTripped.layers[0].freeformSmooth, true);
assert.equal(roundTripped.layers[0].points?.length, 3);

// 5. Cubic Bezier pen-tool shape (2-point closed curve with handles + tight curve bounding box)
const bezierGeom = buildFreeformGeometry(
  [
    { x: 300, y: 400, inX: 0, inY: 160, outX: 0, outY: -160 },
    { x: 500, y: 400, inX: 0, inY: -160, outX: 0, outY: 160 },
  ],
  800,
  800
);
assert.equal(bezierGeom.width, 200);
assert.ok(bezierGeom.height > 100); // Curve bulges vertically beyond anchors (which share y=400)
const bezierLayer = createLayer({
  name: '자유형태 2',
  boundary: '자유형태',
  ...bezierGeom,
  boundaryLine: 0,
  bg: '#E03975',
  pattern: '없음',
});
fsScene.layers = [bezierLayer];
const cb = createCanvas(800, 800);
const ctxb = cb.getContext('2d');
render(ctxb, fsScene);
assert.deepEqual(pixel(cb, 400, 400), [224, 57, 117, 255]); // Inside 2-point closed Bezier loop
assert.deepEqual(pixel(cb, 400, 320), [224, 57, 117, 255]); // Inside upward Bezier bulge
assert.deepEqual(pixel(cb, 250, 400), [255, 255, 255, 255]); // Outside loop
assert.equal(hitTestLayer(fsScene, 400, 320, ctxb)?.id, bezierLayer.id);

console.log('PASS: stacked layers, z-order, visibility, transform, rotated hit-testing, legacy migration, and freeform/bezier shapes');
