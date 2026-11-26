// Главный модуль: состояние, кнопки, перерисовка, ход времени.
let model = Draft.load() || cottageTemplate();
model.brain = model.brain || { rules: [], memory: [] };
let selected = null;
let sim = newSim(model, 'normal');
let running = false, speed = 4, brainOn = true, timer = null;

function changed(text) {
  model.meta.updated = new Date().toISOString();
  if (text) model.history.push({ time: model.meta.updated, text });
  if (model.history.length > 200) model.history.splice(0, model.history.length - 200);
  Draft.save(model);
  render();
}

function flash(msg, error) {
  const el = document.getElementById('flash');
  if (!el) return;
  el.textContent = msg;
  el.className = 'flash' + (error ? ' error' : '');
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => { el.textContent = ''; el.className = 'flash'; }, 3500);
}

// Перерисовать только разрез (во время переноса мышкой).
function renderCanvas() {
  document.getElementById('canvasBox').innerHTML = renderSection(model, selected);
}

// Перерисовать то, что меняется со временем, не мешая печатать в полях.
function renderLive() {
  const a = document.activeElement;
  if (a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) && !a.closest('.simbar')) {
    renderCanvas();
    document.getElementById('simBox').innerHTML = renderSimBar();
    document.getElementById('brainBox').innerHTML = renderBrainPanel(model);
    return;
  }
  render();
}

function render() {
  document.documentElement.lang = LANG ? 'en' : 'ru';
  document.documentElement.dataset.theme = THEME;
  document.title = t('title');
  const keep = { kind: document.getElementById('kindSel')?.value, sensor: document.getElementById('sensorSel')?.value };
  const scroll = window.scrollY;
  document.getElementById('app').innerHTML = `
    <header class="top">
      <div class="brand">◉ ${t('title')}</div>
      <input id="name" value="${esc(model.meta.name)}" aria-label="${t('name')}">
      <div class="buttons">
        <button data-a="template">${t('newTemplate')}</button>
        <button data-a="empty">${t('newEmpty')}</button>
        <button data-a="open">${t('open')}</button>
        <button data-a="save" class="primary">${t('save')}</button>
        <button data-a="lang">${LANG ? 'Русский' : 'English'}</button>
        <button data-a="theme">${THEME === 'dark' ? '☀ ' + t('lightTheme') : '☾ ' + t('darkTheme')}</button>
      </div>
      <span class="mode">${t('mode')}: ${t(ModelStorage.mode === 'file' ? 'modeFile' : 'modePortal')}</span>
    </header>
    <div class="note">${t('disclaimer')}</div>
    <div id="flash" class="flash"></div>
    <main class="layout">
      <section class="canvas"><h2>${t('section')}</h2><div id="simBox">${renderSimBar()}</div>${renderToolbar()}<div id="canvasBox">${renderSection(model, selected)}</div></section>
      <aside class="side">
        <h2>${t('passport')}</h2><div id="passport">${renderPassport(model, selected)}</div>
        <div id="brainBox" class="brainbox">${renderBrainPanel(model)}</div>
      </aside>
    </main>
    <div class="lists">${renderLists(model)}</div>`;
  if (keep.kind) document.getElementById('kindSel').value = keep.kind;
  if (keep.sensor && document.getElementById('sensorSel')) document.getElementById('sensorSel').value = keep.sensor;
  window.scrollTo(0, scroll);
}

// ----- время -----
function tick() {
  simStep(model, sim);
  if (brainOn) brainStep(model, sim);
  recordSeries(model, sim);
}
function setRunning(on) {
  running = on;
  clearInterval(timer);
  if (on) timer = setInterval(() => { for (let i = 0; i < speed; i++) tick(); renderLive(); }, 500);
}
function resetSim() {
  sim = newSim(model, document.getElementById('scenarioSel')?.value || sim.scenario);
  recordSeries(model, sim);
}

