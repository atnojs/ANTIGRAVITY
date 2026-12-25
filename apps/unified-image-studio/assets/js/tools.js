/* ============================================================
   tools.js — puntero, transformación, máscara, texto y formas
   ============================================================ */

import {
  state, emit, getLayer, selectLayer, clamp, makeTextLayer, makeShapeLayer, addLayer,
  pushHistory, markDirty,
} from './core.20261205.js?v=1';
import { renderer, hitTestHandle, pointInLayer, hitTestCrop, fitTextLayer } from './render.js?v=20261225layers';

const SNAP_DEG = 15;
const MIN_SIZE = 8;
const MIN_CROP = 16;

let spaceDown = false;
let drag = null;

const rad = (deg) => (deg * Math.PI) / 180;
const deg = (value) => (value * 180) / Math.PI;

function beginDocEdit() {
  return { snapshot: structuredClone(state.doc), at: Date.now() };
}

function commitDocEdit(transaction, label) {
  if (!transaction || !state.doc) return;
  pushHistory(transaction.snapshot, label);
  state.doc.updatedAt = Date.now();
  markDirty();
  emit('doc:change', { label });
}

export function initTools({ stageInner }) {
  stageInner.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  stageInner.addEventListener('wheel', onWheel, { passive: false });
  stageInner.addEventListener('dblclick', onDoubleClick);
  stageInner.addEventListener('contextmenu', (event) => event.preventDefault());
  // El círculo del pincel no debe quedarse colgado al salir del lienzo.
  stageInner.addEventListener('pointerleave', () => {
    if (typeof window.__uisOcultarCursorPincel === 'function') window.__uisOcultarCursorPincel();
  });
  window.addEventListener('blur', () => {
    if (typeof window.__uisOcultarCursorPincel === 'function') window.__uisOcultarCursorPincel();
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && !isTyping(event.target)) {
      spaceDown = true;
      document.body.classList.add('is-panning');
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      spaceDown = false;
      document.body.classList.remove('is-panning');
    }
  });
  window.addEventListener('blur', () => { spaceDown = false; });
}

function isTyping(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function setCursor(cursor) {
  document.getElementById('stageInner').style.cursor = cursor;
}

/* ── Pointer down ── */
function onPointerDown(event) {
  if (!state.doc) return;
  if (event.button === 1 || (event.button === 0 && (spaceDown || state.selection.tool === 'hand'))) {
    event.preventDefault();
    drag = { kind: 'pan', startX: event.clientX, startY: event.clientY, panX: state.ui.pan.x, panY: state.ui.pan.y };
    setCursor('grabbing');
    return;
  }
  if (event.button !== 0) return;

  const point = renderer.screenToDoc(event.clientX, event.clientY);
  const tool = state.selection.tool;

  if (tool === 'mask') {
    startMask(event, point);
    return;
  }
  if (tool === 'text') {
    emit('tool:text', { x: point.x, y: point.y });
    return;
  }
  if (tool === 'shape') {
    startShape(event, point);
    return;
  }
  if (tool === 'crop') {
    startCrop(event, point);
    return;
  }

  // Selección
  const layer = getLayer();
  if (layer && !layer.locked) {
    const handle = hitTestHandle(layer, point, 10);
    if (handle === 'rotate') {
      event.preventDefault();
      drag = {
        kind: 'rotate',
        ...beginDocEdit(),
        layerId: layer.id,
        center: { x: layer.x + layer.w / 2, y: layer.y + layer.h / 2 },
        startAngle: angleOf(layer, point),
        startRotation: layer.rotation || 0,
      };
      renderer.requestRender('drag');
      return;
    }
    if (handle) {
      event.preventDefault();
      drag = {
        kind: 'resize',
        ...beginDocEdit(),
        layerId: layer.id,
        handle,
        start: structuredClone(layer),
        point,
      };
      renderer.requestRender('drag');
      return;
    }
  }

  const hit = topmostLayerAt(point);
  if (hit) {
    if (hit.id !== state.selection.layerId) selectLayer(hit.id);
    event.preventDefault();
    drag = {
      kind: 'move',
      ...beginDocEdit(),
      layerId: hit.id,
      start: structuredClone(hit),
      point,
    };
    setCursor('grabbing');
    renderer.requestRender('drag');
  } else {
    selectLayer(null);
    drag = { kind: 'pan', startX: event.clientX, startY: event.clientY, panX: state.ui.pan.x, panY: state.ui.pan.y };
  }
}

function angleOf(layer, point) {
  return deg(Math.atan2(point.y - (layer.y + layer.h / 2), point.x - (layer.x + layer.w / 2)));
}

function topmostLayerAt(point) {
  const layers = state.doc.layers;
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const layer = layers[i];
    if (!layer.visible || layer.locked) continue;
    if (pointInLayer(layer, point)) return layer;
  }
  return null;
}

