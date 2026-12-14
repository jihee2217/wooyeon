export type MotifSettings = {
  motif?: string;
  motifSize?: number;
  motifAccent?: string;
  motifMirror?: boolean;
};

export type PatternSettings = MotifSettings & {
  bg: string;
  pattern: string;
  ink: string;
  cross: string;
  spacing: number;
  dot: number;
  arrangement: string;
  direction: string;
  thickness: number;
};

export type BackgroundLayer = PatternSettings & {
  visible?: boolean;
};

export type FreeformPoint = {
  x: number;
  y: number;
  inX?: number;
  inY?: number;
  outX?: number;
  outY?: number;
};

export type RegionLayer = PatternSettings & {
  groupId?: string;
  groupName?: string;
  id: string;
  name?: string;
  visible?: boolean;
  boundary: string;
  border: string;
  boundarySize?: number;
  width?: number;
  height?: number;
  offsetX?: number;
  offsetY?: number;
  rotation?: number;
  boundaryLine?: number;
  boundaryScallop?: number;
  scallopEnabled?: boolean;
  boundaryRadius?: number;
  squareRadius?: number;
  boundaryChamfer?: number;
  points?: FreeformPoint[];
  freeformSmooth?: boolean;
};

export type Scene = {
  ratio: string;
  background: BackgroundLayer;
  layers: RegionLayer[];
};

export const motifs = ['별', '하트', '리본', '들꽃', '둥근 꽃', '딸기', '체리', '사탕', '쿠키', '구름'];
export const outlines = ['사각', '타원', '연속 스캘럽', '볼록 라운드', '오목 라운드', '사선 모따기', '실루엣 추종'];

export const canvasRatios: Record<string, [number, number]> = {
  '1:1': [800, 800],
  '4:5': [800, 1000],
  '3:4': [720, 960],
  '2:3': [600, 900],
  '9:16': [540, 960],
  '4:3': [960, 720],
  '3:2': [900, 600],
  '16:9': [960, 540],
};

export function dimensions(s: Pick<Scene, 'ratio'>): [number, number] {
  return canvasRatios[s.ratio] ?? canvasRatios['1:1'];
}

export function defaultPattern(overrides: Partial<PatternSettings> = {}): PatternSettings {
  return {
    bg: '#FFFCDB',
    pattern: '없음',
    ink: '#F8C4B6',
    cross: '#FBCB0C',
    spacing: 48,
    dot: 3,
    arrangement: '엇갈림',
    direction: '세로',
    thickness: 24,
    motif: '체리',
    motifSize: 28,
    motifAccent: '#33845B',
    motifMirror: false,
    ...overrides,
  };
}

export function createLayer(overrides: Partial<RegionLayer> = {}): RegionLayer {
  return {
    ...defaultPattern({ bg: '#FFFCDB', pattern: '없음' }),
    id: crypto.randomUUID(),
    visible: true,
    boundary: '사각',
    border: '#4EB3E4',
    boundarySize: 72,
    boundaryLine: 8,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    ...overrides,
  };
}

const removedMotifs = new Set(['단추', '완두콩', '반짝임', '당근', '빗방울', '비눗방울']);

function normalizeMotif(motif?: string): string | undefined {
  if (motif === '꽃') return '둥근 꽃';
  if (motif && removedMotifs.has(motif)) return '별';
  return motif;
}

export function migrateScene(raw: unknown): Scene {
  if (!raw || typeof raw !== 'object') return example(0);
  const saved = raw as Record<string, any>;

  if (saved.background && Array.isArray(saved.layers)) {
    const bg: BackgroundLayer = {
      ...defaultPattern(),
      ...saved.background,
      motif: normalizeMotif(saved.background.motif) ?? '별',
      visible: saved.background.visible ?? true,
    };
    const layers: RegionLayer[] = saved.layers.map((l: any, index: number) => ({
      ...defaultPattern(),
      ...l,
      id: l.id || crypto.randomUUID(),
      name: l.name || `영역 ${index + 1}`,
      visible: l.visible ?? true,
      boundary: l.boundary || '사각',
      border: l.border || '#4EB3E4',
      motif: normalizeMotif(l.motif) ?? '체리',
    }));
    return {
      ratio: saved.ratio && canvasRatios[saved.ratio] ? saved.ratio : '1:1',
      background: bg,
      layers,
    };
  }

  // Legacy Scene migration (outside + single inside region + optional items)
  let legacy = { ...saved };
  if (legacy.boundary === '볼록 라운드') {
    legacy = {
      ...legacy,
      boundary: '사각',
      squareRadius: legacy.boundaryRadius ?? 40,
      scallopEnabled: false,
      boundarySize: legacy.boundarySize ?? 100 - 7000 / Math.min(...dimensions({ ratio: legacy.ratio || '1:1' })),
      boundaryLine: legacy.boundaryLine ?? 8,
    };
  }
  if (legacy.boundary === '연속 스캘럽') {
    legacy = {
      ...legacy,
      boundary: '사각',
      scallopEnabled: true,
      boundarySize: legacy.boundarySize ?? 91,
      boundaryLine: legacy.boundaryLine ?? 8,
    };
  }
  if (Array.isArray(legacy.items) && legacy.items.length) {
    const main = [...legacy.items].sort((a: any, b: any) => b.size - a.size)[0];
    legacy = {
      ...legacy,
      pattern: '장식 패턴',
      motif: main.kind,
      motifSize: 40,
      spacing: 96,
      arrangement: '엇갈림',
      ink: main.color,
      motifAccent: main.accent,
    };
  }

  const outsideSrc = legacy.outside ?? { bg: legacy.bg ?? '#FFFCDB', pattern: '없음' };
  const background: BackgroundLayer = {
    ...defaultPattern(),
    ...outsideSrc,
    motif: normalizeMotif(outsideSrc.motif) ?? '별',
    visible: true,
  };

  const boundaryShape = legacy.boundary || '사각';
  const layer: RegionLayer = {
    ...defaultPattern(),
    bg: legacy.bg ?? '#FFFCDB',
    pattern: legacy.pattern ?? '없음',
    ink: legacy.ink ?? '#F8C4B6',
    cross: legacy.cross ?? '#FBCB0C',
    spacing: legacy.spacing ?? 48,
    dot: legacy.dot ?? 3,
    arrangement: legacy.arrangement ?? '엇갈림',
    direction: legacy.direction ?? '세로',
    thickness: legacy.thickness ?? 24,
    motif: normalizeMotif(legacy.motif) ?? '체리',
    motifSize: legacy.motifSize ?? 28,
    motifAccent: legacy.motifAccent ?? '#33845B',
    motifMirror: !!legacy.motifMirror,
    id: crypto.randomUUID(),
    name: '영역 1',
    visible: true,
    boundary: boundaryShape,
    border: legacy.border ?? '#4EB3E4',
    boundarySize: legacy.boundarySize ?? (boundaryShape === '사각' ? 100 : 91),
    boundaryLine: legacy.boundaryLine ?? (boundaryShape === '사각' ? 0 : 8),
    boundaryScallop: legacy.boundaryScallop,
    scallopEnabled: legacy.scallopEnabled,
    boundaryRadius: legacy.boundaryRadius,
    squareRadius: legacy.squareRadius,
    boundaryChamfer: legacy.boundaryChamfer,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
  };

  return {
    ratio: legacy.ratio && canvasRatios[legacy.ratio] ? legacy.ratio : '1:1',
    background,
    layers: [layer],
  };
}

