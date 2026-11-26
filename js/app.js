// Главный модуль: состояние, кнопки, перерисовка.
let model = Draft.load() || cottageTemplate();
let selected = null;

function changed(text) {
  model.meta.updated = new Date().toISOString();
  if (text) model.history.push({ time: model.meta.updated, text });
  Draft.save(model);
  render();
}

function flash(msg, error) {
  const el = document.getElementById('flash');
  if (!el) return;
  el.textContent = msg;
  el.className = 'flash' + (error ? ' error' : '');
  clearTimeout(flash.timer);
  flash.timer = setTimeout(() => { el.textContent = ''; el.className = 'flash'; }, 3000);
}

// Перерисовать только разрез (во время переноса мышкой).
function renderCanvas() {
  document.getElementById('canvasBox').innerHTML = renderSection(model, selected);
}

function render() {
  document.documentElement.lang = LANG ? 'en' : 'ru';
  document.title = t('title');
  const kind = document.getElementById('kindSel')?.value;
  document.getElementById('app').innerHTML = `
    <header class="top">
      <div class="brand">◉ ${t('title')}</div>
      <input id="name" value="${esc(model.meta.name)}" aria-label="name">
      <div class="buttons">
        <button data-a="template">${t('newTemplate')}</button>
        <button data-a="empty">${t('newEmpty')}</button>
        <button data-a="open">${t('open')}</button>
        <button data-a="save" class="primary">${t('save')}</button>
        <button data-a="lang">${LANG ? 'Русский' : 'English'}</button>
      </div>
      <span class="mode">${t('mode')}: ${t(ModelStorage.mode === 'file' ? 'modeFile' : 'modePortal')}</span>
    </header>
    <div class="note">${t('disclaimer')}</div>
    <div id="flash" class="flash"></div>
    <main class="layout">
      <section class="canvas"><h2>${t('section')}</h2>${renderToolbar()}<div id="canvasBox">${renderSection(model, selected)}</div></section>
      <aside class="side"><h2>${t('passport')}</h2><div id="passport">${renderPassport(model, selected)}</div></aside>
    </main>
    <div class="lists">${renderLists(model)}</div>`;
  if (kind) document.getElementById('kindSel').value = kind;
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a;
  let text = null;
  if (a === 'template') { remember(); model = cottageTemplate(); selected = null; return changed(); }
  if (a === 'empty') { remember(); model = emptyModel(); selected = null; return changed(); }
  if (a === 'lang') { setLang(1 - LANG); return render(); }
  if (a === 'save') return ModelStorage.save(model).then(() => flash(t('saved'))).catch(err => flash(t(err.message), true));
  if (a === 'open') return ModelStorage.open().then(m => { remember(); model = m; selected = null; changed(); flash(t('opened')); })
    .catch(err => { if (err.message !== 'cancel') flash(t(err.message), true); });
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
  if (text) changed(text);
});

document.addEventListener('change', e => {
  if (e.target.id === 'name') { remember(); model.meta.name = e.target.value.trim() || model.meta.name; return changed(); }
  const f = e.target.dataset.f;
  if (!f) return;
  const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  const err = updateField(f, value);
  if (err) { render(); return flash(t(err), true); }
  changed();
});

render();
