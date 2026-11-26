// Рисование разреза дома в SVG и панелей справа.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const KIND_COLORS = {
  foundation: '#8b8f96', wall: '#c9b79c', slab: '#a7adb5', roof: '#9a5b45', window: '#8ec5e8',
  door: '#b08a5a', column: '#a7adb5', beam: '#a7adb5', pipe: '#3b82c4',
};
const SENSOR_ICONS = { strain: 'ε', load: 'F', crack: '⚠', temperature: 't°', humidity: 'φ', co2: 'C', leak: '≋' };
const SENSOR_COLORS = { strain: '#e67e22', load: '#d35400', crack: '#c0392b', temperature: '#e74c3c', humidity: '#2980b9', co2: '#7f8c8d', leak: '#16a085' };

const SCALE = 70;   // пикселей на метр
const PAD = 0.8;    // поля вокруг дома, м
let frozenBounds = null; // во время переноса мышкой границы не меняются

// Границы всех фигур модели (с запасом).
function viewBounds(m) {
  const pts = [...m.elements, ...m.rooms].flatMap(x => x.shape).concat(m.sensors.map(s => s.position));
  if (!pts.length) return { x0: -1, y0: -1, x1: 11, y1: 8 };
  return {
    x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])),
    y0: Math.min(-0.5, ...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])),
  };
}

function renderSection(m, selectedId) {
  const b = frozenBounds || viewBounds(m), S = SCALE, pad = PAD;
  const W = (b.x1 - b.x0 + 2 * pad) * S, H = (b.y1 - b.y0 + 2 * pad) * S;
  const X = x => (x - b.x0 + pad) * S;
  const Y = y => (b.y1 - y + pad) * S;           // y вверх
  const poly = shape => shape.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
  const sel = id => id === selectedId ? ' selected' : '';
  const ground = `<rect x="0" y="0" width="${W}" height="${Y(0)}" class="sky"/><rect x="0" y="${Y(0)}" width="${W}" height="${H - Y(0)}" class="soil"/>
    <line x1="0" y1="${Y(0)}" x2="${W}" y2="${Y(0)}" class="ground"/>`;
  const roomFill = r => { const v = sim.rooms[r.id]?.t; if (v == null) return ''; const k = Math.max(-1, Math.min(1, (v - 22) / 8));
    return ` style="fill:${k >= 0 ? `rgba(231,76,60,${0.08 + 0.3 * k})` : `rgba(52,152,219,${0.08 - 0.3 * k})`}"`; };
  const rooms = m.rooms.map(r => `<polygon points="${poly(r.shape)}" class="room${sel(r.id)}" data-id="${esc(r.id)}"${roomFill(r)}><title>${esc(r.name)}</title></polygon>
    <text x="${X(r.shape.reduce((a, p) => a + p[0], 0) / r.shape.length)}" y="${Y(r.shape.reduce((a, p) => a + p[1], 0) / r.shape.length)}" class="roomlabel">${esc(r.name)}</text>`).join('');
  const order = k => ({ window: 2, door: 2, pipe: 3 }[k] || 1);
  const els = m.elements.slice().sort((a, b2) => order(a.kind) - order(b2.kind)).map(e => {
    const mat = m.materials.find(x => x.id === e.material);
    const adaptive = mat && mat.adaptive ? ' adaptive' : '';
    const es = sim.elements[e.id] || {};
    const damaged = es.crack > 0 || es.leak ? ' damaged' : '';
    let fill = KIND_COLORS[e.kind] || '#ccc';
    const prop = adaptiveProp(m, e);
    if (prop === 'transparency' && es.level != null) fill = mix('#8ec5e8', '#2c3e50', es.level);
    if (prop === 'reflectance' && es.level != null) fill = mix('#7a3b2a', '#e8e2d8', es.level);
    if (prop === 'thermal-conductivity' && es.level != null) fill = mix('#e3d7c3', '#a88c62', es.level);
    return `<polygon points="${poly(e.shape)}" fill="${fill}" class="el${adaptive}${damaged}${sel(e.id)}" data-id="${esc(e.id)}"><title>${esc(e.name)}</title></polygon>`;
  }).join('');
  const sensors = m.sensors.map(s => {
    const v = sensorValue(m, sim, s), n = sensorNorm(m, s);
    const bad = v != null && (v > n.max + 1e-9 || v < n.min - 1e-9);
    const label = v == null ? '' : `<text x="13" y="4" class="val${bad ? ' bad' : ''}">${fmtVal(v, s)} ${esc(s.unit === 'bool' ? '' : s.unit)}</text>`;
    return `<g class="sensor${sel(s.id)}${bad ? ' alarm' : ''}" data-id="${esc(s.id)}" transform="translate(${X(s.position[0])},${Y(s.position[1])})">
    <circle r="9" fill="${SENSOR_COLORS[s.type] || '#555'}"/><text y="4" text-anchor="middle">${SENSOR_ICONS[s.type] || '?'}</text>${label}<title>${esc(t(s.type))}</title></g>`; }).join('');
  const snow = sim.snowOnRoof > 0.05 ? m.elements.filter(e => e.kind === 'roof').map(r => `<polygon points="${poly(r.shape.slice(0, 3))}" class="snow" style="stroke-width:${Math.min(14, 3 + sim.snowOnRoof * 5)}"/>`).join('') : '';
  const legend = Object.keys(SENSOR_TYPES).map(k => `<span class="lg"><i style="background:${SENSOR_COLORS[k]}">${SENSOR_ICONS[k]}</i>${esc(t(k))}</span>`).join('')
    + `<span class="lg"><i class="lg-adaptive"></i>${esc(t('adaptive'))}</span>`;
  return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" class="section">${ground}${rooms}${els}${snow}${sensors}</svg><div class="legend">${legend}</div>`;
}