export function example(n: number): Scene {
  if (n === 1) {
    return {
      ratio: '1:1',
      background: {
        ...defaultPattern({ bg: '#E8E8E6', pattern: '핀도트', ink: '#4EB3E4', spacing: 48, dot: 3, arrangement: '엇갈림' }),
        visible: true,
      },
      layers: [
        createLayer({
          name: '영역 1',
          boundary: '사각',
          scallopEnabled: true,
          boundarySize: 84,
          boundaryScallop: 14,
          boundaryLine: 8,
          border: '#4EB3E4',
          bg: '#C9DBF0',
          pattern: '없음',
        }),
      ],
    };
  }
  if (n === 2) {
    return {
      ratio: '1:1',
      background: {
        ...defaultPattern({ bg: '#FFFCDB', pattern: '깅엄 체크', ink: '#FDEB38', cross: '#FBCB0C', spacing: 75, thickness: 37 }),
        visible: true,
      },
      layers: [
        createLayer({
          name: '영역 1',
          boundary: '타원',
          boundarySize: 74,
          boundaryLine: 8,
          border: '#4EB3E4',
          bg: '#FFFCDB',
          pattern: '장식 패턴',
          motif: '리본',
          motifSize: 42,
          spacing: 96,
          ink: '#E03975',
          motifAccent: '#F8C4B6',
        }),
      ],
    };
  }
  if (n === 3) {
    return {
      ratio: '1:1',
      background: { ...defaultPattern({ bg: '#FFFCDB', pattern: '없음' }), visible: true },
      layers: [],
    };
  }
  return {
    ratio: '1:1',
    background: {
      ...defaultPattern({
        bg: '#FFFCDB',
        pattern: '핀도트',
        ink: '#F8C4B6',
        cross: '#FBCB0C',
        spacing: 48,
        dot: 3,
        arrangement: '엇갈림',
      }),
      visible: true,
    },
    layers: [
      createLayer({
        name: '영역 1',
        boundary: '사각',
        scallopEnabled: true,
        boundarySize: 80,
        boundaryScallop: 12,
        boundaryLine: 8,
        border: '#4EB3E4',
        bg: '#FFFCDB',
        pattern: '장식 패턴',
        motif: '체리',
        motifSize: 40,
        spacing: 96,
        arrangement: '엇갈림',
        ink: '#F02134',
        motifAccent: '#33845B',
      }),
    ],
  };
}

