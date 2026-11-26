# Формат модели «Живой Дом» — версия 0.1

Модель — один JSON-файл. Единицы СИ: метры, °C, кПа, м/с, %.
Проверка — функция `validateModel()` в `js/model.js`.

```
{
  "format": "living-house-model",     // обязательно, именно это значение
  "version": "0.1",
  "meta":    { name, author, description, created, updated },
  "site":    { climate: { tMinC, tMaxC, snowLoadKPa, windSpeedMs } },
  "materials": [ { id, name, status, adaptive } ],
  "floors":    [ { id, name, level, bottom, top } ],
  "elements":  [ { id, kind, name, floor, material, loadBearing, shape } ],
  "rooms":     [ { id, name, floor, shape } ],
  "sensors":   [ { id, type, target, position, unit, normMin, normMax } ],
  "constitution": { priorities: [...], rules: [ { id, text, kind, ... } ] },
  "brain":   { rules: [], memory: [] },
  "history": [ { time, text } ]
}
```

| Поле | Значения |
|---|---|
| `materials[].status` | `today` — существует сегодня, `prototype` — прототип, `future` — будущее |
| `materials[].adaptive` | `null` или `{ property, note }` — какое свойство меняется |
| `elements[].kind` | `foundation`, `wall`, `slab`, `roof`, `window`, `door`, `column`, `beam`, `pipe` |
| `elements[].shape`, `rooms[].shape` | многоугольник `[[x, y], ...]` в метрах на разрезе, y вверх, 0 — уровень земли |
| `sensors[].type` | `strain` (µm/m), `load` (kN), `crack` (mm), `temperature` (°C), `humidity` (%), `co2` (ppm), `leak` (0/1) |
| `sensors[].target` | id элемента или комнаты |
| `constitution.priorities` | порядок из `safety`, `health`, `comfort`, `economy` |
| `constitution.rules[].kind` | `limit` — предел (`sensorType`, `min`, `max`), `forbid` — запрет (`action`, `from`, `to`), `principle` — принцип (текст) |

Все `id` уникальны во всей модели. `brain` заполняется на этапе «Мозг».
