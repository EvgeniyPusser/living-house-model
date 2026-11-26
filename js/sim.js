// Симуляция дома: погода по сценарию, температура/влажность/CO₂ в комнатах,
// нагрузки на конструкции, трещины, протечки, состояние адаптивных материалов.
// Физика иллюстративная — показывает поведение, а не считает конструкцию.

const STEP_MIN = 10;            // шаг модели, минут
const DT = STEP_MIN / 60;       // шаг, часов
const TRIBUTARY_DEPTH = 3;      // условная ширина грузовой полосы, м
const CAPACITY_KN = 200;        // условная несущая способность элемента, кН

// Меняющиеся свойства адаптивных материалов и их уровень по умолчанию (0…1).
const ADAPTIVE_PROPS = {
  'thermal-conductivity': { default: 0.5 },  // 1 — держит тепло максимально
  'transparency':         { default: 0 },    // 1 — окно полностью затемнено
  'reflectance':          { default: 0.5 },  // 1 — крыша отражает солнце
  'crack-healing':        { default: 0 },    // 1 — самовосстановление включено
  'leak-sealing':         { default: 0 },    // 1 — самогерметизация включена
};

const SCENARIOS = ['normal', 'heat', 'frost', 'rain', 'snow', 'crack', 'leak'];

// Погода по сценарию и часу суток.
function weather(m, scenario, minutes) {
  const h = (minutes / 60) % 24;
  const c = m.site.climate;
  const wave = Math.sin((h - 9) / 24 * 2 * Math.PI);        // минимум ночью, максимум днём
  const sunUp = h > 6 && h < 19 ? Math.sin((h - 6) / 13 * Math.PI) : 0;
  const base = { tOut: 16 + 6 * wave, sun: sunUp, rain: 0, snowKPa: 0, hOut: 55 };
  if (scenario === 'heat')  return { ...base, tOut: c.tMaxC - 6 + 7 * wave, sun: sunUp, hOut: 35 };
  if (scenario === 'frost') return { ...base, tOut: c.tMinC + 3 * wave, sun: sunUp * 0.5, hOut: 70 };
  if (scenario === 'rain')  return { ...base, tOut: 12 + 2 * wave, sun: sunUp * 0.15, rain: 1, hOut: 95 };
  if (scenario === 'snow')  return { ...base, tOut: -3 + 2 * wave, sun: sunUp * 0.3, snowKPa: Math.min(1, minutes / 360) * Math.max(c.snowLoadKPa * 4, 1.5), hOut: 80 };
  return base;
}

function newSim(m, scenario) {
  return { scenario: scenario || 'normal', minutes: 0, env: weather(m, scenario || 'normal', 0),
    rooms: {}, elements: {}, devices: { heating: 0, cooling: 0, ventMech: 0, windowsOpen: 0, dehumidifier: 0 }, alerted: {},
    energyKWh: 0, snowOnRoof: 0, series: {}, log: [], pending: [] };
}

// Состояние комнаты и элемента создаются по мере надобности.
function roomState(s, id) {
  return s.rooms[id] || (s.rooms[id] = { t: 21, h: 45, co2: 600 });
}
function elementState(m, s, e) {
  if (!s.elements[e.id]) {
    const prop = adaptiveProp(m, e);
    s.elements[e.id] = { load: 0, strain: 0, crack: 0, leak: 0, level: prop ? ADAPTIVE_PROPS[prop].default : null, manual: false };
  }
  return s.elements[e.id];
}
function adaptiveProp(m, e) {
  const mat = m.materials.find(x => x.id === e.material);
  return mat && mat.adaptive && ADAPTIVE_PROPS[mat.adaptive.property] ? mat.adaptive.property : null;
}
function center(shape) { const b = bbox(shape); return [b.x + b.w / 2, b.y + b.h / 2]; }
function inside(shape, p) { const b = bbox(shape); return p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h; }

// Средний уровень адаптивного свойства у элементов этажа (или null, если таких нет).
function floorLevel(m, s, floorId, kinds, prop) {
  const els = m.elements.filter(e => e.floor === floorId && kinds.includes(e.kind));
  if (!els.length) return null;
  return els.reduce((a, e) => a + (adaptiveProp(m, e) === prop ? elementState(m, s, e).level : 0.5), 0) / els.length;
}

