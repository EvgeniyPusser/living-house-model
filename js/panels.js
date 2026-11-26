// Панели: симуляция, мозг, редакторы материалов и Конституции, память мозга.

function renderSimBar() {
  const e = sim.env, d = sim.devices;
  const dev = (on, key) => `<span class="dev ${on ? 'on' : ''}">${t(key)}</span>`;
  return `<div class="simbar">
    <select id="scenarioSel" aria-label="${t('scenario')}">${SCENARIOS.map(k => `<option value="${k}" ${k === sim.scenario ? 'selected' : ''}>${esc(t('sc_' + k))}</option>`).join('')}</select>
    <button data-a="play" class="${running ? 'primary' : ''}">${running ? '⏸ ' + t('pause') : '▶ ' + t('play')}</button>
    <button data-a="step">${t('stepBtn')}</button>
    <select id="speedSel" aria-label="${t('speed')}">${[1, 4, 12].map(v => `<option value="${v}" ${v === speed ? 'selected' : ''}>×${v}</option>`).join('')}</select>
    <button data-a="reset">${t('reset')}</button>
    <label class="check"><input type="checkbox" id="brainOn" ${brainOn ? 'checked' : ''}> ${t('brainOn')}</label>
    <span class="clock">${clockText(sim)}</span>
  </div>
  <div class="envbar small">
    ${t('outside')}: ${e.tOut.toFixed(1)} °C · ${t('sun')} ${Math.round(e.sun * 100)} % · ${t('humidity')} ${Math.round(e.hOut)} %
    ${e.rain ? ' · ' + t('rainWord') : ''}${sim.snowOnRoof > 0.05 ? ` · ${t('snowOnRoof')} ${sim.snowOnRoof.toFixed(2)} kPa` : ''}
    · ${dev(d.heating, 'dev_heating')} ${dev(d.cooling, 'dev_cooling')} ${dev(d.ventMech, 'dev_vent')} ${dev(d.windowsOpen, 'dev_windows')} ${dev(d.dehumidifier, 'dev_dehum')}
    · ${t('energy')}: ${sim.energyKWh.toFixed(1)} kWh
  </div>`;
}

function renderBrainPanel(m) {
  const issues = findIssues(m, sim);
  const status = m.constitution.priorities.map(p => {
    const n = issues.filter(i => i.priority === p).length;
    return `<div class="prio ${n ? 'warn' : 'ok'}">${n ? '⚠' : '✔'} ${esc(t(p))}${n ? ` (${n})` : ''}</div>`;
  }).join('');
  const log = sim.log.slice(-14).reverse().map(l => `<div class="log ${l.level}"><span class="small muted">${clockText({ minutes: l.minutes }).split(', ')[1]}</span> ${esc(l.text)}</div>`).join('');
  return `<h2>${t('brain')}</h2>
    <div class="prios">${status}</div>
    ${brainOn ? '' : `<p class="small warntxt">${t('brainOffHint')}</p>`}
    <div class="logbox">${log || `<div class="small muted">${t('noDecisions')}</div>`}</div>`;
}

function renderMaterialsEditor(m) {
  const props = [['', t('none')], ...Object.keys(ADAPTIVE_PROPS).map(k => [k, t('prop_' + k)])];
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
  return `<section><h2>${t('materials')}</h2>
    ${m.materials.map(x => `<div class="matrow" data-mat="${esc(x.id)}">
      <input data-mf="name" value="${esc(x.name)}" aria-label="${t('name')}">
      <select data-mf="status">${opt(MATERIAL_STATUS.map(k => [k, t(k)]), x.status)}</select>
      <select data-mf="property">${opt(props, x.adaptive ? x.adaptive.property : '')}</select>
      ${x.adaptive ? `<input data-mf="note" value="${esc(x.adaptive.note)}" aria-label="${t('note')}" class="wide">` : ''}
      <button class="link" data-a="deleteMaterial" data-id="${esc(x.id)}">${t('delete')}</button>
    </div>`).join('') || `<p class="muted">${t('none')}</p>`}
    <button data-a="addMaterial">${t('addMaterial')}</button></section>`;
}

function renderConstitutionEditor(m) {
  const c = m.constitution;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const rules = c.rules.map(r => {
    let fields = '';
    if (r.kind === 'limit') fields = `<select data-rf="sensorType">${opt(Object.keys(SENSOR_TYPES).filter(k => k !== 'leak').map(k => [k, t(k)]), r.sensorType)}</select>
      <input type="number" step="any" data-rf="min" value="${esc(r.min)}" aria-label="min"> … <input type="number" step="any" data-rf="max" value="${esc(r.max)}" aria-label="max">`;
    if (r.kind === 'forbid') fields = `<select data-rf="action">${opt(ACTIONS.map(k => [k, t('act_' + k)]), r.action)}</select>
      ${t('from')} <input data-rf="from" value="${esc(r.from || '')}" placeholder="23:00" class="time"> ${t('to')} <input data-rf="to" value="${esc(r.to || '')}" placeholder="07:00" class="time">`;
    if (r.kind === 'principle') fields = `<input data-rf="text" value="${esc(r.text)}" class="wide">`;
    return `<div class="rule" data-rule="${esc(r.id)}"><span class="tag">${esc(t(r.kind))}</span> ${fields}
      ${r.kind !== 'principle' ? `<div class="small muted">${esc(r.text)}</div>` : ''}
      <button class="link" data-a="deleteRule" data-id="${esc(r.id)}">${t('delete')}</button></div>`;
  }).join('');
  return `<section><h2>${t('constitution')}</h2>
    <p><b>${t('priorities')}</b> <span class="small muted">${t('prioritiesHint')}</span></p>
    <ol class="prio-list">${c.priorities.map((p, i) => `<li>${esc(t(p))}
      <button class="link" data-a="prioUp" data-p="${p}" ${i === 0 ? 'disabled' : ''}>↑</button>
      <button class="link" data-a="prioDown" data-p="${p}" ${i === c.priorities.length - 1 ? 'disabled' : ''}>↓</button></li>`).join('')}</ol>
    <p><b>${t('rules')}</b></p>${rules || `<p class="muted">${t('none')}</p>`}
    <div class="inline"><button data-a="addRule" data-kind="limit">+ ${t('limit')}</button>
      <button data-a="addRule" data-kind="forbid">+ ${t('forbid')}</button>
      <button data-a="addRule" data-kind="principle">+ ${t('principle')}</button></div></section>`;
}

function renderMemory(m) {
  const mem = (m.brain.memory || []).slice().sort((a, b) => (b.success + b.fail) - (a.success + a.fail));
  return `<section><h2>${t('brainMemory')}</h2><p class="small muted">${t('memoryHint')}</p>
    <table class="kv"><tr><th>${t('situation')}</th><th>${t('action')}</th><th>${t('helped')}</th></tr>
    ${mem.map(r => { const [type, dir, ...a] = r.key.split(':'); const tries = r.success + r.fail;
      return `<tr><td>${esc(t(type))} ${dir === 'high' ? '↑' : '↓'}</td><td>${esc(t('act_' + a.join(':')))}</td><td>${r.success}/${tries} (${Math.round(r.success / tries * 100)} %)</td></tr>`; }).join('')
      || `<tr><td colspan="3" class="muted">${t('none')}</td></tr>`}</table>
    ${mem.length ? `<button class="link" data-a="clearMemory">${t('clearMemory')}</button>` : ''}</section>`;
}