/* ── Máscara ── */
function startMask(event, point) {
  const layer = getLayer();
  if (point.x < 0 || point.y < 0 || point.x >= state.doc.width || point.y >= state.doc.height) return;
  if (!layer?.visible || layer.locked) {
    emit('toast', { type: 'warn', message: 'En Capas, elige una capa visible y desbloqueada para pintar.' });
    return;
  }
  event.preventDefault();
  const stroke = {
    mode: state.ui.maskMode,
    size: state.ui.brushSize,
    hardness: state.ui.brushHardness / 100,
    pts: [[point.x, point.y]],
  };
  drag = { kind: 'mask', layerId: layer.id, stroke, transaction: beginDocEdit() };
  renderer.activeStroke = { layerId: layer.id, stroke };
  renderer.requestRender('mask');
}

/* ── Formas ── */
function startShape(event, point) {
  event.preventDefault();
  const type = state.ui.shapeType || 'rect';
  const transaction = beginDocEdit();
  const layer = makeShapeLayer({
    shape: type,
    x: Math.round(point.x),
    y: Math.round(point.y),
    w: 1,
    h: 1,
    fill: state.ui.shapeFill,
    stroke: state.ui.shapeStroke,
    strokeWidth: state.ui.shapeStrokeWidth,
  });
  addLayer(layer);
  drag = { kind: 'shape', layerId: layer.id, origin: point, transaction };
  renderer.requestRender('shape');
}

