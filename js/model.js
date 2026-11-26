// Формат модели «Живой Дом» и шаблон коттеджа.
// Единицы — СИ: метры, градусы Цельсия, килопаскали, проценты.
// Подробное описание формата — FORMAT.md.

const MODEL_FORMAT = 'living-house-model';
const MODEL_VERSION = '0.1';

// Виды элементов тела дома.
const ELEMENT_KINDS = ['foundation', 'wall', 'slab', 'roof', 'window', 'door', 'column', 'beam', 'pipe'];
// Виды датчиков: единица и разумные границы по умолчанию.
const SENSOR_TYPES = {
  strain:      { unit: 'µm/m', min: 0,  max: 500 },  // деформация
  load:        { unit: 'kN',   min: 0,  max: 200 },  // нагрузка
  crack:       { unit: 'mm',   min: 0,  max: 0.3 },  // ширина трещины
  temperature: { unit: '°C',   min: 18, max: 26 },
  humidity:    { unit: '%',    min: 30, max: 60 },
  co2:         { unit: 'ppm',  min: 400, max: 1000 },
  leak:        { unit: 'bool', min: 0,  max: 0 },     // 0 — сухо, 1 — протечка
};
// Насколько материал реален сегодня.
const MATERIAL_STATUS = ['today', 'prototype', 'future'];
const PRIORITIES = ['safety', 'health', 'comfort', 'economy'];

function uid(prefix) {
  return prefix + '-' + Math.random().toString(36).slice(2, 8);
}

