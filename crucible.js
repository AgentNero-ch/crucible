/* ════════════════════════════════════════════════════════════════
   CRUCIBLE · MiMo panel proxy  (Netlify Function, Node 18+)
   ────────────────────────────────────────────────────────────────
   The browser orchestrates a four-stage adversarial panel. Each
   stage is one independent MiMo reasoning call; the key never
   leaves the server.
     · action:'ping'      → reports whether a key is configured
     · action:'advocate'  → strongest case FOR the claim
     · action:'adversary' → strongest case AGAINST (sees the Advocate)
     · action:'cross'     → the Advocate's rebuttal (sees both)
     · action:'verdict'   → the Arbiter's ruling (sees all three)
   MiMo is OpenAI-compatible, so this speaks /v1/chat/completions.
   ════════════════════════════════════════════════════════════════ */

const MIMO_URL = 'https://api.xiaomimimo.com/v1/chat/completions';
const KEY      = process.env.MIMO_API_KEY || '';
const FALLBACK = 'mimo-v2.5-pro';
const ALLOWED  = new Set(['mimo-v2.5-pro', 'mimo-v2.5', 'mimo-v2-flash']);

/* ── response helper ────────────────────────────────────────────── */
const json = (code, obj) => ({
  statusCode: code,
  headers: {
    'Content-Type'                : 'application/json',
    'Access-Control-Allow-Origin' : '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control'               : 'no-store'
  },
  body: JSON.stringify(obj)
});

/* ── tolerant JSON parse — strips ``` fences and stray prose ─────── */
function parseModel(raw) {
  if (!raw) return null;
  let s = String(raw).trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  try { return JSON.parse(s); } catch (_) {}
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a !== -1 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch (_) {}
  }
  return null;
}

/* ── call MiMo, return the assistant message string ─────────────── */
async function askMiMo(model, system, user) {
  const res = await fetch(MIMO_URL, {
    method : 'POST',
    headers: {
      'Content-Type' : 'application/json',
      'Authorization': 'Bearer ' + KEY
    },
    body: JSON.stringify({
      model,
      temperature    : 0.72,
      max_tokens     : 1600,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user',   content: user   }
      ]
    })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error('MiMo ' + res.status + ' ' + text.slice(0, 240));
  }
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || '';
}

const trim = (v, n) => String(v || '').trim().slice(0, n);

/* shared rule appended to every chair's brief */
const STYLE =
  'Write 3-4 tight sentences of genuine reasoning specific to this ' +
  'claim. No hedging, no bullet points, no restating the prompt. ' +
  'Reply with STRICT JSON only — no prose, no code fences.';

/* ════════════════════ STAGE 1 · ADVOCATE ══════════════════════ */
async function advocate(claim, model) {
  const system =
    'You are THE ADVOCATE, the first chair of the CRUCIBLE panel. You ' +
    'are briefed to win: build the strongest, most honest case FOR the ' +
    'claim — its mechanism, its evidence, its precedent. ' + STYLE;
  const user =
    `CLAIM: "${claim}"\n\n` +
    `Argue the strongest case in favour. Return JSON: {"text":"..."}`;
  const out = parseModel(await askMiMo(model, system, user));
  const text = trim(out?.text, 900);
  if (!text) throw new Error('advocate: empty');
  return { text };
}

/* ════════════════════ STAGE 2 · ADVERSARY ═════════════════════ */
async function adversary(claim, adv, model) {
  const system =
    'You are THE ADVERSARY, the second chair of the CRUCIBLE panel. You ' +
    'receive the Advocate\u2019s opening and are briefed to break it: ' +
    'name the buried assumption, the failure mode, the objection a sharp ' +
    'opponent would actually press. ' + STYLE;
  const user =
    `CLAIM: "${claim}"\n\n` +
    `THE ADVOCATE'S OPENING:\n"${adv}"\n\n` +
    `Build the strongest case AGAINST, engaging the Advocate directly. ` +
    `Return JSON: {"text":"..."}`;
  const out = parseModel(await askMiMo(model, system, user));
  const text = trim(out?.text, 900);
  if (!text) throw new Error('adversary: empty');
  return { text };
}