/* ── Pointer move ── */
function onPointerMove(event) {
  // El círculo del pincel sigue al ratón (lo dibuja app.js sobre el DOM).
  if (typeof window.__uisCursorPincel === 'function') window.__uisCursorPincel(event);
  if (!state.doc) return;
  const point = renderer.screenToDoc(event.clientX, event.clientY);
  emit('pointer:doc', { x: Math.round(point.x), y: Math.round(point.y) });

  if (!drag) {
    if (!isTyping(event.target)) {
      const tool = state.selection.tool;
      if (tool === 'hand' || spaceDown) setCursor('grab');
      // Con el pincel no se muestra cruz: la app dibuja un círculo del tamaño
      // del pincel, así que el cursor del sistema se oculta.
      else if (tool === 'mask') setCursor('none');
      else if (tool === 'text') setCursor('text');
      else if (tool === 'shape') setCursor('crosshair');
      else if (tool === 'crop') {
        const crop = state.ui.crop;
        setCursor(crop?.active ? cropCursorFor(hitTestCrop(crop, point, crop.mode), crop.mode) : 'crosshair');
      } else setCursor('default');
    }
    return;
  }

  if (drag.kind === 'pan') {
    state.ui.pan.x = drag.panX + (event.clientX - drag.startX);
    state.ui.pan.y = drag.panY + (event.clientY - drag.startY);
    state.ui.fit = false;
    renderer.wrap.style.transform = `translate(${state.ui.pan.x}px, ${state.ui.pan.y}px)`;
    return;
  }

  const layer = getLayer(drag.layerId);
  if (!layer && drag.kind !== 'crop') return;

  if (drag.kind === 'crop') {
    applyCropDrag(drag, point, event);
    emit('crop:change', { ...state.ui.crop });
    renderer.requestRender('crop');
    return;
  }

  if (drag.kind === 'mask') {
    const last = drag.stroke.pts.at(-1);
    const distance = Math.hypot(point.x - last[0], point.y - last[1]);
    if (distance * state.ui.zoom < 1.2) return;
    drag.stroke.pts.push([Math.round(point.x * 10) / 10, Math.round(point.y * 10) / 10]);
    renderer.requestRender('mask');
    return;
  }

  if (drag.kind === 'move') {
    let dx = point.x - drag.point.x;
    let dy = point.y - drag.point.y;
    if (event.shiftKey) {
      if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;
    }
    layer.x = Math.round(drag.start.x + dx);
    layer.y = Math.round(drag.start.y + dy);
    emit('layer:geometry', { layerId: layer.id });
    renderer.requestRender('move');
    return;
  }

  if (drag.kind === 'resize') {
    applyResize(layer, drag, point, event);
    emit('layer:geometry', { layerId: layer.id });
    renderer.requestRender('resize');
    return;
  }

  if (drag.kind === 'rotate') {
    const current = angleOf(layer, point);
    let next = drag.startRotation + (current - drag.startAngle);
    if (event.shiftKey) next = Math.round(next / SNAP_DEG) * SNAP_DEG;
    layer.rotation = Math.round(next * 10) / 10;
    emit('layer:geometry', { layerId: layer.id });
    renderer.requestRender('rotate');
    return;
  }

  if (drag.kind === 'shape') {
    const { origin } = drag;
    const sx = point.x;
    const sy = point.y;
    let w = sx - origin.x;
    let h = sy - origin.y;
    if (event.shiftKey) {
      const size = Math.max(Math.abs(w), Math.abs(h));
      w = Math.sign(w || 1) * size;
      h = Math.sign(h || 1) * size;
    }
    layer.x = Math.round(Math.min(origin.x, origin.x + w));
    layer.y = Math.round(Math.min(origin.y, origin.y + h));
    layer.w = Math.max(1, Math.round(Math.abs(w)));
    layer.h = Math.max(1, Math.round(Math.abs(h)));
    if (layer.shape === 'line') {
      layer.w = Math.round(w);
      layer.h = Math.round(h);
      layer.x = Math.round(origin.x);
      layer.y = Math.round(origin.y);
    }
    emit('layer:geometry', { layerId: layer.id });
    renderer.requestRender('shape');
  }
}

/**
 * Redimensiona la capa arrastrando un tirador.
 *
 * - Se trabaja con el DESPLAZAMIENTO del puntero desde que se pulsó, no con su
 *   posición absoluta: agarrar el tirador unos píxeles por dentro no cambia el
 *   tamaño de golpe.
 * - Las ESQUINAS escalan en proporción (el objeto crece o mengua sin deformarse);
 *   los BORDES cambian solo el ancho o el alto. Con Shift, un borde también
 *   escala en proporción.
 * - En las capas de texto la caja es el propio texto: se escala la tipografía y
 *   la caja se vuelve a ceñir, así no queda un recuadro enorme y vacío.
 */