export function boundary(p: CanvasRenderingContext2D, w: number, h: number, shape: string, inset = 0, amount?: number) {
  const x = inset;
  const y = inset;
  w -= 2 * inset;
  h -= 2 * inset;
  const limit = Math.min(w, h) / 2;
  p.beginPath();
  if (shape === '타원') {
    p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === '연속 스캘럽') {
    const d = Math.min(Math.max(0, amount ?? 10), Math.min(w, h) / 6);
    if (d < 0.5) {
      p.rect(x, y, w, h);
    } else {
      // Every lobe, including the 270-degree corner lobes, shares the same radii.
      const nx = Math.max(1, Math.round(w / (2 * d)) - 1);
      const ny = Math.max(1, Math.round(h / (2 * d)) - 1);
      const rx = w / (2 * (nx + 1));
      const ry = h / (2 * (ny + 1));
      p.moveTo(x + 2 * rx, y + ry);
      for (let i = 0; i < nx - 1; i++) p.ellipse(x + (3 + 2 * i) * rx, y + ry, rx, ry, 0, Math.PI, 2 * Math.PI);
      p.ellipse(x + w - rx, y + ry, rx, ry, 0, Math.PI, 2.5 * Math.PI);
      for (let i = 0; i < ny - 1; i++) p.ellipse(x + w - rx, y + (3 + 2 * i) * ry, rx, ry, 0, -Math.PI / 2, Math.PI / 2);
      p.ellipse(x + w - rx, y + h - ry, rx, ry, 0, -Math.PI / 2, Math.PI);
      for (let i = 0; i < nx - 1; i++) p.ellipse(x + w - (3 + 2 * i) * rx, y + h - ry, rx, ry, 0, 0, Math.PI);
      p.ellipse(x + rx, y + h - ry, rx, ry, 0, 0, 1.5 * Math.PI);
      for (let i = 0; i < ny - 1; i++) p.ellipse(x + rx, y + h - (3 + 2 * i) * ry, rx, ry, 0, Math.PI / 2, 1.5 * Math.PI);
      p.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI / 2, 2 * Math.PI);
    }
  } else if (shape === '스캘럽 타원') {
    const d = Math.min(Math.max(0, amount ?? 10), Math.min(w, h) / 6);
    if (d < 0.5) {
      p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    } else {
      // Equal arc-length spacing keeps the lobes uniform around an elongated ellipse.
      const rx = w / 2 - d;
      const ry = h / 2 - d;
      const samples = 2048;
      const table = [0];
      const point = (t: number) => [rx * Math.cos(t), ry * Math.sin(t)];
      let prev = point(0);
      for (let i = 1; i <= samples; i++) {
        const q = point((i / samples) * Math.PI * 2);
        table.push(table[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
        prev = q;
      }
      const count = Math.max(8, Math.round(table[samples] / (2 * d) / 4) * 4);
      const vertices: number[][] = [];
      let j = 1;
      for (let i = 0; i < count; i++) {
        const length = (i * table[samples]) / count;
        while (table[j] < length) j++;
        vertices.push(
          point(((j - 1 + (length - table[j - 1]) / (table[j] - table[j - 1])) / samples) * Math.PI * 2)
        );
      }
      const lobes = vertices.map((a, i) => {
        const b = vertices[(i + 1) % count];
        return {
          cx: (a[0] + b[0]) / 2,
          cy: (a[1] + b[1]) / 2,
          r: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2,
          angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
        };
      });
      // Measure the actual outline, then fit it to the requested equal-inset bounds.
      let maxX = 0;
      let maxY = 0;
      for (const l of lobes) {
        for (let k = 0; k <= 64; k++) {
          const t = l.angle + Math.PI + (k * Math.PI) / 64;
          maxX = Math.max(maxX, Math.abs(l.cx + l.r * Math.cos(t)));
          maxY = Math.max(maxY, Math.abs(l.cy + l.r * Math.sin(t)));
        }
      }
      p.save();
      p.translate(x + w / 2, y + h / 2);
      p.scale(w / (2 * maxX), h / (2 * maxY));
      for (const l of lobes) p.arc(l.cx, l.cy, l.r, l.angle + Math.PI, l.angle + 2 * Math.PI);
      p.restore();
    }
  } else if (shape === '볼록 라운드') {
    p.roundRect(x, y, w, h, Math.min(Math.max(0, amount ?? 40), limit));
  } else if (shape === '오목 라운드') {
    const r = Math.min(Math.max(0, amount ?? 45), limit);
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w - r, y + r, x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w - r, y + h - r, x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x + r, y + h - r, x, y + h - r);
    p.lineTo(x, y + r);
    p.quadraticCurveTo(x + r, y + r, x + r, y);
  } else if (shape === '사선 모따기') {
    const r = Math.min(Math.max(0, amount ?? 45), limit);
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.lineTo(x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.lineTo(x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.lineTo(x, y + h - r);
    p.lineTo(x, y + r);
  } else {
    p.rect(x, y, w, h);
  }
  p.closePath();
}

export function dotPositions(w: number, h: number, spacing: number, arrangement: string) {
  return motifPositions(w, h, spacing, arrangement).map(p => [p.x, p.y]);
}

export function motifPositions(w: number, h: number, spacing: number, arrangement: string) {
  const cols = Math.max(1, Math.ceil(w / spacing));
  const rows = Math.max(1, Math.ceil(h / spacing));
  const out: { x: number; y: number; mirror: boolean; rotation: number }[] = [];
  for (let row = -Math.ceil(rows / 2) - 1; row <= Math.ceil(rows / 2) + 1; row++) {
    const shift = arrangement === '엇갈림' && Math.abs(row) % 2 ? 0.5 : 0;
    for (let col = -Math.ceil(cols / 2) - 1; col <= Math.ceil(cols / 2) + 1; col++) {
      const noise = (seed: number) => {
        const v = Math.sin(seed * 127.1 + row * 311.7) * 43758.5453;
        return v - Math.floor(v) - 0.5;
      };
      out.push({
        x:
          w / 2 +
          (col + shift) * spacing +
          (arrangement === '불규칙' && (row !== 0 || col !== 0) ? noise(col + 1) * spacing * 0.65 : 0),
        y:
          h / 2 +
          row * spacing +
          (arrangement === '불규칙' && (row !== 0 || col !== 0) ? noise(col + 18) * spacing * 0.65 : 0),
        mirror: Math.abs(col) % 2 === 1,
        rotation: arrangement === '불규칙' ? noise(col + 47) * 50 : 0,
      });
    }
  }
  return out;
}

const motifBounds: Record<string, number[]> = {
  '둥근 꽃': [5.8088, 4.0, 94.1912, 89.025],
  '들꽃': [6.0826, 4.0, 93.9174, 87.9225],
  '별': [7, 5, 93, 87],
  '하트': [4, 8, 96, 92],
  '반짝임': [4, 4, 96, 96],
  '리본': [4, 20, 96, 81],
  '꽃': [5.4619, 4, 94.5381, 88.9809],
  '단추': [6, 6, 94, 94],
  '딸기': [12, 2, 88, 98],
  '체리': [13, 6, 87, 92],
  '당근': [18, -2, 78, 98],
  '완두콩': [4, 17, 95, 76],
  '비눗방울': [6, 6, 94, 94],
  '사탕': [2, 25, 98, 75],
  '쿠키': [6, 6, 94, 94],
  '구름': [5, 12, 98, 79],
  '빗방울': [18, 3, 82, 98],
};

export function drawPatternMotif(
  c: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  size: number,
  color: string,
  accent: string,
  mirror = false,
  rotation = 0
) {
  const [left, top, right, bottom] = motifBounds[kind] ?? [0, 0, 100, 100];
  const scale = size / Math.max(right - left, bottom - top);
  c.save();
  c.translate(x, y);
  c.rotate((rotation * Math.PI) / 180);
  c.scale(mirror ? -scale : scale, scale);
  c.translate(-(left + right) / 2, -(top + bottom) / 2);
  drawMotif(c, kind, color, accent);
  c.restore();
}

export function pattern(c: CanvasRenderingContext2D, s: PatternSettings, w: number, h: number) {
  c.fillStyle = s.ink;
  const g = s.spacing;
  const cx = w / 2;
  const cy = h / 2;
  if (s.pattern === '장식 패턴') {
    for (const pos of motifPositions(w, h, g, s.arrangement)) {
      drawPatternMotif(
        c,
        s.motif ?? '체리',
        pos.x,
        pos.y,
        s.motifSize ?? 28,
        s.ink,
        s.motifAccent ?? '#33845B',
        !!s.motifMirror && pos.mirror,
        pos.rotation
      );
    }
    return;
  }
  if (s.pattern === '핀도트') {
    for (const [x, y] of dotPositions(w, h, g, s.arrangement)) {
      c.beginPath();
      c.arc(x, y, s.dot, 0, 7);
      c.fill();
    }
  }
  if (s.pattern === '스트라이프') {
    const reach = Math.hypot(w, h);
    const count = Math.ceil(reach / g);
    const t = Math.min(s.thickness, g);
    c.save();
    c.translate(cx, cy);
    c.rotate(s.direction === '가로' ? Math.PI / 2 : s.direction === '사선' ? Math.PI / 4 : 0);
    for (let i = -count; i <= count; i++) c.fillRect(i * g - t / 2, -reach, t, reach * 2);
    c.restore();
  }
  const cols = Math.ceil(w / (2 * g)) + 1;
  const rows = Math.ceil(h / (2 * g)) + 1;
  if (s.pattern === '체커보드') {
    for (let row = -rows; row <= rows; row++) {
      for (let col = -cols; col <= cols; col++) {
        c.fillStyle = (col + row) % 2 === 0 ? s.ink : s.bg;
        c.fillRect(cx + col * g - g / 2, cy + row * g - g / 2, g, g);
      }
    }
  }
  if (s.pattern === '깅엄 체크') {
    const t = Math.min(s.thickness, g);
    for (let col = -cols; col <= cols; col++) c.fillRect(cx + col * g - t / 2, 0, t, h);
    for (let row = -rows; row <= rows; row++) c.fillRect(0, cy + row * g - t / 2, w, t);
    c.fillStyle = s.cross;
    for (let col = -cols; col <= cols; col++) {
      for (let row = -rows; row <= rows; row++) c.fillRect(cx + col * g - t / 2, cy + row * g - t / 2, t, t);
    }
  }
}

const makePath = (d: string): Path2D => {
  const p = typeof Path2D !== 'undefined' ? new Path2D(d) : ({} as Path2D);
  (p as unknown as { __d: string }).__d = d;
  return p;
};

function drawMotif(c: CanvasRenderingContext2D, k: string, a: string, b: string) {
  c.fillStyle = a;
  c.strokeStyle = a;
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const circle = (x: number, y: number, r: number, color = a, stroke = false) => {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = color;
    c.strokeStyle = color;
    stroke ? c.stroke() : c.fill();
  };
  const path = (d: string, color = a, stroke = false) => {
    c.fillStyle = color;
    c.strokeStyle = color;
    const p = makePath(d);
    stroke ? c.stroke(p) : c.fill(p);
  };
  if (k === '체리') {
    c.lineWidth = 3;
    c.lineCap = 'round';
    path('M29 74 C39 55 47 31 50 10 M71 74 C69 50 57 31 50 10 M50 10 L49 7', b, true);
    path('M49 17 C32 15 18 29 13 46 C27 42 42 39 49 17 Z', b);
    circle(29, 76, 16, a);
    circle(71, 76, 16, a);
  } else if (k === '딸기') {
    path('M50 23 C29 18 13 28 14 46 C15 66 29 90 42 96 C47 98 53 98 58 96 C71 90 85 66 86 46 C87 28 71 18 50 23');
    c.lineWidth = 10;
    c.lineCap = 'round';
    path('M50 26 Q50 15 53 7', b, true);
    path(
      'M50 26 C36 18 20 19 13 26 C8 34 28 35 45 29 C32 30 28 39 34 42 C41 46 49 33 50 29 C51 33 59 46 66 42 C72 39 68 30 55 29 C72 35 92 34 87 26 C80 19 64 18 50 26 Z',
      b
    );
    c.fillStyle = '#FFFCDB';
    for (const [x, y] of [
      [30, 51],
      [50, 51],
      [70, 51],
      [40, 72],
      [60, 72],
    ]) {
      c.beginPath();
      c.ellipse(x, y, 2.7, 4.2, 0, 0, Math.PI * 2);
      c.fill();
    }
  } else if (k === '비눗방울') {
    c.lineWidth = 2;
    circle(50, 50, 43, a, true);
    c.strokeStyle = b;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(50, 50, 33, 3.65, 4.6);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.arc(50, 50, 36, 0.45, 1);
    c.stroke();
  } else if (k === '리본') {
    // Open, mirrored loops and two softly flared tails, all in the pattern color.
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    path(
      'M50 37 C39 29 24 20 18 25 C9 32 13 46 24 44 C33 43 42 40 50 37 M50 37 C61 29 76 20 82 25 C91 32 87 46 76 44 C67 43 58 40 50 37',
      a,
      true
    );
    path('M45 38 C37 49 34 65 14 72 L17 81 C32 77 38 68 43 57 L53 39 Z', a);
    path('M55 38 C63 49 66 65 86 72 L83 81 C68 77 62 68 57 57 L47 39 Z', a);
    circle(50, 38, 3.5, a);
  } else if (k === '하트') {
    path('M50 91 C-12 51 1 2 30 10 Q45 10 50 27 Q58 4 78 11 C110 27 86 68 50 91');
  } else if (k === '별') {
    // A fuller five-point star with small, symmetric rounded tips and valleys.
    const vertices = Array.from({ length: 10 }, (_, i) => {
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const r = i % 2 ? 27 : 46;
      return { x: 50 + Math.cos(angle) * r, y: 50 + Math.sin(angle) * r };
    });
    const toward = (a: { x: number; y: number }, b: { x: number; y: number }, distance: number) => {
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      return { x: a.x + ((b.x - a.x) * distance) / length, y: a.y + ((b.y - a.y) * distance) / length };
    };
    c.beginPath();
    vertices.forEach((v, i) => {
      const trim = i % 2 ? 2.5 : 4;
      const entry = toward(v, vertices[(i + 9) % 10], trim);
      const exit = toward(v, vertices[(i + 1) % 10], trim);
      if (i === 0) c.moveTo(entry.x, entry.y);
      else c.lineTo(entry.x, entry.y);
      c.quadraticCurveTo(v.x, v.y, exit.x, exit.y);
    });
    c.closePath();
    c.fill();
  } else if (k === '반짝임') {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 12 : 46;
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      c.lineTo(50 + Math.cos(ang) * r, 50 + Math.sin(ang) * r);
    }
    c.closePath();
    c.fill();
  } else if (k === '들꽃' || k === '둥근 꽃' || k === '꽃') {
    const slender = k === '들꽃';
    const distance = slender ? 22 : 24;
    const length = slender ? 24 : 22;
    const width = slender ? 9 : 14;
    c.fillStyle = a;
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      c.beginPath();
      c.ellipse(50 + distance * Math.cos(angle), 50 + distance * Math.sin(angle), length, width, angle, 0, Math.PI * 2);
      c.fill();
    }
    if (!slender) circle(50, 50, 12.5, b);
  } else if (k === '단추') {
    circle(50, 50, 44);
    c.lineWidth = 2;
    circle(50, 50, 35, b, true);
    for (const x of [40, 60]) for (const y of [40, 60]) circle(x, y, 5, b);
  } else if (k === '당근') {
    path('M25 28 Q46 7 71 29 Q78 44 27 96 Q12 93 25 28');
    path('M45 20 L35 2 M49 20 L56 0 M53 23 L76 10', b, true);
    path('M30 39 L46 45 M26 57 L39 62', '#FFFCDB', true);
  } else if (k === '완두콩') {
    path('M4 70 Q34 2 95 25 Q91 87 4 70', b);
    circle(29, 55, 14);
    circle(53, 46, 14);
    circle(77, 38, 13);
  } else if (k === '사탕') {
    const wrapper = makePath(
      'M32 40 C24 32 11 25 4 28 C-1 31 8 36 5 42 C1 47 1 49 5 54 C9 60 -1 67 4 71 C11 75 24 68 32 60 Z'
    );
    const stripes = (phase: number) => {
      c.fillStyle = b;
      for (let y = -70; y < 160; y += 17) {
        c.beginPath();
        c.moveTo(-10, y + phase);
        c.lineTo(110, y + phase - 55);
        c.lineTo(110, y + phase - 47);
        c.lineTo(-10, y + phase + 8);
        c.closePath();
        c.fill();
      }
    };
    // Filled, clipped shapes only: no contour or fold strokes.
    for (const side of [0, 1]) {
      c.save();
      if (side) {
        c.translate(100, 0);
        c.scale(-1, 1);
      }
      c.fillStyle = a;
      c.fill(wrapper);
      c.clip(wrapper);
      c.fillStyle = b;
      for (let y = 24; y < 80; y += 17) c.fillRect(0, y, 100, 8);
      c.restore();
    }
    c.save();
    c.beginPath();
    c.arc(50, 50, 25, 0, Math.PI * 2);
    c.fillStyle = a;
    c.fill();
    c.clip();
    stripes(0);
    c.restore();
  } else if (k === '쿠키') {
    circle(50, 50, 44);
    for (const [x, y] of [
      [30, 30],
      [61, 24],
      [74, 47],
      [51, 52],
      [29, 65],
      [62, 76],
    ]) {
      circle(x, y, 5, b);
    }
  } else if (k === '구름') {
    circle(28, 56, 23);
    circle(48, 40, 28);
    circle(74, 54, 24);
    c.fillStyle = a;
    c.fillRect(27, 50, 48, 29);
  } else if (k === '빗방울') {
    path('M50 3 C44 24 18 48 18 66 A32 32 0 0 0 82 66 C82 49 57 23 50 3');
  }
}