// Шаблон: небольшой двухэтажный коттедж, разрез 10 м × 8.5 м.
function cottageTemplate() {
  const now = new Date().toISOString();
  return {
    format: MODEL_FORMAT,
    version: MODEL_VERSION,
    meta: {
      name: L('Коттедж — шаблон', 'Cottage — template'),
      author: '',
      description: L('Небольшой двухэтажный коттедж: разрез, датчики, адаптивные материалы, Конституция.', 'Small two-storey cottage: section, sensors, adaptive materials, Constitution.'),
      created: now,
      updated: now,
    },
    site: {
      climate: { tMinC: -5, tMaxC: 38, snowLoadKPa: 0.5, windSpeedMs: 25 },
    },
    materials: [
      { id: 'm-rc',      name: L('Железобетон', 'Reinforced concrete'),                    status: 'today',     adaptive: null },
      { id: 'm-shc',     name: L('Самовосстанавливающийся бетон', 'Self-healing concrete'),  status: 'prototype', adaptive: { property: 'crack-healing', note: L('затягивает микротрещины', 'seals micro-cracks') } },
      { id: 'm-ins',     name: L('Адаптивная теплоизоляция', 'Adaptive insulation'),       status: 'future',    adaptive: { property: 'thermal-conductivity', note: L('меняет теплопроводность: зимой держит тепло, летом отдаёт', 'changes conductivity: holds heat in winter, releases it in summer') } },
      { id: 'm-glass',   name: L('Электрохромное стекло', 'Electrochromic glass'),          status: 'today',     adaptive: { property: 'transparency', note: L('затемняется от солнца', 'tints against the sun') } },
      { id: 'm-roof',    name: L('Термохромное покрытие крыши', 'Thermochromic roof coating'),    status: 'prototype', adaptive: { property: 'reflectance', note: L('в жару отражает солнце, в холод поглощает', 'reflects sun in heat, absorbs it in cold') } },
      { id: 'm-pipe',    name: L('Самогерметизирующаяся труба', 'Self-sealing pipe'),    status: 'prototype', adaptive: { property: 'leak-sealing', note: L('закрывает малую протечку', 'seals a small leak') } },
      { id: 'm-timber',  name: L('Дерево (стропила)', 'Timber (rafters)'),              status: 'today',     adaptive: null },
    ],
    floors: [
      { id: 'f0', name: L('Фундамент', 'Foundation'), level: 0, bottom: -0.8, top: 0 },
      { id: 'f1', name: L('1 этаж', 'Floor 1'),    level: 1, bottom: 0,    top: 3.0 },
      { id: 'f2', name: L('2 этаж', 'Floor 2'),    level: 2, bottom: 3.25, top: 6.25 },
    ],
    // shape — многоугольник [[x, y], ...] в метрах, y вверх.
    elements: [
      el('e-found',   'foundation', L('Фундаментная плита', 'Foundation slab'),     'f0', 'm-shc', true,  [[-0.3, -0.8], [10.3, -0.8], [10.3, 0], [-0.3, 0]]),
      el('e-w1l',     'wall',       L('Наружная стена 1 эт. (лев.)', 'External wall F1 (left)'), 'f1', 'm-ins', true,  [[0, 0], [0.35, 0], [0.35, 3.0], [0, 3.0]]),
      el('e-w1r',     'wall',       L('Наружная стена 1 эт. (пр.)', 'External wall F1 (right)'),  'f1', 'm-ins', true,  [[9.65, 0], [10, 0], [10, 3.0], [9.65, 3.0]]),
      el('e-w1in',    'wall',       L('Внутренняя несущая стена', 'Internal load-bearing wall'),    'f1', 'm-rc',  true,  [[4.85, 0], [5.15, 0], [5.15, 3.0], [4.85, 3.0]]),
      el('e-slab1',   'slab',       L('Перекрытие 1–2 этажа', 'Slab F1–F2'),         'f1', 'm-shc', true,  [[0, 3.0], [10, 3.0], [10, 3.25], [0, 3.25]]),
      el('e-w2l',     'wall',       L('Наружная стена 2 эт. (лев.)', 'External wall F2 (left)'), 'f2', 'm-ins', true,  [[0, 3.25], [0.35, 3.25], [0.35, 6.25], [0, 6.25]]),
      el('e-w2r',     'wall',       L('Наружная стена 2 эт. (пр.)', 'External wall F2 (right)'),  'f2', 'm-ins', true,  [[9.65, 3.25], [10, 3.25], [10, 6.25], [9.65, 6.25]]),
      el('e-slab2',   'slab',       L('Чердачное перекрытие', 'Attic slab'),         'f2', 'm-rc',  true,  [[0, 6.25], [10, 6.25], [10, 6.45], [0, 6.45]]),
      el('e-roof',    'roof',       L('Крыша', 'Roof'),                        'f2', 'm-roof', true, [[-0.6, 6.25], [5, 8.6], [10.6, 6.25], [10.2, 6.25], [5, 8.25], [-0.2, 6.25]]),
      el('e-win1',    'window',     L('Окно 1 эт.', 'Window F1'),                   'f1', 'm-glass', false, [[0, 1.0], [0.35, 1.0], [0.35, 2.4], [0, 2.4]]),
      el('e-win2',    'window',     L('Окно 2 эт.', 'Window F2'),                   'f2', 'm-glass', false, [[9.65, 4.25], [10, 4.25], [10, 5.65], [9.65, 5.65]]),
      el('e-pipe',    'pipe',       L('Стояк водоснабжения', 'Water riser'),          'f1', 'm-pipe', false, [[8.6, -0.8], [8.75, -0.8], [8.75, 6.25], [8.6, 6.25]]),
    ],
    rooms: [
      { id: 'r-living',  name: L('Гостиная', 'Living room'), floor: 'f1', shape: [[0.35, 0], [4.85, 0], [4.85, 3.0], [0.35, 3.0]] },
      { id: 'r-kitchen', name: L('Кухня', 'Kitchen'),    floor: 'f1', shape: [[5.15, 0], [9.65, 0], [9.65, 3.0], [5.15, 3.0]] },
      { id: 'r-bedroom', name: L('Спальня', 'Bedroom'),  floor: 'f2', shape: [[0.35, 3.25], [9.65, 3.25], [9.65, 6.25], [0.35, 6.25]] },
    ],
    // target — id элемента или комнаты; position — точка [x, y] на схеме.
    sensors: [
      sensor('s-found', 'strain',      'e-found', [5, -0.4]),
      sensor('s-inw',   'load',        'e-w1in',  [5, 1.5]),
      sensor('s-slab',  'crack',       'e-slab1', [2.5, 3.12]),
      sensor('s-roof',  'load',        'e-roof',  [5, 7.9], 60),   // крыша: свой вес + снег
      sensor('s-t1',    'temperature', 'r-living',  [2.6, 2.4]),
      sensor('s-h1',    'humidity',    'r-kitchen', [6.5, 2.4]),
      sensor('s-t2',    'temperature', 'r-bedroom', [2.6, 5.6]),
      sensor('s-co2',   'co2',         'r-bedroom', [4.0, 5.6]),
      sensor('s-leak',  'leak',        'e-pipe',  [8.67, 0.6]),
    ],
    constitution: {
      priorities: ['safety', 'health', 'comfort', 'economy'],
      rules: [
        { id: 'c-1', text: L('Температура в жилых комнатах не ниже 18 °C и не выше 26 °C', 'Living rooms between 18 °C and 26 °C'), kind: 'limit', sensorType: 'temperature', min: 18, max: 26 },
        { id: 'c-2', text: L('Влажность 30–60 %', 'Humidity 30–60 %'), kind: 'limit', sensorType: 'humidity', min: 30, max: 60 },
        { id: 'c-3', text: L('Не открывать окна ночью (23:00–07:00)', 'Do not open windows at night (23:00–07:00)'), kind: 'forbid', action: 'open-window', from: '23:00', to: '07:00' },
        { id: 'c-4', text: L('При угрозе конструкции — сначала безопасность, потом комфорт', 'If the structure is at risk — safety first, comfort second'), kind: 'principle' },
      ],
    },
    brain: { rules: [], memory: [] },   // заполняется на этапе «Мозг»
    history: [{ time: now, text: L('Создано из шаблона «Коттедж»', 'Created from the Cottage template') }],
  };
}

