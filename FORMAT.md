# Living House model format — version 0.1

One JSON file. SI units: metres, °C, kPa, m/s, %. Validation: `validateModel()` in `js/model.js`.

```
{
  "format": "living-house-model",     // required, exactly this value
  "version": "0.1",
  "meta":    { name, author, description, created, updated },
  "site":    { climate: { tMinC, tMaxC, snowLoadKPa, windSpeedMs } },
  "materials": [ { id, name, status, adaptive } ],
  "floors":    [ { id, name, level, bottom, top } ],
  "elements":  [ { id, kind, name, floor, material, loadBearing, shape } ],
  "rooms":     [ { id, name, floor, shape } ],
  "sensors":   [ { id, type, target, position, unit, normMin, normMax } ],
  "constitution": { priorities: [...], rules: [...] },
  "brain":   { rules: [], memory: [ { key, success, fail } ] },
  "history": [ { time, text } ]
}
```

| Field | Values |
|---|---|
| `materials[].status` | `today` (exists today), `prototype`, `future` |
| `materials[].adaptive` | `null` or `{ property, note }`; `property`: `thermal-conductivity`, `transparency`, `reflectance`, `crack-healing`, `leak-sealing` |
| `elements[].kind` | `foundation`, `wall`, `slab`, `roof`, `window`, `door`, `column`, `beam`, `pipe` |
| `elements[].shape`, `rooms[].shape` | polygon `[[x, y], ...]` in metres on the section, y up, 0 = ground level |
| `sensors[].type` | `strain` (µm/m), `load` (kN), `crack` (mm), `temperature` (°C), `humidity` (%), `co2` (ppm), `leak` (0/1) |
| `sensors[].target` | id of an element or a room |
| `constitution.priorities` | order of `safety`, `health`, `comfort`, `economy` |
| `constitution.rules[].kind` | `limit` (`sensorType`, `min`, `max`), `forbid` (`action`, `from`, `to` as HH:MM, may cross midnight), `principle` (`text`) |
| forbid `action` | `open-window`, `vent-mech`, `heating`, `cooling`, `dehumidifier`, `tint-window`, `insulation-change`, `roof-change` |
| `brain.memory[].key` | `<sensorType>:<high|low>:<action>` — how often the action fixed the problem within one model hour |

All `id`s are unique across the model. Constitution limits narrow sensor norms (the stricter one applies).
Simulation state (current readings, material levels, devices) is not stored — it is recalculated.