export function layerBounds(layer: RegionLayer, w: number, h: number) {
  const line = layer.boundaryLine ?? (layer.boundary === '사각' ? 0 : 8);
  const requested =
    layer.boundarySize === undefined
      ? layer.boundary === '사각'
        ? 0
        : 35
      : (Math.min(w, h) * (1 - layer.boundarySize / 100)) / 2;
  const inset = Math.max(line / 2, requested);
  const defaultW = Math.max(20, w - 2 * inset);
  const defaultH = Math.max(20, h - 2 * inset);
  const width = layer.width ?? defaultW;
  const height = layer.height ?? defaultH;
  const cx = w / 2 + (layer.offsetX ?? 0);
  const cy = h / 2 + (layer.offsetY ?? 0);
  const rotation = layer.rotation ?? 0;
  return { cx, cy, width, height, rotation, x: cx - width / 2, y: cy - height / 2, inset };
}

export function layerShapeAndAmount(layer: RegionLayer) {
  const scalloped =
    layer.boundary === '연속 스캘럽' || (!!layer.scallopEnabled && ['사각', '타원'].includes(layer.boundary));
  const shape = scalloped
    ? layer.boundary === '타원'
      ? '스캘럽 타원'
      : '연속 스캘럽'
    : layer.boundary === '사각' && (layer.squareRadius ?? 0) > 0
      ? '볼록 라운드'
      : layer.boundary;
  const amount = scalloped
    ? (layer.boundaryScallop ?? 10)
    : layer.boundary === '사선 모따기'
      ? (layer.boundaryChamfer ?? 45)
      : layer.boundary === '사각'
        ? (layer.squareRadius ?? 0)
        : (layer.boundaryRadius ?? (layer.boundary === '볼록 라운드' ? 40 : 45));
  return { shape, amount };
}

