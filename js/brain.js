// Мозг дома: держит гомеостаз по нормам датчиков и Конституции хозяина.
// Порядок: найти отклонения → упорядочить по приоритетам Конституции →
// для каждого выбрать действие (сначала материалы, потом техника) →
// проверить запреты Конституции → выполнить и объяснить → запомнить, помогло ли.

const PRIORITY_OF = { load: 'safety', strain: 'safety', crack: 'safety', leak: 'safety', co2: 'health', humidity: 'health', temperature: 'comfort' };
// Действия, которые можно запретить в Конституции.
const ACTIONS = ['open-window', 'vent-mech', 'heating', 'cooling', 'dehumidifier', 'tint-window', 'insulation-change', 'roof-change'];
const HYSTERESIS = 1.5;   // °C: технику выключаем, только когда температура ушла от границы с запасом
const MEMORY_CHECK_STEPS = 6;   // через час проверяем, помогло ли действие

function hhmm(minutes) { const h = Math.floor(minutes / 60) % 24, m = minutes % 60; return h * 60 + m; }
function parseHM(v) { const [h, m] = String(v || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); }

// Запрещено ли действие Конституцией в текущее время? Возвращает правило-запрет или null.
function forbidden(m, s, action) {
  const now = hhmm(s.minutes);
  return m.constitution.rules.find(r => {
    if (r.kind !== 'forbid' || r.action !== action) return false;
    if (!r.from && !r.to) return true;
    const a = parseHM(r.from), b = parseHM(r.to);
    return a <= b ? now >= a && now < b : now >= a || now < b;   // интервал может переходить через полночь
  }) || null;
}

// Найти отклонения датчиков от норм.
function findIssues(m, s) {
  const order = m.constitution.priorities;
  const issues = [];
  m.sensors.forEach(x => {
    const v = sensorValue(m, s, x);
    if (v == null) return;
    const n = sensorNorm(m, x);
    if (v > n.max + 1e-9) issues.push({ sensor: x, value: v, dir: 'high', priority: PRIORITY_OF[x.type] });
    else if (v < n.min - 1e-9) issues.push({ sensor: x, value: v, dir: 'low', priority: PRIORITY_OF[x.type] });
  });
  return issues.sort((a, b) => order.indexOf(a.priority) - order.indexOf(b.priority));
}

// Установить уровень адаптивных элементов с данным свойством. Возвращает true, если что-то изменилось.
function setLevel(m, s, filter, prop, level) {
  let changed = false;
  m.elements.filter(e => adaptiveProp(m, e) === prop && filter(e)).forEach(e => {
    const es = elementState(m, s, e);
    if (es.manual) return;
    if (Math.abs(es.level - level) > 0.01) { es.level = level; changed = true; }
  });
  return changed;
}
function setDevice(s, name, value) {
  if (s.devices[name] === value) return false;
  s.devices[name] = value; return true;
}

