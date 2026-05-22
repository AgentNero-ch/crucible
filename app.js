/* ═══════════════════════════════════════════════════════════════
   CRUCIBLE · application logic
   A claim is convened, argued for and against, rebutted, and ruled.
   The browser orchestrates the panel; a serverless function holds
   the MiMo key and runs each chair as an independent reasoning call.
   ═══════════════════════════════════════════════════════════════ */

'use strict';

/* ── helpers ────────────────────────────────────────────────────── */
const $  = (s, r = document) => r.querySelector(s);
const wait = ms => new Promise(r => setTimeout(r, ms));
const pad4 = n => String(n).padStart(4, '0');

/* ── 1 · CURATED CASES (demo mode, no key required) ─────────────── */
const PRESETS = [
  {
    label: 'Remote work raises productivity',
    claim: 'Remote work makes teams more productive.',
    advocate:
      'Productivity is output per focused hour — not hours witnessed at a ' +
      'desk. Remote work removes the office\u2019s two largest taxes, the ' +
      'commute and the ambient interruption, and hands that time back to ' +
      'deep work. Teams that judge themselves on what shipped, rather than ' +
      'who was seen, consistently report higher throughput once the ' +
      'transition has settled.',
    adversary:
      'That measures the wrong thing. A team is not a pile of tasks — it ' +
      'is a coordination engine, and remote work quietly starves the ' +
      'unscheduled collisions where direction gets corrected, juniors get ' +
      'mentored and trust is built. The cost is real but it arrives late, ' +
      'as drift, and it never appears on the throughput dashboard the ' +
      'Advocate is reading from.',
    cross:
      'The collisions argument assumes the office produced them on purpose. ' +
      'Mostly it produced them by accident — and an accident is not a ' +
      'strategy. Distributed teams that deliberately schedule what the ' +
      'office left to chance, explicit mentoring and written direction, ' +
      'capture the coordination without paying the interruption tax. The ' +
      'drift the Adversary names is a management failure, not a location one.',
    verdict: {
      leaning: 'Remote — conditionally',
      confidence: 58,
      summary:
        'The panel leans toward remote work raising productivity, but the ' +
        'claim is unsafe as stated. It holds for teams that have replaced ' +
        'the office\u2019s accidental coordination with deliberate ' +
        'structure. For teams that have not, the Adversary\u2019s drift is ' +
        'real, compounding, and invisible to the dashboard.',
      cruxes: [
        'Whether the team measures outcomes or presence — the verdict flips on this single fact.',
        'Tenure mix: teams heavy with juniors lose the most from the missing mentoring collisions.',
        'Whether \u201cproductive\u201d means task throughput or long-run coordination — the two sides are partly measuring different things.'
      ]
    }
  },
  {
    label: 'Ship now, patch later',
    claim: 'We should ship the feature now and patch it later.',
    advocate:
      'Shipped software teaches; unshipped software only theorises. A flaw ' +
      'in production generates real signal about what users actually hit, ' +
      'and momentum compounds — a team that ships keeps shipping. \u201cLater' +
      '\u201d with a genuine patch scheduled is not recklessness; it is ' +
      'iterative development with a confident first step.',
    adversary:
      '\u201cLater\u201d is a debt instrument with no due date. On the day ' +
      'it comes due, the patch competes with the next shiny feature — and ' +
      'usually loses. Worse, some costs do not patch at all: a user who hit ' +
      'the flaw and left is gone, and trust, once spent, cannot be ' +
      'redeployed. You are not buying speed, you are borrowing it at an ' +
      'interest rate you cannot see.',
    cross:
      'The debt critique is sound precisely when the patch is a vibe rather ' +
      'than a commitment — so make it a commitment. A patch with an owner, ' +
      'a date and a place on the board is not invisible debt; it is a ' +
      'scheduled task. And the trust point only bites for user-visible, ' +
      'hard-to-reverse flaws — which argues for triage, not for never ' +
      'shipping anything.',
    verdict: {
      leaning: 'Ship — patch booked, not promised',
      confidence: 61,
      summary:
        'The panel leans toward shipping, but narrowly and with conditions. ' +
        'The Advocate carries the case where the flaw is reversible and the ' +
        'patch is a booked task with an owner. The Adversary wins decisively ' +
        'where the flaw is user-visible and trust-eroding — there, ' +
        '\u201clater\u201d is simply how the patch quietly dies.',
      cruxes: [
        'Is the patch a scheduled task with an owner — or a promise? The whole verdict rests here.',
        'Is the flaw reversible? Lost users and spent trust are not patchable.',
        'Does this team have a track record of actually closing its \u201clater\u201d items?'
      ]
    }
  },
  {
    label: 'AI creates more jobs than it ends',
    claim: 'AI will create more jobs than it destroys.',
    advocate:
      'Every general-purpose technology has triggered this exact fear, and ' +
      'the pattern has held: automation lowers the cost of a capability, ' +
      'demand expands to fill the new headroom, and categories of work ' +
      'appear that nobody could have named in advance. The destroyed jobs ' +
      'are countable today; the created ones are not yet nameable — which ' +
      'makes the pessimist\u2019s ledger look artificially one-sided.',
    adversary:
      '\u201cIt worked before\u201d is a forecast wearing the costume of a ' +
      'fact. Earlier waves automated specific muscles or specific sums; ' +
      'this one targets the general cognitive layer humans were always told ' +
      'to retreat into. The historical comfort assumes a human refuge above ' +
      'the automated task — and that refuge is exactly what this technology ' +
      'is built to remove. Net counts also hide the real wound: the ' +
      'transition, measured in displaced careers, not aggregates.',
    cross:
      'The \u201cno refuge\u201d claim overstates how complete the ' +
      'automation is — AI extends cognitive reach but still runs inside ' +
      'human judgement, accountability and goal-setting, which expand as a ' +
      'complement. But the transition point lands cleanly: a total can be ' +
      'positive in aggregate and brutal in distribution. The claim survives ' +
      'as an economic average and fails as a description of the decade ' +
      'lived through it.',
    verdict: {
      leaning: 'True in aggregate, misleading as comfort',
      confidence: 47,
      summary:
        'The panel is genuinely split — and that split is the finding. The ' +
        'long-run net count may well favour the Advocate, but the claim ' +
        'smuggles in a reassurance it cannot support: a positive total ' +
        'tells a displaced worker nothing about their decade. The Adversary ' +
        'does not overturn the arithmetic; it overturns the use the claim ' +
        'is being put to.',
      cruxes: [
        'The speed of the transition — a good end-state reached slowly enough is still a crisis.',
        'Whether \u201cjobs\u201d is read as an aggregate count or as distributional reality.',
        'Whether human judgement stays a genuine complement, or is itself automated — the Advocate\u2019s rebuttal rests entirely here.'
      ]
    }
  }
];