export function hasFreeformHandles(points?: FreeformPoint[]): boolean {
  return !!points?.some(
    pt =>
      Math.abs(pt.inX ?? 0) > 1e-4 ||
      Math.abs(pt.inY ?? 0) > 1e-4 ||
      Math.abs(pt.outX ?? 0) > 1e-4 ||
      Math.abs(pt.outY ?? 0) > 1e-4
  );
}

export function drawFreeformPath(
  p: CanvasRenderingContext2D,
  w: number,
  h: number,
  points: FreeformPoint[],
  smooth = false
) {
  p.beginPath();
  const hasHandles = hasFreeformHandles(points);
  if (points.length < (hasHandles ? 2 : 3)) {
    p.rect(0, 0, w, h);
    p.closePath();
    return;
  }
  const pts = points.map(pt => ({
    x: pt.x * w,
    y: pt.y * h,
    inX: (pt.inX ?? 0) * w,
    inY: (pt.inY ?? 0) * h,
    outX: (pt.outX ?? 0) * w,
    outY: (pt.outY ?? 0) * h,
  }));
  if (hasHandles) {
    p.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if (a.outX || a.outY || b.inX || b.inY) {
        p.bezierCurveTo(a.x + a.outX, a.y + a.outY, b.x + b.inX, b.y + b.inY, b.x, b.y);
      } else {
        p.lineTo(b.x, b.y);
      }
    }
    p.closePath();
    return;
  }
  if (!smooth) {
    p.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) p.lineTo(pts[i].x, pts[i].y);
    p.closePath();
    return;
  }
  const last = pts[pts.length - 1];
  p.moveTo((last.x + pts[0].x) / 2, (last.y + pts[0].y) / 2);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    p.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
  }
  p.closePath();
}

