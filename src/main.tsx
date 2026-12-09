import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Scene,
  PatternSettings,
  RegionLayer,
  HandleMode,
  example,
  createLayer,
  migrateScene,
  hasFreeformHandles,
  layerBounds,
  buildFreeformGeometry,
  drawFreeformPath,
  hitTestHandle,
  hitTestLayer,
  motifs,
  outlines,
  render,
  sceneToSVG,
  drawPatternMotif,
  dimensions,
  canvasRatios,
} from './engine';
import { memberIds, selectionProxy, transformSelection } from './groups';
import colors from './colors.json';
import './style.css';

const names = [
  '파랑·청록',
  '선명한 노랑',
  '선명한 빨강·분홍',
  '옅은 분홍·살구',
  '옅은 노랑·연두',
  '밝은 저채도색',
  '중간 밝기의 분홍',
  '기타 채집색',
];
const reps = [
  ['#4EB3E4', '#C9DBF0', '#0283B2', '#048DEE'],
  ['#FDEB38', '#FBCB0C', '#EDE88C', '#DED50C'],
  ['#F02134', '#E03975', '#D30304', '#FE4B5E'],
  ['#F8C4B6', '#FDBAD4', '#F6C9DD', '#F7D0B6'],
  ['#F3F0C1', '#FADCA9', '#FFFCDB', '#E0F7D8'],
  ['#E8E8E6', '#E0D8CB', '#CBF5E7', '#DFDBE7'],
  ['#ED799C', '#EF859B', '#E976A9', '#F775A4'],
];

const patternTiles = ['없음', '핀도트', '스트라이프', '깅엄 체크', '체커보드', '장식 패턴'];
const patternShortName = (p: string) =>
  p === '장식 패턴' ? '장식' : p === '깅엄 체크' ? '깅엄' : p === '스트라이프' ? '줄무늬' : p === '체커보드' ? '체커' : p;

function Icon({ name }: { name: string }) {
  const paths: Record<string, React.ReactNode> = {
    undo: (
      <>
        <path d="m8 5-5 5 5 5" />
        <path d="M3 10h11a6 6 0 0 1 0 12" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-4-4 4 4 4-4M4 17v4h16v-4" />
      </>
    ),
    mark: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <circle cx="17.5" cy="6.5" r="3.5" />
        <path d="m6.5 14 4 7h-8Z" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
        <circle cx="12" cy="12" r="2.8" />
      </>
    ),
    eyeOff: (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a16.8 16.8 0 0 1-3.3 3.9" />
        <path d="M6.4 8.2C3.8 10 2 12 2 12s3.5 6 10 6c1.5 0 2.9-.3 4.1-.8" />
      </>
    ),
    up: <path d="m6 14 6-6 6 6" />,
    down: <path d="m6 10 6 6 6-6" />,
    plus: <path d="M12 5v14M5 12h14" />,
    pen: (
      <>
        <path d="m12 19 7-7 3 3-7 7-3-3Z" />
        <path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5Z" />
        <path d="m2 2 7.586 7.586" />
        <circle cx="11" cy="11" r="2" />
      </>
    ),
    grip: (
      <>
        <circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none" />
      </>
    ),
    copy: (
      <>
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16" />
        <path d="M9 7V4h6v3" />
        <path d="M6 7l1 13h10l1-13" />
      </>
    ),
    save: (
      <>
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
        <path d="M17 21v-8H7v8M7 3v5h8" />
      </>
    ),
    folder: (
      <>
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      </>
    ),
    upload: (
      <>
        <path d="M12 15V3m-4 4 4-4 4 4M4 17v4h16v-4" />
      </>
    ),
  };
  return (
    <svg
      className="ui-icon"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function Mini({ kind }: { kind: string }) {
  const r = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = r.current!.getContext('2d')!;
    c.clearRect(0, 0, 100, 100);
    drawPatternMotif(c, kind, 50, 50, 70, '#666666', '#B8B8B8');
  }, [kind]);
  return <canvas ref={r} width={100} height={100} />;
}

type SavedProject = {
  id: string;
  name: string;
  updatedAt: number;
  scene: Scene;
};

function ProjectThumb({ scene }: { scene: Scene }) {
  const r = useRef<HTMLCanvasElement>(null);
  const [w, h] = dimensions(scene);
  useEffect(() => {
    const el = r.current;
    if (!el) return;
    const c = el.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, el.width, el.height);
    c.scale(el.width / w, el.height / h);
    render(c, scene);
  }, [scene, w, h]);
  const maxSide = 140;
  const tw = w >= h ? maxSide : Math.round((maxSide * w) / h);
  const th = h >= w ? maxSide : Math.round((maxSide * h) / w);
  return <canvas ref={r} width={tw} height={th} />;
}

function loadSavedProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem('uyeon-projects');
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .filter(p => p && typeof p.id === 'string' && p.scene)
      .map(p => ({
        id: p.id,
        name: String(p.name || '이름 없는 조합'),
        updatedAt: Number(p.updatedAt || Date.now()),
        scene: migrateScene(p.scene),
      }));
  } catch {
    return [];
  }
}

function loadCurrentProjectMeta(): { id: string | null; name: string } {
  try {
    const raw = localStorage.getItem('uyeon-current-project');
    if (!raw) return { id: null, name: '이름 없는 조합' };
    const parsed = JSON.parse(raw);
    return {
      id: typeof parsed?.id === 'string' ? parsed.id : null,
      name: typeof parsed?.name === 'string' && parsed.name ? parsed.name : '이름 없는 조합',
    };
  } catch {
    return { id: null, name: '이름 없는 조합' };
  }
}