// Один шаг модели (10 минут).
function simStep(m, s) {
  s.minutes += STEP_MIN;
  const env = s.env = weather(m, s.scenario, s.minutes);
  const hour = (s.minutes / 60) % 24;
  const d = s.devices;
  m.elements.forEach(e => elementState(m, s, e));

  // События сценария через час после начала.
  if (s.minutes === 60) {
    if (s.scenario === 'crack') {
      const slab = m.elements.find(e => e.kind === 'slab' && m.sensors.some(x => x.target === e.id && x.type === 'crack')) || m.elements.find(e => e.kind === 'slab');
      if (slab) s.elements[slab.id].crack = 0.6;
    }
    if (s.scenario === 'leak') {
      const pipe = m.elements.find(e => e.kind === 'pipe');
      if (pipe) s.elements[pipe.id].leak = 1;
    }
  }

  // Снег на крыше: копится по сценарию, тает в тепло и на поглощающей крыше под солнцем.
  const roofs = m.elements.filter(e => e.kind === 'roof');
  const roofAbsorb = roofs.length ? 1 - roofs.reduce((a, e) => a + (adaptiveProp(m, e) === 'reflectance' ? s.elements[e.id].level : 0.5), 0) / roofs.length : 0.5;
  s.snowOnRoof = Math.max(env.snowKPa, s.snowOnRoof - DT * (Math.max(0, env.tOut) * 0.05 + env.sun * roofAbsorb * 0.3));
  if (env.snowKPa === 0 && s.scenario !== 'snow') s.snowOnRoof = Math.max(0, s.snowOnRoof - DT * 0.2);

  // Нагрузки: крыша и перекрытия → вертикальные несущие элементы этажа → фундамент.
  const vertical = e => ['wall', 'column'].includes(e.kind) && e.loadBearing;
  const floorsUp = m.floors.filter(f => f.level > 0).sort((a, b) => b.level - a.level);
  let carried = 0;
  roofs.forEach(r => { const w = bbox(r.shape).w; const load = w * TRIBUTARY_DEPTH * (0.5 + s.snowOnRoof); s.elements[r.id].load = load; carried += load; });
  floorsUp.forEach(f => {
    m.elements.filter(e => e.floor === f.id && (e.kind === 'slab' || e.kind === 'beam')).forEach(sl => {
      const load = bbox(sl.shape).w * TRIBUTARY_DEPTH * 5; s.elements[sl.id].load = load; carried += load;
    });
    const posts = m.elements.filter(e => e.floor === f.id && vertical(e));
    posts.forEach(p => { s.elements[p.id].load = posts.length ? carried / posts.length : 0; });
  });
  m.elements.filter(e => e.kind === 'foundation').forEach(fd => { s.elements[fd.id].load = carried; });

  m.elements.forEach(e => {
    const es = s.elements[e.id];
    const capacity = e.kind === 'foundation' ? CAPACITY_KN * 5 : CAPACITY_KN;
    es.strain = es.load / capacity * 300;
    // Перегрузка порождает трещину; самовосстанавливающийся материал её затягивает.
    if (e.loadBearing && es.load > capacity) es.crack = Math.min(5, es.crack + 0.01);
    if (adaptiveProp(m, e) === 'crack-healing' && es.level >= 0.5 && es.crack > 0) es.crack = Math.max(0, es.crack - 0.03);
    // Протечка: самогерметизирующаяся труба закрывает её, если герметизация включена.
    if (es.leak && adaptiveProp(m, e) === 'leak-sealing' && es.level >= 0.5) { es.sealSteps = (es.sealSteps || 0) + 1; if (es.sealSteps >= 2) { es.leak = 0; es.sealSteps = 0; } }
  });

  // Климат в комнатах.
  // Воздухообмен: окна — сильный, с потерей тепла; вентиляция с рекуперацией — почти без потери тепла.
  const air = d.windowsOpen ? 0.8 : d.ventMech ? 0.6 : 0.05;
  const thermalVent = d.windowsOpen ? 0.8 : d.ventMech ? 0.12 : 0.05;
  const topFloor = floorsUp[0]?.id;
  m.rooms.forEach(r => {
    const rs = roomState(s, r.id);
    const ins = floorLevel(m, s, r.floor, ['wall'], 'thermal-conductivity') ?? 0.5;
    const tint = floorLevel(m, s, r.floor, ['window'], 'transparency') ?? 0;
    const k = 0.08 * (1.6 - ins);                                       // теплопотери, 1/ч
    let solar = env.sun * 1.4 * (1 - 0.8 * tint);
    if (r.floor === topFloor) solar += env.sun * 1.2 * roofAbsorb;      // крыша греет верхний этаж
    const heat = d.heating * 2.5, cool = d.cooling * 2.5;
    rs.t += DT * (k * (env.tOut - rs.t) + solar + 0.3 + heat - cool + thermalVent * (env.tOut - rs.t) * 0.6);
    const leakHere = m.elements.some(e => e.kind === 'pipe' && s.elements[e.id].leak && !s.elements[e.id].valveClosed);
    const wet = /кух|kitchen|ванн|bath/i.test(r.name) ? 1.5 : 0.6;
    rs.h += DT * (wet + env.rain * 0.8 + (leakHere ? 3 : 0) + air * (env.hOut - rs.h) * 0.8 + (d.cooling ? -1 : 0) + (d.dehumidifier ? -5 : 0));
    rs.h = Math.max(10, Math.min(99, rs.h));
    const night = hour >= 22 || hour < 7;
    const people = /спал|bed/i.test(r.name) ? (night ? 150 : 10) : (night ? 5 : 70);
    rs.co2 += DT * (people + (420 - rs.co2) * (0.1 + air * 1.5));
    rs.co2 = Math.max(400, rs.co2);
  });
  s.energyKWh += DT * (3 * d.heating + 3 * d.cooling + 0.15 * d.ventMech + 0.5 * d.dehumidifier);
}