function findAny(m, id) {
  return m.elements.find(x => x.id === id) && { type: 'element', item: m.elements.find(x => x.id === id) }
    || m.rooms.find(x => x.id === id) && { type: 'room', item: m.rooms.find(x => x.id === id) }
    || m.sensors.find(x => x.id === id) && { type: 'sensor', item: m.sensors.find(x => x.id === id) };
}

function mix(a, b, k) {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}
const row = (k, v) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`;
const statusTag = s => `<span class="st st-${s}">${esc(t(s))}</span>`;
const nameOf = (m, id) => (findAny(m, id) || {}).item?.name || id;

const num = (field, label, value) => `<label>${esc(label)}<input type="number" step="0.05" data-f="${field}" value="${r2(value)}"></label>`;
const txt = (field, label, value) => `<label>${esc(label)}<input data-f="${field}" value="${esc(value)}"></label>`;
const selField = (field, label, options, value) => `<label>${esc(label)}<select data-f="${field}">${options.map(([v, l]) =>
  `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;

function renderPassport(m, id) {
  const f = id && findAny(m, id);
  if (!f) return `<p class="muted">${t('clickHint')}</p>`;
  const x = f.item;
  const floors = m.floors.map(fl => [fl.id, fl.name]);
  const del = `<button data-a="delete" class="danger">${t('deleteSelected')}</button>`;
  if (f.type === 'sensor') {
    const v = sensorValue(m, sim, x), n = sensorNorm(m, x);
    const targets = [...m.elements.map(e => [e.id, e.name]), ...m.rooms.map(r => [r.id, t('room') + ': ' + r.name])];
    return `<h3>${esc(t(x.type))} <code>${esc(x.id)}</code></h3>
      <div class="bigval ${v != null && (v > n.max || v < n.min) ? 'bad' : 'ok'}">${v == null ? '—' : fmtVal(v, x) + ' ' + esc(x.unit)}</div>
      ${n.min !== x.normMin || n.max !== x.normMax ? `<p class="small">${t('constitutionNorm')}: ${n.min} … ${n.max}</p>` : ''}
      ${spark(sim.series[x.id] || [], n)}
      <div class="form">
        ${selField('s:type', t('kind'), Object.keys(SENSOR_TYPES).map(k => [k, t(k)]), x.type)}
        ${selField('s:target', t('target'), targets, x.target)}
      </div>
      <div class="form grid4">${num('s:normMin', t('normMin'), x.normMin)}${num('s:normMax', t('normMax'), x.normMax)}${num('x', L('X, м', 'X, m'), x.position[0])}${num('y', L('Y, м', 'Y, m'), x.position[1])}</div>${del}`;
  }
  const b = bbox(x.shape);
  const here = m.sensors.filter(s => s.target === x.id);
  const addS = `<div class="inline"><select id="sensorSel">${Object.keys(SENSOR_TYPES).map(k => `<option value="${k}">${esc(t(k))}</option>`).join('')}</select>
    <button data-a="addSensor">${t('addSensor')}</button></div>`;
  const geom = `<div class="form grid4">${num('x', L('X, м', 'X, m'), b.x)}${num('y', L('Y, м', 'Y, m'), b.y)}${num('w', t('width'), b.w)}${num('h', t('height'), b.h)}</div>`;
  if (f.type === 'room') {
    return `<h3>${t('room')} <code>${esc(x.id)}</code></h3>
      <div class="form">${txt('name', t('name'), x.name)}${selField('floor', t('floor'), floors, x.floor)}</div>${geom}
      <table class="kv">${row(t('sensors'), here.map(s => esc(t(s.type))).join(', ') || t('none'))}</table>${addS}${del}`;
  }
  const mat = m.materials.find(mm => mm.id === x.material);
  return `<h3>${esc(t(x.kind))} <code>${esc(x.id)}</code></h3>
    <div class="form">
      ${txt('name', t('name'), x.name)}
      ${selField('kind', t('kind'), ELEMENT_KINDS.map(k => [k, t(k)]), x.kind)}
      ${selField('floor', t('floor'), floors, x.floor)}
      ${selField('material', t('material'), [['', t('none')], ...m.materials.map(mm => [mm.id, mm.name])], x.material || '')}
      <label class="check"><input type="checkbox" data-f="loadBearing" ${x.loadBearing ? 'checked' : ''}> ${t('loadBearing')}</label>
    </div>${geom}
    <table class="kv">
      ${row(t('status'), mat ? statusTag(mat.status) : t('none'))}
      ${row(t('adaptive'), mat?.adaptive ? esc(mat.adaptive.note) : t('none'))}
      ${row(t('sensors'), here.map(s => esc(t(s.type))).join(', ') || t('none'))}</table>
    ${adaptiveControl(m, x)}${addS}${del}`;
}

// Текущее состояние адаптивного элемента и ручное управление.
function adaptiveControl(m, e) {
  const prop = adaptiveProp(m, e);
  if (!prop) return '';
  const es = elementState(m, sim, e);
  return `<div class="adapt"><b>${t('prop_' + prop)}</b>: ${Math.round(es.level * 100)} %
    <input type="range" min="0" max="1" step="0.05" value="${es.level}" data-adapt="${esc(e.id)}" ${es.manual ? '' : 'disabled'}>
    <label class="check"><input type="checkbox" data-manual="${esc(e.id)}" ${es.manual ? 'checked' : ''}> ${t('manualControl')}</label>
    <div class="small muted">${t('levelHint_' + prop)}</div></div>`;
}

// Мини-график показаний с полосой нормы.
function spark(values, n) {
  if (values.length < 2) return `<div class="small muted">${t('noData')}</div>`;
  const w = 300, h = 60;
  const lo = Math.min(n.min, ...values), hi = Math.max(n.max, ...values), r = hi - lo || 1;
  const Yv = v => h - (v - lo) / r * h;
  const pts = values.map((v, i) => `${(i / (values.length - 1) * w).toFixed(1)},${Yv(v).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${w} ${h}" class="spark"><rect x="0" y="${Yv(n.max)}" width="${w}" height="${Math.max(1, Yv(n.min) - Yv(n.max))}" class="band"/>
    <polyline points="${pts}" fill="none" stroke="#0f7b6c" stroke-width="2"/></svg><div class="small muted">${t('last24h')}</div>`;
}

function renderToolbar() {
  return `<div class="toolbar">
    <select id="kindSel">${ELEMENT_KINDS.map(k => `<option value="${k}">${esc(t(k))}</option>`).join('')}</select>
    <button data-a="addElement">${t('addElement')}</button>
    <button data-a="addRoom">${t('addRoom')}</button>
    <button data-a="addFloor">${t('addFloor')}</button>
    <button data-a="undo" ${undoStack.length ? '' : 'disabled'}>↶ ${t('undo')}</button>
    <span class="muted small">${t('dragHint')}</span>
  </div>`;
}

function renderFloors(m) {
  return `<section><h2>${t('floors')}</h2><table class="kv">
    ${m.floors.slice().sort((a, b) => b.level - a.level).map(fl => `<tr><th>${esc(fl.name)}</th>
      <td>${r2(fl.bottom)} … ${r2(fl.top)} ${L('м', 'm')} · ${m.elements.filter(e => e.floor === fl.id).length} ${t('elementsShort')}
      <button class="link" data-a="deleteFloor" data-floor="${esc(fl.id)}">${t('delete')}</button></td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}
  </table></section>`;
}

function renderLists(m) {
  const c = m.site.climate;
  return renderFloors(m) + `
    ${renderMaterialsEditor(m)}
    ${renderConstitutionEditor(m)}
    ${renderMemory(m)}
    <section><h2>${t('climate')}</h2><table class="kv">
      ${row(t('tMin'), c.tMinC)}${row(t('tMax'), c.tMaxC)}${row(t('snow'), c.snowLoadKPa)}${row(t('wind'), c.windSpeedMs)}</table></section>
    <section><h2>${t('history')}</h2>${m.history.slice().reverse().map(h => `<div class="small">${esc(new Date(h.time).toLocaleString(LANG ? 'en-GB' : 'ru-RU'))} — ${esc(h.text)}</div>`).join('')}</section>`;
}