function applyResize(layer, drag, point, event) {
  const start = drag.start;
  const angle = rad(start.rotation || 0);
  const cx = start.x + start.w / 2;
  const cy = start.y + start.h / 2;

  // Desplazamiento del puntero en el sistema local de la capa.
  const ddx = point.x - drag.point.x;
  const ddy = point.y - drag.point.y;
  const localDx = ddx * Math.cos(-angle) - ddy * Math.sin(-angle);
  const localDy = ddx * Math.sin(-angle) + ddy * Math.cos(-angle);

  const sx = drag.handle.includes('e') ? 1 : drag.handle.includes('w') ? -1 : 0;
  const sy = drag.handle.includes('s') ? 1 : drag.handle.includes('n') ? -1 : 0;

  let newW = sx ? Math.max(MIN_SIZE, start.w + sx * localDx) : start.w;
  let newH = sy ? Math.max(MIN_SIZE, start.h + sy * localDy) : start.h;

  // Proporción: obligatoria en las esquinas, opcional (Shift) en los bordes.
  const proporcion = (sx && sy) || (event.shiftKey && (sx || sy));
  if (proporcion && start.w > 0 && start.h > 0) {
    const ratioW = newW / start.w;
    const ratioH = newH / start.h;
    // Manda el eje que más se ha movido respecto al tamaño inicial.
    let escala = Math.abs(ratioW - 1) >= Math.abs(ratioH - 1) ? ratioW : ratioH;
    const minEscala = Math.max(MIN_SIZE / start.w, MIN_SIZE / start.h);
    escala = Math.max(escala, minEscala);
    newW = Math.max(MIN_SIZE, start.w * escala);
    newH = Math.max(MIN_SIZE, start.h * escala);
  }

  if (layer.type === 'text') {
    const escalaW = sx ? newW / Math.max(1, start.w) : 1;
    const escalaH = sy ? newH / Math.max(1, start.h) : 1;
    const escala = Math.max(escalaW, escalaH);
    layer.fontSize = Math.max(4, Math.min(800, Math.round((start.fontSize || 48) * escala)));
    layer.w = start.w;
    layer.h = start.h;
    fitTextLayer(layer, { keepAnchor: false });
    newW = layer.w;
    newH = layer.h;
  }

  // El centro nuevo se calcula desde el ANCLA fija (el borde o esquina
  // contrarios). Sumar el ancla y además el centro anterior movía la capa media
  // anchura en cada arrastre: era el salto lateral que casi la sacaba del lienzo.
  const anchorX = (-sx * start.w) / 2;
  const anchorY = (-sy * start.h) / 2;
  const centerLocalX = anchorX + (sx * newW) / 2;
  const centerLocalY = anchorY + (sy * newH) / 2;
  const newCx = cx + centerLocalX * Math.cos(angle) - centerLocalY * Math.sin(angle);
  const newCy = cy + centerLocalX * Math.sin(angle) + centerLocalY * Math.cos(angle);

  layer.w = Math.round(newW);
  layer.h = Math.round(newH);
  layer.x = Math.round(newCx - newW / 2);
  layer.y = Math.round(newCy - newH / 2);
}

/* ── Recorte / tamaño del documento ── */
function startCrop(event, point) {
  const crop = state.ui.crop;
  if (!crop?.active) return;
  const hit = hitTestCrop(crop, point, crop.mode);
  if (!hit) return;
  event.preventDefault();
  drag = { kind: 'crop', hit, start: { ...crop }, point };
  setCursor(cropCursorFor(hit, crop.mode));
  renderer.requestRender('crop');
}

function cropCursorFor(hit, mode) {
  if (!hit) return 'default';
  if (hit === 'move') return mode === 'resize' ? 'default' : 'move';
  const sx = hit.includes('e') ? 1 : hit.includes('w') ? -1 : 0;
  const sy = hit.includes('s') ? 1 : hit.includes('n') ? -1 : 0;
  if (sx && sy) return sx === sy ? 'nwse-resize' : 'nesw-resize';
  if (sx) return 'ew-resize';
  return 'ns-resize';
}

/**
 * Aplica el arrastre del recorte.
 * - Los tiradores mueven solo el borde que tocan; el borde contrario queda fijo.
 * - En «redimensionar» el documento crece desde (0,0), sin límite del documento
 *   actual (hasta el máximo de la app).
 * - Con Shift se mantiene la proporción de partida.
 */
