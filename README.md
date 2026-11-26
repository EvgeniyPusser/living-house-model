# Living House — model

A builder for a "living house" model: body (structure), nerves (sensors), organs (adaptive materials),
a brain that keeps homeostasis, and the owner's Constitution that the brain obeys.

**Illustrative model — not an engineering calculation.**

## Run

Double-click `index.html`. No server, no install. Buttons: English / Русский, dark / light theme.

## What it does

1. **Body** — floors, walls, slabs, roof, windows, doors, columns, beams, pipes, rooms. Add, drag (5 cm step), resize, delete, undo (Ctrl+Z).
2. **Sensors** — strain, load, crack, temperature, humidity, CO₂, leak. Norms, live values on the section, 24 h chart.
3. **Adaptive materials** — insulation, window tint, roof reflectance, crack self-healing, leak self-sealing; status *today / prototype / future*; manual control.
4. **Constitution** — priority order (safety, health, comfort, economy), limits, prohibitions by time, principles.
5. **Brain and scenarios** — normal day, heat, frost, rain, snowfall, slab crack, pipe leak. Each 10 model minutes the brain checks sensors against norms and the Constitution, solves problems by priority, tries materials before machines, respects prohibitions, explains every decision and remembers what helped.
6. **Save** — file mode: JSON download / open. Portal mode: saves into a git-living-things passport (see `PORTAL.md`).

## Files

| File | Purpose |
|---|---|
| `js/model.js` | model format, cottage template, validation |
| `js/storage.js` | saving: file / portal, browser draft |
| `js/editor.js` | builder: body, sensors, materials, Constitution, undo |
| `js/sim.js` | simulation: weather, rooms, loads, cracks, leaks |
| `js/brain.js` | the brain: homeostasis, Constitution, memory |
| `js/view.js`, `js/panels.js` | drawing and panels |
| `js/i18n.js` | English / Russian texts, theme |
| `js/app.js` | state, buttons, time |
| `FORMAT.md` | model file format |
| `PORTAL.md` | embedding in the portal |
