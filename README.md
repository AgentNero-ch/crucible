# CRUCIBLE

**Put the answer on trial. — A multi-agent adversarial reasoning engine,
built on Xiaomi MiMo.**

A chatbot hands you one voice, confident whether it should be or not,
and never cross-examined. CRUCIBLE does the opposite. You submit a claim
or a decision you are weighing, and it convenes a panel of reasoning
agents: an **Advocate** builds the strongest case for it, an
**Adversary** builds the strongest case against, the Advocate answers
the attack, and an **Arbiter** rules — a verdict, a confidence score,
and the exact cruxes that would overturn it.

What you get back is not the first answer. It is the one still standing
after the fight.

Built for the **MiMo Trillion-Token Creator Program**.

---

## What's in here

```
crucible/
├── index.html                    the page
├── style.css                     the design system
├── app.js                        panel orchestration + UI
├── netlify.toml                  build config (no build step)
├── netlify/functions/crucible.js MiMo panel proxy (key stays server-side)
└── README.md
```

No framework, no bundler, no `npm install`. The serverless function
uses Node 18's built-in `fetch`, so it has zero dependencies.

---

## Deploy to Netlify

**Option A — drag & drop**

1. Go to <https://app.netlify.com/drop>.
2. Drag the whole `crucible` folder onto the page.
3. It's live. It runs in **demo mode** until you add a key.

**Option B — Git**

Push this folder to a repo and "Add new site → Import from Git". The
included `netlify.toml` configures everything.

---

## Going live with MiMo

CRUCIBLE runs fully without a key (see *Demo vs Live* below). To convene
real panels:

1. Get an API key from the MiMo open platform:
   <https://platform.xiaomimimo.com/>
2. In Netlify: **Site settings → Environment variables → Add**
   - Key:   `MIMO_API_KEY`
   - Value: *your MiMo key*
3. Redeploy (or **Trigger deploy**). On next load the status chip in the
   chamber reads **`live · mimo-v2.5-pro`** instead of `demo mode`.

The key is read only inside `netlify/functions/crucible.js`. The browser
calls `/.netlify/functions/crucible`; it never sees, and cannot leak,
the key. The model can be switched in the chamber's settings between
`mimo-v2.5-pro`, `mimo-v2.5`, and `mimo-v2-flash`.

---

## Demo vs Live

| | Demo mode (no key) | Live mode (`MIMO_API_KEY` set) |
|---|---|---|
| Three prepared cases | Hand-authored full transcripts + verdicts | Re-argued live by MiMo |
| Your own claim | The *shape* of a case — what each chair would argue | A full panel, reasoned end to end |
| Verdict | Placeholder confidence | Real leaning, confidence and cruxes |

Demo mode exists so a reviewer can feel the whole instrument in ten
seconds with nothing to configure — then see exactly what a key turns
on. Nothing is faked as live: the status chip never lies.

---

## How the panel runs

The panel is **four independent MiMo reasoning calls**, orchestrated by
the browser so each handoff is visible on screen:

```
stage 01  ADVOCATE   — sees the claim only          → strongest case FOR
stage 02  ADVERSARY  — sees the claim + Advocate     → strongest case AGAINST
stage 03  ADVOCATE   — sees the claim + both turns   → direct rebuttal
stage 04  ARBITER    — sees the full transcript      → verdict + confidence + cruxes
```

Each chair is a separate call with its own role brief — the Adversary
is briefed to break the very case it was just handed. Because the
browser runs the stages in sequence, no single call is long enough to
risk a function timeout, and the user watches the debate build turn by
turn.

The MiMo API is OpenAI-compatible, so each call uses the standard
contract:

```
POST https://api.xiaomimimo.com/v1/chat/completions
Authorization: Bearer $MIMO_API_KEY
{
  "model": "mimo-v2.5-pro",
  "response_format": { "type": "json_object" },
  "messages": [ { "role": "system", ... }, { "role": "user", ... } ]
}
```

If any stage fails, the function returns `ok:false` and the front-end
falls back to demo content for that stage instead of breaking.

---

## Local preview

Static preview (demo mode only):

```
python3 -m http.server 8000
```

Full preview *with* the function and live MiMo:

```
npm i -g netlify-cli
MIMO_API_KEY=your_key netlify dev
```

---

## Accessibility & performance

Single page, three webfonts loaded once, all motion via CSS.
`prefers-reduced-motion` is respected. No third-party scripts, no
trackers, no canvas — the interface stays light and fast.