/* ── 2 · DEMO CASE for a custom claim (honest scaffold) ─────────── */
function demoCase(claim) {
  const c = claim.replace(/\s+/g, ' ').trim();
  return {
    demo: true,
    claim: c,
    advocate:
      `The Advocate would build the strongest case that this claim holds — ` +
      `assembling the mechanism that makes it work, the evidence in its ` +
      `favour, and the precedent where it has held before. In demo mode ` +
      `this chair is left empty: connect a MiMo key on the server to hear ` +
      `the argument reasoned in full.`,
    adversary:
      `The Adversary would take that case and attack it — naming the buried ` +
      `assumption the claim depends on, the conditions under which it ` +
      `fails, and the objection a sharp opponent would press hardest. ` +
      `Connect a MiMo key to convene the live opposition.`,
    cross:
      `The Advocate would then answer the attack directly: conceding what ` +
      `is fair, holding what is defensible, and showing where the objection ` +
      `proves too much. This rebuttal round is where a verdict earns its ` +
      `confidence.`,
    verdict: {
      leaning: 'Awaiting a live panel',
      confidence: 50,
      summary:
        `Demo mode shows you the shape of a CRUCIBLE case, not the ruling. ` +
        `With a MiMo key on the server, this claim would be argued for, ` +
        `argued against, rebutted, and judged — with a real confidence ` +
        `score and the specific cruxes that could overturn it.`,
      cruxes: [
        'Connect a MiMo key on the server to convene a live panel.',
        'Each chair runs as an independent MiMo V2.5 Pro reasoning call.',
        'The confidence score reflects how decisively one side carried the rebuttal.'
      ]
    }
  };
}

/* ── 3 · API LAYER ──────────────────────────────────────────────── */
const ENGINE = { live: false, model: 'mimo-v2.5-pro' };