export function buildFreeformGeometry(rawPoints: FreeformPoint[], canvasW: number, canvasH: number) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const expand = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (let i = 0; i < rawPoints.length; i++) {
    const a = rawPoints[i];
    const b = rawPoints[(i + 1) % rawPoints.length];
    expand(a.x, a.y);
    const aox = a.outX ?? 0;
    const aoy = a.outY ?? 0;
    const bix = b.inX ?? 0;
    const biy = b.inY ?? 0;
    if (rawPoints.length >= 2 && (aox || aoy || bix || biy)) {
      const steps = 24;
      const c1x = a.x + aox;
      const c1y = a.y + aoy;
      const c2x = b.x + bix;
      const c2y = b.y + biy;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const u = 1 - t;
        const x = u * u * u * a.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * b.x;
        const y = u * u * u * a.y + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * b.y;
        expand(x, y);
      }
    }
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const width = Math.max(24, Math.round(spanX));
  const height = Math.max(24, Math.round(spanY));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const offsetX = Math.round(cx - canvasW / 2);
  const offsetY = Math.round(cy - canvasH / 2);
  const points: FreeformPoint[] = rawPoints.map(pt => ({
    x: spanX < 1 ? 0.5 : (pt.x - minX) / spanX,
    y: spanY < 1 ? 0.5 : (pt.y - minY) / spanY,
    ...(pt.inX || pt.inY
      ? { inX: spanX < 1 ? 0 : (pt.inX ?? 0) / spanX, inY: spanY < 1 ? 0 : (pt.inY ?? 0) / spanY }
      : {}),
    ...(pt.outX || pt.outY
      ? { outX: spanX < 1 ? 0 : (pt.outX ?? 0) / spanX, outY: spanY < 1 ? 0 : (pt.outY ?? 0) / spanY }
      : {}),
  }));
  return { points, width, height, offsetX, offsetY, rotation: 0 };
}

export function layerBoundaryPath(p: CanvasRenderingContext2D, layer: RegionLayer, w: number, h: number) {
  if (layer.boundary === '자유형태' && layer.points && layer.points.length >= (hasFreeformHandles(layer.points) ? 2 : 3)) {
    drawFreeformPath(p, w, h, layer.points, !!layer.freeformSmooth);
    return;
  }
  const { shape, amount } = layerShapeAndAmount(layer);
  boundary(p, w, h, shape, 0, amount);
}

export function toLayerLocal(layer: RegionLayer, w: number, h: number, px: number, py: number) {
  const b = layerBounds(layer, w, h);
  const rad = (-b.rotation * Math.PI) / 180;
  const dx = px - b.cx;
  const dy = py - b.cy;
  const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
  return { lx, ly, bounds: b };
}

export type HandleMode = 'rotate' | 'resize-corner' | 'resize-x' | 'resize-y';

export function hitTestHandle(
  layer: RegionLayer,
  w: number,
  h: number,
  px: number,
  py: number,
  tolerance = 18
): HandleMode | null {
  const { lx, ly, bounds: b } = toLayerLocal(layer, w, h, px, py);
  const hw = b.width / 2;
  const hh = b.height / 2;
  if (Math.hypot(lx, ly + hh + 30) <= tolerance + 4) return 'rotate';
  if (Math.abs(Math.abs(lx) - hw) <= tolerance && Math.abs(Math.abs(ly) - hh) <= tolerance) return 'resize-corner';
  if (b.height >= 50 && Math.abs(Math.abs(lx) - hw) <= tolerance && Math.abs(ly) <= tolerance) return 'resize-x';
  if (b.width >= 50 && Math.abs(lx) <= tolerance && Math.abs(Math.abs(ly) - hh) <= tolerance) return 'resize-y';
  return null;
}

export function isPointInLayer(
  layer: RegionLayer,
  w: number,
  h: number,
  px: number,
  py: number,
  ctx?: CanvasRenderingContext2D
): boolean {
  const { lx, ly, bounds: b } = toLayerLocal(layer, w, h, px, py);
  const line = layer.boundaryLine ?? (layer.boundary === '사각' ? 0 : 8);
  const pad = line / 2;
  if (Math.abs(lx) > b.width / 2 + pad || Math.abs(ly) > b.height / 2 + pad) return false;
  if (ctx) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    layerBoundaryPath(ctx, layer, b.width, b.height);
    const tx = lx + b.width / 2;
    const ty = ly + b.height / 2;
    let hit = ctx.isPointInPath(tx, ty);
    if (!hit && line > 0) {
      ctx.lineWidth = line;
      ctx.lineJoin = 'round';
      hit = ctx.isPointInStroke(tx, ty);
    }
    ctx.restore();
    return hit;
  }
  if (layer.boundary === '타원') {
    return (lx / (b.width / 2 + pad)) ** 2 + (ly / (b.height / 2 + pad)) ** 2 <= 1;
  }
  return true;
}

export function hitTestLayer(
  s: Scene,
  px: number,
  py: number,
  ctx?: CanvasRenderingContext2D
): RegionLayer | null {
  const [w, h] = dimensions(s);
  for (let i = s.layers.length - 1; i >= 0; i--) {
    const layer = s.layers[i];
    if (layer.visible === false) continue;
    if (isPointInLayer(layer, w, h, px, py, ctx)) return layer;
  }
  return null;
}

