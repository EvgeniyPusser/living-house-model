// Сохранение модели. Две реализации с одинаковыми функциями:
//   FileStorage   — независимая программа: скачать / открыть JSON-файл.
//   PortalStorage — внутри портала git-living-things (подключается позже, по API портала).
// Программа выбирает реализацию сама (ModelStorage).

const FileStorage = {
  mode: 'file',
  save(model) {
    const name = (model.meta.name || 'living-house').replace(/[\\/:*?"<>|]+/g, '_') + '.json';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(model, null, 2)], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return Promise.resolve();
  },
  open() {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = () => {
        const file = input.files[0];
        if (!file) return reject(new Error('cancel'));
        file.text().then(text => {
          let model;
          try { model = JSON.parse(text); } catch (e) { return reject(new Error('invalid')); }
          if (validateModel(model).length) return reject(new Error('invalid'));
          resolve(model);
        });
      };
      input.click();
    });
  },
};

// Режим «портал»: программа открыта во фрейме (iframe) на портале git-living-things.
// Обмен через postMessage — программа не знает паролей и ключей портала, сохраняет сам портал.
// Протокол описан в PORTAL.md.
const PORTAL_ORIGIN = (() => {
  const p = new URLSearchParams(location.search).get('portal');
  if (p && /^https?:\/\//.test(p)) { try { return new URL(p).origin; } catch (e) { /* ignore */ } }
  return 'https://portal.living-things.org';
})();
const PortalStorage = {
  mode: 'portal',
  _wait(types, timeoutMs) {
    return new Promise((resolve, reject) => {
      const done = (fn, v) => { clearTimeout(timer); window.removeEventListener('message', on); fn(v); };
      const on = e => {
        if (e.origin !== PORTAL_ORIGIN || !e.data || e.data.source !== 'living-things-portal') return;
        if (e.data.type === 'error') done(reject, new Error(e.data.message || 'portalError'));
        else if (types.includes(e.data.type)) done(resolve, e.data);
      };
      const timer = setTimeout(() => done(reject, new Error('portalNoAnswer')), timeoutMs);
      window.addEventListener('message', on);
    });
  },
  _send(msg) {
    if (window.parent === window) throw new Error('portalNotEmbedded');
    window.parent.postMessage({ source: 'living-house-model', ...msg }, PORTAL_ORIGIN);
  },
  save(model) {
    try {
      const filename = (model.meta.name || 'living-house').replace(/[\\/:*?"<>|]+/g, '_') + '.living-house.json';
      const wait = this._wait(['saved'], 20000);
      this._send({ type: 'save', model, filename });
      return wait;
    } catch (e) { return Promise.reject(e); }
  },
  open() {
    try {
      const wait = this._wait(['model'], 20000).then(d => {
        if (!d.model || validateModel(d.model).length) throw new Error('invalid');
        return d.model;
      });
      this._send({ type: 'open-request' });
      return wait;
    } catch (e) { return Promise.reject(e); }
  },
};

// Портал открывает программу с параметром ?portal=<адрес портала>.
const ModelStorage = new URLSearchParams(location.search).get('portal') ? PortalStorage : FileStorage;

// Портал может сам прислать модель паспорта при открытии.
if (ModelStorage === PortalStorage && window.parent !== window) {
  window.addEventListener('message', e => {
    if (e.origin !== PORTAL_ORIGIN || !e.data || e.data.source !== 'living-things-portal' || e.data.type !== 'model') return;
    if (e.data.model && !validateModel(e.data.model).length && typeof loadModelFromPortal === 'function') loadModelFromPortal(e.data.model);
  });
  window.addEventListener('load', () => window.parent.postMessage({ source: 'living-house-model', type: 'ready', format: MODEL_FORMAT, version: MODEL_VERSION }, PORTAL_ORIGIN));
}

// Черновик в браузере, чтобы работа не терялась при закрытии вкладки.
const Draft = {
  key: 'lhm-draft',
  load() { try { const m = JSON.parse(localStorage.getItem(this.key)); return m && !validateModel(m).length ? m : null; } catch (e) { return null; } },
  save(m) { try { localStorage.setItem(this.key, JSON.stringify(m)); } catch (e) { /* хранилище недоступно */ } },
};
