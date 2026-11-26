# Embedding in the git-living-things portal

The program runs inside an `<iframe>` on a passport page. It never sees portal passwords or keys:
the portal itself stores the model, as a file attachment of the passport.

## 1. Iframe

```html
<iframe id="living-house"
  src="https://evgeniypusser.github.io/living-house-model/?portal=https://portal.living-things.org"
  style="width:100%;height:90vh;border:0"></iframe>
```

`?portal=<portal origin>` switches the program to portal mode. Messages from any other origin are ignored.

## 2. Messages

All messages are `postMessage` objects.

| Direction | `source` | `type` | Fields | Meaning |
|---|---|---|---|---|
| program → portal | `living-house-model` | `ready` | `format`, `version` | program loaded |
| program → portal | `living-house-model` | `save` | `model`, `filename` | user pressed Save |
| program → portal | `living-house-model` | `open-request` | — | user pressed Open |
| portal → program | `living-things-portal` | `model` | `model` | load this model (reply to `ready` or `open-request`) |
| portal → program | `living-things-portal` | `saved` | — | save succeeded |
| portal → program | `living-things-portal` | `error` | `message` | save/open failed |

The program waits up to 20 s for a reply.

## 3. Portal side (example for git-living-things, `supabase-backend.js` functions)

```js
import { uploadCloudFile, downloadCloudFile } from './supabase-backend.js';

const APP = 'https://evgeniypusser.github.io';            // origin of the program
const frame = document.getElementById('living-house');
const reply = msg => frame.contentWindow.postMessage({ source: 'living-things-portal', ...msg }, APP);

window.addEventListener('message', async e => {
  if (e.origin !== APP || e.source !== frame.contentWindow || e.data?.source !== 'living-house-model') return;
  try {
    if (e.data.type === 'save') {
      const file = new File([JSON.stringify(e.data.model, null, 2)], e.data.filename, { type: 'application/json' });
      const form = new FormData();
      form.set('category', 'system');                    // or a new category, e.g. 'living-model'
      await uploadCloudFile(passportId, file, form);
      reply({ type: 'saved' });
    }
    if (e.data.type === 'ready' || e.data.type === 'open-request') {
      const att = latestAttachment(passportId, '.living-house.json');   // the passport's newest model file
      if (!att) return e.data.type === 'open-request' && reply({ type: 'error', message: 'noModel' });
      const url = await downloadCloudFile(passportId, att.id, att.name);
      reply({ type: 'model', model: await (await fetch(url)).json() });
    }
  } catch (err) {
    reply({ type: 'error', message: err.message });
  }
});
```

`passportId` and `latestAttachment` come from the passport page of the portal.
Model files are named `<name>.living-house.json`; the format is described in `FORMAT.md`.
