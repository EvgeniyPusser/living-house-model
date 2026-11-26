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

// Заготовка: функции появятся, когда будет известен API портала.
const PortalStorage = {
  mode: 'portal',
  save() { return Promise.reject(new Error('portalLater')); },
  open() { return Promise.reject(new Error('portalLater')); },
};

// Портал будет открывать программу с параметром ?portal=1 (договорённость, уточнится при подключении).
const ModelStorage = new URLSearchParams(location.search).get('portal') ? PortalStorage : FileStorage;

// Черновик в браузере, чтобы работа не терялась при закрытии вкладки.
const Draft = {
  key: 'lhm-draft',
  load() { try { const m = JSON.parse(localStorage.getItem(this.key)); return m && !validateModel(m).length ? m : null; } catch (e) { return null; } },
  save(m) { try { localStorage.setItem(this.key, JSON.stringify(m)); } catch (e) { /* хранилище недоступно */ } },
};
