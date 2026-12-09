import { Scene, RegionLayer, dimensions, layerBounds } from './engine';

export function memberIds(scene: Scene, id: string): string[] {
  const layer = scene.layers.find(l => l.id === id);
  return layer ? scene.layers.filter(l => layer.groupId ? l.groupId === layer.groupId : l.id === id).map(l => l.id) : [];
}

export function selectionProxy(scene: Scene, ids: string[]): RegionLayer | null {
  const layers = scene.layers.filter(l => ids.includes(l.id));
  if (!layers.length) return null;
  if (layers.length === 1) return layers[0];
  const [w, h] = dimensions(scene);
  const points = layers.flatMap(l => {
    const b = layerBounds(l, w, h), a = b.rotation * Math.PI / 180;
    return [-1, 1].flatMap(x => [-1, 1].map(y => ({
      x: b.cx + x * b.width / 2 * Math.cos(a) - y * b.height / 2 * Math.sin(a),
      y: b.cy + x * b.width / 2 * Math.sin(a) + y * b.height / 2 * Math.cos(a),
    })));
  });
  const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
  const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
  return { ...layers[0], id: '__selection__', visible: layers.some(l=>l.visible!==false), boundary: '사각', width: right-left, height: bottom-top,
    offsetX: (left+right-w)/2, offsetY: (top+bottom-h)/2, rotation: 0, boundaryLine: 0 };
}

export function transformSelection(scene: Scene, ids: string[], cx: number, cy: number,
  dx = 0, dy = 0, scale = 1, angle = 0): Scene {
  const [w,h] = dimensions(scene), rad = angle*Math.PI/180;
  return {...scene, layers: scene.layers.map(l => {
    if (!ids.includes(l.id)) return l;
    const b=layerBounds(l,w,h), x=(b.cx-cx)*scale, y=(b.cy-cy)*scale;
    const next: RegionLayer = {...l, offsetX:cx+x*Math.cos(rad)-y*Math.sin(rad)+dx-w/2,
      offsetY:cy+x*Math.sin(rad)+y*Math.cos(rad)+dy-h/2, rotation:b.rotation+angle};
    if (scale !== 1) {
      next.width=b.width*scale; next.height=b.height*scale;
      // Scale the artwork as well as the frame. Freeform coordinates are normalized.
      next.spacing=l.spacing*scale; next.dot=l.dot*scale; next.thickness=l.thickness*scale;
      next.motifSize=(l.motifSize??28)*scale;
      next.boundaryLine=(l.boundaryLine??(l.boundary==='사각'?0:8))*scale;
      next.squareRadius=(l.squareRadius??0)*scale;
      next.boundaryRadius=(l.boundaryRadius??(l.boundary==='볼록 라운드'?40:45))*scale;
      next.boundaryScallop=(l.boundaryScallop??10)*scale;
      next.boundaryChamfer=(l.boundaryChamfer??45)*scale;
    }
    return next;
  })};
}
