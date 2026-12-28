'use strict';
/* ================================================================
   KLORIX STOCK — AI ICON SET MAKER STUDIO
   Cohesive 12–50 Pure Vector Icon Sets · Adobe Stock RGB SVG, EPS,
   24MP PNG/JPEG (XMP), Individual SVGs (.ZIP) & Matching CSV
================================================================ */
(function initIconSetStudio() {
  const $ = (id) => document.getElementById(id);

  function lsGet(key, fallback = '') {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }
  function lsSet(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore quota/private-mode errors
    }
  }

  const ADOBE_CATS = [
    { id: 1, name: 'Animals' },
    { id: 2, name: 'Buildings and Architecture' },
    { id: 3, name: 'Business' },
    { id: 4, name: 'Drinks' },
    { id: 5, name: 'The Environment' },
    { id: 6, name: 'States of Mind' },
    { id: 7, name: 'Food' },
    { id: 8, name: 'Graphic Resources' },
    { id: 9, name: 'Hobbies and Leisure' },
    { id: 10, name: 'Industry' },
    { id: 11, name: 'Landscapes' },
    { id: 12, name: 'Lifestyle' },
    { id: 13, name: 'People' },
    { id: 14, name: 'Plants and Flowers' },
    { id: 15, name: 'Culture and Religion' },
    { id: 16, name: 'Science' },
    { id: 17, name: 'Social Issues' },
    { id: 18, name: 'Sports' },
    { id: 19, name: 'Technology' },
    { id: 20, name: 'Transport' },
    { id: 21, name: 'Travel' },
  ];

  const PALETTES = [
    { name: 'Ocean', primary: '#0f172a', accent: '#0ea5e9', bg: '#ffffff' },
    { name: 'Eco', primary: '#1e293b', accent: '#10b981', bg: '#ffffff' },
    { name: 'SaaS', primary: '#1e1b4b', accent: '#6366f1', bg: '#ffffff' },
    { name: 'FinTech', primary: '#18181b', accent: '#f59e0b', bg: '#ffffff' },
    { name: 'Retail', primary: '#1f2937', accent: '#ec4899', bg: '#ffffff' },
    { name: 'Medical', primary: '#0f172a', accent: '#06b6d4', bg: '#ffffff' },
    { name: 'Sunset', primary: '#27272a', accent: '#f97316', bg: '#ffffff' },
    { name: 'Violet', primary: '#2e1065', accent: '#a855f7', bg: '#ffffff' },
    { name: 'Dark UI', primary: '#f8fafc', accent: '#22d3ee', bg: '#0f172a' },
    { name: 'Mono', primary: '#111827', accent: '#111827', bg: '#ffffff' },
  ];

  const AUTO_TOPICS = {
    1: 'Wildlife & Pet Care Animals',
    2: 'Smart Home & Modern Architecture',
    3: 'Business Strategy & Corporate Growth',
    4: 'Coffee Shop & Beverage Menu',
    5: 'Green Energy & Environmental Sustainability',
    6: 'Mindfulness, Wellness & Mental Focus',
    7: 'Organic Food & Kitchen Cooking',
    8: 'UI Design & Graphic Editor Tools',
    9: 'Creative Hobbies & Outdoor Leisure',
    10: 'Manufacturing, Robotics & Factory Industry',
    11: 'Nature Landscapes & Weather Forecast',
    12: 'Healthy Lifestyle & Fitness Habits',
    13: 'Teamwork Collaboration Symbols (Faceless Hands/Badges)',
    14: 'Botanical Plants, Gardening & Flowers',
    15: 'Global Celebrations & Cultural Symbols',
    16: 'Science Laboratory & Biotechnology',
    17: 'Charity, Recycling & Community Support',
    18: 'Sports Equipment & Athletic Awards',
    19: 'Cloud Computing, AI & Cybersecurity Tech',
    20: 'Logistics, Shipping & Modern Transport',
    21: 'Travel, Tourism & Airport Navigation',
  };

  // Task-smart free-tier Gemini model routing (matches Vector Video Studio)
  const SVG_PRIORITY_MODELS = [
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
  ];
  const FAST_PLAN_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview',
  ];
  const EXTRA_SELECTABLE = ['gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash'];
  const PAID_OR_BLOCKED_RE =
    /(gemini-4|argon|hydrogen|neon|carbon|pro|thinking|tts|image|embedding|live|audio|omni|1\.5|2\.0|2\.5|exp|robotics|computer-use)/i;
  const NO_TEMPERATURE_RE = /(helium|3\.[6-9]|gemini-4|argon|hydrogen|neon|carbon)/i;

  const state = {
    srcMode: 'topic',
    topic: 'Cloud Computing & SaaS',
    catId: 19,
    targetCount: 30,
    style: 'outline',
    strokeWidth: 2.75,
    artW: 6000,
    artH: 4000,
    primary: '#0f172a',
    accent: '#0ea5e9',
    bg: '#ffffff',
    iconScale: 0.70,
    marginPct: 7,
    gapPct: 3,
    cornerRadius: 14,
    showLabels: true,
    icons: [], // [{ name, body }]  body is sanitized inner SVG markup on 0..64 grid
    selectedIdx: -1,
    generating: false,
    cancelReq: false,
    palIdx: 0,
    rotIdx: parseInt(lsGet('as_iconset_rot_v1', '0'), 10) % 21 || 0,
    csvRows: [],
    apiCalls: 0,
    exportCounter: parseInt(lsGet('as_iconset_seq_v1', '1'), 10) || 1,
  };

  let MODEL_LIST = [];
  let currentKeyIndex = 0;
  let toastTimer = null;

  /* ================================================================
     TOAST & BASIC HELPERS
  ================================================================ */
  function showToast(msg, kind = 'info') {
    const el = $('studioToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show ' + kind;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }

  function escapeXml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function slugify(s, maxLen = 20) {
    return String(s || 'icons')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxLen)
      .replace(/-+$/g, '') || 'icons';
  }

  function hexToRgb(hex) {
    const clean = String(hex || '#000000').replace('#', '').trim();
    const full = clean.length === 3
      ? clean.split('').map((c) => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const n = parseInt(full, 16);
    if (!Number.isFinite(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return `#${c(r)}${c(g)}${c(b)}`;
  }

  // Opaque flat sRGB tint (Adobe Stock rejects problematic transparency effects!)
  function blendHex(fgHex, bgHex, alpha) {
    const [fr, fg, fb] = hexToRgb(fgHex);
    const [br, bg, bb] = hexToRgb(bgHex);
    return rgbToHex(
      br + (fr - br) * alpha,
      bg + (fg - bg) * alpha,
      bb + (fb - bb) * alpha
    );
  }

  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function getCat(id) {
    return ADOBE_CATS.find((c) => c.id === Number(id)) || ADOBE_CATS[18];
  }

  function computeGrid(count, artW, artH) {
    const exactPresets = {
      12: [4, 3], 16: [4, 4], 20: [5, 4], 24: [6, 4],
      30: [6, 5], 36: [6, 6], 40: [8, 5], 48: [8, 6], 50: [10, 5],
    };
    const isSquare = Math.abs(artW / artH - 1) < 0.08;
    if (isSquare) {
      const cols = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      return { cols, rows };
    }
    if (exactPresets[count]) {
      return { cols: exactPresets[count][0], rows: exactPresets[count][1] };
    }
    const aspect = artW / artH;
    let best = { cols: Math.ceil(Math.sqrt(count * aspect)), rows: 1 };
    let bestScore = Infinity;
    for (let cols = 2; cols <= Math.min(12, count); cols++) {
      const rows = Math.ceil(count / cols);
      const cellAspect = (artW / cols) / (artH / rows);
      const empty = cols * rows - count;
      const score = Math.abs(Math.log(cellAspect)) * 5 + empty * 0.45;
      if (score < bestScore) {
        bestScore = score;
        best = { cols, rows };
      }
    }
    return best;
  }

  /* ================================================================
     API KEY ROTATION & MODEL MANAGEMENT
  ================================================================ */
  const apiKeysInput = $('apiKeysInput');
  apiKeysInput.value = lsGet('as_gemini_api_keys_v1', '');

  function getKeys() {
    return apiKeysInput.value
      .split(/[\n,]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 8);
  }

  function updateKeyBadges() {
    const keys = getKeys();
    $('keyCountBadge').textContent = `${keys.length} ${keys.length === 1 ? 'key' : 'keys'}`;
    if (!keys.length) {
      $('activeKeyBadge').textContent = 'None';
    } else {
      if (currentKeyIndex >= keys.length) currentKeyIndex = 0;
      const k = keys[currentKeyIndex];
      $('activeKeyBadge').textContent = `#${currentKeyIndex + 1} (${k.slice(0, 5)}…${k.slice(-4)})`;
    }
    const alertEl = $('aiKeyAlert');
    const cardEl = $('apiKeyCard');
    if (keys.length > 0) {
      alertEl.classList.add('hidden');
      cardEl.classList.remove('key-needed');
    }
  }

  apiKeysInput.addEventListener('input', updateKeyBadges);
  $('saveKeysBtn').onclick = () => {
    lsSet('as_gemini_api_keys_v1', apiKeysInput.value);
    currentKeyIndex = 0;
    updateKeyBadges();
    showToast(`Saved ${getKeys().length} Gemini API key(s). Shared across Klorix tools.`, 'ok');
  };

  $('modelSelect').onchange = () => {
    $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'CUSTOM');
    lsSet('ism_model', $('modelSelect').value);
  };

  function bumpCalls() {
    state.apiCalls += 1;
    const el = $('apiCallsBadge');
    if (el) el.textContent = String(state.apiCalls);
  }

  function getCandidateModels(taskType = 'fast') {
    const sel = $('modelSelect').value;
    if (sel === 'CUSTOM') {
      const c = $('customModelInput').value.trim();
      return c ? [c] : FAST_PLAN_MODELS;
    }
    if (sel && sel !== 'AUTO') {
      return [sel];
    }
    const preferred = taskType === 'svg' ? SVG_PRIORITY_MODELS : FAST_PLAN_MODELS;
    const merged = [...preferred, ...MODEL_LIST.filter((m) => !PAID_OR_BLOCKED_RE.test(m))];
    return [...new Set(merged)];
  }

  async function listModels(apiKey) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const names = (data.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((n) => n && !PAID_OR_BLOCKED_RE.test(n));
    return [...new Set([...names, ...EXTRA_SELECTABLE])];
  }

  function populateModelSelect(models) {
    const sel = $('modelSelect');
    const prev = sel.value || lsGet('ism_model', 'AUTO');
    sel.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = 'AUTO';
    autoOpt.textContent = 'Auto (Smart: 3.7/3.6 SVG · 3.5-lite Plan)';
    sel.appendChild(autoOpt);
    models.forEach((m) => {
      const o = document.createElement('option');
      o.value = m;
      o.textContent = m;
      sel.appendChild(o);
    });
    const cust = document.createElement('option');
    cust.value = 'CUSTOM';
    cust.textContent = 'Custom model name...';
    sel.appendChild(cust);
    sel.value = [...sel.options].some((o) => o.value === prev) ? prev : 'AUTO';
  }

  $('loadModelsBtn').onclick = async () => {
    const keys = getKeys();
    if (!keys.length) {
      $('apiKeyCard').classList.add('key-needed');
      showToast('Paste a Gemini API key first to load models.', 'bad');
      return;
    }
    try {
      const models = await listModels(keys[0]);
      MODEL_LIST = models;
      populateModelSelect(models);
      showToast(`Loaded ${models.length} free-tier compatible Gemini models.`, 'ok');
    } catch (err) {
      showToast(`Could not load models: ${err.message}`, 'bad');
    }
  };

  $('testKeysBtn').onclick = async () => {
    const keys = getKeys();
    const box = $('keyTestBox');
    box.classList.remove('hidden');
    if (!keys.length) {
      box.innerHTML = '<span class="bad">No API key found. Paste your key above first.</span>';
      return;
    }
    box.innerHTML = '<span class="cy">Testing key &amp; scanning models…</span>';
    try {
      const models = await listModels(keys[0]);
      MODEL_LIST = models;
      populateModelSelect(models);
      const reply = await callGemini('Reply with just OK', 'fast', { maxTokens: 16 });
      box.innerHTML = `<span class="ok">✓ Connected!</span> Models: ${models.length} · Reply: ${escapeXml(reply.slice(0, 40))}`;
      showToast('Gemini API Key is active and ready!', 'ok');
    } catch (err) {
      box.innerHTML = `<span class="bad">× Error: ${escapeXml(err.message)}</span>`;
      showToast('API key test failed.', 'bad');
    }
  };

  async function callGemini(promptText, taskType = 'fast', opts = {}) {
    const keys = getKeys();
    if (!keys.length) throw new Error('NO_API_KEY');
    const models = getCandidateModels(taskType);
    let lastErr = null;
    const maxTokens = opts.maxTokens || (taskType === 'svg' ? 8192 : 2048);

    for (let mi = 0; mi < models.length; mi++) {
      const model = models[mi];
      for (let ki = 0; ki < keys.length; ki++) {
        const idx = (currentKeyIndex + ki) % keys.length;
        const key = keys[idx];
        for (let attempt = 0; attempt < 2; attempt++) {
          if (state.cancelReq) throw new Error('CANCELLED');
          const genCfg = { maxOutputTokens: maxTokens };
          if (opts.json) genCfg.responseMimeType = 'application/json';
          if (!NO_TEMPERATURE_RE.test(model)) {
            genCfg.temperature = taskType === 'svg' ? 0.35 : 0.65;
          }
          bumpCalls();
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
            const res = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ role: 'user', parts: [{ text: promptText }] }],
                generationConfig: genCfg,
              }),
            });
            if (res.status === 429) {
              const waitMs = 1200 * Math.pow(2, attempt);
              lastErr = new Error(`Rate limit (429) on ${model}`);
              await new Promise((r) => setTimeout(r, waitMs));
              continue;
            }
            if (!res.ok) {
              const errTxt = await res.text().catch(() => '');
              lastErr = new Error(`${model} HTTP ${res.status}: ${errTxt.slice(0, 140)}`);
              break; // try next key/model
            }
            const data = await res.json();
            const text = (data?.candidates?.[0]?.content?.parts || [])
              .map((p) => p.text || '')
              .join('')
              .trim();
            if (!text) {
              lastErr = new Error(`Empty response from ${model}`);
              break;
            }
            currentKeyIndex = idx;
            updateKeyBadges();
            return text;
          } catch (err) {
            if (err.message === 'CANCELLED') throw err;
            lastErr = err;
            break;
          }
        }
      }
    }
    throw lastErr || new Error('All Gemini models/keys failed.');
  }

  function extractJson(raw) {
    const stripped = String(raw || '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(stripped);
    } catch {
      const startObj = stripped.indexOf('{');
      const startArr = stripped.indexOf('[');
      const start =
        startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
      const endObj = stripped.lastIndexOf('}');
      const endArr = stripped.lastIndexOf(']');
      const end = Math.max(endObj, endArr);
      if (start >= 0 && end > start) {
        return JSON.parse(stripped.slice(start, end + 1));
      }
      throw new Error('Invalid JSON returned by AI.');
    }
  }

  /* ================================================================
     SVG SANITIZER, VALIDATOR & COLOR TOKEN RESOLVER
  ================================================================ */
  const ALLOWED_TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);
  const FORBIDDEN_TAGS = new Set(['script', 'style', 'text', 'tspan', 'image', 'foreignobject', 'filter', 'animate', 'animatetransform', 'set', 'a', 'iframe', 'embed', 'object', 'link']);
  const ALLOWED_ATTRS = new Set([
    'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2',
    'width', 'height', 'points', 'fill', 'stroke', 'stroke-width',
    'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray',
    'transform', 'fill-rule', 'clip-rule',
  ]);

  function sanitizeIconBody(rawMarkup) {
    if (!rawMarkup || typeof rawMarkup !== 'string') return { ok: false, body: '' };
    let cleaned = rawMarkup.trim();
    // If Gemini wrapped in <svg>...</svg>, unwrap inner markup
    cleaned = cleaned.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '').trim();
    if (!cleaned) return { ok: false, body: '' };

    const wrapped = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${cleaned}</svg>`;
    const doc = new DOMParser().parseFromString(wrapped, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return { ok: false, body: '' };

    const root = doc.documentElement;
    let shapeCount = 0;

    function walk(node) {
      const out = [];
      for (const child of node.childNodes) {
        if (child.nodeType !== 1) continue;
        const tag = child.tagName.toLowerCase();
        if (FORBIDDEN_TAGS.has(tag)) continue;
        if (!ALLOWED_TAGS.has(tag)) {
          // flatten allowed descendants if any
          out.push(...walk(child));
          continue;
        }
        const el = doc.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const attr of child.attributes) {
          const name = attr.name.toLowerCase();
          if (!ALLOWED_ATTRS.has(name)) continue;
          let val = String(attr.value || '').trim();
          if (!val || /url\s*\(|javascript:/i.test(val)) continue;
          // Normalize colors to placeholders so live recoloring works everywhere
          if (name === 'fill' || name === 'stroke') {
            val = normalizeTokenColor(val);
          }
          // Replace stroke-width on line icons only if numeric
          if (name === 'stroke-width') {
            const num = parseFloat(val);
            if (!Number.isFinite(num) || num <= 0) continue;
            val = '__SW__';
          }
          el.setAttribute(name, val);
        }
        if (tag === 'g') {
          const kids = walk(child);
          if (!kids.length) continue;
          kids.forEach((k) => el.appendChild(k));
          out.push(el);
        } else {
          if (tag === 'path' && (!el.getAttribute('d') || el.getAttribute('d').length < 3)) continue;
          shapeCount += 1;
          out.push(el);
        }
      }
      return out;
    }

    const safeNodes = walk(root);
    if (shapeCount < 1) return { ok: false, body: '' };

    const ser = new XMLSerializer();
    const body = safeNodes.map((n) => ser.serializeToString(n)).join('').replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '');
    return { ok: body.length > 10, body };
  }

  function normalizeTokenColor(raw) {
    const v = String(raw || '').trim().toUpperCase();
    if (v === 'NONE' || v === 'TRANSPARENT') return 'none';
    if (v.includes('PRIMARY') || v === 'CURRENTCOLOR') return '__PRIMARY__';
    if (v.includes('ACCENT_SOFT') || v.includes('SOFT') || v.includes('TINT')) return '__ACCENT_SOFT__';
    if (v.includes('ACCENT')) return '__ACCENT__';
    if (v.includes('BG') || v === '#FFF' || v === '#FFFFFF' || v === 'WHITE') return '__BG__';
    // Fallback raw hex colors from AI into primary/accent by luminance so palettes stay cohesive
    if (v.startsWith('#')) {
      const lum = luminance(v);
      if (lum > 0.9) return '__BG__';
      if (lum > 0.72) return '__ACCENT_SOFT__';
      if (lum < 0.25) return '__PRIMARY__';
      return '__ACCENT__';
    }
    return '__PRIMARY__';
  }

  function resolveIconMarkup(rawBody, style = state.style) {
    const accentSoft = blendHex(state.accent, state.bg, style === 'badge' ? 0.14 : 0.2);
    const sw = Number(state.strokeWidth).toFixed(2);
    let inner = String(rawBody || '')
      .replace(/__PRIMARY__/g, state.primary)
      .replace(/__ACCENT_SOFT__/g, accentSoft)
      .replace(/__ACCENT__/g, state.accent)
      .replace(/__BG__/g, state.bg)
      .replace(/__SW__/g, sw);

    if (style === 'badge') {
      const r = Math.min(28, Math.max(0, state.cornerRadius));
      return (
        `<rect x="2" y="2" width="60" height="60" rx="${r}" ry="${r}" fill="${accentSoft}" stroke="none"/>` +
        `<g transform="translate(11.52,11.52) scale(0.64)">${inner}</g>`
      );
    }
    return inner;
  }

  function wrapSingleSvg(icon, size = 512) {
    const body = resolveIconMarkup(icon.body, state.style);
    const sw = Number(state.strokeWidth).toFixed(2);
    const baseFill = state.style === 'solid' || state.style === 'twotone' ? state.primary : 'none';
    const baseStroke = state.style === 'solid' ? 'none' : state.primary;
    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">`,
      `  <g fill="${baseFill}" stroke="${baseStroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">`,
      `    ${body}`,
      `  </g>`,
      `</svg>`,
    ].join('\n');
  }

  /* ================================================================
     MASTER ADOBE STOCK SVG BUILDER (15–25 MP, RGB, (0,0), PURE VECTOR)
  ================================================================ */
  function buildMasterSvgString() {
    const W = state.artW;
    const H = state.artH;
    const count = Math.max(1, state.icons.length);
    const { cols, rows } = computeGrid(count, W, H);
    const margin = Math.round(Math.min(W, H) * (state.marginPct / 100));
    const innerW = W - margin * 2;
    const innerH = H - margin * 2;
    const gap = Math.round(Math.min(innerW, innerH) * (state.gapPct / 100) * 0.55);
    const cellW = (innerW - gap * (cols - 1)) / cols;
    const cellH = (innerH - gap * (rows - 1)) / rows;
    const cellSize = Math.min(cellW, cellH);
    const totalGridW = cellSize * cols + gap * (cols - 1);
    const totalGridH = cellSize * rows + gap * (rows - 1);
    const startX = (W - totalGridW) / 2;
    const startY = (H - totalGridH) / 2;
    const drawSize = cellSize * state.iconScale;
    const scale = drawSize / 64;
    const sw = Number(state.strokeWidth).toFixed(2);
    const baseFill = state.style === 'solid' || state.style === 'twotone' ? state.primary : 'none';
    const baseStroke = state.style === 'solid' ? 'none' : state.primary;

    const groups = state.icons.map((ic, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = startX + col * (cellSize + gap) + (cellSize - drawSize) / 2;
      const cy = startY + row * (cellSize + gap) + (cellSize - drawSize) / 2;
      const safeId = `icon-${String(idx + 1).padStart(2, '0')}-${slugify(ic.name, 20)}`;
      const body = resolveIconMarkup(ic.body, state.style);
      return `  <g id="${safeId}" transform="translate(${cx.toFixed(2)},${cy.toFixed(2)}) scale(${scale.toFixed(5)})" fill="${baseFill}" stroke="${baseStroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
    });

    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
      `  <rect x="0" y="0" width="${W}" height="${H}" fill="${state.bg}"/>`,
      ...groups,
      `</svg>`,
    ].join('\n');
  }

  /* ================================================================
     PURE VECTOR POSTSCRIPT EPS EXPORTER (RGB, NO RASTER, FULL PATH/ARC)
  ================================================================ */
  function rgbEps(hex) {
    const [r, g, b] = hexToRgb(hex);
    return `${(r / 255).toFixed(4)} ${(g / 255).toFixed(4)} ${(b / 255).toFixed(4)} setrgbcolor`;
  }

  function arcToCubicBeziers(x1, y1, rxRaw, ryRaw, xAxisRotDeg, largeArcFlag, sweepFlag, x2, y2) {
    if (x1 === x2 && y1 === y2) return [];
    let rx = Math.abs(rxRaw);
    let ry = Math.abs(ryRaw);
    if (rx === 0 || ry === 0) return [['L', x2, y2]];
    const phi = (xAxisRotDeg * Math.PI) / 180;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dx2 = (x1 - x2) / 2;
    const dy2 = (y1 - y2) / 2;
    const x1p = cosPhi * dx2 + sinPhi * dy2;
    const y1p = -sinPhi * dx2 + cosPhi * dy2;
    let rxSq = rx * rx;
    let rySq = ry * ry;
    const x1pSq = x1p * x1p;
    const y1pSq = y1p * y1p;
    const lambda = x1pSq / rxSq + y1pSq / rySq;
    if (lambda > 1) {
      const s = Math.sqrt(lambda);
      rx *= s;
      ry *= s;
      rxSq = rx * rx;
      rySq = ry * ry;
    }
    const sign = largeArcFlag === sweepFlag ? -1 : 1;
    const num = Math.max(0, rxSq * rySq - rxSq * y1pSq - rySq * x1pSq);
    const den = rxSq * y1pSq + rySq * x1pSq || 1e-9;
    const coef = sign * Math.sqrt(num / den);
    const cxp = coef * ((rx * y1p) / ry);
    const cyp = coef * (-(ry * x1p) / rx);
    const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
    const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

    const vecAngle = (ux, uy, vx, vy) => {
      const dot = ux * vx + uy * vy;
      const len = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
      const ang = Math.acos(Math.max(-1, Math.min(1, dot / len)));
      return ux * vy - uy * vx < 0 ? -ang : ang;
    };
    const theta1 = vecAngle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dTheta = vecAngle(
      (x1p - cxp) / rx,
      (y1p - cyp) / ry,
      (-x1p - cxp) / rx,
      (-y1p - cyp) / ry
    );
    if (!sweepFlag && dTheta > 0) dTheta -= Math.PI * 2;
    if (sweepFlag && dTheta < 0) dTheta += Math.PI * 2;

    const segs = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
    const delta = dTheta / segs;
    const t = (4 / 3) * Math.tan(delta / 4);
    const out = [];
    for (let i = 0; i < segs; i++) {
      const a1 = theta1 + i * delta;
      const a2 = a1 + delta;
      const cos1 = Math.cos(a1), sin1 = Math.sin(a1);
      const cos2 = Math.cos(a2), sin2 = Math.sin(a2);
      const p1x = cos1 - sin1 * t, p1y = sin1 + cos1 * t;
      const p2x = cos2 + sin2 * t, p2y = sin2 - cos2 * t;
      const mapPt = (px, py) => [
        cx + cosPhi * rx * px - sinPhi * ry * py,
        cy + sinPhi * rx * px + cosPhi * ry * py,
      ];
      const [c1x, c1y] = mapPt(p1x, p1y);
      const [c2x, c2y] = mapPt(p2x, p2y);
      const [ex, ey] = mapPt(cos2, sin2);
      out.push(['C', c1x, c1y, c2x, c2y, ex, ey]);
    }
    return out;
  }

  function svgPathToPs(d) {
    const tokens = String(d || '').match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    if (!tokens || !tokens.length) return '';
    let i = 0;
    let cmd = '';
    let cx = 0, cy = 0, sx = 0, sy = 0, lx = 0, ly = 0, prevCmd = '';
    const ps = [];
    const num = () => parseFloat(tokens[i++]);
    const isCmd = (tok) => /^[a-zA-Z]$/.test(tok);

    while (i < tokens.length) {
      if (isCmd(tokens[i])) cmd = tokens[i++];
      if (!cmd) break;
      const rel = cmd === cmd.toLowerCase();
      const C = cmd.toUpperCase();

      if (C === 'M') {
        const x = num() + (rel ? cx : 0);
        const y = num() + (rel ? cy : 0);
        ps.push(`${x.toFixed(3)} ${y.toFixed(3)} m`);
        cx = sx = lx = x;
        cy = sy = ly = y;
        cmd = rel ? 'l' : 'L';
        prevCmd = 'M';
      } else if (C === 'L') {
        const x = num() + (rel ? cx : 0);
        const y = num() + (rel ? cy : 0);
        ps.push(`${x.toFixed(3)} ${y.toFixed(3)} l`);
        cx = lx = x; cy = ly = y; prevCmd = 'L';
      } else if (C === 'H') {
        const x = num() + (rel ? cx : 0);
        ps.push(`${x.toFixed(3)} ${cy.toFixed(3)} l`);
        cx = lx = x; ly = cy; prevCmd = 'H';
      } else if (C === 'V') {
        const y = num() + (rel ? cy : 0);
        ps.push(`${cx.toFixed(3)} ${y.toFixed(3)} l`);
        cy = ly = y; lx = cx; prevCmd = 'V';
      } else if (C === 'C') {
        const x1 = num() + (rel ? cx : 0), y1 = num() + (rel ? cy : 0);
        const x2 = num() + (rel ? cx : 0), y2 = num() + (rel ? cy : 0);
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        ps.push(`${x1.toFixed(3)} ${y1.toFixed(3)} ${x2.toFixed(3)} ${y2.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} c`);
        lx = x2; ly = y2; cx = x; cy = y; prevCmd = 'C';
      } else if (C === 'S') {
        const x1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cx - lx : cx;
        const y1 = prevCmd === 'C' || prevCmd === 'S' ? 2 * cy - ly : cy;
        const x2 = num() + (rel ? cx : 0), y2 = num() + (rel ? cy : 0);
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        ps.push(`${x1.toFixed(3)} ${y1.toFixed(3)} ${x2.toFixed(3)} ${y2.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} c`);
        lx = x2; ly = y2; cx = x; cy = y; prevCmd = 'S';
      } else if (C === 'Q') {
        const qx = num() + (rel ? cx : 0), qy = num() + (rel ? cy : 0);
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        const c1x = cx + (2 / 3) * (qx - cx), c1y = cy + (2 / 3) * (qy - cy);
        const c2x = x + (2 / 3) * (qx - x), c2y = y + (2 / 3) * (qy - y);
        ps.push(`${c1x.toFixed(3)} ${c1y.toFixed(3)} ${c2x.toFixed(3)} ${c2y.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} c`);
        lx = qx; ly = qy; cx = x; cy = y; prevCmd = 'Q';
      } else if (C === 'T') {
        const qx = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cx - lx : cx;
        const qy = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cy - ly : cy;
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        const c1x = cx + (2 / 3) * (qx - cx), c1y = cy + (2 / 3) * (qy - cy);
        const c2x = x + (2 / 3) * (qx - x), c2y = y + (2 / 3) * (qy - y);
        ps.push(`${c1x.toFixed(3)} ${c1y.toFixed(3)} ${c2x.toFixed(3)} ${c2y.toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)} c`);
        lx = qx; ly = qy; cx = x; cy = y; prevCmd = 'T';
      } else if (C === 'A') {
        const rx = num(), ry = num(), rot = num(), la = num(), sw = num();
        const x = num() + (rel ? cx : 0), y = num() + (rel ? cy : 0);
        const curves = arcToCubicBeziers(cx, cy, rx, ry, rot, !!la, !!sw, x, y);
        curves.forEach((seg) => {
          if (seg[0] === 'L') ps.push(`${seg[1].toFixed(3)} ${seg[2].toFixed(3)} l`);
          else ps.push(`${seg[1].toFixed(3)} ${seg[2].toFixed(3)} ${seg[3].toFixed(3)} ${seg[4].toFixed(3)} ${seg[5].toFixed(3)} ${seg[6].toFixed(3)} c`);
        });
        cx = lx = x; cy = ly = y; prevCmd = 'A';
      } else if (C === 'Z') {
        ps.push('h');
        cx = lx = sx; cy = ly = sy; prevCmd = 'Z';
        cmd = '';
      } else {
        break;
      }
    }
    return ps.join(' ');
  }

  function svgTransformToPs(tf) {
    if (!tf) return '';
    const ops = [];
    const re = /(translate|scale|rotate)\s*\(([^)]+)\)/gi;
    let m;
    while ((m = re.exec(tf))) {
      const fn = m[1].toLowerCase();
      const args = m[2].split(/[\s,]+/).map(parseFloat).filter(Number.isFinite);
      if (fn === 'translate') ops.push(`${(args[0] || 0).toFixed(3)} ${(args[1] || 0).toFixed(3)} translate`);
      else if (fn === 'scale') ops.push(`${(args[0] || 1).toFixed(5)} ${(args[1] !== undefined ? args[1] : args[0] || 1).toFixed(5)} scale`);
      else if (fn === 'rotate') {
        const deg = args[0] || 0;
        if (args.length >= 3) ops.push(`${args[1].toFixed(3)} ${args[2].toFixed(3)} translate ${deg.toFixed(3)} rotate ${(-args[1]).toFixed(3)} ${(-args[2]).toFixed(3)} translate`);
        else ops.push(`${deg.toFixed(3)} rotate`);
      }
    }
    return ops.join(' ');
  }

  function shapeToPsPath(el) {
    const tag = el.tagName.toLowerCase();
    const attr = (k, def = 0) => {
      const v = parseFloat(el.getAttribute(k));
      return Number.isFinite(v) ? v : def;
    };
    if (tag === 'path') return svgPathToPs(el.getAttribute('d'));
    if (tag === 'line') return `${attr('x1').toFixed(3)} ${attr('y1').toFixed(3)} m ${attr('x2').toFixed(3)} ${attr('y2').toFixed(3)} l`;
    if (tag === 'circle') {
      const cx = attr('cx'), cy = attr('cy'), r = attr('r');
      return r > 0 ? `${cx.toFixed(3)} ${cy.toFixed(3)} ${r.toFixed(3)} 0 360 arc h` : '';
    }
    if (tag === 'ellipse') {
      const cx = attr('cx'), cy = attr('cy'), rx = attr('rx'), ry = attr('ry');
      const k = 0.5522847498;
      if (rx <= 0 || ry <= 0) return '';
      return [
        `${(cx + rx).toFixed(3)} ${cy.toFixed(3)} m`,
        `${(cx + rx).toFixed(3)} ${(cy + ry * k).toFixed(3)} ${(cx + rx * k).toFixed(3)} ${(cy + ry).toFixed(3)} ${cx.toFixed(3)} ${(cy + ry).toFixed(3)} c`,
        `${(cx - rx * k).toFixed(3)} ${(cy + ry).toFixed(3)} ${(cx - rx).toFixed(3)} ${(cy + ry * k).toFixed(3)} ${(cx - rx).toFixed(3)} ${cy.toFixed(3)} c`,
        `${(cx - rx).toFixed(3)} ${(cy - ry * k).toFixed(3)} ${(cx - rx * k).toFixed(3)} ${(cy - ry).toFixed(3)} ${cx.toFixed(3)} ${(cy - ry).toFixed(3)} c`,
        `${(cx + rx * k).toFixed(3)} ${(cy - ry).toFixed(3)} ${(cx + rx).toFixed(3)} ${(cy - ry * k).toFixed(3)} ${(cx + rx).toFixed(3)} ${cy.toFixed(3)} c h`,
      ].join(' ');
    }
    if (tag === 'rect') {
      const x = attr('x'), y = attr('y'), w = attr('width'), h = attr('height');
      if (w <= 0 || h <= 0) return '';
      const rx = Math.min(w / 2, attr('rx', attr('ry', 0)));
      const ry = Math.min(h / 2, attr('ry', rx));
      if (rx <= 0 || ry <= 0) {
        return `${x.toFixed(3)} ${y.toFixed(3)} m ${(x + w).toFixed(3)} ${y.toFixed(3)} l ${(x + w).toFixed(3)} ${(y + h).toFixed(3)} l ${x.toFixed(3)} ${(y + h).toFixed(3)} l h`;
      }
      const k = 0.5522847498;
      return [
        `${(x + rx).toFixed(3)} ${y.toFixed(3)} m`,
        `${(x + w - rx).toFixed(3)} ${y.toFixed(3)} l`,
        `${(x + w - rx * (1 - k)).toFixed(3)} ${y.toFixed(3)} ${(x + w).toFixed(3)} ${(y + ry * (1 - k)).toFixed(3)} ${(x + w).toFixed(3)} ${(y + ry).toFixed(3)} c`,
        `${(x + w).toFixed(3)} ${(y + h - ry).toFixed(3)} l`,
        `${(x + w).toFixed(3)} ${(y + h - ry * (1 - k)).toFixed(3)} ${(x + w - rx * (1 - k)).toFixed(3)} ${(y + h).toFixed(3)} ${(x + w - rx).toFixed(3)} ${(y + h).toFixed(3)} c`,
        `${(x + rx).toFixed(3)} ${(y + h).toFixed(3)} l`,
        `${(x + rx * (1 - k)).toFixed(3)} ${(y + h).toFixed(3)} ${x.toFixed(3)} ${(y + h - ry * (1 - k)).toFixed(3)} ${x.toFixed(3)} ${(y + h - ry).toFixed(3)} c`,
        `${x.toFixed(3)} ${(y + ry).toFixed(3)} l`,
        `${x.toFixed(3)} ${(y + ry * (1 - k)).toFixed(3)} ${(x + rx * (1 - k)).toFixed(3)} ${y.toFixed(3)} ${(x + rx).toFixed(3)} ${y.toFixed(3)} c h`,
      ].join(' ');
    }
    if (tag === 'polyline' || tag === 'polygon') {
      const nums = String(el.getAttribute('points') || '').match(/[-+]?(?:\d+\.?\d*|\.\d+)/g);
      if (!nums || nums.length < 4) return '';
      const pts = [];
      for (let i = 0; i + 1 < nums.length; i += 2) {
        pts.push(`${parseFloat(nums[i]).toFixed(3)} ${parseFloat(nums[i + 1]).toFixed(3)} ${i === 0 ? 'm' : 'l'}`);
      }
      if (tag === 'polygon') pts.push('h');
      return pts.join(' ');
    }
    return '';
  }

  function buildMasterEpsString() {
    const W = state.artW;
    const H = state.artH;
    const svgStr = buildMasterSvgString();
    const doc = new DOMParser().parseFromString(svgStr, 'image/svg+xml');
    const lines = [
      '%!PS-Adobe-3.0 EPSF-3.0',
      `%%BoundingBox: 0 0 ${W} ${H}`,
      `%%HiResBoundingBox: 0.0 0.0 ${W}.0 ${H}.0`,
      `%%Title: (${String($('seoTitle').value || state.topic).replace(/[()\\]/g, '')})`,
      '%%Creator: Klorix Stock Icon Set Maker Studio',
      '%%LanguageLevel: 3',
      '%%DocumentData: Clean7Bit',
      '%%EndComments',
      '/m { moveto } bind def',
      '/l { lineto } bind def',
      '/c { curveto } bind def',
      '/h { closepath } bind def',
      'gsave',
      `0 ${H} translate 1 -1 scale`,
      '1 setlinecap 1 setlinejoin',
    ];

    function emit(node, inherited) {
      for (const el of node.children) {
        const tag = el.tagName.toLowerCase();
        const style = {
          fill: el.getAttribute('fill') || inherited.fill,
          stroke: el.getAttribute('stroke') || inherited.stroke,
          sw: el.getAttribute('stroke-width') || inherited.sw,
          cap: el.getAttribute('stroke-linecap') || inherited.cap,
          join: el.getAttribute('stroke-linejoin') || inherited.join,
        };
        const tf = svgTransformToPs(el.getAttribute('transform'));
        if (tag === 'g') {
          lines.push('gsave');
          if (tf) lines.push(tf);
          emit(el, style);
          lines.push('grestore');
        } else {
          const psPath = shapeToPsPath(el);
          if (!psPath) continue;
          lines.push('gsave');
          if (tf) lines.push(tf);
          if (style.fill && style.fill !== 'none') {
            lines.push(`newpath ${psPath} ${rgbEps(style.fill)} fill`);
          }
          if (style.stroke && style.stroke !== 'none') {
            const capNum = style.cap === 'square' ? 2 : style.cap === 'butt' ? 0 : 1;
            const joinNum = style.join === 'bevel' ? 2 : style.join === 'miter' ? 0 : 1;
            const swNum = parseFloat(style.sw) || 2;
            lines.push(`${capNum} setlinecap ${joinNum} setlinejoin ${swNum.toFixed(3)} setlinewidth`);
            lines.push(`newpath ${psPath} ${rgbEps(style.stroke)} stroke`);
          }
          lines.push('grestore');
        }
      }
    }

    emit(doc.documentElement, { fill: 'none', stroke: 'none', sw: String(state.strokeWidth), cap: 'round', join: 'round' });
    lines.push('grestore', '%%EOF');
    return lines.join('\n');
  }

  /* ================================================================
     JPEG APP1 XMP METADATA INJECTOR (FOR 24MP JPEG EXPORT)
  ================================================================ */
  function injectJpegXmp(jpegBytes, title, keywords, catName) {
    const kwTags = keywords.map((k) => `<rdf:li>${escapeXml(k)}</rdf:li>`).join('');
    const xmp = [
      `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>`,
      `<x:xmpmeta xmlns:x="adobe:ns:meta/">`,
      `<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">`,
      `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/">`,
      `<dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(title)}</rdf:li></rdf:Alt></dc:title>`,
      `<dc:description><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(title)}</rdf:li></rdf:Alt></dc:description>`,
      `<photoshop:Category>${escapeXml(catName)}</photoshop:Category>`,
      `<dc:subject><rdf:Bag>${kwTags}</rdf:Bag></dc:subject>`,
      `</rdf:Description></rdf:RDF></x:xmpmeta>`,
      `<?xpacket end="w"?>`,
    ].join('');
    const header = new TextEncoder().encode('http://ns.adobe.com/xap/1.0/\0');
    const body = new TextEncoder().encode(xmp);
    const len = 2 + header.length + body.length;
    if (len > 65535) return jpegBytes;
    const out = new Uint8Array(jpegBytes.length + 2 + len);
    out.set(jpegBytes.slice(0, 2), 0); // SOI
    out[2] = 0xff; out[3] = 0xe1;
    out[4] = (len >> 8) & 0xff; out[5] = len & 0xff;
    out.set(header, 6);
    out.set(body, 6 + header.length);
    out.set(jpegBytes.slice(2), 6 + header.length + body.length);
    return out;
  }

  /* ================================================================
     DOWNLOAD, FILENAME & CSV HELPERS
  ================================================================ */
  function makeShortFilename(ext) {
    const cNum = String(state.catId).padStart(2, '0');
    const seq = String(state.exportCounter).padStart(2, '0');
    const fixedLen = 1 + cNum.length + 1 + 1 + seq.length + 1 + ext.length;
    const maxSlug = Math.max(4, 30 - fixedLen);
    const topicSlug = slugify(state.topic, maxSlug);
    return `c${cNum}-${topicSlug}-${seq}.${ext}`;
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function recordCsv(filename) {
    const title = $('seoTitle').value.trim().slice(0, 70);
    const kws = getCleanKeywords().join(', ');
    state.csvRows.push({
      filename,
      title,
      keywords: kws,
      category: String(state.catId),
      releases: '',
    });
    $('csvCount').textContent = String(state.csvRows.length);
    state.exportCounter += 1;
    lsSet('as_iconset_seq_v1', String(state.exportCounter));
    updateFilenamePreview();
  }

  function getCleanKeywords() {
    const raw = $('seoKw').value || '';
    const seen = new Set();
    const out = [];
    raw
      .split(/[,;\n]+/)
      .map((s) => s.trim().toLowerCase())
      .filter((s) => s.length >= 2 && s.length <= 40)
      .forEach((k) => {
        if (!seen.has(k) && out.length < 49) {
          seen.add(k);
          out.push(k);
        }
      });
    return out;
  }

  /* ================================================================
     AI ICON SET GENERATION (PLAN -> BATCHED SVG DRAW -> AUTO-RETRY)
  ================================================================ */
  function setProg(visible, step = '', pct = 0) {
    const box = $('progBox');
    box.classList.toggle('hidden', !visible);
    if (visible) {
      $('progStep').textContent = step;
      $('progPct').textContent = `${Math.round(pct)}%`;
      $('progBar').style.width = `${Math.max(0, Math.min(100, pct))}%`;
    }
  }

  function styleInstruction(style) {
    const sw = Number(state.strokeWidth).toFixed(2);
    if (style === 'solid') {
      return `STYLE: SOLID FLAT SILHOUETTE icons. Use bold clean filled shapes with fill="__PRIMARY__" and stroke="none". Use fill="__ACCENT__" on 1-2 accent elements and fill="__BG__" for crisp interior negative-space cutouts. NO thin outlines.`;
    }
    if (style === 'duotone') {
      return `STYLE: DUOTONE icons. Draw clean crisp outlines with fill="none" stroke="__PRIMARY__" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round", AND add 1-2 flat geometric background tint shapes using fill="__ACCENT_SOFT__" stroke="none" underneath key areas for modern depth.`;
    }
    if (style === 'twotone') {
      return `STYLE: TWO-TONE FLAT COMMERCIAL VECTOR icons. Use solid rounded flat shapes combining fill="__PRIMARY__" and fill="__ACCENT__" (and fill="__BG__" cutouts), with stroke="none" or minimal crisp details. Cohesive modern SaaS icon family look.`;
    }
    if (style === 'badge') {
      return `STYLE: CLEAN ICON inside badge (do NOT draw the outer rounded square — our system adds it automatically!). Draw crisp icons with fill="none" stroke="__PRIMARY__" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" plus 1 small detail using stroke="__ACCENT__" or fill="__ACCENT__".`;
    }
    return `STYLE: UNIFORM OUTLINE (LINE) icons. Draw ONLY crisp line art with fill="none" stroke="__PRIMARY__" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round". Optionally highlight 1 secondary element with stroke="__ACCENT__". Every icon must feel drawn by the same master designer with balanced weight.`;
  }

  async function planIconSet(topic, count, catName) {
    const prompt = [
      `You are a senior Adobe Stock vector icon pack art director.`,
      `Plan a cohesive commercial vector icon set for Adobe Stock category "${catName}".`,
      `Topic: "${topic}"`,
      `Exact number of unique icons needed: ${count}.`,
      `STRICT RULES:`,
      `- Every icon MUST be a distinct, recognizable, everyday object or symbol (no letters, no words, no numbers, no human faces, no brand logos, no trademarks).`,
      `- Return ONLY valid JSON with this exact shape:`,
      `{"setTitle":"... (<=68 chars, commercial English title mentioning ${count} icons)","keywords":["25 to 42 relevant, high-value single/two-word Adobe Stock keywords, most important first, NO filler"],"icons":["Name 1","Name 2",... exact length ${count}]}`,
    ].join('\n');
    const raw = await callGemini(prompt, 'fast', { json: true, maxTokens: 2048 });
    const parsed = extractJson(raw);
    const list = Array.isArray(parsed.icons)
      ? parsed.icons.map((s) => String(s || '').trim()).filter(Boolean)
      : [];
    const unique = [];
    const seen = new Set();
    for (const nm of list) {
      const key = nm.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(nm);
      }
    }
    while (unique.length < count) {
      unique.push(`${topic.split(/\s+/)[0] || 'Vector'} Symbol ${unique.length + 1}`);
    }
    return {
      setTitle: String(parsed.setTitle || `${topic} ${count} Vector Icon Set`).slice(0, 70),
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 49) : [],
      names: unique.slice(0, count),
    };
  }

  async function drawIconBatch(names, topic, style) {
    const indexed = names.map((n, i) => `${i + 1}. ${n}`).join('\n');
    const prompt = [
      `You are an expert commercial SVG vector icon designer creating an Adobe Stock icon pack on "${topic}".`,
      styleInstruction(style),
      `TECHNICAL RULES FOR EVERY ICON:`,
      `- Canvas grid is viewBox="0 0 64 64". Center every icon visually between x=7..57 and y=7..57 with balanced visual mass.`,
      `- Output ONLY inner SVG shape markup using: <path>, <circle>, <ellipse>, <rect>, <line>, <polyline>, <polygon>, <g>.`,
      `- NEVER include <svg>, <text>, <tspan>, <image>, <filter>, <style>, <script>, gradients, rgba(), or opacity.`,
      `- ONLY use these color tokens: __PRIMARY__, __ACCENT__, __ACCENT_SOFT__, __BG__, or none.`,
      `- Make each icon clean, minimal, immediately recognizable at small sizes, and visually harmonious with the rest of the pack (use 3 to 9 clean geometric primitives per icon).`,
      `Draw these ${names.length} icons:`,
      indexed,
      `Return ONLY valid JSON array of EXACT length ${names.length}:`,
      `[{"name":"exact name","svg":"<path .../><circle .../>"}]`,
    ].join('\n');

    const raw = await callGemini(prompt, 'svg', { json: true, maxTokens: 8192 });
    const parsed = extractJson(raw);
    const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed.icons) ? parsed.icons : [];
    const results = new Array(names.length).fill(null);

    arr.forEach((item, idx) => {
      if (!item || !item.svg) return;
      // Match by name first, fallback to index
      let targetIdx = names.findIndex((n) => n.toLowerCase() === String(item.name || '').trim().toLowerCase());
      if (targetIdx === -1 && idx < names.length && !results[idx]) targetIdx = idx;
      if (targetIdx === -1) return;
      const sanitized = sanitizeIconBody(String(item.svg));
      if (sanitized.ok) {
        results[targetIdx] = { name: names[targetIdx], body: sanitized.body };
      }
    });
    return results;
  }

  async function generateIconSet() {
    if (state.generating) return;
    if (!getKeys().length) {
      $('apiKeyCard').classList.add('key-needed');
      $('aiKeyAlert').classList.remove('hidden');
      showToast('Please paste and save your Gemini API key first.', 'bad');
      return;
    }

    // Resolve category & topic
    if (state.srcMode === 'auto') {
      const cat = ADOBE_CATS[state.rotIdx % 21];
      state.catId = cat.id;
      state.topic = AUTO_TOPICS[cat.id] || cat.name;
      state.rotIdx = (state.rotIdx + 1) % 21;
      lsSet('as_iconset_rot_v1', String(state.rotIdx));
      $('catMode').value = String(cat.id);
      $('catSel').value = String(cat.id);
      $('topicInput').value = state.topic;
    } else {
      state.topic = $('topicInput').value.trim() || 'Business & Technology';
      state.catId = Number($('catMode').value) || 19;
      $('catSel').value = String(state.catId);
    }

    state.targetCount = Number($('iconCountSel').value) || 30;
    state.style = $('styleSel').value;
    state.strokeWidth = parseFloat($('strokeSel').value) || 2.75;
    state.generating = true;
    state.cancelReq = false;
    state.selectedIdx = -1;
    $('iconInspector').classList.add('hidden');
    $('genBtn').disabled = true;
    $('stopBtn').classList.remove('hidden');
    $('genStatus').textContent = 'Planning…';
    $('engineBadge').textContent = 'Generating AI…';
    $('engineBadge').className = 'badge-sm cyan mono';
    setProg(true, `Planning ${state.targetCount} unique icons…`, 6);

    try {
      const cat = getCat(state.catId);
      const plan = await planIconSet(state.topic, state.targetCount, cat.name);
      $('seoTitle').value = plan.setTitle;
      $('seoKw').value = plan.keywords.join(', ');
      $('conceptName').textContent = plan.setTitle;
      updateMetaCounters();

      const slots = plan.names.map((name) => ({ name, body: '' }));
      const BATCH_SIZE = 8;
      const totalBatches = Math.ceil(slots.length / BATCH_SIZE);

      for (let b = 0; b < totalBatches; b++) {
        if (state.cancelReq) break;
        const start = b * BATCH_SIZE;
        const end = Math.min(slots.length, start + BATCH_SIZE);
        const batchNames = slots.slice(start, end).map((s) => s.name);
        const pct = 12 + ((b + 0.1) / totalBatches) * 76;
        setProg(true, `Drawing batch ${b + 1}/${totalBatches} (icons ${start + 1}–${end})…`, pct);
        try {
          const res = await drawIconBatch(batchNames, state.topic, state.style);
          res.forEach((item, off) => {
            if (item && item.body) slots[start + off].body = item.body;
          });
          // Live progressive preview!
          state.icons = slots.filter((s) => s.body);
          renderGrid();
          updateCompliance();
        } catch (err) {
          if (err.message === 'CANCELLED') break;
          showToast(`Batch ${b + 1} hiccup — will retry missing icons.`, 'info');
        }
      }

      // Auto-retry any missing or invalid icons (up to 2 passes)
      for (let pass = 0; pass < 2 && !state.cancelReq; pass++) {
        const missingIdxs = slots.map((s, i) => (!s.body ? i : -1)).filter((i) => i >= 0);
        if (!missingIdxs.length) break;
        const chunk = missingIdxs.slice(0, 8);
        setProg(true, `Retrying ${missingIdxs.length} missing icon(s)…`, 90 + pass * 4);
        try {
          const res = await drawIconBatch(chunk.map((i) => slots[i].name), state.topic, state.style);
          res.forEach((item, off) => {
            if (item && item.body) slots[chunk[off]].body = item.body;
          });
          state.icons = slots.filter((s) => s.body);
          renderGrid();
          updateCompliance();
        } catch (err) {
          if (err.message === 'CANCELLED') break;
        }
      }

      state.icons = slots.filter((s) => s.body);
      renderGrid();
      updateCompliance();
      updateFilenamePreview();

      if (state.icons.length > 0) {
        recordHistory(`${cat.name}: ${plan.setTitle} (${state.icons.length} icons)`);
        $('engineBadge').textContent = `AI Vector · ${state.icons.length}/${state.targetCount}`;
        $('engineBadge').className = 'badge-sm ai-live mono';
        $('genStatus').textContent = 'Ready';
        showToast(`Created ${state.icons.length}/${state.targetCount} unique Adobe Stock vector icons!`, 'ok');
      } else {
        $('engineBadge').textContent = 'Failed';
        $('engineBadge').className = 'badge-sm demo-note mono';
        $('genStatus').textContent = 'Error';
        showToast('Could not generate valid SVG icons. Check API key/quota.', 'bad');
      }
    } catch (err) {
      if (err.message === 'CANCELLED') {
        showToast(`Stopped with ${state.icons.length} icons ready.`, 'info');
      } else {
        showToast(`Generation error: ${err.message}`, 'bad');
      }
      $('genStatus').textContent = 'Ready';
    } finally {
      state.generating = false;
      state.cancelReq = false;
      $('genBtn').disabled = false;
      $('stopBtn').classList.add('hidden');
      setProg(false);
    }
  }

  async function regenerateSingleIcon(idx) {
    if (state.generating || !state.icons[idx]) return;
    if (!getKeys().length) {
      showToast('Connect your Gemini API key first.', 'bad');
      return;
    }
    const nm = $('inspNameInput').value.trim() || state.icons[idx].name;
    state.icons[idx].name = nm;
    $('inspRegenBtn').disabled = true;
    $('inspRegenBtn').textContent = 'Drawing…';
    try {
      const res = await drawIconBatch([nm], state.topic, state.style);
      if (res[0] && res[0].body) {
        state.icons[idx].body = res[0].body;
        renderGrid();
        openInspector(idx);
        updateCompliance();
        showToast(`Regenerated "${nm}"!`, 'ok');
      } else {
        showToast('Retry returned invalid SVG. Try again.', 'bad');
      }
    } catch (err) {
      showToast(`Error: ${err.message}`, 'bad');
    } finally {
      $('inspRegenBtn').disabled = false;
      $('inspRegenBtn').textContent = 'Regenerate Icon';
    }
  }

  /* ================================================================
     LIVE STAGE RENDERING & INSPECTOR
  ================================================================ */
  function renderGrid() {
    const board = $('iconBoard');
    const count = state.icons.length;
    $('countBadge').textContent = `${count} / ${state.targetCount} Icons`;

    if (!count) {
      board.style.backgroundColor = 'transparent';
      board.style.aspectRatio = 'auto';
      board.style.gridTemplateColumns = '1fr';
      board.style.padding = '0';
      board.style.gap = '0';
      board.innerHTML = `<div class="iconset-empty">
        <strong>আপনার টপিক লিখুন এবং আইকন সংখ্যা বেছে নিন (১২–৫০টি)</strong>
        <span>Gemini AI প্রতিটি আইকন একদম ম্যাচিং স্ট্রোক ও স্টাইলে পিওর ভেক্টর SVG হিসেবে তৈরি করবে — যা সরাসরি Adobe Stock-এ আপলোড করতে পারবেন (SVG বা EPS)।</span>
      </div>`;
      return;
    }

    const { cols } = computeGrid(count, state.artW, state.artH);
    const sw = Number(state.strokeWidth).toFixed(2);
    const baseFill = state.style === 'solid' || state.style === 'twotone' ? state.primary : 'none';
    const baseStroke = state.style === 'solid' ? 'none' : state.primary;

    board.style.backgroundColor = state.bg;
    board.style.aspectRatio = `${state.artW} / ${state.artH}`;
    board.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    board.style.padding = `${state.marginPct}%`;
    board.style.gap = `${state.gapPct * 0.6}%`;

    board.innerHTML = state.icons
      .map((ic, idx) => {
        const body = resolveIconMarkup(ic.body, state.style);
        const selCls = idx === state.selectedIdx ? ' selected' : '';
        const lblHtml = state.showLabels
          ? `<span class="icon-cell-lbl">${escapeXml(ic.name)}</span>`
          : '';
        const padPct = Math.round(((1 - state.iconScale) / 2) * 100);
        return `<div class="icon-cell${selCls}" data-idx="${idx}" title="${escapeXml(ic.name)}" style="padding:${padPct}%;">
          <svg viewBox="0 0 64 64" fill="${baseFill}" stroke="${baseStroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>
          ${lblHtml}
        </div>`;
      })
      .join('');

    board.querySelectorAll('.icon-cell').forEach((cell) => {
      cell.onclick = () => {
        const i = Number(cell.getAttribute('data-idx'));
        openInspector(i);
      };
    });
  }

  function openInspector(idx) {
    if (!state.icons[idx]) return;
    state.selectedIdx = idx;
    const ic = state.icons[idx];
    const insp = $('iconInspector');
    insp.classList.remove('hidden');
    $('inspIndex').textContent = `Icon #${idx + 1} of ${state.icons.length}`;
    $('inspNameInput').value = ic.name;
    const sw = Number(state.strokeWidth).toFixed(2);
    const baseFill = state.style === 'solid' || state.style === 'twotone' ? state.primary : 'none';
    const baseStroke = state.style === 'solid' ? 'none' : state.primary;
    $('inspPreview').style.backgroundColor = state.bg;
    $('inspPreview').innerHTML = `<svg viewBox="0 0 64 64" fill="${baseFill}" stroke="${baseStroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${resolveIconMarkup(ic.body, state.style)}</svg>`;
    renderGrid();
  }

  $('inspCloseBtn').onclick = () => {
    state.selectedIdx = -1;
    $('iconInspector').classList.add('hidden');
    renderGrid();
  };
  $('inspNameInput').addEventListener('input', () => {
    if (state.selectedIdx >= 0 && state.icons[state.selectedIdx]) {
      state.icons[state.selectedIdx].name = $('inspNameInput').value;
      const lbl = document.querySelector(`.icon-cell[data-idx="${state.selectedIdx}"] .icon-cell-lbl`);
      if (lbl) lbl.textContent = $('inspNameInput').value;
    }
  });
  $('inspRegenBtn').onclick = () => regenerateSingleIcon(state.selectedIdx);
  $('inspDlBtn').onclick = () => {
    const ic = state.icons[state.selectedIdx];
    if (!ic) return;
    const svg = wrapSingleSvg(ic, 512);
    triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${slugify(ic.name, 26)}.svg`);
    showToast(`Downloaded "${ic.name}.svg"`, 'ok');
  };
  $('inspDelBtn').onclick = () => {
    if (state.selectedIdx < 0) return;
    const removed = state.icons.splice(state.selectedIdx, 1);
    state.selectedIdx = -1;
    $('iconInspector').classList.add('hidden');
    renderGrid();
    updateCompliance();
    showToast(`Removed "${removed[0]?.name || 'icon'}"`, 'info');
  };

  /* ================================================================
     COMPLIANCE CHECKER & METADATA COUNTERS
  ================================================================ */
  function updateCompliance() {
    const mp = (state.artW * state.artH) / 1_000_000;
    const mpOk = mp >= 15 && mp <= 65;
    $('artboardBadge').textContent = `${state.artW}×${state.artH} · ${mp.toFixed(1)} MP`;
    const elArt = $('specArtboard');
    elArt.className = `spec-item ${mpOk ? '' : 'bad'}`;
    elArt.querySelector('strong').textContent = `${mp.toFixed(1)} MP ${mpOk ? '✓' : '!'}`;

    let bytes = 0;
    let textTags = 0;
    if (state.icons.length > 0) {
      const svg = buildMasterSvgString();
      bytes = new Blob([svg]).size;
      textTags = (svg.match(/<(text|image|filter|script)\b/gi) || []).length;
    }
    const kb = bytes / 1024;
    const mb = kb / 1024;
    const sizeText = mb >= 1 ? `${mb.toFixed(2)} MB` : `${Math.max(0, Math.round(kb))} KB`;
    const elSize = $('specSize');
    elSize.className = `spec-item ${mb < 45 ? '' : 'bad'}`;
    elSize.querySelector('strong').textContent = `${sizeText}${mb < 45 ? ' ✓' : '!'}`;

    const elText = $('specText');
    elText.className = `spec-item ${textTags === 0 ? '' : 'bad'}`;
    elText.querySelector('strong').textContent = `${textTags} ${textTags === 0 ? '✓ Pure Vector' : '!'}`;

    const elIcons = $('specIcons');
    elIcons.className = `spec-item ${state.icons.length > 0 ? '' : 'warn'}`;
    elIcons.querySelector('strong').textContent = `${state.icons.length} / ${state.targetCount}`;

    const cat = getCat(state.catId);
    $('catLabel').textContent = `Category #${cat.id} · ${cat.name}`;
    $('guideCat').textContent = `#${cat.id} — ${cat.name}`;
    $('nextCat').textContent = `#${cat.id} ${cat.name.split(' ')[0]}`;
  }

  function updateFilenamePreview() {
    $('fileNamePreview').textContent = `File: ${makeShortFilename('svg')}`;
  }

  function updateMetaCounters() {
    const tLen = ($('seoTitle').value || '').length;
    const tc = $('titleCount');
    tc.textContent = `${tLen}/70`;
    tc.className = `mono ${tLen > 0 && tLen <= 70 ? 'ok' : 'bad'}`;

    const kwLen = getCleanKeywords().length;
    const kc = $('kwCount');
    kc.textContent = `${kwLen}/49`;
    kc.className = `mono ${kwLen >= 25 && kwLen <= 49 ? 'ok' : 'am'}`;
  }

  /* ================================================================
     HISTORY (SYNCED WITH localStorage)
  ================================================================ */
  function getHistory() {
    try {
      const a = JSON.parse(lsGet('as_used_iconsets_v1', '[]'));
      return Array.isArray(a) ? a : [];
    } catch {
      return [];
    }
  }
  function recordHistory(entry) {
    const h = getHistory();
    h.push(entry);
    lsSet('as_used_iconsets_v1', JSON.stringify(h.slice(-200)));
    renderHistory();
  }
  function renderHistory() {
    const h = getHistory();
    $('usedCount').textContent = String(h.length);
    $('usedList').innerHTML = h
      .slice()
      .reverse()
      .map((t, i) => `<div class="used-row"><span class="ok">✓</span> <span>${h.length - i}. ${escapeXml(t)}</span></div>`)
      .join('') || '<span class="muted-txt">No icon sets generated yet.</span>';
  }
  $('clearHistBtn').onclick = () => {
    lsSet('as_used_iconsets_v1', '[]');
    renderHistory();
    showToast('Icon set history cleared.', 'info');
  };
  $('exportHistBtn').onclick = () => {
    const payload = { exportedAt: new Date().toISOString(), iconSets: getHistory() };
    triggerDownload(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'klorix-iconset-history.json');
    showToast('History JSON exported.', 'ok');
  };
  $('importHistInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (Array.isArray(data.iconSets)) {
        const merged = [...new Set([...getHistory(), ...data.iconSets.map(String)])].slice(-200);
        lsSet('as_used_iconsets_v1', JSON.stringify(merged));
        renderHistory();
        showToast('Imported icon set history.', 'ok');
      }
    } catch {
      showToast('Invalid JSON file.', 'bad');
    }
    e.target.value = '';
  });

  /* ================================================================
     EXPORT HANDLERS: SVG, EPS, ZIP, PNG, JPEG (XMP), CSV
  ================================================================ */
  function ensureIcons() {
    if (!state.icons.length) {
      showToast('Generate an icon set first!', 'bad');
      return false;
    }
    return true;
  }

  $('dlSvgBtn').onclick = () => {
    if (!ensureIcons()) return;
    const svg = buildMasterSvgString();
    const fn = makeShortFilename('svg');
    triggerDownload(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), fn);
    recordCsv(fn);
    showToast(`Exported Adobe Stock SVG (${state.artW}×${state.artH} · ${state.icons.length} icons): ${fn}`, 'ok');
  };

  $('dlEpsBtn').onclick = () => {
    if (!ensureIcons()) return;
    try {
      const eps = buildMasterEpsString();
      const fn = makeShortFilename('eps');
      triggerDownload(new Blob([eps], { type: 'application/postscript;charset=utf-8' }), fn);
      recordCsv(fn);
      showToast(`Exported pure vector EPS (${state.artW}×${state.artH}): ${fn}`, 'ok');
    } catch (err) {
      showToast(`EPS export error: ${err.message}`, 'bad');
    }
  };

  $('dlZipBtn').onclick = async () => {
    if (!ensureIcons()) return;
    if (typeof window.JSZip === 'undefined') {
      showToast('ZIP library still loading. Try again in a moment.', 'bad');
      return;
    }
    const zip = new window.JSZip();
    state.icons.forEach((ic, idx) => {
      const nm = `${String(idx + 1).padStart(2, '0')}-${slugify(ic.name, 26)}.svg`;
      zip.file(nm, wrapSingleSvg(ic, 512));
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    const fn = `${slugify(state.topic, 16)}-${state.icons.length}-icons.zip`;
    triggerDownload(blob, fn);
    showToast(`Downloaded ${state.icons.length} individual SVGs in ${fn}`, 'ok');
  };

  function renderRasterBlob(mime, quality) {
    return new Promise((resolve, reject) => {
      const svg = buildMasterSvgString();
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = state.artW;
          canvas.height = state.artH;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = state.bg;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => {
            URL.revokeObjectURL(url);
            if (!blob) reject(new Error('Canvas encode failed'));
            else resolve(blob);
          }, mime, quality);
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('SVG rasterize failed'));
      };
      img.src = url;
    });
  }

  $('dlPngBtn').onclick = async () => {
    if (!ensureIcons()) return;
    showToast(`Rendering ${state.artW}×${state.artH} PNG…`, 'info');
    try {
      const blob = await renderRasterBlob('image/png', 1);
      const fn = makeShortFilename('png');
      triggerDownload(blob, fn);
      showToast(`Exported PNG: ${fn}`, 'ok');
    } catch (err) {
      showToast(`PNG error: ${err.message}`, 'bad');
    }
  };

  $('dlJpgBtn').onclick = async () => {
    if (!ensureIcons()) return;
    showToast(`Rendering ${state.artW}×${state.artH} sRGB JPEG with XMP…`, 'info');
    try {
      const rawBlob = await renderRasterBlob('image/jpeg', 0.95);
      const rawBytes = new Uint8Array(await rawBlob.arrayBuffer());
      const cat = getCat(state.catId);
      const injected = injectJpegXmp(rawBytes, $('seoTitle').value.trim(), getCleanKeywords(), cat.name);
      const fn = makeShortFilename('jpg');
      triggerDownload(new Blob([injected], { type: 'image/jpeg' }), fn);
      recordCsv(fn);
      showToast(`Exported XMP JPEG: ${fn}`, 'ok');
    } catch (err) {
      showToast(`JPEG error: ${err.message}`, 'bad');
    }
  };

  $('csvExportBtn').onclick = () => {
    if (!state.csvRows.length) {
      showToast('Export an SVG, EPS, or JPEG first to populate CSV.', 'info');
      return;
    }
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const rows = [
      'Filename,Title,Keywords,Category,Releases',
      ...state.csvRows.map((r) => [esc(r.filename), esc(r.title), esc(r.keywords), esc(r.category), esc(r.releases)].join(',')),
    ];
    triggerDownload(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' }), 'adobe-stock-iconsets.csv');
    showToast(`Exported ${state.csvRows.length} CSV row(s).`, 'ok');
  };
  $('csvClearBtn').onclick = () => {
    state.csvRows = [];
    $('csvCount').textContent = '0';
    showToast('Session CSV queue cleared.', 'info');
  };

  $('copyMetaBtn').onclick = async () => {
    const txt = `${$('seoTitle').value.trim()}\n\n${getCleanKeywords().join(', ')}`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast('Title & keywords copied!', 'ok');
    } catch {
      showToast('Select and copy manually.', 'info');
    }
  };

  /* ================================================================
     WIRE UI CONTROLS
  ================================================================ */
  function initCategories() {
    const html = ADOBE_CATS.map((c) => `<option value="${c.id}">${c.id} — ${c.name}</option>`).join('');
    $('catMode').innerHTML = html;
    $('catSel').innerHTML = html;
    $('catMode').value = String(state.catId);
    $('catSel').value = String(state.catId);
  }

  $('srcTabs').querySelectorAll('button').forEach((btn) => {
    btn.onclick = () => {
      $('srcTabs').querySelectorAll('button').forEach((b) => b.classList.remove('on'));
      btn.classList.add('on');
      state.srcMode = btn.getAttribute('data-src');
      $('topicBox').classList.toggle('hidden', state.srcMode !== 'topic');
    };
  });

  $('topicChips').querySelectorAll('.topic-chip').forEach((chip) => {
    chip.onclick = () => {
      const t = chip.getAttribute('data-topic');
      const c = Number(chip.getAttribute('data-cat')) || 19;
      $('topicInput').value = t;
      state.topic = t;
      state.catId = c;
      $('catMode').value = String(c);
      $('catSel').value = String(c);
      updateCompliance();
      updateFilenamePreview();
    };
  });

  $('topicInput').addEventListener('input', () => {
    state.topic = $('topicInput').value.trim() || 'icons';
    updateFilenamePreview();
  });
  $('catMode').onchange = () => {
    state.catId = Number($('catMode').value) || 19;
    $('catSel').value = String(state.catId);
    updateCompliance();
    updateFilenamePreview();
  };
  $('catSel').onchange = () => {
    state.catId = Number($('catSel').value) || 19;
    $('catMode').value = String(state.catId);
    updateCompliance();
    updateFilenamePreview();
  };
  $('iconCountSel').onchange = () => {
    state.targetCount = Number($('iconCountSel').value) || 30;
    renderGrid();
    updateCompliance();
  };
  $('styleSel').onchange = () => {
    state.style = $('styleSel').value;
    renderGrid();
    if (state.selectedIdx >= 0) openInspector(state.selectedIdx);
  };
  $('strokeSel').onchange = () => {
    state.strokeWidth = parseFloat($('strokeSel').value) || 2.75;
    renderGrid();
    if (state.selectedIdx >= 0) openInspector(state.selectedIdx);
  };
  $('artboardSel').onchange = () => {
    const [w, h] = $('artboardSel').value.split('x').map(Number);
    state.artW = w || 6000;
    state.artH = h || 4000;
    renderGrid();
    updateCompliance();
  };

  $('genBtn').onclick = generateIconSet;
  $('stopBtn').onclick = () => {
    state.cancelReq = true;
    $('stopBtn').textContent = 'Stopping…';
  };

  $('toggleLabelsBtn').onclick = () => {
    state.showLabels = !state.showLabels;
    $('toggleLabelsBtn').textContent = state.showLabels ? 'Labels: On' : 'Labels: Off';
    renderGrid();
  };

  function applyPalette(p, a, b) {
    state.primary = p;
    state.accent = a;
    state.bg = b;
    $('colPrimary').value = p;
    $('colAccent').value = a;
    $('colBg').value = b;
    renderGrid();
    if (state.selectedIdx >= 0) openInspector(state.selectedIdx);
  }

  $('safePalBtn').onclick = () => {
    state.palIdx = (state.palIdx + 1) % PALETTES.length;
    const pal = PALETTES[state.palIdx];
    applyPalette(pal.primary, pal.accent, pal.bg);
    showToast(`Applied palette: ${pal.name}`, 'info');
  };
  $('invertBgBtn').onclick = () => {
    if (luminance(state.bg) > 0.5) applyPalette('#f8fafc', '#22d3ee', '#0f172a');
    else applyPalette('#0f172a', '#0ea5e9', '#ffffff');
  };
  $('palPresets').querySelectorAll('.pal-preset-btn').forEach((btn) => {
    btn.onclick = () => applyPalette(btn.dataset.p, btn.dataset.a, btn.dataset.b);
  });
  $('colPrimary').addEventListener('input', () => { state.primary = $('colPrimary').value; renderGrid(); });
  $('colAccent').addEventListener('input', () => { state.accent = $('colAccent').value; renderGrid(); });
  $('colBg').addEventListener('input', () => { state.bg = $('colBg').value; renderGrid(); });

  $('scaleR').addEventListener('input', () => {
    state.iconScale = Number($('scaleR').value) / 100;
    $('scaleVal').textContent = `${$('scaleR').value}%`;
    renderGrid();
  });
  $('marginR').addEventListener('input', () => {
    state.marginPct = Number($('marginR').value);
    $('marginVal').textContent = `${state.marginPct}%`;
    renderGrid();
  });
  $('gapR').addEventListener('input', () => {
    state.gapPct = Number($('gapR').value);
    $('gapVal').textContent = `${state.gapPct}%`;
    renderGrid();
  });
  $('radR').addEventListener('input', () => {
    state.cornerRadius = Number($('radR').value);
    $('radVal').textContent = `${state.cornerRadius}px`;
    renderGrid();
  });

  $('seoTitle').addEventListener('input', updateMetaCounters);
  $('seoKw').addEventListener('input', updateMetaCounters);

  // Boot
  initCategories();
  updateKeyBadges();
  renderHistory();
  renderGrid();
  updateCompliance();
  updateMetaCounters();
  updateFilenamePreview();
})();
