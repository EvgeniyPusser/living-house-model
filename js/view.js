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
  const rooms = m.rooms.map(r => `<polygon points="${poly(r.shape)}" class="room${sel(r.id)}" data-id="${esc(r.id)}"><title>${esc(r.name)}</title></polygon>
    <text x="${X(r.shape.reduce((a, p) => a + p[0], 0) / r.shape.length)}" y="${Y(r.shape.reduce((a, p) => a + p[1], 0) / r.shape.length)}" class="roomlabel">${esc(r.name)}</text>`).join('');
  const order = k => ({ window: 2, door: 2, pipe: 3 }[k] || 1);
  const els = m.elements.slice().sort((a, b2) => order(a.kind) - order(b2.kind)).map(e => {
    const mat = m.materials.find(x => x.id === e.material);
    const adaptive = mat && mat.adaptive ? ' adaptive' : '';
    return `<polygon points="${poly(e.shape)}" fill="${KIND_COLORS[e.kind] || '#ccc'}" class="el${adaptive}${sel(e.id)}" data-id="${esc(e.id)}"><title>${esc(e.name)}</title></polygon>`;
  }).join('');
  const sensors = m.sensors.map(s => `<g class="sensor${sel(s.id)}" data-id="${esc(s.id)}" transform="translate(${X(s.position[0])},${Y(s.position[1])})">
    <circle r="9" fill="${SENSOR_COLORS[s.type] || '#555'}"/><text y="4" text-anchor="middle">${SENSOR_ICONS[s.type] || '?'}</text><title>${esc(t(s.type))}</title></g>`).join('');
  const legend = Object.keys(SENSOR_TYPES).map(k => `<span class="lg"><i style="background:${SENSOR_COLORS[k]}">${SENSOR_ICONS[k]}</i>${esc(t(k))}</span>`).join('')
    + `<span class="lg"><i class="lg-adaptive"></i>${esc(t('adaptive'))}</span>`;
  return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" class="section">${ground}${rooms}${els}${sensors}</svg><div class="legend">${legend}</div>`;
}

function findAny(m, id) {
  return m.elements.find(x => x.id === id) && { type: 'element', item: m.elements.find(x => x.id === id) }
    || m.rooms.find(x => x.id === id) && { type: 'room', item: m.rooms.find(x => x.id === id) }
    || m.sensors.find(x => x.id === id) && { type: 'sensor', item: m.sensors.find(x => x.id === id) };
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
    return `<h3>${esc(t(x.type))} <code>${esc(x.id)}</code></h3><table class="kv">
      ${row(t('target'), esc(nameOf(m, x.target)))}
      ${row(t('norm'), `${x.normMin} … ${x.normMax} ${esc(x.unit)}`)}</table>
      <div class="form">${num('x', 'X, м', x.position[0])}${num('y', 'Y, м', x.position[1])}</div>${del}`;
  }
  const b = bbox(x.shape);
  const here = m.sensors.filter(s => s.target === x.id);
  const geom = `<div class="form grid4">${num('x', 'X, м', b.x)}${num('y', 'Y, м', b.y)}${num('w', t('width'), b.w)}${num('h', t('height'), b.h)}</div>`;
  if (f.type === 'room') {
    return `<h3>${t('room')} <code>${esc(x.id)}</code></h3>
      <div class="form">${txt('name', t('name'), x.name)}${selField('floor', t('floor'), floors, x.floor)}</div>${geom}
      <table class="kv">${row(t('sensors'), here.map(s => esc(t(s.type))).join(', ') || t('none'))}</table>${del}`;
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
      ${row(t('sensors'), here.map(s => esc(t(s.type))).join(', ') || t('none'))}</table>${del}`;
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
      <td>${r2(fl.bottom)} … ${r2(fl.top)} м · ${m.elements.filter(e => e.floor === fl.id).length} ${t('elementsShort')}
      <button class="link" data-a="deleteFloor" data-floor="${esc(fl.id)}">${t('delete')}</button></td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}
  </table></section>`;
}

function renderLists(m) {
  const c = m.site.climate;
  return renderFloors(m) + `
    <section><h2>${t('materials')}</h2><table class="kv">
      ${m.materials.map(x => `<tr><th>${esc(x.name)}</th><td>${statusTag(x.status)} ${x.adaptive ? esc(x.adaptive.note) : ''}</td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}
    </table></section>
    <section><h2>${t('sensors')}</h2><table class="kv">
      ${m.sensors.map(s => `<tr><th>${esc(t(s.type))}</th><td>${esc(nameOf(m, s.target))} · ${t('norm')}: ${s.normMin} … ${s.normMax} ${esc(s.unit)}</td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}
    </table></section>
    <section><h2>${t('constitution')}</h2>
      <p><b>${t('priorities')}:</b> ${m.constitution.priorities.map(p => esc(t(p))).join(' &gt; ')}</p>
      <table class="kv">${m.constitution.rules.map(r => `<tr><th>${esc(t(r.kind))}</th><td>${esc(r.text)}</td></tr>`).join('') || `<tr><td>${t('none')}</td></tr>`}</table>
    </section>
    <section><h2>${t('climate')}</h2><table class="kv">
      ${row(t('tMin'), c.tMinC)}${row(t('tMax'), c.tMaxC)}${row(t('snow'), c.snowLoadKPa)}${row(t('wind'), c.windSpeedMs)}</table></section>
    <section><h2>${t('history')}</h2>${m.history.slice().reverse().map(h => `<div class="small">${esc(new Date(h.time).toLocaleString(LANG ? 'en-GB' : 'ru-RU'))} — ${esc(h.text)}</div>`).join('')}</section>`;
}