// Кандидаты-действия для отклонения. Каждое: { id, action (для запретов), passive, run() → true если что-то сделано }.
function candidates(m, s, is) {
  const x = is.sensor, type = x.type, target = findAny(m, x.target);
  const floor = target?.item.floor;
  const onFloor = e => !floor || e.floor === floor;
  const env = s.env, c = [];
  // Проветривание. В мороз и жару — вентиляция с рекуперацией вместо окон (окна выстудят или перегреют дом).
  const extreme = env.tOut < 10 || env.tOut > 30;
  const vent = [
    { id: 'open-window', action: 'open-window', passive: true, run: () => setDevice(s, 'windowsOpen', 1) },
    { id: 'vent-mech', action: 'vent-mech', passive: false, run: () => setDevice(s, 'ventMech', 1) },
  ];
  if (extreme) vent.reverse();
  // Сообщение хозяину — один раз, пока проблема не исчезнет.
  const alertOnce = id => () => { const k = id + ':' + x.target; if (s.alerted[k]) return false; s.alerted[k] = true; return true; };
  if (type === 'crack') {
    c.push({ id: 'heal-crack', action: null, passive: true, run: () => setLevel(m, s, e => e.id === x.target, 'crack-healing', 1) });
    c.push({ id: 'alert-repair', action: null, passive: false, run: alertOnce('alert-repair'), alert: true });
  }
  if (type === 'leak') {
    c.push({ id: 'seal-leak', action: null, passive: true, run: () => setLevel(m, s, e => e.id === x.target, 'leak-sealing', 1) });
    c.push({ id: 'close-valve', action: null, passive: false, run: () => { const es = s.elements[x.target]; if (es.valveClosed) return false; es.valveClosed = true; return true; }, alert: true });
  }
  if (type === 'load' || type === 'strain') {
    if (s.snowOnRoof > 0) c.push({ id: 'roof-absorb', action: 'roof-change', passive: true, run: () => setLevel(m, s, () => true, 'reflectance', 0) });
    c.push({ id: 'alert-load', action: null, passive: false, run: alertOnce('alert-load'), alert: true });
  }
  if (type === 'co2') c.push(...vent);
  if (type === 'humidity' && is.dir === 'high') {
    // Снаружи так же влажно — проветривание не поможет, нужен осушитель.
    const dehum = { id: 'dehumidify', action: 'dehumidifier', passive: false, run: () => setDevice(s, 'dehumidifier', 1) };
    if (env.hOut >= is.value - 5) c.push(dehum, ...vent); else c.push(...vent, dehum);
  }
  if (type === 'humidity' && is.dir === 'low') c.push({ id: 'stop-vent', action: null, passive: true, run: () => setDevice(s, 'windowsOpen', 0) | setDevice(s, 'ventMech', 0) });
  if (type === 'temperature' && is.dir === 'low') {
    c.push({ id: 'insulate', action: 'insulation-change', passive: true, run: () => setLevel(m, s, onFloor, 'thermal-conductivity', 1) });
    if (env.sun > 0.1) c.push({ id: 'untint', action: 'tint-window', passive: true, run: () => setLevel(m, s, onFloor, 'transparency', 0) });
    if (env.sun > 0.1) c.push({ id: 'roof-absorb', action: 'roof-change', passive: true, run: () => setLevel(m, s, () => true, 'reflectance', 0) });
    c.push({ id: 'close-windows', action: null, passive: true, run: () => setDevice(s, 'windowsOpen', 0) | setDevice(s, 'ventMech', 0) });
    c.push({ id: 'heating-on', action: 'heating', passive: false, run: () => setDevice(s, 'heating', 1) | setDevice(s, 'cooling', 0) });
  }
  if (type === 'temperature' && is.dir === 'high') {
    if (env.sun > 0.1) c.push({ id: 'tint', action: 'tint-window', passive: true, run: () => setLevel(m, s, onFloor, 'transparency', 1) });
    c.push({ id: 'roof-reflect', action: 'roof-change', passive: true, run: () => setLevel(m, s, () => true, 'reflectance', 1) });
    if (env.tOut < is.value - 1) {
      c.push({ id: 'release-heat', action: 'insulation-change', passive: true, run: () => setLevel(m, s, onFloor, 'thermal-conductivity', 0) });
      c.push(...vent);
    } else {
      c.push({ id: 'block-heat', action: 'insulation-change', passive: true, run: () => setLevel(m, s, onFloor, 'thermal-conductivity', 1) });
    }
    c.push({ id: 'heating-off', action: null, passive: true, run: () => setDevice(s, 'heating', 0) });
    c.push({ id: 'cooling-on', action: 'cooling', passive: false, run: () => setDevice(s, 'cooling', 1) });
  }
  // Экономия: сначала пассивные действия. Память: плохо помогавшие действия — в конец.
  const score = a => {
    const mem = (m.brain.memory || []).find(r => r.key === type + ':' + is.dir + ':' + a.id);
    const tries = mem ? mem.success + mem.fail : 0;
    const bad = tries >= 3 && mem.success / tries < 0.3 ? 10 : 0;
    return (a.passive ? 0 : 5) + bad;
  };
  return c.map((a, i) => ({ a, i })).sort((p, q) => score(p.a) - score(q.a) || p.i - q.i).map(p => p.a);
}