async function callCrucible(payload) {
  const res = await fetch('/.netlify/functions/crucible', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('function ' + res.status);
  return res.json();
}
async function safeCall(payload) {
  try { return await callCrucible(payload); }
  catch (_) { return null; }
}
async function checkLive() {
  try {
    const r = await callCrucible({ action: 'ping' });
    ENGINE.live = !!(r && r.live);
  } catch (_) { ENGINE.live = false; }
}

/* ── 4 · BOOT ───────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initReveal();
  initConsole();
});

/* staggered scroll reveals */
function initReveal() {
  const sel = [
    '.hero-lead', '.docket', '.premise-statement', '.premise-cols',
    '.chamber-head', '.console', '.panel-head', '.role',
    '.procedure-head', '.flow', '.code-card', '.procedure-note',
    '.proposal-title', '.stats', '.ask', '.proposal .btn-big'
  ];
  const nodes = [];
  sel.forEach(s => document.querySelectorAll(s).forEach(n => nodes.push(n)));
  nodes.forEach(n => n.classList.add('reveal'));

  if (!('IntersectionObserver' in window)) {
    nodes.forEach(n => n.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        const el = e.target;
        setTimeout(() => el.classList.add('in'), (i % 4) * 90);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  nodes.forEach(n => io.observe(n));
}

/* ── 5 · THE CONSOLE ────────────────────────────────────────────── */
function initConsole() {
  const input      = $('#case-input');
  const conveneBtn = $('#convene-btn');
  const presets    = $('#presets');
  const surface    = $('#surface');
  const empty      = $('#surface-empty');
  const transcript = $('#transcript');
  const stage      = $('#stage');
  const stageText  = $('#stage-text');
  const verdictEl  = $('#verdict');
  const retryBtn   = $('#retry-btn');
  const caseNo     = $('#case-number');

  const statusChip = $('#engine-status');
  const statusText = $('#engine-status-text');
  const settings   = $('#settings');
  const modelSel   = $('#model-select');
  const settingsNote = $('#settings-note');

  let busy = false;
  let caseSeq = 50;

  /* preset chips */
  PRESETS.forEach((p, i) => {
    const chip = document.createElement('button');
    chip.className = 'preset';
    chip.type = 'button';
    chip.textContent = p.label;
    chip.addEventListener('click', () => {
      if (busy) return;
      input.value = p.claim;
      autosize();
      runCase(p.claim, i);
    });
    presets.appendChild(chip);
  });

  /* engine status + settings popover */
  function paintStatus() {
    if (ENGINE.live) {
      statusChip.classList.add('live');
      statusText.textContent = 'live \u00b7 ' + ENGINE.model;
      settingsNote.textContent =
        'Live panel connected. Each chair runs an independent MiMo ' +
        'reasoning call through the serverless function.';
    } else {
      statusChip.classList.remove('live');
      statusText.textContent = 'demo mode';
      settingsNote.textContent =
        'Demo mode runs curated cases. Add a MiMo key on the server to ' +
        'convene live panels.';
    }
  }
  statusChip.addEventListener('click', () => {
    settings.hidden = !settings.hidden;
  });
  document.addEventListener('click', (e) => {
    if (!settings.hidden &&
        !settings.contains(e.target) &&
        !statusChip.contains(e.target)) {
      settings.hidden = true;
    }
  });
  modelSel.addEventListener('change', () => {
    ENGINE.model = modelSel.value;
    paintStatus();
  });

  checkLive().then(() => {
    ENGINE.model = modelSel.value;
    paintStatus();
  });

  /* textarea autosize */
  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      conveneBtn.click();
    }
  });

  /* convene */
  conveneBtn.addEventListener('click', () => {
    if (busy) return;
    const claim = input.value.replace(/\s+/g, ' ').trim();
    if (claim.length < 6) {
      input.focus();
      input.style.outlineColor = 'var(--crimson)';
      setTimeout(() => { input.style.outlineColor = ''; }, 900);
      return;
    }
    runCase(claim, null);
  });

  retryBtn.addEventListener('click', () => {
    if (busy) return;
    transcript.hidden = true;
    transcript.innerHTML = '';
    verdictEl.hidden = true;
    empty.hidden = false;
    input.value = '';
    autosize();
    input.focus();
    document.getElementById('chamber')
      .scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ── render helpers ── */
  function renderTurn(side, roundLabel, role, text) {
    const card = document.createElement('div');
    card.className = 'turn turn-' + side;
    const head = document.createElement('div');
    head.className = 'turn-head';
    const r = document.createElement('span');
    r.className = 'turn-role';
    r.textContent = role;
    const rd = document.createElement('span');
    rd.className = 'turn-round';
    rd.textContent = roundLabel;
    head.append(r, rd);
    const body = document.createElement('p');
    body.className = 'turn-text';
    body.textContent = text;
    card.append(head, body);
    transcript.appendChild(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function showStage(msg) {
    stageText.textContent = msg;
    stage.hidden = false;
  }
  const hideStage = () => { stage.hidden = true; };

  async function stageStep(msg, live) {
    showStage(msg);
    await wait(live ? 260 : 700);
  }

  function renderVerdict(v) {
    $('#verdict-leaning').textContent = v.leaning || '\u2014';
    $('#verdict-summary').textContent = v.summary || '';
    const cruxList = $('#verdict-cruxes');
    cruxList.innerHTML = '';
    (v.cruxes || []).forEach(c => {
      const li = document.createElement('li');
      li.textContent = c;
      cruxList.appendChild(li);
    });
    const num = Math.max(0, Math.min(100, Math.round(v.confidence || 0)));
    verdictEl.hidden = false;
    verdictEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    /* animate the confidence meter + counter */
    const bar = $('#verdict-confidence-bar');
    const counter = $('#verdict-confidence-num');
    bar.style.width = '0%';
    counter.textContent = '0';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { bar.style.width = num + '%'; });
    });
    let cur = 0;
    const tick = setInterval(() => {
      cur += Math.max(1, Math.round(num / 26));
      if (cur >= num) { cur = num; clearInterval(tick); }
      counter.textContent = String(cur);
    }, 40);
  }

  function lock(state) {
    busy = state;
    conveneBtn.disabled = state;
    conveneBtn.textContent = state ? 'In session\u2026' : 'Convene';
  }

  /* ── the panel run ── */
  async function runCase(claim, presetIdx) {
    if (busy) return;
    lock(true);

    caseSeq += 1;
    caseNo.textContent = '\u2116 ' + pad4(caseSeq);
    empty.hidden = true;
    verdictEl.hidden = true;
    transcript.hidden = false;
    transcript.innerHTML = '';

    const FB   = presetIdx != null ? PRESETS[presetIdx] : demoCase(claim);
    const live = ENGINE.live;
    const base = { claim, model: ENGINE.model };

    /* stage 01 — Advocate opens */
    await stageStep('The Advocate is building the case for the claim\u2026', live);
    let advocate = FB.advocate;
    if (live) {
      const r = await safeCall({ action: 'advocate', ...base });
      if (r && r.ok && r.turn && r.turn.text) advocate = r.turn.text;
    }
    renderTurn('adv', 'Round 01 \u00b7 Opening', 'The Advocate', advocate);

    /* stage 02 — Adversary opposes */
    await stageStep('The Adversary is preparing its rebuttal\u2026', live);
    let adversary = FB.adversary;
    if (live) {
      const r = await safeCall({ action: 'adversary', advocate, ...base });
      if (r && r.ok && r.turn && r.turn.text) adversary = r.turn.text;
    }
    renderTurn('opp', 'Round 01 \u00b7 Opposition', 'The Adversary', adversary);

    /* stage 03 — Advocate rebuts */
    await stageStep('The Advocate is answering the opposition\u2026', live);
    let cross = FB.cross;
    if (live) {
      const r = await safeCall({ action: 'cross', advocate, adversary, ...base });
      if (r && r.ok && r.turn && r.turn.text) cross = r.turn.text;
    }
    renderTurn('adv', 'Round 02 \u00b7 Rebuttal', 'The Advocate', cross);

    /* stage 04 — Arbiter rules */
    await stageStep('The Arbiter is weighing the full case\u2026', live);
    let v = FB.verdict;
    if (live) {
      const r = await safeCall({
        action: 'verdict', advocate, adversary, cross, ...base
      });
      if (r && r.ok && r.verdict) v = r.verdict;
    }
    hideStage();
    renderVerdict(v);

    lock(false);
  }
}