/* ════════════════════ STAGE 3 · REBUTTAL ══════════════════════ */
async function cross(claim, adv, opp, model) {
  const system =
    'You are THE ADVOCATE again, now in rebuttal. You receive the ' +
    'Adversary\u2019s attack and must answer it directly: concede what is ' +
    'fair, hold what is defensible, and show where the objection proves ' +
    'too much. Do not restart your opening. ' + STYLE;
  const user =
    `CLAIM: "${claim}"\n\n` +
    `YOUR OPENING:\n"${adv}"\n\n` +
    `THE ADVERSARY'S ATTACK:\n"${opp}"\n\n` +
    `Answer the attack. Return JSON: {"text":"..."}`;
  const out = parseModel(await askMiMo(model, system, user));
  const text = trim(out?.text, 900);
  if (!text) throw new Error('cross: empty');
  return { text };
}

/* ════════════════════ STAGE 4 · VERDICT ═══════════════════════ */
async function verdict(claim, adv, opp, reb, model) {
  const system =
    'You are THE ARBITER, the final chair of the CRUCIBLE panel. You ' +
    'have no stake in either side. Read the full transcript and rule: ' +
    'which side carried, how confident the call is, and the cruxes that ' +
    'would overturn it. Be willing to find a case genuinely contested. ' +
    'Reply with STRICT JSON only, no prose, no code fences.';
  const user =
    `CLAIM: "${claim}"\n\n` +
    `ADVOCATE (opening):\n"${adv}"\n\n` +
    `ADVERSARY (opposition):\n"${opp}"\n\n` +
    `ADVOCATE (rebuttal):\n"${reb}"\n\n` +
    `Deliver the verdict as JSON shaped exactly:\n` +
    `{"leaning":"a short phrase, <=7 words, naming which side carried ` +
    `and any condition","confidence":<integer 0-100, where 50 means ` +
    `genuinely contested>,"summary":"2-3 sentences explaining the ` +
    `ruling","cruxes":["3 short items — each a specific fact or ` +
    `assumption that, if it flipped, would change the verdict"]}`;
  const out = parseModel(await askMiMo(model, system, user));
  if (!out) throw new Error('verdict: unparseable');

  let conf = parseInt(out.confidence, 10);
  if (!Number.isFinite(conf)) conf = 50;
  conf = Math.max(0, Math.min(100, conf));

  let cruxes = Array.isArray(out.cruxes) ? out.cruxes : [];
  cruxes = cruxes.map(c => trim(c, 220)).filter(Boolean).slice(0, 4);

  const leaning = trim(out.leaning, 70);
  const summary = trim(out.summary, 700);
  if (!leaning || !summary || cruxes.length < 2)
    throw new Error('verdict: incomplete');

  return { leaning, confidence: conf, summary, cruxes };
}

/* ════════════════════════ HANDLER ═════════════════════════════ */
exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return json(200, {});
  if (event.httpMethod !== 'POST')
    return json(405, { error: 'method_not_allowed' });

  let req;
  try { req = JSON.parse(event.body || '{}'); }
  catch (_) { return json(400, { error: 'bad_json' }); }

  const action = req.action;

  /* ping — front-end uses this to choose demo vs live on load */
  if (action === 'ping') return json(200, { live: !!KEY });

  if (!KEY) return json(200, { ok: false, error: 'no_key' });

  const model = ALLOWED.has(req.model) ? req.model : FALLBACK;
  const claim = String(req.claim || '').trim();
  if (!claim) return json(400, { ok: false, error: 'empty_claim' });

  try {
    if (action === 'advocate')
      return json(200, { ok: true, turn: await advocate(claim, model) });

    if (action === 'adversary')
      return json(200, { ok: true,
        turn: await adversary(claim, String(req.advocate || ''), model) });

    if (action === 'cross')
      return json(200, { ok: true,
        turn: await cross(claim, String(req.advocate || ''),
                          String(req.adversary || ''), model) });

    if (action === 'verdict')
      return json(200, { ok: true,
        verdict: await verdict(claim, String(req.advocate || ''),
                               String(req.adversary || ''),
                               String(req.cross || ''), model) });

    return json(400, { ok: false, error: 'unknown_action' });

  } catch (err) {
    /* the browser falls back to demo content on any non-ok reply */
    return json(200, { ok: false, error: 'mimo_failed',
                       detail: String(err.message || err).slice(0, 300) });
  }
};