// Один такт мозга.
function brainStep(m, s) {
  const issues = findIssues(m, s);
  const decisions = [];
  const handled = new Set();
  issues.forEach(is => {
    const key = is.sensor.type + ':' + is.dir;
    if (handled.has(key + ':' + is.sensor.target)) return;
    handled.add(key + ':' + is.sensor.target);
    for (const a of candidates(m, s, is)) {
      const rule = a.action && forbidden(m, s, a.action);
      if (rule) { decisions.push({ is, action: a.id, blocked: rule }); continue; }
      if (a.run()) {
        decisions.push({ is, action: a.id, alert: a.alert });
        if (!a.alert) s.pending.push({ key: key + ':' + a.id, sensorId: is.sensor.id, dir: is.dir, due: s.minutes + MEMORY_CHECK_STEPS * STEP_MIN });
        break;
      }
    }
  });
  // Сообщения хозяину: проблема ушла — можно сообщить снова, если повторится.
  Object.keys(s.alerted).forEach(k => { const target = k.split(':').pop(); if (!issues.some(i => i.sensor.target === target)) delete s.alerted[k]; });
  // Всё в норме с запасом — выключить лишнюю технику (экономия). Запас не даёт технике дёргаться у границы.
  const temps = m.sensors.filter(x => x.type === 'temperature').map(x => ({ v: sensorValue(m, s, x), n: sensorNorm(m, x) })).filter(o => o.v != null);
  const airIssue = issues.some(i => ['co2', 'humidity'].includes(i.sensor.type) && i.dir === 'high');
  const tempIssue = issues.some(i => i.sensor.type === 'temperature');
  if (temps.every(o => o.v >= o.n.min + HYSTERESIS) && setDevice(s, 'heating', 0)) decisions.push({ action: 'heating-off', relax: true });
  if (temps.every(o => o.v <= o.n.max - HYSTERESIS) && setDevice(s, 'cooling', 0)) decisions.push({ action: 'cooling-off', relax: true });
  if (!issues.some(i => i.sensor.type === 'humidity' && i.dir === 'high') && setDevice(s, 'dehumidifier', 0)) decisions.push({ action: 'dehumidifier-off', relax: true });
  if (!airIssue && !tempIssue) {
    if (setDevice(s, 'windowsOpen', 0)) decisions.push({ action: 'close-windows', relax: true });
    if (setDevice(s, 'ventMech', 0)) decisions.push({ action: 'vent-off', relax: true });
  }
  // Запрещённое действие, которое уже выполняется, — прекратить.
  if (s.devices.windowsOpen && forbidden(m, s, 'open-window')) { s.devices.windowsOpen = 0; decisions.push({ action: 'close-windows', blocked: forbidden(m, s, 'open-window'), stop: true }); }
  if (s.devices.heating && forbidden(m, s, 'heating')) { s.devices.heating = 0; decisions.push({ action: 'heating-off', blocked: forbidden(m, s, 'heating'), stop: true }); }
  if (s.devices.dehumidifier && forbidden(m, s, 'dehumidifier')) { s.devices.dehumidifier = 0; decisions.push({ action: 'dehumidifier-off', blocked: forbidden(m, s, 'dehumidifier'), stop: true }); }
  if (s.devices.cooling && forbidden(m, s, 'cooling')) { s.devices.cooling = 0; decisions.push({ action: 'cooling-off', blocked: forbidden(m, s, 'cooling'), stop: true }); }

  // Память: проверить действия, которым пришло время.
  m.brain.memory = m.brain.memory || [];
  s.pending = s.pending.filter(p => {
    if (p.due > s.minutes) return true;
    const sensor = m.sensors.find(x => x.id === p.sensorId);
    if (!sensor) return false;
    const v = sensorValue(m, s, sensor), n = sensorNorm(m, sensor);
    const ok = p.dir === 'high' ? v <= n.max : v >= n.min;
    let rec = m.brain.memory.find(r => r.key === p.key);
    if (!rec) m.brain.memory.push(rec = { key: p.key, success: 0, fail: 0 });
    ok ? rec.success++ : rec.fail++;
    return false;
  });

  // Журнал: повторяющийся запрет пишем не чаще раза в час модели.
  s.lastLog = s.lastLog || {};
  decisions.forEach(d => {
    if (d.blocked) {
      const k = d.action + ':' + d.blocked.id + ':' + (d.is ? d.is.sensor.target : '');
      if (s.lastLog[k] != null && s.minutes - s.lastLog[k] < 60) return;
      s.lastLog[k] = s.minutes;
    }
    s.log.push({ minutes: s.minutes, text: explain(m, d), level: d.blocked ? 'blocked' : d.alert ? 'alert' : d.relax ? 'relax' : 'act' });
  });
  if (s.log.length > 300) s.log.splice(0, s.log.length - 300);
  return issues;
}

// Объяснение решения человеческим языком.
function explain(m, d) {
  const act = t('act_' + d.action);
  if (d.stop) return `${act} — ${t('forbiddenBy')}: «${d.blocked.text}»`;
  if (d.relax) return `${act} — ${t('allNormal')}`;
  const is = d.is, x = is.sensor, n = sensorNorm(m, x);
  const where = nameOf(m, x.target);
  const why = `${t(x.type)} (${where}) = ${fmtVal(is.value, x)} ${is.dir === 'high' ? '>' : '<'} ${is.dir === 'high' ? n.max : n.min} ${x.unit}; ${t('priority')}: ${t(is.priority)}`;
  if (d.blocked) return `${t('wanted')}: ${act}, ${t('butForbidden')}: «${d.blocked.text}». ${why}`;
  return `${act}. ${t('because')}: ${why}`;
}
function fmtVal(v, x) {
  if (x.type === 'leak') return v ? '1' : '0';
  return Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100;
}