const safeFileName = (name: string) => (name.trim() || '우연의-선반').replace(/[\\/:*?"<>|]/g, '-');

function loadInitialScene(): Scene {
  try {
    const raw = localStorage.getItem('uyeon-scene');
    if (!raw) return example(0);
    const parsed = JSON.parse(raw);
    if (parsed?.items?.length && !localStorage.getItem('uyeon-before-motif-pattern')) {
      localStorage.setItem('uyeon-before-motif-pattern', raw);
    }
    return migrateScene(parsed);
  } catch {
    return example(0);
  }
}

type PenAnchor = {
  x: number;
  y: number;
  inX: number;
  inY: number;
  outX: number;
  outY: number;
};

type DrawingState = {
  targetId: 'new' | string;
  points: PenAnchor[];
  hover?: { x: number; y: number };
  draggingIdx?: number;
  closingDrag?: boolean;
};

const canClosePen = (pts: PenAnchor[]) =>
  pts.length >= 3 || (pts.length === 2 && hasFreeformHandles(pts));

function App() {
  const [s, set] = useState<Scene>(loadInitialScene);
  const [projects, setProjects] = useState<SavedProject[]>(loadSavedProjects);
  const [projectMeta, setProjectMeta] = useState(loadCurrentProjectMeta);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [activeLayerId, setActiveLayerId] = useState<string>(() => s.layers.at(-1)?.id ?? 'background');
  const [multiIds, setMultiIds] = useState<string[]>([]);
  const [multiSelect, setMultiSelect] = useState(false);
  const [renaming, setRenaming] = useState<{id: string; group: boolean; value: string} | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());
  const [mobile, setMobile] = useState('소재');
  const [role, setRole] = useState('바탕');
  const [colorTab, setColorTab] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [source, setSource] = useState('색 견본을 선택하면 출처 도판이 나타납니다.');
  const [notice, notify] = useState('');
  const [history, setHistory] = useState<Scene[]>([]);
  const [cursor, setCursor] = useState('default');
  const [drawing, setDrawing] = useState<DrawingState | null>(null);
  const [layerDrop, setLayerDrop] = useState<{ id: string; dropDisplayIdx: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layerListRef = useRef<HTMLDivElement>(null);
  const latestSceneRef = useRef(s);
  latestSceneRef.current = s;
  const layerDragRef = useRef<{ id: string; startY: number; active: boolean; dropDisplayIdx: number } | null>(null);
  const snapRef = useRef<{ x?: boolean; y?: boolean }>({});
  const drag = useRef<{
    x: number;
    y: number;
    layer: RegionLayer;
    bounds: ReturnType<typeof layerBounds>;
    scene: Scene;
    mode: 'move' | HandleMode;
    changed: boolean;
    ids?: string[];
  } | null>(null);

  const [w, h] = dimensions(s);
  const currentLayer = s.layers.find(l => l.id === activeLayerId) ?? null;
  const selectedIds = Array.from(new Set((multiIds.includes(activeLayerId) ? multiIds : [activeLayerId]).flatMap(id => memberIds(s, id))));
  const interactionLayer = selectedIds.length > 1 ? selectionProxy(s, selectedIds) : currentLayer;
  const isBackground = activeLayerId === 'background' || !currentLayer;
  const activePattern: PatternSettings = currentLayer ?? s.background;

  const selectedColor = (
    role === '바탕'
      ? activePattern.bg
      : role === '패턴'
        ? activePattern.ink
        : role === '교차부'
          ? activePattern.cross
          : role === '모티브 보조색'
            ? (activePattern.motifAccent ?? '#33845B')
            : role === '영역 테두리' && currentLayer
              ? currentLayer.border
              : activePattern.bg
  ).toUpperCase();

  const paletteGroup = colors.filter(c => c.cluster === (colorTab === 7 ? -1 : colorTab + 1));
  const representatives = colorTab === 7 ? [] : reps[colorTab];
  const paletteColors = [
    ...paletteGroup
      .filter(c => representatives.includes(c.hex))
      .sort((a, b) => representatives.indexOf(a.hex) - representatives.indexOf(b.hex)),
    ...paletteGroup.filter(c => !representatives.includes(c.hex)),
  ];

  useEffect(() => {
    if (isBackground && role === '영역 테두리') setRole('바탕');
  }, [isBackground, role]);

  useEffect(() => {
    if (activeLayerId !== 'background' && !s.layers.some(l => l.id === activeLayerId)) {
      setActiveLayerId(s.layers.at(-1)?.id ?? 'background');
    }
  }, [s.layers, activeLayerId]);

  useEffect(() => {
    if (paletteOpen) {
      document.getElementById('color-tab-' + colorTab)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [colorTab, paletteOpen]);

  const commit = (next: Scene) => {
    setHistory(v => [...v.slice(-59), s]);
    set(next);
  };
  const patch = (v: Partial<Scene>) => commit({ ...s, ...v });
  const patchBackground = (v: Partial<Scene['background']>) =>
    commit({ ...s, background: { ...s.background, ...v } });
  const patchLayer = (id: string, v: Partial<RegionLayer>) =>
    commit({ ...s, layers: s.layers.map(l => (l.id === id ? { ...l, ...v } : l)) });
  const patchActivePattern = (v: Partial<PatternSettings>) =>
    currentLayer ? patchLayer(currentLayer.id, v) : patchBackground(v);

  const undo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    set(prev);
    setHistory(history.slice(0, -1));
    if (activeLayerId !== 'background' && !prev.layers.some(l => l.id === activeLayerId)) {
      setActiveLayerId(prev.layers.at(-1)?.id ?? 'background');
    }
  };

  const selectLayer = (id: string, additive = false) => {
    const ids = memberIds(s, id);
    if (additive && id !== 'background') {
      const next = ids.every(key => selectedIds.includes(key)) ? selectedIds.filter(key => !ids.includes(key)) : [...selectedIds, ...ids];
      setMultiIds(next);setActiveLayerId(next.at(-1)??'background');setDrawing(null);return;
    }
    setMultiIds(ids);
    setDrawing(null);
    setActiveLayerId(id);
    if (id === 'background' && role === '영역 테두리') setRole('바탕');
  };

  const groupSelection = () => {
    if (selectedIds.length < 2) return;
    const groupId = crypto.randomUUID();
    commit({...s, layers:s.layers.map(l=>selectedIds.includes(l.id)?{...l,groupId,groupName:undefined}:l)});
    setMultiIds(selectedIds);setMultiSelect(false);notify(`${selectedIds.length}개 요소를 그룹으로 묶었습니다.`);
  };
  const ungroupSelection = () => {
    commit({...s,layers:s.layers.map(l=>selectedIds.includes(l.id)?{...l,groupId:undefined,groupName:undefined}:l)});
    setMultiIds(selectedIds);notify('그룹을 해제했습니다.');
  };

  const nextLayerName = (prefix: string) => {
    const re = new RegExp(`^${prefix}\\s+(\\d+)`);
    const existingNums = s.layers
      .map(l => re.exec(l.name ?? '')?.[1])
      .filter(Boolean)
      .map(Number);
    return `${prefix} ${existingNums.length ? Math.max(...existingNums) + 1 : s.layers.length + 1}`;
  };

  const addLayer = () => {
    setDrawing(null);
    const refSize = currentLayer?.boundarySize ?? 84;
    const nextSize = Math.max(28, Math.min(88, refSize - 12));
    const fill = s.layers.length % 2 === 0 ? '#FFFFFF' : '#FFFCDB';
    const next = createLayer({
      name: nextLayerName('영역'),
      boundary: '사각',
      boundarySize: nextSize,
      boundaryLine: 8,
      border: '#4EB3E4',
      bg: fill,
      pattern: '없음',
    });
    commit({ ...s, layers: [...s.layers, next] });
    setActiveLayerId(next.id);
  };

  const startDrawing = (targetId: 'new' | string) => {
    setPaletteOpen(false);
    setDrawing({
      targetId,
      points: [],
    });
  };

  const finishDrawing = (overridePoints?: PenAnchor[]) => {
    if (!drawing) return;
    const rawPts = overridePoints ?? drawing.points;
    if (!canClosePen(rawPts)) return;
    const geom = buildFreeformGeometry(rawPts, w, h);
    if (drawing.targetId === 'new') {
      const fill = s.layers.length % 2 === 0 ? '#FFFFFF' : '#FFFCDB';
      const next = createLayer({
        name: nextLayerName('자유형태'),
        boundary: '자유형태',
        freeformSmooth: false,
        ...geom,
        boundaryLine: 8,
        border: '#4EB3E4',
        bg: fill,
        pattern: '없음',
      });
      commit({ ...s, layers: [...s.layers, next] });
      setActiveLayerId(next.id);
    } else {
      patchLayer(drawing.targetId, {
        boundary: '자유형태',
        freeformSmooth: false,
        ...geom,
      });
      setActiveLayerId(drawing.targetId);
    }
    setDrawing(null);
  };

  const duplicateLayer = (id: string) => {
    if (selectedIds.includes(id) && selectedIds.length > 1) {
      const groups = new Map<string,string>();
      const copies=s.layers.filter(l=>selectedIds.includes(l.id)).map(l=>{
        if(l.groupId&&!groups.has(l.groupId))groups.set(l.groupId,crypto.randomUUID());
        return {...l,id:crypto.randomUUID(),groupId:l.groupId?groups.get(l.groupId):undefined,name:(l.name??'영역')+' 복제',offsetX:(l.offsetX??0)+24,offsetY:(l.offsetY??0)+24};
      });
      commit({...s,layers:[...s.layers,...copies]});setMultiIds(copies.map(l=>l.id));setActiveLayerId(copies.at(-1)!.id);return;
    }
    const idx = s.layers.findIndex(l => l.id === id);
    if (idx < 0) return;
    const orig = s.layers[idx];
    const copy: RegionLayer = {
      ...orig,
      id: crypto.randomUUID(),
      name: `${orig.name || `영역 ${idx + 1}`} 복제`,
      offsetX: (orig.offsetX ?? 0) + 24,
      offsetY: (orig.offsetY ?? 0) + 24,
    };
    const layers = [...s.layers];
    layers.splice(idx + 1, 0, copy);
    commit({ ...s, layers });
    setActiveLayerId(copy.id);
  };

  const removeLayer = (id: string) => {
    if(selectedIds.includes(id)&&selectedIds.length>1){commit({...s,layers:s.layers.filter(l=>!selectedIds.includes(l.id))});setMultiIds([]);setActiveLayerId('background');return;}

    const idx = s.layers.findIndex(l => l.id === id);
    if (idx < 0) return;
    const layers = s.layers.filter(l => l.id !== id);
    commit({ ...s, layers });
    if (activeLayerId === id) {
      setActiveLayerId(layers[Math.min(idx, layers.length - 1)]?.id ?? 'background');
    }
  };

  const moveLayer = (id: string, delta: 1 | -1) => {
    const idx = s.layers.findIndex(l => l.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= s.layers.length) return;
    const layers = [...s.layers];
    [layers[idx], layers[target]] = [layers[target], layers[idx]];
    commit({ ...s, layers });
  };

  const toggleVisible = (id: string) => {
    if (id === 'background') {
      patchBackground({ visible: !(s.background.visible !== false) });
    } else {
      const target = s.layers.find(l => l.id === id);
      if (target) patchLayer(id, { visible: !(target.visible !== false) });
    }
  };

  const reorderLayerByDisplayIdx = (id: string, dropDisplayIdx: number) => {
    const scene = latestSceneRef.current;
    const display = [...scene.layers].reverse();
    const origIdx = display.findIndex(l => l.id === id);
    if (origIdx < 0) return;
    const targetIdx = dropDisplayIdx > origIdx ? dropDisplayIdx - 1 : dropDisplayIdx;
    if (targetIdx === origIdx) return;
    const [item] = display.splice(origIdx, 1);
    display.splice(targetIdx, 0, item);
    const nextLayers = display.reverse();
    setHistory(v => [...v.slice(-59), scene]);
    set({ ...scene, layers: nextLayers });
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ld = layerDragRef.current;
      if (!ld) return;
      if (!ld.active && Math.abs(e.clientY - ld.startY) > 5) {
        ld.active = true;
      }
      if (!ld.active) return;
      const listEl = layerListRef.current;
      if (!listEl) return;
      const rows = Array.from(listEl.querySelectorAll<HTMLElement>('[data-order-index]'));
      let dropIdx = latestSceneRef.current.layers.length;
      for (const row of rows) {
        const rect = row.getBoundingClientRect();
        if (!row.getClientRects().length) continue;
        if (e.clientY < rect.top + rect.height / 2) {
          dropIdx = Number(row.dataset.orderIndex);
          break;
        }
      }
      ld.dropDisplayIdx = dropIdx;
      setLayerDrop({ id: ld.id, dropDisplayIdx: dropIdx });
    };
    const onUp = () => {
      const ld = layerDragRef.current;
      if (!ld) return;
      if (ld.active) reorderLayerByDisplayIdx(ld.id, ld.dropDisplayIdx);
      layerDragRef.current = null;
      setLayerDrop(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // Render canvas + selection overlay / freeform drawing preview
  useEffect(() => {
    try {
      localStorage.setItem('uyeon-scene', JSON.stringify(s));
    } catch {}
    const c = canvas.current!.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const renderScene =
      drawing && drawing.targetId !== 'new'
        ? { ...s, layers: s.layers.filter(l => l.id !== drawing.targetId) }
        : s;
    render(c, renderScene);

    if (drawing) {
      const pts = drawing.points;
      const hover = drawing.hover;
      const closeable = canClosePen(pts);
      const nearStart = closeable && !drawing.closingDrag && drawing.draggingIdx === undefined && hover && Math.hypot(hover.x - pts[0].x, hover.y - pts[0].y) <= 16;

      if (pts.length >= 2) {
        c.save();
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          if (a.outX || a.outY || b.inX || b.inY) {
            c.bezierCurveTo(a.x + a.outX, a.y + a.outY, b.x + b.inX, b.y + b.inY, b.x, b.y);
          } else {
            c.lineTo(b.x, b.y);
          }
        }
        if (drawing.closingDrag) {
          const a = pts[pts.length - 1];
          const b = pts[0];
          c.bezierCurveTo(a.x + a.outX, a.y + a.outY, b.x + b.inX, b.y + b.inY, b.x, b.y);
          c.closePath();
          c.fillStyle = 'rgba(82, 92, 211, 0.1)';
          c.fill();
        } else if (closeable) {
          c.save();
          c.closePath();
          c.fillStyle = 'rgba(82, 92, 211, 0.08)';
          c.fill();
          c.restore();
        }
        c.strokeStyle = '#525CD3';
        c.lineWidth = 2.5;
        c.lineJoin = 'round';
        c.stroke();
        c.restore();
      }

      // Rubber-band Bezier preview to hover cursor
      if (hover && pts.length >= 1 && drawing.draggingIdx === undefined && !drawing.closingDrag) {
        const last = pts[pts.length - 1];
        const target = nearStart ? pts[0] : { x: hover.x, y: hover.y, inX: 0, inY: 0 };
        c.save();
        c.beginPath();
        c.setLineDash([6, 5]);
        c.moveTo(last.x, last.y);
        if (last.outX || last.outY || target.inX || target.inY) {
          c.bezierCurveTo(
            last.x + last.outX,
            last.y + last.outY,
            target.x + target.inX,
            target.y + target.inY,
            target.x,
            target.y
          );
        } else {
          c.lineTo(target.x, target.y);
        }
        c.strokeStyle = 'rgba(82, 92, 211, 0.72)';
        c.lineWidth = 2;
        c.stroke();
        c.setLineDash([]);
        c.restore();
      }

      // Draw Bezier handle stems & knobs
      pts.forEach((pt, idx) => {
        const isActive =
          idx === drawing.draggingIdx ||
          idx === pts.length - 1 ||
          (drawing.closingDrag && idx === 0);
        const drawHandle = (hx: number, hy: number) => {
          if (!hx && !hy) return;
          c.save();
          c.beginPath();
          c.moveTo(pt.x, pt.y);
          c.lineTo(pt.x + hx, pt.y + hy);
          c.strokeStyle = isActive ? '#525CD3' : 'rgba(82, 92, 211, 0.4)';
          c.lineWidth = 1.4;
          c.stroke();
          c.beginPath();
          c.arc(pt.x + hx, pt.y + hy, isActive ? 4.2 : 3.2, 0, Math.PI * 2);
          c.fillStyle = isActive ? '#525CD3' : '#ffffff';
          c.fill();
          c.strokeStyle = isActive ? '#ffffff' : 'rgba(82, 92, 211, 0.6)';
          c.lineWidth = 1.4;
          c.stroke();
          c.restore();
        };
        drawHandle(pt.inX, pt.inY);
        drawHandle(pt.outX, pt.outY);
      });

      // Draw Illustrator-style square anchor points
      pts.forEach((pt, idx) => {
        c.save();
        if (idx === 0 && nearStart) {
          c.beginPath();
          c.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
          c.strokeStyle = '#525CD3';
          c.lineWidth = 2;
          c.stroke();
        }
        const sz = idx === 0 ? 8 : 7;
        c.fillStyle = idx === 0 && nearStart ? '#525CD3' : '#ffffff';
        c.strokeStyle = '#525CD3';
        c.lineWidth = 2;
        c.fillRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
        c.strokeRect(pt.x - sz / 2, pt.y - sz / 2, sz, sz);
        c.restore();
      });
      return;
    }

    if (interactionLayer && interactionLayer.visible !== false) {
      const b = layerBounds(interactionLayer!, w, h);

      // Center snap guides while dragging
      if (snapRef.current.x || snapRef.current.y) {
        c.save();
        c.strokeStyle = 'rgba(82, 92, 211, 0.45)';
        c.lineWidth = 1.5;
        c.setLineDash([5, 5]);
        if (snapRef.current.x) {
          c.beginPath();
          c.moveTo(w / 2, 0);
          c.lineTo(w / 2, h);
          c.stroke();
        }
        if (snapRef.current.y) {
          c.beginPath();
          c.moveTo(0, h / 2);
          c.lineTo(w, h / 2);
          c.stroke();
        }
        c.restore();
      }

      c.save();
      c.translate(b.cx, b.cy);
      c.rotate((b.rotation * Math.PI) / 180);
      const hw = b.width / 2;
      const hh = b.height / 2;
      c.strokeStyle = '#525CD3';
      c.lineWidth = 2;
      c.setLineDash([7, 5]);
      c.strokeRect(-hw, -hh, b.width, b.height);
      c.setLineDash([]);
      c.fillStyle = '#ffffff';

      // Corner handles
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          c.fillRect(sx * hw - 5.5, sy * hh - 5.5, 11, 11);
          c.strokeRect(sx * hw - 5.5, sy * hh - 5.5, 11, 11);
        }
      }
      // Edge handles (width / height)
      if (b.height >= 50) {
        for (const sx of [-1, 1]) {
          c.fillRect(sx * hw - 4.5, -5.5, 9, 11);
          c.strokeRect(sx * hw - 4.5, -5.5, 9, 11);
        }
      }
      if (b.width >= 50) {
        for (const sy of [-1, 1]) {
          c.fillRect(-5.5, sy * hh - 4.5, 11, 9);
          c.strokeRect(-5.5, sy * hh - 4.5, 11, 9);
        }
      }
      // Rotation stem & handle
      c.beginPath();
      c.moveTo(0, -hh);
      c.lineTo(0, -hh - 30);
      c.stroke();
      c.beginPath();
      c.arc(0, -hh - 30, 7.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
  }, [s, activeLayerId, multiIds, w, h, drawing]);

  // Keyboard shortcuts
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,select,textarea')) return;
      if (projectsOpen && e.key === 'Escape') {
        e.preventDefault();
        setProjectsOpen(false);
        return;
      }
      if (drawing) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setDrawing(null);
          return;
        }
        if (e.key === 'Enter' && canClosePen(drawing.points)) {
          e.preventDefault();
          finishDrawing();
          return;
        }
        if (e.key === 'Backspace' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z')) {
          e.preventDefault();
          setDrawing(d => (d ? { ...d, points: d.points.slice(0, -1) } : null));
          return;
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g') {e.preventDefault();e.shiftKey?ungroupSelection():groupSelection();return;}
      if (e.key==='Escape'){setMultiIds([]);setActiveLayerId('background');return;}
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCurrentProject(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && currentLayer) {
        e.preventDefault();
        duplicateLayer(currentLayer.id);
      }
      if (e.altKey && e.key === 'ArrowUp' && currentLayer) {
        e.preventDefault();
        moveLayer(currentLayer.id, 1);
      }
      if (e.altKey && e.key === 'ArrowDown' && currentLayer) {
        e.preventDefault();
        moveLayer(currentLayer.id, -1);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && currentLayer) {
        e.preventDefault();
        removeLayer(currentLayer.id);
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [s, history, activeLayerId, multiIds, drawing, projectsOpen, projects, projectMeta]);

  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => notify(''), 2400);
      return () => clearTimeout(t);
    }
  }, [notice]);

  function color(hex: string) {
    if (role === '바탕') patchActivePattern({ bg: hex });
    else if (role === '패턴') patchActivePattern({ ink: hex });
    else if (role === '교차부') patchActivePattern({ cross: hex });
    else if (role === '모티브 보조색') patchActivePattern({ motifAccent: hex });
    else if (role === '영역 테두리' && currentLayer) patchLayer(currentLayer.id, { border: hex });
    const c = colors.find(c => c.hex === hex);
    setSource(`${hex} · ${c?.source || '직접 지정한 색'}${c ? ' · ' + c.place : ''}`);
  }

  useEffect(() => {
    try {
      localStorage.setItem('uyeon-current-project', JSON.stringify(projectMeta));
    } catch {}
  }, [projectMeta]);

  const persistProjects = (next: SavedProject[]) => {
    setProjects(next);
    try {
      localStorage.setItem('uyeon-projects', JSON.stringify(next));
      return true;
    } catch {
      notify('브라우저 저장 공간이 부족합니다. 파일로 저장을 이용해 주세요.');
      return false;
    }
  };

  const savedMatch = projectMeta.id ? projects.find(p => p.id === projectMeta.id) : null;
  const hasUnsavedChanges =
    !savedMatch ||
    savedMatch.name !== (projectMeta.name.trim() || '이름 없는 조합') ||
    JSON.stringify(savedMatch.scene) !== JSON.stringify(s);

  function saveCurrentProject(asNewCopy = false) {
    const cleanName = projectMeta.name.trim() || '이름 없는 조합';
    const existing = !asNewCopy && projectMeta.id ? projects.find(p => p.id === projectMeta.id) : null;
    const id = existing ? existing.id : crypto.randomUUID();
    const finalName = asNewCopy && existing ? `${cleanName} 사본` : cleanName;
    const entry: SavedProject = {
      id,
      name: finalName,
      updatedAt: Date.now(),
      scene: JSON.parse(JSON.stringify(s)),
    };
    const nextList = [entry, ...projects.filter(p => p.id !== id)];
    if (persistProjects(nextList)) {
      setProjectMeta({ id, name: finalName });
      notify(`‘${finalName}’ 저장 완료`);
    }
  }

  function openProject(proj: SavedProject) {
    const migrated = migrateScene(JSON.parse(JSON.stringify(proj.scene)));
    setHistory(v => [...v.slice(-59), s]);
    set(migrated);
    setProjectMeta({ id: proj.id, name: proj.name });
    setActiveLayerId(migrated.layers.at(-1)?.id ?? 'background');
    setDrawing(null);
    setPaletteOpen(false);
    setProjectsOpen(false);
    notify(`‘${proj.name}’ 불러옴`);
  }

  function deleteProject(id: string) {
    const target = projects.find(p => p.id === id);
    const nextList = projects.filter(p => p.id !== id);
    persistProjects(nextList);
    if (projectMeta.id === id) setProjectMeta(m => ({ ...m, id: null }));
    if (target) notify(`‘${target.name}’ 삭제됨`);
  }

  function startNewProject() {
    const fresh = example(0);
    setHistory(v => [...v.slice(-59), s]);
    set(fresh);
    setProjectMeta({ id: null, name: '이름 없는 조합' });
    setActiveLayerId(fresh.layers.at(-1)?.id ?? 'background');
    setDrawing(null);
    setPaletteOpen(false);
    setProjectsOpen(false);
    notify('새 작업을 시작했습니다');
  }

  function exportProjectFile() {
    const cleanName = projectMeta.name.trim() || '이름 없는 조합';
    const payload = JSON.stringify(
      {
        format: 'uyeon-studio-project',
        version: 1,
        name: cleanName,
        updatedAt: Date.now(),
        scene: s,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileName(cleanName)}.uyeon.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('프로젝트 파일(.uyeon.json) 저장 완료');
  }

  function importProjectFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const sceneRaw = parsed?.scene ?? parsed;
        const migrated = migrateScene(sceneRaw);
        const name = String(parsed?.name || file.name.replace(/\.uyeon\.json$|\.json$/i, '') || '불러온 조합');
        setHistory(v => [...v.slice(-59), s]);
        set(migrated);
        setProjectMeta({ id: null, name });
        setActiveLayerId(migrated.layers.at(-1)?.id ?? 'background');
        setDrawing(null);
        setPaletteOpen(false);
        setProjectsOpen(false);
        notify(`‘${name}’ 파일 불러오기 완료`);
      } catch {
        notify('올바른 프로젝트 JSON 파일이 아닙니다.');
      }
    };
    reader.readAsText(file);
  }

  function exportSVG() {
    const svg = sceneToSVG(s);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFileName(projectMeta.name)}.svg`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(`${w} × ${h} SVG 저장 완료`);
  }

  function exportPNG() {
    const el = document.createElement('canvas');
    el.width = w * 3;
    el.height = h * 3;
    const c = el.getContext('2d')!;
    c.scale(3, 3);
    render(c, s);
    el.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileName(projectMeta.name)}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(`${w * 3} × ${h * 3} PNG 저장 완료`);
    });
  }

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * w) / r.width, y: ((e.clientY - r.top) * h) / r.height };
  };

  function down(e: React.PointerEvent) {
    const p = point(e);
    canvas.current!.setPointerCapture(e.pointerId);

    if (drawing) {
      const pts = drawing.points;
      const closeDist = e.pointerType === 'touch' ? 24 : 16;
      if (canClosePen(pts) && Math.hypot(p.x - pts[0].x, p.y - pts[0].y) <= closeDist) {
        setDrawing(d => (d ? { ...d, closingDrag: true, draggingIdx: 0 } : null));
        return;
      }
      const last = pts[pts.length - 1];
      if (last && Math.hypot(p.x - last.x, p.y - last.y) <= 12) {
        if (e.detail >= 2 && canClosePen(pts)) {
          finishDrawing();
          return;
        }
        // Clicking the last anchor resets its outgoing handle for a sharp corner.
        setDrawing(d => {
          if (!d) return null;
          const nextPts = d.points.map((pt, idx) =>
            idx === d.points.length - 1 ? { ...pt, outX: 0, outY: 0 } : pt
          );
          return { ...d, points: nextPts };
        });
        return;
      }
      const newAnchor: PenAnchor = {
        x: Math.round(p.x),
        y: Math.round(p.y),
        inX: 0,
        inY: 0,
        outX: 0,
        outY: 0,
      };
      setDrawing(d => (d ? { ...d, points: [...d.points, newAnchor], draggingIdx: d.points.length } : null));
      return;
    }

    if(e.shiftKey||multiSelect){const hit=hitTestLayer(s,p.x,p.y,canvas.current!.getContext('2d')!);if(hit)selectLayer(hit.id,true);return;}

    if (interactionLayer && interactionLayer.visible !== false) {
      const handle = hitTestHandle(interactionLayer!, w, h, p.x, p.y, e.pointerType === 'touch' ? 28 : 18);
      if (handle) {
        drag.current = {
          x: p.x,
          y: p.y,
          layer: { ...interactionLayer! },
          ids: selectedIds.length > 1 ? selectedIds : undefined,
          bounds: layerBounds(interactionLayer!, w, h),
          scene: s,
          mode: handle,
          changed: false,
        };
        return;
      }
    }

    const ctx = canvas.current!.getContext('2d')!;
    const hit = hitTestLayer(s, p.x, p.y, ctx);
    if (hit) {
      const ids = selectedIds.includes(hit.id) && selectedIds.length>1 ? selectedIds : memberIds(s,hit.id);
      if(!selectedIds.includes(hit.id))selectLayer(hit.id);
      const target = ids.length>1 ? selectionProxy(s,ids)! : hit;
      drag.current = {
        x: p.x,
        y: p.y,
        layer: { ...target },
        ids: ids.length>1?ids:undefined,
        bounds: layerBounds(target, w, h),
        scene: s,
        mode: 'move',
        changed: false,
      };
    } else {
      selectLayer('background');
    }
  }

  function move(e: React.PointerEvent) {
    const p = point(e);
    if (drawing) {
      setCursor('crosshair');
      const idx = drawing.draggingIdx;
      if (idx !== undefined && drawing.points[idx]) {
        const anchor = drawing.points[idx];
        const dx = Math.round(p.x - anchor.x);
        const dy = Math.round(p.y - anchor.y);
        const dist = Math.hypot(dx, dy);
        setDrawing(d => {
          if (!d || d.draggingIdx === undefined) return d;
          const nextPts = d.points.map((pt, i) => {
            if (i !== d.draggingIdx) return pt;
            if (dist <= 3) return d.closingDrag ? pt : { ...pt, inX: 0, inY: 0, outX: 0, outY: 0 };
            if (d.closingDrag) {
              return e.altKey
                ? { ...pt, inX: -dx, inY: -dy }
                : { ...pt, inX: -dx, inY: -dy, outX: dx, outY: dy };
            }
            return e.altKey
              ? { ...pt, outX: dx, outY: dy }
              : { ...pt, inX: -dx, inY: -dy, outX: dx, outY: dy };
          });
          return { ...d, points: nextPts, hover: { x: Math.round(p.x), y: Math.round(p.y) } };
        });
        return;
      }
      setDrawing(d => (d ? { ...d, hover: { x: Math.round(p.x), y: Math.round(p.y) } } : null));
      return;
    }
    if (!drag.current) {
      if (interactionLayer && interactionLayer.visible !== false) {
        const handle = hitTestHandle(interactionLayer!, w, h, p.x, p.y);
        if (handle === 'rotate') {
          setCursor('grab');
          return;
        }
        if (handle === 'resize-corner') {
          setCursor('nwse-resize');
          return;
        }
        if (handle === 'resize-x') {
          setCursor('ew-resize');
          return;
        }
        if (handle === 'resize-y') {
          setCursor('ns-resize');
          return;
        }
      }
      const ctx = canvas.current!.getContext('2d')!;
      setCursor(hitTestLayer(s, p.x, p.y, ctx) ? 'move' : 'default');
      return;
    }

    const d = drag.current;
    d.changed = true;
    if(d.ids){
      let dx=0,dy=0,scale=1,angle=0;
      if(d.mode==='move'){dx=p.x-d.x;dy=p.y-d.y;}
      else if(d.mode==='rotate'){angle=(Math.atan2(p.y-d.bounds.cy,p.x-d.bounds.cx)-Math.atan2(d.y-d.bounds.cy,d.x-d.bounds.cx))*180/Math.PI;}
      else {
        scale=d.mode==='resize-x'?Math.abs(p.x-d.bounds.cx)/Math.max(1,Math.abs(d.x-d.bounds.cx)):d.mode==='resize-y'?Math.abs(p.y-d.bounds.cy)/Math.max(1,Math.abs(d.y-d.bounds.cy)):Math.hypot(p.x-d.bounds.cx,p.y-d.bounds.cy)/Math.max(1,Math.hypot(d.x-d.bounds.cx,d.y-d.bounds.cy));
        scale=Math.max(.1,Math.min(10,scale));
      }
      set(transformSelection(d.scene,d.ids,d.bounds.cx,d.bounds.cy,dx,dy,scale,angle));return;
    }
    const applyPatch = (v: Partial<RegionLayer>) => {
      set({
        ...d.scene,
        layers: d.scene.layers.map(l => (l.id === d.layer.id ? { ...l, ...v } : l)),
      });
    };

    if (d.mode === 'move') {
      let ox = Math.round((d.layer.offsetX ?? 0) + (p.x - d.x));
      let oy = Math.round((d.layer.offsetY ?? 0) + (p.y - d.y));
      const snapX = Math.abs(ox) < 8;
      const snapY = Math.abs(oy) < 8;
      if (snapX) ox = 0;
      if (snapY) oy = 0;
      snapRef.current = { x: snapX, y: snapY };
      applyPatch({ offsetX: ox, offsetY: oy });
    } else if (d.mode === 'resize-corner') {
      const startDist = Math.max(10, Math.hypot(d.x - d.bounds.cx, d.y - d.bounds.cy));
      const curDist = Math.hypot(p.x - d.bounds.cx, p.y - d.bounds.cy);
      const factor = curDist / startDist;
      const nw = Math.max(40, Math.min(2400, Math.round(d.bounds.width * factor)));
      const nh = Math.max(40, Math.min(2400, Math.round(d.bounds.height * factor)));
      if (d.layer.width === undefined && d.layer.height === undefined && w === h) {
        const sizePct = Math.max(10, Math.min(100, Math.round((nw / w) * 100)));
        applyPatch({ boundarySize: sizePct });
      } else {
        applyPatch({ width: nw, height: nh });
      }
    } else if (d.mode === 'resize-x') {
      const rad = (-d.bounds.rotation * Math.PI) / 180;
      const dx = p.x - d.bounds.cx;
      const dy = p.y - d.bounds.cy;
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const nw = Math.max(40, Math.min(2400, Math.round(Math.abs(lx) * 2)));
      applyPatch({ width: nw, height: d.layer.height ?? Math.round(d.bounds.height) });
    } else if (d.mode === 'resize-y') {
      const rad = (-d.bounds.rotation * Math.PI) / 180;
      const dx = p.x - d.bounds.cx;
      const dy = p.y - d.bounds.cy;
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
      const nh = Math.max(40, Math.min(2400, Math.round(Math.abs(ly) * 2)));
      applyPatch({ width: d.layer.width ?? Math.round(d.bounds.width), height: nh });
    } else if (d.mode === 'rotate') {
      let deg = Math.round((Math.atan2(p.y - d.bounds.cy, p.x - d.bounds.cx) * 180) / Math.PI + 90);
      while (deg > 180) deg -= 360;
      while (deg < -180) deg += 360;
      for (const snap of [0, 90, -90, 180, -180]) {
        if (Math.abs(deg - snap) <= 4) {
          deg = snap === -180 ? 180 : snap;
          break;
        }
      }
      applyPatch({ rotation: deg });
    }
  }

  function up() {
    if (drawing) {
      if (drawing.closingDrag) {
        finishDrawing(drawing.points);
        return;
      }
      if (drawing.draggingIdx !== undefined) {
        setDrawing(d => (d ? { ...d, draggingIdx: undefined } : null));
      }
      return;
    }
    if (drag.current) {
      if (drag.current.changed) {
        const before = drag.current.scene;
        setHistory(v => [...v.slice(-59), before]);
      }
      drag.current = null;
    }
    snapRef.current = {};
  }

  const range = (label: string, value: number, min: number, max: number, fn: (n: number) => void) => (
    <label className="range">
      <span>
        {label}
        <b>{Math.round(value)}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={e => fn(+e.target.value)}
      />
    </label>
  );

  const openColor = (name: string) => {
    setRole(name);
    setPaletteOpen(true);
  };

  const colorButton = (name: string, hex: string, label = name, disabled = false) => (
    <button
      className={'role-color ' + (paletteOpen && role === name ? 'selected' : '')}
      disabled={disabled}
      title={disabled ? '이 패턴은 보조색을 사용하지 않습니다.' : undefined}
      aria-label={label + ' 색 선택'}
      aria-expanded={paletteOpen && role === name}
      onClick={() => openColor(name)}
    >
      <i style={{ background: hex }} />
      <span>
        {label}
        <small>{hex}</small>
      </span>
    </button>
  );

  const hasAccent =
    activePattern.pattern === '깅엄 체크' ||
    (activePattern.pattern === '장식 패턴' &&
      ['체리', '딸기', '둥근 꽃', '꽃', '사탕', '쿠키'].includes(activePattern.motif ?? '체리'));

  const patternColors = (
    <div className="pattern-colors">
      <h4>색</h4>
      <div className="role-colors">
        {colorButton('바탕', activePattern.bg)}
        {colorButton('패턴', activePattern.ink)}
        {colorButton(
          activePattern.pattern === '깅엄 체크' ? '교차부' : '모티브 보조색',
          activePattern.pattern === '깅엄 체크' ? activePattern.cross : (activePattern.motifAccent ?? '#33845B'),
          '보조색',
          !hasAccent
        )}
      </div>
    </div>
  );

  const patternEditor = (
    <>
      <h3>{isBackground ? '배경 패턴' : '안쪽 패턴'}</h3>
      <div className="pattern-grid">
        {patternTiles.map((p, idx) => (
          <button
            key={p}
            className={'tile ' + (activePattern.pattern === p ? 'chosen' : '')}
            title={p === '핀도트' ? '성긴 핀도트' : p}
            aria-label={p === '핀도트' ? '성긴 핀도트' : p}
            aria-pressed={activePattern.pattern === p}
            onClick={() => {
              patchActivePattern(
                p === '장식 패턴'
                  ? {
                      pattern: p,
                      motif: activePattern.motif ?? '체리',
                      motifSize: activePattern.motifSize ?? 28,
                      motifAccent: activePattern.motifAccent ?? '#33845B',
                    }
                  : { pattern: p }
              );
              setRole('패턴');
            }}
          >
            <div className={'pattern-sample p' + idx}></div>
            <span>{patternShortName(p)}</span>
          </button>
        ))}
      </div>
      <div className="inline-pattern-settings" aria-label="패턴 설정">
        {activePattern.pattern === '장식 패턴' && (
          <>
            <h4>모티브</h4>
            <div className="motif-grid pattern-motifs">
              {motifs.map(kind => (
                <button
                  key={kind}
                  className={(activePattern.motif ?? '체리') === kind ? 'chosen' : ''}
                  aria-pressed={(activePattern.motif ?? '체리') === kind}
                  onClick={() => patchActivePattern({ motif: kind })}
                >
                  <Mini kind={kind} />
                  <span>{kind}</span>
                </button>
              ))}
            </div>
          </>
        )}
        <div className="setting-name">
          <span className="mini-dot" />
          {activePattern.pattern === '핀도트' ? '성긴 핀도트' : activePattern.pattern}
        </div>
        {activePattern.pattern !== '없음' && (
          <>
            {range(
              activePattern.pattern === '체커보드' ? '정사각형 크기' : '간격',
              activePattern.spacing,
              16,
              activePattern.pattern === '장식 패턴' ? 240 : 120,
              v => patchActivePattern({ spacing: v })
            )}
            {['핀도트', '장식 패턴'].includes(activePattern.pattern) ? (
              <>
                {activePattern.pattern === '장식 패턴'
                  ? range('모티브 크기', activePattern.motifSize ?? 28, 8, 120, v =>
                      patchActivePattern({ motifSize: v })
                    )
                  : range('점 크기', activePattern.dot, 1, 15, v => patchActivePattern({ dot: v }))}
                <h4>배열</h4>
                <div className="arrangements">
                  {['불규칙', '직교', '엇갈림'].map((a, i) => (
                    <button
                      className={activePattern.arrangement === a ? 'active' : ''}
                      key={a}
                      onClick={() => patchActivePattern({ arrangement: a })}
                    >
                      <span>{['⠕', '⠿', '⠶'][i]}</span>
                      {a}
                    </button>
                  ))}
                </div>
                {activePattern.pattern === '장식 패턴' && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!!activePattern.motifMirror}
                      onChange={e => patchActivePattern({ motifMirror: e.target.checked })}
                    />{' '}
                    좌우 대칭으로 번갈아 배치
                  </label>
                )}
                <p className="hint">엇갈림은 행을 반 칸씩 미는 다이아몬드 배열입니다.</p>
              </>
            ) : (
              activePattern.pattern !== '체커보드' &&
              range('띠 두께', activePattern.thickness, 2, 100, v => patchActivePattern({ thickness: v }))
            )}
            {activePattern.pattern === '스트라이프' && (
              <select
                value={activePattern.direction}
                onChange={e => patchActivePattern({ direction: e.target.value })}
              >
                {['가로', '세로', '사선'].map(v => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            )}
          </>
        )}
        {patternColors}
      </div>
    </>
  );

  const activeLayerTitle = currentLayer
    ? currentLayer.name || `영역 ${s.layers.findIndex(l => l.id === currentLayer.id) + 1}`
    : '배경';

  const isLayerTransformed =
    !!currentLayer &&
    ((currentLayer.offsetX ?? 0) !== 0 ||
      (currentLayer.offsetY ?? 0) !== 0 ||
      (currentLayer.rotation ?? 0) !== 0 ||
      (currentLayer.boundary !== '자유형태' &&
        (currentLayer.width !== undefined || currentLayer.height !== undefined)));

  const displayLayers = [...s.layers].reverse();

  const groupIds = Array.from(new Set(s.layers.map(l => l.groupId).filter(Boolean)));
  const finishRename = () => {
    if (!renaming) return;
    const name = renaming.value.trim();
    if (name) {
      const changed = s.layers.some(l => renaming.group
        ? l.groupId === renaming.id && l.groupName !== name
        : l.id === renaming.id && l.name !== name);
      if (changed) commit({...s, layers: s.layers.map(l => renaming.group
        ? l.groupId === renaming.id ? {...l, groupName: name} : l
        : l.id === renaming.id ? {...l, name} : l)});
    }
    setRenaming(null);
  };
  const renameInput = <input className="layer-name-input" aria-label="새 레이어 이름" maxLength={80}
    autoFocus value={renaming?.value ?? ''} onFocus={e => e.target.select()}
    onPointerDown={e => e.stopPropagation()}
    onChange={e => setRenaming(v => v ? {...v, value:e.target.value} : v)}
    onBlur={finishRename} onKeyDown={e => {
      e.stopPropagation();
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'Enter') { e.preventDefault(); finishRename(); }
      if (e.key === 'Escape') { e.preventDefault(); setRenaming(null); }
    }} />;

  const renderLayerRow = (layer: RegionLayer) => {
          const displayIdx = displayLayers.findIndex(l => l.id === layer.id);
          const idx = s.layers.findIndex(l => l.id === layer.id);
          const isSelected = selectedIds.includes(layer.id);
          const visible = layer.visible !== false;
          const label = layer.name || `영역 ${idx + 1}`;
          const isDragging = layerDrop?.id === layer.id;
          const dropBefore = layerDrop && layerDrop.dropDisplayIdx === displayIdx;
          const dropAfter =
            layerDrop && displayIdx === displayLayers.length - 1 && layerDrop.dropDisplayIdx === displayLayers.length;
          return (
            <div
              key={layer.id}
              data-layer-id={layer.id}
              data-order-index={displayIdx}
              onPointerDown={e => {
                if (e.shiftKey || multiSelect || (e.target as HTMLElement).closest('.layer-actions')) return;
                layerDragRef.current = { id: layer.id, startY: e.clientY, active: false, dropDisplayIdx: displayIdx };
              }}
              className={
                'layer-row ' + (layer.groupId ? 'group-child ' : '') +
                (isSelected ? 'active ' : '') +
                (!visible ? 'hidden-layer ' : '') +
                (isDragging ? 'is-dragging ' : '') +
                (dropBefore ? 'drop-before ' : '') +
                (dropAfter ? 'drop-after ' : '')
              }
            >
              <span className="layer-grip" title="드래그해 순서 변경" aria-hidden="true">
                <Icon name="grip" />
              </span>
              {renaming?.id === layer.id && !renaming.group ? renameInput : <button
                type="button"
                role="option"
                aria-selected={isSelected}
                className="layer-select"
                onDoubleClick={() => setRenaming({id:layer.id, group:false, value:label})}
                onClick={e => selectLayer(layer.id,e.shiftKey||multiSelect)}
              >
                <span
                  className={
                    'layer-thumb ' +
                    (layer.boundary === '타원' ? 'round' : layer.boundary === '자유형태' ? 'freeform' : '')
                  }
                  style={{
                    background: layer.bg,
                    borderColor: (layer.boundaryLine ?? 8) > 0 ? layer.border : '#d8d8d8',
                  }}
                />
                <span className="layer-meta">
                  <strong>{label}</strong>
                  <small>
                    {layer.boundary} · {patternShortName(layer.pattern)}
                  </small>
                </span>
              </button>}
              <div className="layer-actions">
                <button type="button" title="이름 변경" aria-label={`${label} 이름 변경`}
                  onClick={() => setRenaming({id:layer.id, group:false, value:label})}><Icon name="pen" /></button>
                <button
                  type="button"
                  className={!visible ? 'is-off' : ''}
                  title={visible ? '숨기기' : '표시'}
                  aria-label={label + (visible ? ' 숨기기' : ' 표시')}
                  aria-pressed={!visible}
                  onClick={() => toggleVisible(layer.id)}
                >
                  <Icon name={visible ? 'eye' : 'eyeOff'} />
                </button>
              </div>
            </div>
          );
  };

  const layerList = (
    <div className="layer-section">
      <div className="layer-head">
        <h3>레이어</h3>
        <div className="layer-toolbar">
          <button className="layer-add" onClick={addLayer} title="새 도형 영역 추가">
            <Icon name="plus" /> <span>영역</span>
          </button>
          <button
            className={'layer-pen ' + (drawing?.targetId === 'new' ? 'active' : '')}
            onClick={() => (drawing?.targetId === 'new' ? setDrawing(null) : startDrawing('new'))}
            title="점 찍기로 자유형태 그리기"
          >
            <Icon name="pen" /> <span>자유형태</span>
          </button>
          <button
            title="선택한 영역 복제 (⌘D)"
            aria-label="선택한 영역 복제"
            disabled={!currentLayer}
            onClick={() => currentLayer && duplicateLayer(currentLayer.id)}
          >
            <Icon name="copy" />
          </button>
          <button
            title="선택한 영역 삭제 (Delete)"
            aria-label="선택한 영역 삭제"
            disabled={!currentLayer}
            onClick={() => currentLayer && removeLayer(currentLayer.id)}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>

      <div className="group-controls">
        <button aria-pressed={multiSelect} onClick={()=>setMultiSelect(v=>!v)}>다중 선택</button>
        <button disabled={selectedIds.length<2} onClick={groupSelection} title="⌘/Ctrl+G">그룹 만들기</button>
        <button disabled={!s.layers.some(l=>selectedIds.includes(l.id)&&l.groupId)} onClick={ungroupSelection} title="⌘/Ctrl+Shift+G">그룹 해제</button>
        <small>{selectedIds.length}개 선택 · Shift+클릭으로 추가 선택</small>
      </div>
      <div ref={layerListRef} className="layer-list" role="listbox" aria-multiselectable="true" aria-label="레이어 목록">
        {displayLayers.filter((layer, index) => !layer.groupId || displayLayers.findIndex(l => l.groupId === layer.groupId) === index).map(layer => {
          if (!layer.groupId) return renderLayerRow(layer);
          const groupId = layer.groupId;
          const members = displayLayers.filter(l => l.groupId === groupId);
          const label = members.find(l => l.groupName)?.groupName || `그룹 ${groupIds.indexOf(groupId) + 1}`;
          const expanded = !collapsedGroups.has(groupId);
          const selected = members.every(l => selectedIds.includes(l.id));
          return (
            <div key={groupId} className="layer-group" role="group" aria-label={label}>
              <div className={'group-heading' + (selected ? ' active' : '')}
                data-order-index={displayLayers.findIndex(l => l.id === layer.id)}>
                <button type="button" className="group-toggle" aria-expanded={expanded}
                  aria-controls={`group-${groupId}`} aria-label={`${label} ${expanded ? '접기' : '펼치기'}`}
                  onClick={() => setCollapsedGroups(previous => {
                    const next = new Set(previous);
                    if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
                    return next;
                  })}>
                  <svg viewBox="0 0 20 20" aria-hidden="true" style={{transform: expanded ? 'rotate(90deg)' : undefined}}><path d="m7 4 6 6-6 6" /></svg>
                </button>
                {renaming?.id === groupId && renaming.group ? renameInput : <button type="button" className="group-select" role="option" aria-selected={selected}
                  onDoubleClick={() => setRenaming({id:groupId, group:true, value:label})}
                  onClick={e => selectLayer(layer.id, e.shiftKey || multiSelect)}>
                  <span>{label}</span><small>{members.length}개 레이어</small>
                </button>}
                <div className="layer-actions"><button type="button" title="그룹 이름 변경" aria-label={`${label} 이름 변경`} onClick={() => setRenaming({id:groupId, group:true, value:label})}><Icon name="pen" /></button></div>
              </div>
              <div id={`group-${groupId}`} className="group-children" hidden={!expanded}>
                {members.map(renderLayerRow)}
              </div>
            </div>
          );
        })}

        <div
          className={
            'layer-row background-row ' +
            (isBackground ? 'active ' : '') +
            (s.background.visible === false ? 'hidden-layer' : '')
          }
        >
          <button
            type="button"
            role="option"
            aria-selected={isBackground}
            className="layer-select"
            onClick={() => selectLayer('background')}
          >
            <span className="layer-thumb" style={{ background: s.background.bg, borderColor: '#d8d8d8' }} />
            <span className="layer-meta">
              <strong>배경</strong>
              <small>전체 바탕 · {patternShortName(s.background.pattern)}</small>
            </span>
          </button>
          <div className="layer-actions">
            <button
              type="button"
              className={s.background.visible === false ? 'is-off' : ''}
              title={s.background.visible === false ? '배경 표시' : '배경 숨기기'}
              aria-label={s.background.visible === false ? '배경 표시' : '배경 숨기기'}
              aria-pressed={s.background.visible === false}
              onClick={() => toggleVisible('background')}
            >
              <Icon name={s.background.visible === false ? 'eyeOff' : 'eye'} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <header>
        <a className="brand" href="#">
          <span className="brand-icon">
            <Icon name="mark" />
          </span>
          <span>
            우연의 선반<small>SHOWA GRAPHIC STUDIO</small>
          </span>
        </a>
        <div className="project">
          <input
            className="project-name-input"
            aria-label="작업 이름"
            value={projectMeta.name}
            placeholder="이름 없는 조합"
            onChange={e => setProjectMeta(m => ({ ...m, name: e.target.value }))}
          />
          <span>
            {savedMatch
              ? hasUnsavedChanges
                ? '수정됨 · 저장 필요 (⌘S)'
                : '작업함에 저장됨'
              : '브라우저 임시 저장 중'}
          </span>
        </div>
        <div className="tools">
          <select aria-label="작업면 비율" value={s.ratio} onChange={e => patch({ ratio: e.target.value })}>
            {Object.keys(canvasRatios).map(v => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button title="실행 취소 (⌘Z)" disabled={!history.length} onClick={undo}>
            <Icon name="undo" /> <span>실행 취소</span>
          </button>
          <button
            className={hasUnsavedChanges ? 'save-pending' : ''}
            title="작업함에 저장 (⌘S)"
            onClick={() => saveCurrentProject(false)}
          >
            <Icon name="save" /> <span>저장</span>
          </button>
          <button title="저장된 작업 열기 · 파일 내보내기" onClick={() => setProjectsOpen(true)}>
            <Icon name="folder" /> <span>작업함{projects.length ? ` (${projects.length})` : ''}</span>
          </button>
          <button title="벡터 SVG 파일로 저장" onClick={exportSVG}>
            <Icon name="download" /> <span>SVG</span>
          </button>
          <button className="primary" title="고해상도 PNG 파일로 저장" onClick={exportPNG}>
            <Icon name="download" /> <span>PNG</span>
          </button>
        </div>
      </header>

      <div className="mobile-tabs">
        {['소재'].map(t => (
          <button
            className={mobile === t ? 'active' : ''}
            onClick={() => {
              setMobile(t);
              setPaletteOpen(false);
            }}
            key={t}
          >
            {t}
          </button>
        ))}
      </div>

      <main className="no-selection">
        <aside className={'library ' + (mobile === '소재' ? 'shown' : '')}>
          <section className={'material-panel ' + (mobile === '팔레트' ? 'hide-mobile' : '')}>
            <div className="aside-title">
              <h2>조합의 재료</h2>
              <span>배경 위에 영역 레이어를 쌓아 조합합니다</span>
            </div>

            {layerList}

            <div className="layer-editor">
              <div className="editing-badge">
                <span>편집 중</span>
                <strong>{activeLayerTitle}</strong>
              </div>

              {currentLayer ? (
                <>
                  <h3>영역 경계</h3>
                  <div className="outline-grid">
                    {outlines
                      .filter(o => !['실루엣 추종', '연속 스캘럽', '볼록 라운드'].includes(o))
                      .map((o, i) => (
                        <button
                          key={o}
                          className={currentLayer.boundary === o ? 'chosen' : ''}
                          onClick={() =>
                            patchLayer(currentLayer.id, {
                              boundary: o,
                              boundarySize: currentLayer.boundarySize ?? 80,
                              boundaryLine: currentLayer.boundaryLine ?? 8,
                            })
                          }
                        >
                          <span>{['□', '○', '⌑', '⬡'][i]}</span>
                          {o}
                        </button>
                      ))}
                    <button
                      className={'freeform-shape-btn ' + (currentLayer.boundary === '자유형태' ? 'chosen' : '')}
                      onClick={() => {
                        if (currentLayer.points && currentLayer.points.length >= 3) {
                          patchLayer(currentLayer.id, { boundary: '자유형태' });
                        } else {
                          startDrawing(currentLayer.id);
                        }
                      }}
                    >
                      <span>✎</span>
                      자유형태
                    </button>
                  </div>

                  {currentLayer.boundary === '자유형태' && (
                    <div className="freeform-controls">
                      {!hasFreeformHandles(currentLayer.points) && (
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={!!currentLayer.freeformSmooth}
                            onChange={e => patchLayer(currentLayer.id, { freeformSmooth: e.target.checked })}
                          />{' '}
                          곡선으로 부드럽게
                        </label>
                      )}
                      <button
                        type="button"
                        className="redraw-freeform"
                        onClick={() => startDrawing(currentLayer.id)}
                      >
                        도형 다시 그리기
                      </button>
                    </div>
                  )}

                  {currentLayer.width === undefined &&
                  currentLayer.height === undefined &&
                  currentLayer.boundary !== '자유형태' ? (
                    <>
                      {range(
                        '외곽 크기 (%)',
                        currentLayer.boundarySize ?? (currentLayer.boundary === '사각' ? 100 : 91),
                        10,
                        100,
                        v => patchLayer(currentLayer.id, { boundarySize: v })
                      )}
                      <p className="hint equal-inset-hint">
                        네 변에서 같은 간격으로 줄어듭니다. 캔버스에서 직접 옮기거나 크기를 바꿀 수 있습니다.
                      </p>
                    </>
                  ) : (
                    <>
                      {range('너비 (px)', currentLayer.width ?? w, 40, Math.max(w, currentLayer.width ?? w, 1200), v =>
                        patchLayer(currentLayer.id, {
                          width: v,
                          height: currentLayer.height ?? Math.round(layerBounds(currentLayer, w, h).height),
                        })
                      )}
                      {range('높이 (px)', currentLayer.height ?? h, 40, Math.max(h, currentLayer.height ?? h, 1200), v =>
                        patchLayer(currentLayer.id, {
                          width: currentLayer.width ?? Math.round(layerBounds(currentLayer, w, h).width),
                          height: v,
                        })
                      )}
                    </>
                  )}

                  {range('회전 (°)', currentLayer.rotation ?? 0, -180, 180, v =>
                    patchLayer(currentLayer.id, { rotation: v })
                  )}

                  {isLayerTransformed && (
                    <button
                      type="button"
                      className="reset-transform"
                      onClick={() =>
                        patchLayer(
                          currentLayer.id,
                          currentLayer.boundary === '자유형태'
                            ? { offsetX: 0, offsetY: 0, rotation: 0 }
                            : {
                                offsetX: 0,
                                offsetY: 0,
                                rotation: 0,
                                width: undefined,
                                height: undefined,
                                boundarySize: currentLayer.boundarySize ?? 80,
                              }
                        )
                      }
                    >
                      {currentLayer.boundary === '자유형태' ? '중앙 정렬 · 회전 초기화' : '중앙 정렬 · 기본 비율로 맞춤'}
                    </button>
                  )}

                  {['사각', '타원'].includes(currentLayer.boundary) && (
                    <>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={!!currentLayer.scallopEnabled}
                          onChange={e => patchLayer(currentLayer.id, { scallopEnabled: e.target.checked })}
                        />{' '}
                        스캘럽 적용
                      </label>
                      {currentLayer.scallopEnabled &&
                        range('스캘럽 크기 (px)', currentLayer.boundaryScallop ?? 10, 1, 60, v =>
                          patchLayer(currentLayer.id, { boundaryScallop: v })
                        )}
                    </>
                  )}
                  {currentLayer.boundary === '사각' &&
                    !currentLayer.scallopEnabled &&
                    range('모서리 반경 (px)', currentLayer.squareRadius ?? 0, 0, 200, v =>
                      patchLayer(currentLayer.id, { squareRadius: v })
                    )}
                  {currentLayer.boundary === '오목 라운드' &&
                    range('모서리 반경 (px)', currentLayer.boundaryRadius ?? 45, 0, 200, v =>
                      patchLayer(currentLayer.id, { boundaryRadius: v })
                    )}
                  {currentLayer.boundary === '사선 모따기' &&
                    range('모따기 길이 (px)', currentLayer.boundaryChamfer ?? 45, 0, 200, v =>
                      patchLayer(currentLayer.id, { boundaryChamfer: v })
                    )}
                  {range(
                    '선 두께 (px)',
                    currentLayer.boundaryLine ?? (currentLayer.boundary === '사각' ? 0 : 8),
                    0,
                    40,
                    v => patchLayer(currentLayer.id, { boundaryLine: v })
                  )}
                  <div className="boundary-color">{colorButton('영역 테두리', currentLayer.border, '선')}</div>
                  <div className="boundary-patterns">{patternEditor}</div>
                </>
              ) : (
                <div className="boundary-patterns background-patterns">{patternEditor}</div>
              )}
            </div>
          </section>
        </aside>

        {paletteOpen && (
          <div className="palette-popover">
            <section className="palette" aria-label="색 패널">
              <div className="palette-head">
                <h2>
                  {activeLayerTitle} · {role === '교차부' ? '교차점' : role} 색
                </h2>
                <button
                  className="close-palette"
                  aria-label="색 패널 닫기"
                  onClick={() => {
                    setPaletteOpen(false);
                  }}
                >
                  ×
                </button>
              </div>
              <div className="current-color">
                <input
                  aria-label="직접 색 선택"
                  type="color"
                  value={selectedColor}
                  onChange={e => color(e.target.value.toUpperCase())}
                />
                <span>{selectedColor}</span>
              </div>
              <div className="palette-tabs" role="tablist" aria-label="색 군집">
                {names.map((name, index) => (
                  <button
                    key={name}
                    id={'color-tab-' + index}
                    role="tab"
                    aria-selected={colorTab === index}
                    aria-controls="color-panel"
                    tabIndex={colorTab === index ? 0 : -1}
                    className={colorTab === index ? 'active' : ''}
                    onClick={() => setColorTab(index)}
                    onKeyDown={e => {
                      let next = index;
                      if (e.key === 'ArrowRight') next = (index + 1) % names.length;
                      else if (e.key === 'ArrowLeft') next = (index + names.length - 1) % names.length;
                      else if (e.key === 'Home') next = 0;
                      else if (e.key === 'End') next = names.length - 1;
                      else return;
                      e.preventDefault();
                      setColorTab(next);
                      document.getElementById('color-tab-' + next)?.focus();
                    }}
                  >
                    <i
                      style={{
                        background:
                          index === 7 ? 'linear-gradient(135deg,#F02134,#FDEB38,#4EB3E4)' : reps[index][0],
                      }}
                    />
                    <span>{name}</span>
                    <span className="tab-count">
                      {colors.filter(c => c.cluster === (index === 7 ? -1 : index + 1)).length}
                    </span>
                  </button>
                ))}
              </div>
              <div
                id="color-panel"
                onTouchStart={e => {
                  swipeStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }}
                onTouchEnd={e => {
                  const start = swipeStart.current;
                  swipeStart.current = null;
                  if (!start) return;
                  const dx = e.changedTouches[0].clientX - start.x;
                  const dy = e.changedTouches[0].clientY - start.y;
                  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                    e.preventDefault();
                    setColorTab(v => (v + (dx < 0 ? 1 : -1) + names.length) % names.length);
                  }
                }}
                role="tabpanel"
                aria-labelledby={'color-tab-' + colorTab}
              >
                <div className="swatches">
                  {paletteColors.map((c, j) => (
                    <button
                      key={c.id + '-' + j}
                      className={c.hex.toUpperCase() === selectedColor ? 'selected-swatch' : ''}
                      aria-pressed={c.hex.toUpperCase() === selectedColor}
                      aria-label={c.hex + ' ' + c.source}
                      style={{ background: c.hex }}
                      title={`${c.hex} · ${c.source} · ${c.place}`}
                      onMouseEnter={() => setSource(`${c.hex} · ${c.source} · ${c.place}`)}
                      onFocus={() => setSource(`${c.hex} · ${c.source} · ${c.place}`)}
                      onClick={() => color(c.hex)}
                    />
                  ))}
                </div>
              </div>
              <p className="source" aria-live="polite">
                {source}
              </p>
            </section>
          </div>
        )}

        <section className="workspace">
          {drawing && (
            <div className="drawing-bar" role="region" aria-label="펜 툴 그리기 안내">
              <span className="drawing-hint">
                <b>점 {drawing.points.length}개</b>
                클릭: 직선 점 · 드래그: 곡선 핸들 · 시작점 클릭: 닫기
              </span>
              <div className="drawing-actions">
                <button
                  type="button"
                  disabled={!drawing.points.length}
                  onClick={() =>
                    setDrawing(d => (d ? { ...d, points: d.points.slice(0, -1), draggingIdx: undefined } : null))
                  }
                >
                  한 점 취소
                </button>
                <button
                  type="button"
                  className="primary"
                  disabled={!canClosePen(drawing.points)}
                  onClick={() => finishDrawing()}
                >
                  완료
                </button>
                <button type="button" onClick={() => setDrawing(null)}>
                  취소
                </button>
              </div>
            </div>
          )}
          <div className="canvas-wrap">
            <canvas
              ref={canvas}
              width={w}
              height={h}
              style={{ cursor: drawing ? 'crosshair' : cursor }}
              aria-label="그래픽 작업 캔버스"
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={() => {
                if (drawing) setDrawing(d => (d ? { ...d, hover: undefined } : null));
              }}
              onDoubleClick={() => {
                if (drawing && canClosePen(drawing.points)) finishDrawing();
              }}
            />
          </div>
        </section>
      </main>
      {projectsOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="작업함"
          onClick={e => {
            if (e.target === e.currentTarget) setProjectsOpen(false);
          }}
        >
          <section className="projects-modal">
            <div className="projects-head">
              <div>
                <h2>저장된 작업</h2>
                <p>저장한 작업을 불러와 이어서 수정하거나 파일로 백업할 수 있습니다.</p>
              </div>
              <button className="close-palette" aria-label="작업함 닫기" onClick={() => setProjectsOpen(false)}>
                ×
              </button>
            </div>

            <div className="projects-actions">
              <button type="button" className="primary" onClick={startNewProject}>
                <Icon name="plus" /> <span>새 작업</span>
              </button>
              <button type="button" onClick={() => saveCurrentProject(true)}>
                <Icon name="copy" /> <span>사본 저장</span>
              </button>
              <button type="button" onClick={exportProjectFile}>
                <Icon name="download" /> <span>파일 백업 (.json)</span>
              </button>
              <button type="button" onClick={() => fileInputRef.current?.click()}>
                <Icon name="upload" /> <span>파일 불러오기</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,.uyeon.json,application/json"
                hidden
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) importProjectFile(file);
                  e.target.value = '';
                }}
              />
            </div>

            {projects.length === 0 ? (
              <div className="projects-empty">
                아직 작업함에 저장된 작업이 없습니다.
                <small>상단의 ‘저장’ 버튼(⌘S)을 누르면 현재 작업이 이곳에 보관됩니다.</small>
              </div>
            ) : (
              <div className="projects-grid">
                {projects.map(proj => {
                  const isActive = proj.id === projectMeta.id;
                  const dateLabel = new Date(proj.updatedAt).toLocaleString('ko-KR', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <div key={proj.id} className={'project-card ' + (isActive ? 'active' : '')}>
                      <button
                        type="button"
                        className="project-preview"
                        onClick={() => openProject(proj)}
                        title="클릭하여 이어서 작업하기"
                      >
                        <ProjectThumb scene={proj.scene} />
                      </button>
                      <div className="project-card-body">
                        <strong>{proj.name}</strong>
                        <small>
                          {proj.scene.ratio} · 영역 {proj.scene.layers.length}개 · {dateLabel}
                        </small>
                        <div className="project-card-actions">
                          <button type="button" onClick={() => openProject(proj)}>
                            {isActive ? '다시 열기' : '이어서 편집'}
                          </button>
                          <button
                            type="button"
                            className="danger"
                            aria-label={proj.name + ' 삭제'}
                            onClick={() => deleteProject(proj.id)}
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
