// Конструктор тела: добавление, изменение, удаление, перенос, отмена.
const SNAP = 0.05; // шаг сетки, м
const snap = v => Math.round(v / SNAP) * SNAP;
const r2 = v => Math.round(v * 1000) / 1000;

// --- отмена ---
const undoStack = [];
function remember() {
  undoStack.push(JSON.stringify(model));
  if (undoStack.length > 50) undoStack.shift();
}
function undo() {
  if (!undoStack.length) return false;
  model = JSON.parse(undoStack.pop());
  if (selected && !findAny(model, selected)) selected = null;
  Draft.save(model);
  return true;
}

// --- геометрия ---
function bbox(shape) {
  const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
// Перенести и растянуть фигуру в новый прямоугольник.
function fitShape(shape, nb) {
  const b = bbox(shape);
  return shape.map(([px, py]) => [
    r2(nb.x + (b.w ? (px - b.x) / b.w : 0) * nb.w),
    r2(nb.y + (b.h ? (py - b.y) / b.h : 0) * nb.h),
  ]);
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(p => p.map(r2));
function moveItem(found, dx, dy) {
  const it = found.item;
  if (found.type === 'sensor') it.position = [r2(it.position[0] + dx), r2(it.position[1] + dy)];
  else it.shape = it.shape.map(([x, y]) => [r2(x + dx), r2(y + dy)]);
}

// --- пределы здания ---
function buildingSpan(m) {
  const walls = m.elements.filter(e => e.kind === 'wall');
  if (!walls.length) return { x0: 0, x1: 10 };
  const bs = walls.map(w => bbox(w.shape));
  return { x0: Math.min(...bs.map(b => b.x)), x1: Math.max(...bs.map(b => b.x + b.w)) };
}
function currentFloor(m) {
  const f = selected && findAny(m, selected);
  const id = f && (f.item.floor || (f.type === 'sensor' && (findAny(m, f.item.target) || {}).item?.floor));
  return m.floors.find(fl => fl.id === id) || m.floors.find(fl => fl.level === 1) || m.floors[m.floors.length - 1] || null;
}
function defaultMaterial(m, kind) {
  const prefer = { wall: 'm-ins', window: 'm-glass', roof: 'm-roof', pipe: 'm-pipe', foundation: 'm-shc', slab: 'm-shc', column: 'm-rc', beam: 'm-rc' }[kind];
  return (m.materials.find(x => x.id === prefer) || m.materials[0] || {}).id || null;
}
function newId(m, prefix) {
  const ids = new Set([...m.materials, ...m.floors, ...m.elements, ...m.rooms, ...m.sensors, ...m.constitution.rules].map(x => x.id));
  let i = 1; while (ids.has(prefix + i)) i++; return prefix + i;
}

// --- добавление ---
function addElement(kind) {
  const m = model;
  if (!m.floors.length) addFloor(true);
  const fl = currentFloor(m);
  const span = buildingSpan(m), mid = (span.x0 + span.x1) / 2, H = fl.top - fl.bottom;
  const shapes = {
    wall:       rect(mid - 0.15, fl.bottom, 0.3, H),
    column:     rect(mid - 0.15, fl.bottom, 0.3, H),
    pipe:       rect(mid + 1, fl.bottom, 0.15, H),
    window:     rect(span.x0, fl.bottom + 1, 0.35, 1.4),
    door:       rect(mid + 1.5, fl.bottom, 1.0, 2.1),
    beam:       rect(mid - 1.5, fl.top - 0.3, 3, 0.3),
    slab:       rect(span.x0, fl.top, span.x1 - span.x0, 0.25),
    foundation: rect(span.x0 - 0.3, -0.8, span.x1 - span.x0 + 0.6, 0.8),
    roof:       [[span.x0 - 0.6, fl.top], [mid, fl.top + 2.4], [span.x1 + 0.6, fl.top], [span.x1 + 0.2, fl.top], [mid, fl.top + 2.05], [span.x0 - 0.2, fl.top]].map(p => p.map(r2)),
  };
  remember();
  const id = newId(m, 'e-');
  const loadBearing = ['wall', 'column', 'beam', 'slab', 'foundation', 'roof'].includes(kind);
  m.elements.push({ id, kind, name: t(kind) + ' ' + id.slice(2), floor: fl.id, material: defaultMaterial(m, kind), loadBearing, shape: shapes[kind] });
  selected = id;
  return t(kind) + ': ' + t('added');
}
function addRoom() {
  const m = model;
  if (!m.floors.length) addFloor(true);
  const fl = currentFloor(m), span = buildingSpan(m);
  remember();
  const id = newId(m, 'r-');
  m.rooms.push({ id, name: t('room') + ' ' + id.slice(2), floor: fl.id, shape: rect(span.x0 + 0.35, fl.bottom, 3, fl.top - fl.bottom) });
  selected = id;
  return t('room') + ': ' + t('added');
}
// Новый этаж сверху: запись этажа, две наружные стены и перекрытие над ним.
function addFloor(silent) {
  const m = model;
  if (!silent) remember();
  const top = m.floors.filter(f => f.level > 0).sort((a, b) => b.level - a.level)[0];
  const level = top ? top.level + 1 : 1;
  const bottom = top ? r2(top.top + 0.25) : 0;
  const id = newId(m, 'f');
  const fl = { id, name: L(level + ' этаж', 'Floor ' + level), level, bottom, top: r2(bottom + 3) };
  // Крышу и всё, что выше прежнего верхнего этажа, поднять на высоту нового этажа.
  if (!silent && top) {
    const lift = r2(fl.top - top.top);
    const raised = m.elements.filter(e => e.kind === 'roof' || bbox(e.shape).y > top.top + 0.1);
    raised.forEach(e => moveItem({ type: 'element', item: e }, 0, lift));
    const ids = new Set(raised.map(e => e.id));
    m.sensors.filter(s => ids.has(s.target)).forEach(s => moveItem({ type: 'sensor', item: s }, 0, lift));
  }
  m.floors.push(fl);
  if (!m.floors.some(f => f.level === 0)) m.floors.push({ id: newId(m, 'f'), name: t('foundation'), level: 0, bottom: -0.8, top: 0 });
  if (!silent) {
    const span = buildingSpan(m), mat = defaultMaterial(m, 'wall');
    m.elements.push(
      { id: newId(m, 'e-'), kind: 'wall', name: t('wall') + ' ' + fl.name + ' L', floor: id, material: mat, loadBearing: true, shape: rect(span.x0, bottom, 0.35, 3) });
    m.elements.push(
      { id: newId(m, 'e-'), kind: 'wall', name: t('wall') + ' ' + fl.name + ' R', floor: id, material: mat, loadBearing: true, shape: rect(span.x1 - 0.35, bottom, 0.35, 3) });
    m.elements.push(
      { id: newId(m, 'e-'), kind: 'slab', name: t('slab') + ' ' + fl.name, floor: id, material: defaultMaterial(m, 'slab'), loadBearing: true, shape: rect(span.x0, fl.top, span.x1 - span.x0, 0.25) });
  }
  return t('floorAdded') + ': ' + fl.name;
}
function deleteFloor(id) {
  const m = model;
  const used = m.elements.some(e => e.floor === id) || m.rooms.some(r => r.floor === id);
  if (used) return { error: 'floorNotEmpty' };
  remember();
  m.floors = m.floors.filter(f => f.id !== id);
  return { text: t('floorDeleted') };
}

// --- удаление выбранного ---
function deleteSelected() {
  const m = model, f = selected && findAny(m, selected);
  if (!f) return null;
  const dependent = m.sensors.filter(s => s.target === selected);
  if (dependent.length && !confirm(t('confirmDeleteSensors').replace('{n}', dependent.length))) return null;
  remember();
  const key = { element: 'elements', room: 'rooms', sensor: 'sensors' }[f.type];
  m[key] = m[key].filter(x => x.id !== selected);
  m.sensors = m.sensors.filter(s => s.target !== selected);
  selected = null;
  return t('deleted') + ': ' + (f.item.name || t(f.item.type));
}

// --- изменение полей из паспорта ---
function updateField(field, value) {
  const f = selected && findAny(model, selected);
  if (!f) return;
  remember();
  const it = f.item;
  if (['x', 'y', 'w', 'h'].includes(field)) {
    const num = Number(value);
    if (!isFinite(num) || (['w', 'h'].includes(field) && num <= 0)) { undoStack.pop(); return 'badNumber'; }
    if (f.type === 'sensor') { it.position = field === 'x' ? [r2(num), it.position[1]] : [it.position[0], r2(num)]; return; }
    const b = bbox(it.shape); b[field] = num; it.shape = fitShape(it.shape, b); return;
  }
  if (field === 'loadBearing') { it.loadBearing = !!value; return; }
  if (field === 'material') { it.material = value || null; return; }
  it[field] = typeof value === 'string' ? value.trim() : value;
}

// --- перенос мышкой ---
let drag = null;
function svgPoint(svg, ev) {
  const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
document.addEventListener('pointerdown', ev => {
  const target = ev.target.closest('svg.section [data-id]');
  if (!target) return;
  const svg = target.ownerSVGElement;
  drag = { id: target.dataset.id, start: svgPoint(svg, ev), sx: ev.clientX, sy: ev.clientY, moved: false, applied: [0, 0], bounds: viewBounds(model) };
  ev.preventDefault();
});
document.addEventListener('pointermove', ev => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
  const svg = document.querySelector('svg.section');
  const p = svgPoint(svg, ev);
  const dx = snap((p.x - drag.start.x) / SCALE), dy = snap(-(p.y - drag.start.y) / SCALE);
  if (!drag.moved) { remember(); drag.moved = true; selected = drag.id; }
  const f = findAny(model, drag.id);
  if (!f) return;
  moveItem(f, r2(dx - drag.applied[0]), r2(dy - drag.applied[1]));
  drag.applied = [dx, dy];
  frozenBounds = drag.bounds;
  renderCanvas();
});
document.addEventListener('pointerup', () => {
  if (!drag) return;
  const d = drag; drag = null; frozenBounds = null;
  if (d.moved) changed(t('moved') + ': ' + (findAny(model, d.id)?.item.name || d.id));
  else { selected = d.id; render(); }
});
document.addEventListener('keydown', ev => {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
    ev.preventDefault();
    if (undo()) render();
  }
});

// ===== Этап 3: датчики =====
function addSensor(type) {
  const f = selected && findAny(model, selected);
  if (!f) return { error: 'selectTargetFirst' };
  const target = f.type === 'sensor' ? findAny(model, f.item.target) : f;
  if (!target) return { error: 'selectTargetFirst' };
  remember();
  const id = newId(model, 's-'), st = SENSOR_TYPES[type];
  model.sensors.push({ id, type, target: target.item.id, position: center(target.item.shape).map(r2), unit: st.unit, normMin: st.min, normMax: st.max });
  selected = id;
  return { text: t(type) + ': ' + t('added') };
}
function updateSensor(field, value) {
  const x = model.sensors.find(s => s.id === selected);
  if (!x) return;
  if (field === 'type') {
    remember();
    const st = SENSOR_TYPES[value];
    Object.assign(x, { type: value, unit: st.unit, normMin: st.min, normMax: st.max });
    return;
  }
  if (field === 'target') { remember(); x.target = value; x.position = center(findAny(model, value).item.shape).map(r2); return; }
  if (field === 'normMin' || field === 'normMax') {
    const v = Number(value);
    if (!isFinite(v)) return 'badNumber';
    const min = field === 'normMin' ? v : x.normMin, max = field === 'normMax' ? v : x.normMax;
    if (min > max) return 'minGreaterMax';
    remember(); x[field] = v;
  }
}

// ===== Этап 4: материалы =====
function addMaterial() {
  remember();
  const id = newId(model, 'm-');
  model.materials.push({ id, name: t('material') + ' ' + id.slice(2), status: 'today', adaptive: null });
  return id;
}
function updateMaterial(id, field, value) {
  const x = model.materials.find(mm => mm.id === id);
  if (!x) return;
  remember();
  if (field === 'property') x.adaptive = value ? { property: value, note: (x.adaptive && x.adaptive.note) || t('prop_' + value) } : null;
  else if (field === 'note') { if (x.adaptive) x.adaptive.note = value.trim(); }
  else x[field] = typeof value === 'string' ? value.trim() : value;
}
function deleteMaterial(id) {
  const used = model.elements.filter(e => e.material === id).length;
  if (used && !confirm(t('confirmDeleteMaterial').replace('{n}', used))) return false;
  remember();
  model.materials = model.materials.filter(mm => mm.id !== id);
  model.elements.forEach(e => { if (e.material === id) e.material = null; });
  return true;
}

// ===== Этап 5: Конституция =====
function movePriority(p, dir) {
  const arr = model.constitution.priorities, i = arr.indexOf(p), j = i + dir;
  if (i < 0 || j < 0 || j >= arr.length) return false;
  remember();
  [arr[i], arr[j]] = [arr[j], arr[i]];
  return true;
}
function addRule(kind) {
  remember();
  const id = newId(model, 'c-');
  const base = { id, kind, text: '' };
  if (kind === 'limit') Object.assign(base, { sensorType: 'temperature', min: 18, max: 26 });
  if (kind === 'forbid') Object.assign(base, { action: 'open-window', from: '23:00', to: '07:00' });
  base.text = ruleText(base);
  model.constitution.rules.push(base);
}
// Текст правила по его полям (для «предела» и «запрета»).
function ruleText(r) {
  if (r.kind === 'limit') return `${t(r.sensorType)}: ${r.min} … ${r.max} ${SENSOR_TYPES[r.sensorType].unit}`;
  if (r.kind === 'forbid') return `${t('forbidWord')}: ${t('act_' + r.action)}${r.from || r.to ? ` (${r.from}–${r.to})` : ''}`;
  return r.text;
}
function updateRule(id, field, value) {
  const r = model.constitution.rules.find(x => x.id === id);
  if (!r) return;
  if ((field === 'min' || field === 'max') && !isFinite(Number(value))) return 'badNumber';
  if (field === 'min' && Number(value) > Number(r.max)) return 'minGreaterMax';
  if (field === 'max' && Number(value) < Number(r.min)) return 'minGreaterMax';
  if ((field === 'from' || field === 'to') && value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return 'badTime';
  remember();
  r[field] = ['min', 'max'].includes(field) ? Number(value) : value;
  if (r.kind !== 'principle') r.text = ruleText(r);
}
function deleteRule(id) {
  remember();
  model.constitution.rules = model.constitution.rules.filter(x => x.id !== id);
}