export function render(c: CanvasRenderingContext2D, s: Scene) {
  const [w, h] = dimensions(s);
  c.clearRect(0, 0, w, h);

  if (s.background.visible !== false) {
    c.fillStyle = s.background.bg;
    c.fillRect(0, 0, w, h);
    pattern(c, s.background, w, h);
  }

  for (const layer of s.layers) {
    if (layer.visible === false) continue;
    const b = layerBounds(layer, w, h);

    c.save();
    c.translate(b.cx, b.cy);
    if (b.rotation) c.rotate((b.rotation * Math.PI) / 180);
    c.translate(-b.width / 2, -b.height / 2);

    c.save();
    layerBoundaryPath(c, layer, b.width, b.height);
    c.clip();
    c.fillStyle = layer.bg;
    c.fillRect(0, 0, b.width, b.height);
    pattern(c, layer, b.width, b.height);
    c.restore();

    const line = layer.boundaryLine ?? (layer.boundary === '사각' ? 0 : 8);
    if (line > 0) {
      layerBoundaryPath(c, layer, b.width, b.height);
      c.lineWidth = line;
      c.lineJoin = 'round';
      c.strokeStyle = layer.border;
      c.stroke();
    }

    c.restore();
  }
}

type SvgMat = [number, number, number, number, number, number];