// ----- кнопки -----
document.addEventListener('click', e => {
  const pick = e.target.closest('[data-pick]');
  if (pick) { e.preventDefault(); selected = pick.dataset.pick; render(); window.scrollTo(0, 0); return; }
  const b = e.target.closest('[data-a]');
  if (!b || b.disabled) return;
  const a = b.dataset.a;
  let text = null;
  if (a === 'template') { remember(); model = cottageTemplate(); selected = null; resetSim(); return changed(); }
  if (a === 'empty') { remember(); model = emptyModel(); selected = null; resetSim(); return changed(); }
  if (a === 'lang') { setLang(1 - LANG); return render(); }
  if (a === 'theme') { setTheme(THEME === 'dark' ? 'light' : 'dark'); return render(); }
  if (a === 'save') return ModelStorage.save(model).then(() => flash(t('saved'))).catch(err => flash(t(err.message), true));
  if (a === 'open') return ModelStorage.open().then(m => { remember(); model = m; model.brain = model.brain || { rules: [], memory: [] }; selected = null; resetSim(); changed(); flash(t('opened')); })
    .catch(err => { if (err.message !== 'cancel') flash(t(err.message), true); });
  // симуляция
  if (a === 'play') { setRunning(!running); return render(); }
  if (a === 'step') { tick(); return render(); }
  if (a === 'reset') { setRunning(false); resetSim(); return render(); }
  // тело
  if (a === 'addElement') text = addElement(document.getElementById('kindSel').value);
  if (a === 'addRoom') text = addRoom();
  if (a === 'addFloor') text = addFloor(false);
  if (a === 'delete') { text = deleteSelected(); if (!text) return; }
  if (a === 'undo') { if (undo()) render(); return; }
  if (a === 'deleteFloor') {
    const r = deleteFloor(b.dataset.floor);
    if (r.error) return flash(t(r.error), true);
    text = r.text;
  }
  // датчики
  if (a === 'addSensor') {
    const r = addSensor(document.getElementById('sensorSel').value);
    if (r.error) return flash(t(r.error), true);
    text = r.text;
  }
  // материалы
  if (a === 'addMaterial') { addMaterial(); text = t('material') + ': ' + t('added'); }
  if (a === 'deleteMaterial') { if (!deleteMaterial(b.dataset.id)) return; text = t('material') + ': ' + t('deleted').toLowerCase(); }
  // Конституция
  if (a === 'prioUp' || a === 'prioDown') { if (!movePriority(b.dataset.p, a === 'prioUp' ? -1 : 1)) return; text = t('prioritiesChanged') + ': ' + model.constitution.priorities.map(t).join(' > '); }
  if (a === 'addRule') { addRule(b.dataset.kind); text = t('ruleAdded'); }
  if (a === 'deleteRule') { remember(); deleteRule(b.dataset.id); text = t('ruleDeleted'); }
  if (a === 'clearMemory') { remember(); model.brain.memory = []; text = t('memoryCleared'); }
  if (text) changed(text);
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'name') { remember(); model.meta.name = el.value.trim() || model.meta.name; return changed(); }
  if (el.id === 'scenarioSel') { setRunning(false); resetSim(); return render(); }
  if (el.id === 'speedSel') { speed = Number(el.value); if (running) setRunning(true); return; }
  if (el.id === 'brainOn') { brainOn = el.checked; return render(); }
  // ручное управление адаптивным элементом (состояние симуляции, не модель)
  if (el.dataset.manual) { const es = sim.elements[el.dataset.manual]; if (es) es.manual = el.checked; return render(); }
  if (el.dataset.adapt) { const es = sim.elements[el.dataset.adapt]; if (es) es.level = Number(el.value); return render(); }
  let err;
  const mat = el.closest('[data-mat]'), rule = el.closest('[data-rule]');
  if (mat && el.dataset.mf) { updateMaterial(mat.dataset.mat, el.dataset.mf, el.value); return changed(); }
  if (rule && el.dataset.rf) {
    err = updateRule(rule.dataset.rule, el.dataset.rf, el.value);
    if (err) { render(); return flash(t(err), true); }
    return changed();
  }
  const f = el.dataset.f;
  if (!f) return;
  if (f.startsWith('s:')) err = updateSensor(f.slice(2), el.value);
  else err = updateField(f, el.type === 'checkbox' ? el.checked : el.value);
  if (err) { render(); return flash(t(err), true); }
  changed();
});

// Модель, присланная порталом (режим «портал»).
function loadModelFromPortal(m) {
  remember(); model = m; model.brain = model.brain || { rules: [], memory: [] };
  selected = null; resetSim(); changed(); flash(t('opened'));
}

recordSeries(model, sim);
render();