function applyCropDrag(current, point, event) {
  const doc = state.doc;
  const crop = state.ui.crop;
  if (!doc || !crop) return;
  const start = current.start;
  const dx = point.x - current.point.x;
  const dy = point.y - current.point.y;
  const resize = crop.mode === 'resize';

  if (current.hit === 'move') {
    crop.x = clamp(Math.round(start.x + dx), 0, Math.max(0, doc.width - start.w));
    crop.y = clamp(Math.round(start.y + dy), 0, Math.max(0, doc.height - start.h));
    return;
  }

  const sx = current.hit.includes('e') ? 1 : current.hit.includes('w') ? -1 : 0;
  const sy = current.hit.includes('s') ? 1 : current.hit.includes('n') ? -1 : 0;
  let x = start.x;
  let y = start.y;
  let w = start.w;
  let h = start.h;

  if (sx === 1) w = start.w + dx;
  if (sx === -1) { w = start.w - dx; x = start.x + dx; }
  if (sy === 1) h = start.h + dy;
  if (sy === -1) { h = start.h - dy; y = start.y + dy; }

  // Proporción de partida con Shift.
  if (event.shiftKey && sx && sy && start.w > 0 && start.h > 0) {
    const ratio = start.w / start.h;
    if (w / h > ratio) w = h * ratio; else h = w / ratio;
    if (sx === -1) x = start.x + start.w - w;
    if (sy === -1) y = start.y + start.h - h;
  }

  const maxW = resize ? 8192 : Math.max(MIN_CROP, doc.width);
  const maxH = resize ? 8192 : Math.max(MIN_CROP, doc.height);
  w = clamp(w, MIN_CROP, maxW);
  h = clamp(h, MIN_CROP, maxH);
  if (sx === -1) x = start.x + start.w - w;
  if (sy === -1) y = start.y + start.h - h;
  if (!resize) {
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    w = Math.min(w, doc.width - x);
    h = Math.min(h, doc.height - y);
  } else {
    x = 0;
    y = 0;
  }
  crop.x = Math.round(x);
  crop.y = Math.round(y);
  crop.w = Math.max(MIN_CROP, Math.round(w));
  crop.h = Math.max(MIN_CROP, Math.round(h));
}

/* ── Pointer up ── */
function onPointerUp() {
  if (!drag) return;
  const current = drag;
  drag = null;
  document.body.classList.remove('is-panning');

  if (current.kind === 'crop') {
    setCursor('crosshair');
    emit('crop:change', { ...state.ui.crop });
    renderer.requestRender('crop');
    return;
  }

  if (current.kind === 'mask') {
    const layer = getLayer(current.layerId);
    renderer.activeStroke = null;
    if (layer && current.stroke.pts.length) {
      const snapshot = current.transaction.snapshot;
      // Añade la pincelada al estado actual y registra un único paso.
      layer.mask = layer.mask || { enabled: true, strokes: [] };
      if (!layer.mask.enabled) layer.mask.enabled = true;
      layer.mask.strokes.push(current.stroke);
      renderer.invalidateMask(layer.id);
      pushHistory(snapshot, current.stroke.mode === 'erase' ? 'borrar máscara' : 'pintar máscara');
      markDirty();
      emit('doc:change', { label: 'máscara' });
      emit('layers:change', { reason: 'mask' });
    }
    renderer.requestRender('mask');
    return;
  }

  if (current.kind === 'move') commitDocEdit(current, 'mover capa');
  else if (current.kind === 'resize') commitDocEdit(current, 'redimensionar capa');
  else if (current.kind === 'rotate') commitDocEdit(current, 'rotar capa');
  else if (current.kind === 'shape') {
    const layer = getLayer(current.layerId);
    if (layer && layer.w < 4 && layer.h < 4) {
      layer.w = 160;
      layer.h = 160;
    }
    commitDocEdit(current.transaction || current, 'crear forma');
  }
  renderer.requestRender('commit');
}

/* ── Zoom con rueda ── */
function onWheel(event) {
  if (!state.doc) return;
  event.preventDefault();
  const point = renderer.screenToDoc(event.clientX, event.clientY);
  if (event.shiftKey) {
    renderer.panBy(-event.deltaY, 0);
    return;
  }
  const factor = Math.exp(-event.deltaY * 0.0016);
  renderer.setZoom(state.ui.zoom * factor, point);
}

/* ── Doble clic: editar texto ── */
function onDoubleClick(event) {
  if (!state.doc) return;
  const point = renderer.screenToDoc(event.clientX, event.clientY);
  const layer = topmostLayerAt(point);
  if (layer?.type === 'text') {
    selectLayer(layer.id);
    emit('text:edit', { layerId: layer.id });
  }
}

/* ── API pública ── */
export function setTool(tool) {
  state.selection.tool = tool;
  emit('tool:change', { tool });
  if (tool === 'mask' && !getLayer()) {
    emit('toast', { type: 'info', message: 'Elige una capa para pintar su máscara.' });
  }
}

export { makeTextLayer, makeShapeLayer };