function createSvgContext(w: number, h: number) {
  const n = (v: number) => {
    const r = Math.round(v * 1000) / 1000;
    return Object.is(r, -0) ? '0' : String(r);
  };
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const mul = (m1: SvgMat, m2: SvgMat): SvgMat => [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
  const inv = (m: SvgMat): SvgMat => {
    const det = m[0] * m[3] - m[1] * m[2] || 1;
    return [
      m[3] / det,
      -m[1] / det,
      -m[2] / det,
      m[0] / det,
      (m[2] * m[5] - m[3] * m[4]) / det,
      (m[1] * m[4] - m[0] * m[5]) / det,
    ];
  };
  const apply = (m: SvgMat, x: number, y: number): [number, number] => [
    m[0] * x + m[2] * y + m[4],
    m[1] * x + m[3] * y + m[5],
  ];
  const tfAttr = (m: SvgMat) =>
    Math.abs(m[0] - 1) < 1e-6 &&
    Math.abs(m[1]) < 1e-6 &&
    Math.abs(m[2]) < 1e-6 &&
    Math.abs(m[3] - 1) < 1e-6 &&
    Math.abs(m[4]) < 1e-6 &&
    Math.abs(m[5]) < 1e-6
      ? ''
      : ` transform="matrix(${n(m[0])} ${n(m[1])} ${n(m[2])} ${n(m[3])} ${n(m[4])} ${n(m[5])})"`;

  type Frame = {
    ctm: SvgMat;
    fillStyle: string;
    strokeStyle: string;
    lineWidth: number;
    lineCap: string;
    lineJoin: string;
    clipDepth: number;
  };

  let state: Frame = {
    ctm: [1, 0, 0, 1, 0, 0],
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    clipDepth: 0,
  };
  const stack: Frame[] = [];
  const defs: string[] = [];
  const body: string[] = [];
  let clipId = 0;

  let pathOrigin: SvgMat = [1, 0, 0, 1, 0, 0];
  let cmds: string[] = [];
  let curPt: [number, number] | null = null;
  let subStart: [number, number] | null = null;

  const delta = () => mul(inv(pathOrigin), state.ctm);
  const pathStr = (p2d?: Path2D) =>
    p2d ? (p2d as unknown as { __d?: string }).__d ?? '' : cmds.join(' ');
  const pathCtm = (p2d?: Path2D) => (p2d ? state.ctm : pathOrigin);

  const ctx = {
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(v: string) {
      state.fillStyle = String(v);
    },
    get strokeStyle() {
      return state.strokeStyle;
    },
    set strokeStyle(v: string) {
      state.strokeStyle = String(v);
    },
    get lineWidth() {
      return state.lineWidth;
    },
    set lineWidth(v: number) {
      state.lineWidth = v;
    },
    get lineCap() {
      return state.lineCap;
    },
    set lineCap(v: string) {
      state.lineCap = v;
    },
    get lineJoin() {
      return state.lineJoin;
    },
    set lineJoin(v: string) {
      state.lineJoin = v;
    },
    save() {
      stack.push(state);
      state = { ...state, ctm: [...state.ctm] as SvgMat, clipDepth: 0 };
    },
    restore() {
      const prev = stack.pop();
      if (!prev) return;
      // Only close clips opened since the matching save, never the parent layer.
      for (let i = 0; i < state.clipDepth; i++) body.push('</g>');
      state = prev;
    },
    translate(x: number, y: number) {
      state.ctm = mul(state.ctm, [1, 0, 0, 1, x, y]);
    },
    rotate(rad: number) {
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      state.ctm = mul(state.ctm, [c, s, -s, c, 0, 0]);
    },
    scale(sx: number, sy: number) {
      state.ctm = mul(state.ctm, [sx, 0, 0, sy, 0, 0]);
    },
    clearRect() {},
    fillRect(x: number, y: number, rw: number, rh: number) {
      body.push(
        `<rect x="${n(x)}" y="${n(y)}" width="${n(rw)}" height="${n(rh)}" fill="${esc(state.fillStyle)}"${tfAttr(state.ctm)}/>`
      );
    },
    beginPath() {
      pathOrigin = [...state.ctm] as SvgMat;
      cmds = [];
      curPt = null;
      subStart = null;
    },
    closePath() {
      if (cmds.length) cmds.push('Z');
      curPt = subStart;
    },
    moveTo(x: number, y: number) {
      const p = apply(delta(), x, y);
      cmds.push(`M${n(p[0])} ${n(p[1])}`);
      curPt = p;
      subStart = p;
    },
    lineTo(x: number, y: number) {
      const p = apply(delta(), x, y);
      cmds.push(`${curPt ? 'L' : 'M'}${n(p[0])} ${n(p[1])}`);
      if (!subStart) subStart = p;
      curPt = p;
    },
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
      const m = delta();
      const cp = apply(m, cpx, cpy);
      const p = apply(m, x, y);
      cmds.push(`Q${n(cp[0])} ${n(cp[1])} ${n(p[0])} ${n(p[1])}`);
      curPt = p;
    },
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) {
      const m = delta();
      const c1 = apply(m, cp1x, cp1y);
      const c2 = apply(m, cp2x, cp2y);
      const p = apply(m, x, y);
      cmds.push(`C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(p[0])} ${n(p[1])}`);
      curPt = p;
    },
    rect(x: number, y: number, rw: number, rh: number) {
      const m = delta();
      const p1 = apply(m, x, y);
      const p2 = apply(m, x + rw, y);
      const p3 = apply(m, x + rw, y + rh);
      const p4 = apply(m, x, y + rh);
      cmds.push(`M${n(p1[0])} ${n(p1[1])} L${n(p2[0])} ${n(p2[1])} L${n(p3[0])} ${n(p3[1])} L${n(p4[0])} ${n(p4[1])} Z`);
      curPt = p1;
      subStart = p1;
    },
    roundRect(x: number, y: number, rw: number, rh: number, r = 0) {
      const rad = Math.min(Math.max(0, typeof r === 'number' ? r : 0), Math.min(rw, rh) / 2);
      if (rad <= 0) {
        ctx.rect(x, y, rw, rh);
        return;
      }
      const m = delta();
      const pt = (px: number, py: number) => apply(m, px, py);
      const sx = Math.hypot(m[0], m[1]);
      const sy = Math.hypot(m[2], m[3]);
      const rx = rad * sx;
      const ry = rad * sy;
      const p0 = pt(x + rad, y);
      const p1 = pt(x + rw - rad, y);
      const p2 = pt(x + rw, y + rad);
      const p3 = pt(x + rw, y + rh - rad);
      const p4 = pt(x + rw - rad, y + rh);
      const p5 = pt(x + rad, y + rh);
      const p6 = pt(x, y + rh - rad);
      const p7 = pt(x, y + rad);
      cmds.push(
        `M${n(p0[0])} ${n(p0[1])} L${n(p1[0])} ${n(p1[1])} A${n(rx)} ${n(ry)} 0 0 1 ${n(p2[0])} ${n(p2[1])} ` +
          `L${n(p3[0])} ${n(p3[1])} A${n(rx)} ${n(ry)} 0 0 1 ${n(p4[0])} ${n(p4[1])} ` +
          `L${n(p5[0])} ${n(p5[1])} A${n(rx)} ${n(ry)} 0 0 1 ${n(p6[0])} ${n(p6[1])} ` +
          `L${n(p7[0])} ${n(p7[1])} A${n(rx)} ${n(ry)} 0 0 1 ${n(p0[0])} ${n(p0[1])} Z`
      );
      curPt = p0;
      subStart = p0;
    },
    arc(cx: number, cy: number, r: number, start: number, end: number, ccw = false) {
      ctx.ellipse(cx, cy, r, r, 0, start, end, ccw);
    },
    ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, start: number, end: number, ccw = false) {
      const m = delta();
      const sx = Math.hypot(m[0], m[1]);
      const sy = Math.hypot(m[2], m[3]);
      const erx = rx * sx;
      const ery = ry * sy;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const localPt = (t: number) => {
        const ex = rx * Math.cos(t);
        const ey = ry * Math.sin(t);
        return apply(m, cx + ex * cosR - ey * sinR, cy + ex * sinR + ey * cosR);
      };
      const rotDeg = (rot * 180) / Math.PI;
      const rawSpan = ccw ? start - end : end - start;
      if (Math.abs(rawSpan) >= Math.PI * 2 - 1e-4) {
        const a = localPt(start);
        const mid = localPt(start + Math.PI);
        cmds.push(
          `${curPt ? 'L' : 'M'}${n(a[0])} ${n(a[1])} ` +
            `A${n(erx)} ${n(ery)} ${n(rotDeg)} 1 ${ccw ? 0 : 1} ${n(mid[0])} ${n(mid[1])} ` +
            `A${n(erx)} ${n(ery)} ${n(rotDeg)} 1 ${ccw ? 0 : 1} ${n(a[0])} ${n(a[1])}`
        );
        if (!subStart) subStart = a;
        curPt = a;
        return;
      }
      const p1 = localPt(start);
      const p2 = localPt(end);
      const span = ((rawSpan % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const largeArc = span > Math.PI ? 1 : 0;
      const sweep = ccw ? 0 : 1;
      if (!curPt) {
        cmds.push(`M${n(p1[0])} ${n(p1[1])}`);
        subStart = p1;
      } else if (Math.hypot(curPt[0] - p1[0], curPt[1] - p1[1]) > 1e-2) {
        cmds.push(`L${n(p1[0])} ${n(p1[1])}`);
      }
      cmds.push(`A${n(erx)} ${n(ery)} ${n(rotDeg)} ${largeArc} ${sweep} ${n(p2[0])} ${n(p2[1])}`);
      curPt = p2;
    },
    fill(p2d?: Path2D) {
      const d = pathStr(p2d);
      if (!d) return;
      body.push(`<path d="${d}" fill="${esc(state.fillStyle)}"${tfAttr(pathCtm(p2d))}/>`);
    },
    stroke(p2d?: Path2D) {
      const d = pathStr(p2d);
      if (!d) return;
      const cap = state.lineCap !== 'butt' ? ` stroke-linecap="${state.lineCap}"` : '';
      const join = state.lineJoin !== 'miter' ? ` stroke-linejoin="${state.lineJoin}"` : '';
      body.push(
        `<path d="${d}" fill="none" stroke="${esc(state.strokeStyle)}" stroke-width="${n(state.lineWidth)}"${cap}${join}${tfAttr(pathCtm(p2d))}/>`
      );
    },
    clip(p2d?: Path2D) {
      const d = pathStr(p2d);
      if (!d) return;
      const id = `clip-${++clipId}`;
      defs.push(`<clipPath id="${id}" clipPathUnits="userSpaceOnUse"><path d="${d}"${tfAttr(pathCtm(p2d))}/></clipPath>`);
      body.push(`<g clip-path="url(#${id})">`);
      state.clipDepth++;
    },
  };

  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    toString() {
      const artboard = `<clipPath id="artboard" clipPathUnits="userSpaceOnUse"><rect width="${w}" height="${h}"/></clipPath>`;
      const defsBlock = `<defs>${artboard}${defs.join('')}</defs>`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defsBlock}<g clip-path="url(#artboard)">${body.join('')}</g></svg>`;
    },
  };
}

export function sceneToSVG(s: Scene): string {
  const [w, h] = dimensions(s);
  const svg = createSvgContext(w, h);
  render(svg.ctx, s);
  return svg.toString();
}