// Текущее показание датчика.
function sensorValue(m, s, sensor) {
  const target = findAny(m, sensor.target);
  if (!target) return null;
  if (['temperature', 'humidity', 'co2'].includes(sensor.type)) {
    let room = target.type === 'room' ? target.item : null;
    if (!room) {
      const c = center(target.item.shape);
      room = m.rooms.find(r => r.floor === target.item.floor && inside(r.shape, c)) || m.rooms.find(r => r.floor === target.item.floor);
    }
    if (!room) return sensor.type === 'temperature' ? s.env.tOut : sensor.type === 'humidity' ? s.env.hOut : 420;
    const rs = roomState(s, room.id);
    return sensor.type === 'temperature' ? rs.t : sensor.type === 'humidity' ? rs.h : rs.co2;
  }
  if (target.type !== 'element') return null;
  const es = elementState(m, s, target.item);
  return { load: es.load, strain: es.strain, crack: es.crack, leak: es.leak }[sensor.type];
}

// Нормы датчика с учётом пределов Конституции (Конституция строже — она и действует).
function sensorNorm(m, sensor) {
  let min = sensor.normMin, max = sensor.normMax;
  m.constitution.rules.filter(r => r.kind === 'limit' && r.sensorType === sensor.type).forEach(r => {
    if (isFinite(r.min)) min = Math.max(min, Number(r.min));
    if (isFinite(r.max)) max = Math.min(max, Number(r.max));
  });
  return { min, max };
}

// Записать показания всех датчиков (для графиков).
function recordSeries(m, s) {
  m.sensors.forEach(x => {
    const v = sensorValue(m, s, x);
    if (v == null) return;
    const arr = s.series[x.id] || (s.series[x.id] = []);
    arr.push(v);
    if (arr.length > 144) arr.shift();   // последние сутки
  });
}

function clockText(s) {
  const day = Math.floor(s.minutes / 1440) + 1, h = Math.floor(s.minutes / 60) % 24, mi = s.minutes % 60;
  return `${t('day')} ${day}, ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}