function el(id, kind, name, floor, material, loadBearing, shape) {
  return { id, kind, name, floor, material, loadBearing, shape };
}
function sensor(id, type, target, position, max) {
  const t = SENSOR_TYPES[type];
  return { id, type, target, position, unit: t.unit, normMin: t.min, normMax: max ?? t.max };
}

function emptyModel() {
  const m = cottageTemplate();
  m.meta.name = L('Новый дом', 'New house');
  m.meta.description = '';
  Object.assign(m, { materials: [], elements: [], rooms: [], sensors: [] });
  m.constitution.rules = [];
  m.history = [{ time: m.meta.created, text: L('Создан пустой проект', 'Empty project created') }];
  return m;
}

// Проверка модели. Возвращает список ошибок (пустой — модель верна).
function validateModel(m) {
  const errors = [];
  const need = (cond, msg) => { if (!cond) errors.push(msg); };
  need(m && typeof m === 'object', 'not-object');
  if (errors.length) return errors;
  need(m.format === MODEL_FORMAT, 'format');
  need(typeof m.version === 'string', 'version');
  ['materials', 'floors', 'elements', 'rooms', 'sensors'].forEach(k => need(Array.isArray(m[k]), 'missing:' + k));
  need(m.constitution && Array.isArray(m.constitution.rules), 'missing:constitution');
  if (errors.length) return errors;
  const ids = new Set();
  const all = [...m.materials, ...m.floors, ...m.elements, ...m.rooms, ...m.sensors];
  all.forEach(x => { need(x.id && !ids.has(x.id), 'duplicate-id:' + x.id); ids.add(x.id); });
  const mats = new Set(m.materials.map(x => x.id));
  const floors = new Set(m.floors.map(x => x.id));
  m.elements.forEach(e => {
    need(ELEMENT_KINDS.includes(e.kind), 'element-kind:' + e.id);
    need(floors.has(e.floor), 'element-floor:' + e.id);
    need(!e.material || mats.has(e.material), 'element-material:' + e.id);
    need(Array.isArray(e.shape) && e.shape.length >= 3, 'element-shape:' + e.id);
  });
  const targets = new Set([...m.elements, ...m.rooms].map(x => x.id));
  m.sensors.forEach(s => {
    need(SENSOR_TYPES[s.type], 'sensor-type:' + s.id);
    need(targets.has(s.target), 'sensor-target:' + s.id);
  });
  m.materials.forEach(x => need(MATERIAL_STATUS.includes(x.status), 'material-status:' + x.id));
  return errors;
}
