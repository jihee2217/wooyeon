import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { createCanvas } from '@napi-rs/canvas';

const js = ts.transpileModule(fs.readFileSync('src/engine.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext },
}).outputText;
const { example, pattern, dotPositions, motifPositions, canvasRatios } = await import(
  'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
);

for (const [w, h] of Object.values(canvasRatios)) {
  for (const spacing of [32, 60, 96]) {
    for (const arrangement of ['직교', '엇갈림', '불규칙']) {
      assert.ok(dotPositions(w, h, spacing, arrangement).some(([x, y]) => x === w / 2 && y === h / 2));
      assert.ok(motifPositions(w, h, spacing, arrangement).some(p => p.x === w / 2 && p.y === h / 2));
    }
    for (const kind of ['체커보드', '깅엄 체크', '스트라이프']) {
      const c = createCanvas(w, h);
      const ctx = c.getContext('2d');
      const s = {
        ...example(3).background,
        pattern: kind,
        spacing,
        thickness: 12,
        ink: '#FF0000',
        cross: '#0000FF',
        direction: '세로',
      };
      ctx.fillStyle = s.bg;
      ctx.fillRect(0, 0, w, h);
      pattern(ctx, s, w, h);
      const px = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data);
      for (const [x, y] of [
        [7, 9],
        [100, 201],
        [w / 2 + 3, h / 2 + 3],
        [w / 2 + spacing + 3, h / 2 + spacing + 3],
      ]) {
        assert.deepEqual(px(x, y), px(w - 1 - x, y));
        assert.deepEqual(px(x, y), px(x, h - 1 - y));
      }
      assert.deepEqual(px(w / 2, h / 2).slice(0, 3), kind === '깅엄 체크' ? [0, 0, 255] : [255, 0, 0]);
    }
  }
}
console.log(
  'PASS: all aspect ratios and spacing values retain central dot/motif; stripes, gingham crossings and checker cells expand symmetrically around center'
);
