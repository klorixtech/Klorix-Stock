'use strict';
/* ================================================================
   KLORIX STOCK MOTION STUDIO — MODULE 4: AI PLANNER, STAGE & 4K H.264 EXPORTER
================================================================ */
(function initStockMotionStudio() {
  const stage = $('stage');
  const stageCtx = stage.getContext('2d', { alpha: false });

  const state = {
    spec: null,
    bg: 'green',
    palette: ['#1e293b', '#f59e0b', '#ec4899', '#38bdf8'],
    scale: 1,
    offX: 0,
    offY: 0,
    rotDeg: 0,
    duration: 10,
    fps: 30,
    width: 3840,
    height: 2160,
    time: 0,
    playing: true,
    conceptTitleBase: '',
    baseKeywords: [],
    src: 'auto',
    layout: 'center',
    genMode: lsGet('as_gen_mode_v1', 'simple') === 'advanced' ? 'advanced' : 'simple',
    refs: [],
    refLabels: [],
    refUrls: [],
    corsProxy: lsGet('as_cors_proxy_v1', ''),
    batchRunning: false,
    batchCancel: false,
    layers: [],
    selectedLayerId: null,
    showLayerGuides: true,
    visualArch: 'open',
    refMode: 'match',
    stageZoom: 'fit',
  };

  /* ================================================================
     NON-BLOCKING STUDIO TOAST (NO window.alert)
  ================================================================ */
  let toastTimer = null;
  function showToast(msg, kind = 'info') {
    const el = $('studioToast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show ' + kind;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 3600);
  }

  /* ================================================================
     USED TOPICS HISTORY (SYNCED WITH KLORIX DASHBOARD as_used_topics_v1)
  ================================================================ */
  let rotIdx = parseInt(lsGet('as_cat_rot_idx_v2', '0'), 10) % 21;
  if (!Number.isFinite(rotIdx) || rotIdx < 0) rotIdx = 0;

  function getUsed() {
    try {
      const raw = lsGet('as_used_topics_v1', '[]');
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function getOriginalityLog() {
    try {
      const raw = lsGet('klorix_originality_v1', '[]');
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function saveOriginalityLog(arr) {
    lsSet('klorix_originality_v1', JSON.stringify(arr.slice(-500)));
  }
  function normalizeSubjectKey(text) {
    const stop = new Set(['animated', 'animation', 'motion', 'graphic', 'graphics', 'loop', 'seamless', 'video', 'vector', 'flat', 'modern', 'minimal', 'icon', 'icons', 'scene', 'background', 'on', 'green', 'blue', 'black', 'white', 'screen', '4k', 'hd', 'with', 'and', 'for', 'the', 'of', 'in', 'a', 'an', 'color', 'colored', 'glowing', 'neon', 'dark', 'light', 'bright', 'fast', 'slow', 'speed']);
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stop.has(w))
      .sort()
      .slice(0, 4)
      .join('-');
  }
  function checkOriginality(candidate) {
    const log = getOriginalityLog();
    const subj = normalizeSubjectKey(candidate.subject || candidate.topicName || '');
    if (!subj) return { ok: true, subjectKey: 'general' };
    const exactClone = log.find(
      (r) =>
        r.subjectKey === subj &&
        (r.layout || '') === (candidate.layout || '') &&
        (r.motion || '') === (candidate.motion || '')
    );
    if (exactClone) {
      return { ok: false, subjectKey: subj, reason: `Duplicate concept "${subj}" (only color/bg/speed changed)` };
    }
    const similarCount = log.filter((r) => r.subjectKey === subj).length;
    if (similarCount >= 3) {
      return { ok: false, subjectKey: subj, reason: `Max 3 variations reached for "${subj}"` };
    }
    return { ok: true, subjectKey: subj };
  }
  function recordOriginality(entry) {
    const log = getOriginalityLog();
    log.push({
      topicName: entry.topicName || '',
      subjectKey: normalizeSubjectKey(entry.subject || entry.topicName || ''),
      layout: entry.layout || 'custom',
      motion: entry.motion || 'loop',
      family: entry.family || '',
      bg: entry.bg || '',
      cat: entry.cat || '',
      ts: Date.now(),
    });
    saveOriginalityLog(log);
  }
  function addUsed(s) {
    const u = getUsed();
    u.push(s);
    lsSet('as_used_topics_v1', JSON.stringify(u.slice(-400)));
    renderUsed();
  }
  function renderUsed() {
    const u = getUsed();
    $('usedCount').textContent = String(u.length);
    $('usedList').innerHTML =
      u
        .slice()
        .reverse()
        .map(
          (t, i) =>
            `<div class="used-row"><span class="bad">×</span> <span>${u.length - i}. ${String(t).replace(/</g, '&lt;')}</span></div>`
        )
        .join('') || '<span class="muted-txt">No history yet.</span>';
  }
  $('clearHist').onclick = () => {
    lsSet('as_used_topics_v1', '[]');
    lsSet('klorix_originality_v1', '[]');
    renderUsed();
    showToast('Topic & originality history cleared.', 'info');
  };
  if ($('exportHistBtn')) {
    $('exportHistBtn').onclick = () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        usedTopics: getUsed(),
        originality: getOriginalityLog(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'klorix-originality-history.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      showToast(`Exported ${payload.originality.length} originality records.`, 'ok');
    };
  }
  if ($('importHistInput')) {
    $('importHistInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (Array.isArray(parsed.usedTopics)) {
          const mergedUsed = [...new Set([...getUsed(), ...parsed.usedTopics.map(String)])].slice(-400);
          lsSet('as_used_topics_v1', JSON.stringify(mergedUsed));
        }
        if (Array.isArray(parsed.originality)) {
          const mergedOrig = [...getOriginalityLog(), ...parsed.originality].slice(-500);
          saveOriginalityLog(mergedOrig);
        }
        renderUsed();
        showToast('Imported originality history JSON.', 'ok');
      } catch {
        showToast('Invalid JSON history file.', 'bad');
      }
      e.target.value = '';
    });
  }

  /* ================================================================
     GEMINI MULTI-KEY ROTATION & MODEL AUTO-DISCOVERY
  ================================================================ */
  const apiKeysInput = $('apiKeysInput');
  apiKeysInput.value = lsGet('as_gemini_api_keys_v1', '');
  let currentKeyIndex = 0;
  let MODEL_LIST = [];

  function getKeys() {
    return apiKeysInput.value
      .split(/[\n,]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 8);
  }

  function updateKeyBadges() {
    const k = getKeys();
    $('keyCountBadge').textContent = k.length + (k.length === 1 ? ' key' : ' keys');
    if (!k.length) {
      $('activeKeyBadge').textContent = 'None';
    } else {
      if (currentKeyIndex >= k.length) currentKeyIndex = 0;
      const s = k[currentKeyIndex];
      $('activeKeyBadge').textContent = `#${currentKeyIndex + 1} (${s.slice(0, 5)}…${s.slice(-4)})`;
    }
  }

  apiKeysInput.addEventListener('input', updateKeyBadges);
  $('saveKeysBtn').onclick = () => {
    lsSet('as_gemini_api_keys_v1', apiKeysInput.value);
    currentKeyIndex = 0;
    updateKeyBadges();
    showToast(`Saved ${getKeys().length} Gemini API key(s). Shared across all tools.`, 'ok');
  };
  if ($('modelSelect')) {
    $('modelSelect').onchange = () => {
      if ($('customModelInput')) $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'CUSTOM');
      lsSet('sms_model', $('modelSelect').value);
    };
  }

  // Clean video/code-capable free-tier Gemini models (Admin selects backend defaults in Admin Panel)
  // Excluded (wrong modality / deprecated / paid-only): TTS (incl. 3.8-tts), embeddings (text-embedding-004), image, live, 1.5/2.0/2.5, pro, gemini-4-*
  const CODE_PRIORITY_MODELS = [
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
  ];
  const FREE_FLASH_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3-flash-preview',
    'gemini-3.5-flash',
  ];
  const EXTRA_FREE_SELECTABLE = [
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash',
  ];
  const PAID_OR_BLOCKED_RE =
    /(gemini-4|argon|hydrogen|neon|carbon|pro|thinking|tts|image|embedding|live|audio|omni|1\.5|2\.0|2\.5|exp|robotics|computer-use)/i;
  const NO_TEMPERATURE_RE = /(helium|3\.[6-9]|gemini-4|argon|hydrogen|neon|carbon)/i;

  function getAdminAiConfig() {
    let fastModel = 'gemini-3.5-flash-lite';
    let codeModel = 'gemini-3.6-flash';
    try {
      const raw = lsGet('klorix_admin_ai_config_v1', '') || sessionStorage.getItem('klorix_admin_ai_config_v1') || '';
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.fastModel === 'string' && parsed.fastModel.trim() && !PAID_OR_BLOCKED_RE.test(parsed.fastModel)) {
          fastModel = parsed.fastModel.trim();
        }
        if (parsed && typeof parsed.codeModel === 'string' && parsed.codeModel.trim() && !PAID_OR_BLOCKED_RE.test(parsed.codeModel)) {
          codeModel = parsed.codeModel.trim();
        }
      }
    } catch { /* ignore storage parse issues */ }
    return { fastModel, codeModel };
  }

  let VERIFIED_FAST_MODELS = [];
  const MODEL_LATENCY_MS = {};
  let apiCallsCount = 0;

  function bumpApiCalls() {
    apiCallsCount += 1;
    const el = $('apiCallsBadge');
    if (el) el.textContent = String(apiCallsCount);
  }

  async function gfetch(model, key, body, timeout = 18000) {
    const ac = new AbortController();
    const to = setTimeout(() => ac.abort(), timeout);
    try {
      return await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          signal: ac.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify(body),
        }
      );
    } finally {
      clearTimeout(to);
    }
  }

  async function probeModelFast(model, key) {
    const t0 = performance.now();
    try {
      const r = await gfetch(
        model,
        key,
        {
          contents: [{ role: 'user', parts: [{ text: 'OK' }] }],
          generationConfig: { maxOutputTokens: 4 },
        },
        6500
      );
      if (r.ok) return { model, ok: true, ms: Math.round(performance.now() - t0) };
      return { model, ok: false, status: r.status };
    } catch {
      return { model, ok: false, status: 0 };
    }
  }

  async function loadModels(key) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
        headers: { 'x-goog-api-key': key },
      });
      const d = await r.json();
      if (!r.ok) return [];
      const order = [...FREE_FLASH_MODELS, ...EXTRA_FREE_SELECTABLE];
      const priority = (n) => {
        const idx = order.indexOf(n);
        return idx >= 0 ? idx : 50;
      };
      const discovered = (d.models || [])
        .filter(
          (m) =>
            (m.supportedGenerationMethods || []).includes('generateContent') &&
            /gemini/i.test(m.name) &&
            /flash/i.test(m.name) &&
            !PAID_OR_BLOCKED_RE.test(m.name)
        )
        .map((m) => m.name.replace('models/', ''));
      return [...new Set(discovered)].sort((a, b) => priority(a) - priority(b));
    } catch {
      return [];
    }
  }

  async function scanWorkingFreeModels(key) {
    const probes = await Promise.all(FREE_FLASH_MODELS.map((m) => probeModelFast(m, key)));
    const active = probes.filter((p) => p.ok).sort((a, b) => a.ms - b.ms);
    for (const p of active) MODEL_LATENCY_MS[p.model] = p.ms;
    return active;
  }

  function fillModels(list) {
    const sel = $('modelSelect');
    const engineChip = $('engineReadyText');
    if (engineChip) {
      const kCount = getKeys().length;
      const activeCount = VERIFIED_FAST_MODELS.length;
      engineChip.textContent = !kCount
        ? 'API Key Required'
        : activeCount > 0
          ? 'Ready · Optimized'
          : 'Ready · Auto Routing';
      engineChip.className = !kCount ? 'mono am' : 'mono ok';
    }
    if (!sel) return;
    const keep = lsGet('sms_model', 'AUTO');
    const cleanList = [
      ...new Set([...VERIFIED_FAST_MODELS, ...FREE_FLASH_MODELS, ...EXTRA_FREE_SELECTABLE, ...(list || [])]),
    ].filter((m) => !PAID_OR_BLOCKED_RE.test(m));
    sel.innerHTML = '<option value="AUTO">Auto (Smart Backend)</option>';
    for (const m of cleanList) {
      const o = document.createElement('option');
      o.value = m;
      const ms = MODEL_LATENCY_MS[m];
      o.textContent = ms ? `${m} (${ms}ms)` : m;
      sel.appendChild(o);
    }
    if (!PAID_OR_BLOCKED_RE.test(keep) && [...sel.options].some((o) => o.value === keep)) {
      sel.value = keep;
    } else {
      sel.value = 'AUTO';
      lsSet('sms_model', 'AUTO');
    }
  }

  $('saveKeysBtn').onclick = async () => {
    lsSet('as_gemini_api_keys_v1', apiKeysInput.value);
    currentKeyIndex = 0;
    updateKeyBadges();
    const keys = getKeys();
    showToast(`Saved ${keys.length} Gemini API key(s). Checking active free models…`, 'ok');
    if (keys.length) {
      const active = await scanWorkingFreeModels(keys[0]);
      if (active.length) {
        VERIFIED_FAST_MODELS = active.map((a) => a.model);
        fillModels(MODEL_LIST);
        showToast(`Connected! ${active.length} fast free models active (Top: ${active[0].model})`, 'ok');
      }
    }
  };

  $('testKeysBtn').onclick = async () => {
    const box = $('keyTestBox');
    const keys = getKeys();
    box.classList.remove('hidden');
    if (!keys.length) {
      box.innerHTML = '<span class="bad">Paste at least one API key first.</span>';
      return;
    }
    box.innerHTML = '<span class="cy">Scanning live active free models (3.5-lite, 3.1-lite, 3-flash)…</span>';
    const lines = [];
    let discoveredAll = [];
    let activeModels = [];
    for (let i = 0; i < keys.length; i++) {
      const [ms, active] = await Promise.all([loadModels(keys[i]), scanWorkingFreeModels(keys[i])]);
      if (ms.length && !discoveredAll.length) discoveredAll = ms;
      if (active.length && !activeModels.length) activeModels = active;
      const short = keys[i].slice(0, 6) + '…' + keys[i].slice(-4);
      lines.push(
        active.length
          ? `<div class="ok">✓ Key #${i + 1} (${short}): ${active.map((a) => `${a.model} (${a.ms}ms)`).slice(0, 3).join(', ')}</div>`
          : ms.length
            ? `<div class="am">⚠ Key #${i + 1} (${short}): Connected (try selecting a model from dropdown)</div>`
            : `<div class="bad">✗ Key #${i + 1} (${short}): failed</div>`
      );
    }
    box.innerHTML = lines.join('');
    if (activeModels.length) VERIFIED_FAST_MODELS = activeModels.map((a) => a.model);
    if (discoveredAll.length) MODEL_LIST = discoveredAll;
    fillModels(MODEL_LIST);
  };

  if ($('loadModelsBtn')) {
    $('loadModelsBtn').onclick = async () => {
      const keys = getKeys();
      if (!keys.length) {
        highlightKeyRequired('Paste a Gemini API key first to load available models.');
        return;
      }
      const btn = $('loadModelsBtn');
      const prev = btn.textContent;
      btn.textContent = 'Loading…';
      btn.disabled = true;
      try {
        const ms = await loadModels(keys[0]);
        if (ms.length) {
          MODEL_LIST = ms;
          fillModels(MODEL_LIST);
          showToast(`Loaded ${ms.length} live Gemini model(s) from models.list`, 'ok');
        } else {
          showToast('No compatible flash models returned by models.list.', 'bad');
        }
      } finally {
        btn.textContent = prev;
        btn.disabled = false;
      }
    };
  }

  function modelCandidates(taskType = 'fast') {
    const adminCfg = getAdminAiConfig();
    const sel = $('modelSelect');
    const v = sel ? sel.value : 'AUTO';
    if (v === 'CUSTOM' && $('customModelInput')) {
      const cm = $('customModelInput').value.trim();
      if (cm && !PAID_OR_BLOCKED_RE.test(cm)) return [cm];
    }
    const basePool =
      taskType === 'code'
        ? [adminCfg.codeModel, ...CODE_PRIORITY_MODELS, adminCfg.fastModel, ...VERIFIED_FAST_MODELS]
        : [adminCfg.fastModel, ...VERIFIED_FAST_MODELS, ...FREE_FLASH_MODELS, adminCfg.codeModel];
    const auto = [...new Set(basePool)].filter((m) => m && !PAID_OR_BLOCKED_RE.test(m)).slice(0, 6);
    return v === 'AUTO' ? auto : [v, ...auto.filter((m) => m !== v)];
  }

  function extractJsonStrict(rawText) {
    if (!rawText || !rawText.trim()) throw new Error('Empty model output');
    const t = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('No JSON object in model output');
    return JSON.parse(t.slice(a, b + 1));
  }

  function lenientJson(raw) {
    try {
      return extractJsonStrict(raw);
    } catch (e1) {
      const cleaned = String(raw || '').replace(/```json/gi, '').replace(/```/g, '');
      const a = cleaned.indexOf('{');
      const b = cleaned.lastIndexOf('}');
      if (a === -1 || b === -1) throw e1;
      const s = cleaned.slice(a, b + 1);
      let out = '';
      let inStr = false;
      let esc = false;
      for (const ch of s) {
        if (inStr) {
          if (esc) { out += ch; esc = false; }
          else if (ch === '\\') { out += ch; esc = true; }
          else if (ch === '"') { out += ch; inStr = false; }
          else if (ch === '\n') out += '\\n';
          else if (ch === '\r') { /* drop */ }
          else if (ch === '\t') out += '\\t';
          else out += ch;
        } else {
          if (ch === '"') inStr = true;
          out += ch;
        }
      }
      return JSON.parse(out);
    }
  }

  async function callGemini(parts, onStatus, taskType = 'fast', opts = {}) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key first (or switch Engine to Offline Template).');
    let last = null;
    const maxKeyTries = Math.min(keys.length, 4);
    const cands = modelCandidates(taskType).slice(0, 6);
    const timeoutMs = opts.timeoutMs || (taskType === 'code' ? 120000 : 90000);
    const maxTokens = opts.maxTokens || 32768;
    const temp = opts.temperature != null ? opts.temperature : (taskType === 'code' ? 0.7 : 0.8);

    for (let ka = 0; ka < maxKeyTries; ka++) {
      const ki = (currentKeyIndex + ka) % keys.length;
      const key = keys[ki];
      currentKeyIndex = ki;
      updateKeyBadges();
      for (const m of cands) {
        // Omit deprecated temperature for helium / 3.6+ / gemini-4 models
        const genCfg = { maxOutputTokens: maxTokens };
        if (opts.jsonMime !== false) genCfg.responseMimeType = 'application/json';
        if (!NO_TEMPERATURE_RE.test(m)) genCfg.temperature = temp;

        // 429 exponential backoff retry before moving to the next model
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            if (onStatus) {
              onStatus(attempt > 0 ? `Retrying (${m})…` : `Generating…`);
            }
            bumpApiCalls();
            const r = await gfetch(
              m,
              key,
              {
                contents: [{ role: 'user', parts }],
                generationConfig: genCfg,
              },
              timeoutMs
            );
            if (r.status === 429) {
              const waitMs = attempt === 0 ? 1500 : 3000;
              last = new Error(`Rate limited (429) on ${m}`);
              if (attempt === 0) {
                await new Promise((res) => setTimeout(res, waitMs));
                continue;
              }
              break;
            }
            if (!r.ok) {
              const t = await r.text();
              if (r.status === 401 || r.status === 403) throw new Error('AUTH_' + r.status + ': ' + t.slice(0, 90));
              if (r.status === 400 && parts.some((p) => p && p.file_data)) {
                const stripped = parts.filter((p) => !(p && p.file_data));
                if (stripped.length) {
                  parts = stripped;
                  last = new Error('Retried without video URI');
                  continue;
                }
              }
              throw new Error(`HTTP ${r.status} on ${m}`);
            }
            const d = await r.json();
            const txtOut = (d.candidates?.[0]?.content?.parts || [])
              .filter((p) => !p.thought)
              .map((p) => p.text || '')
              .join('\n')
              .trim();
            if (!txtOut) throw new Error('Empty output from ' + m);
            return lenientJson(txtOut);
          } catch (e) {
            last = e;
            if (String(e.message).startsWith('AUTH_')) break;
            if (attempt >= 1) break;
          }
        }
        if (last && String(last.message).startsWith('AUTH_')) break;
      }
    }
    throw last || new Error('All keys and models failed.');
  }

  /* ================================================================
     REFERENCE MEDIA (DIRECT UPLOAD + 4-KEYFRAME EXTRACTOR + CORS PROXY)
     NOTE: Raw external URLs are NEVER passed as text to Gemini.
  ================================================================ */
  const refProxyInput = $('refProxyInput');
  if (refProxyInput) {
    refProxyInput.value = state.corsProxy || '';
    refProxyInput.addEventListener('input', () => {
      state.corsProxy = refProxyInput.value.trim();
      lsSet('as_cors_proxy_v1', state.corsProxy);
    });
  }

  function setRefStatus(msg, kind = 'info') {
    const box = $('refStatusBox');
    if (!box) return;
    if (!msg) {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    box.classList.remove('hidden');
    const cls = kind === 'ok' ? 'ok' : kind === 'bad' ? 'bad' : kind === 'am' ? 'am' : 'cy';
    box.textContent = '';
    const span = document.createElement('span');
    span.className = cls;
    span.textContent = msg;
    box.appendChild(span);
  }

  async function blobOrFileToJpegB64(blob) {
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = () => rej(new Error('Could not decode image'));
        img.src = url;
      });
      const c = document.createElement('canvas');
      const s = Math.min(1, 768 / Math.max(img.naturalWidth || img.width || 1, img.naturalHeight || img.height || 1));
      c.width = Math.max(1, Math.round((img.naturalWidth || img.width || 512) * s));
      c.height = Math.max(1, Math.round((img.naturalHeight || img.height || 512) * s));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.84).split(',')[1];
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function videoFrames(fileOrBlob, n = 4) {
    const url = URL.createObjectURL(fileOrBlob);
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    try {
      await new Promise((res, rej) => {
        const timer = setTimeout(() => rej(new Error('Video decode timed out')), 15000);
        v.onloadeddata = () => { clearTimeout(timer); res(); };
        v.onerror = () => { clearTimeout(timer); rej(new Error('Unsupported or unreadable video format')); };
        v.src = url;
      });
      const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
      const count = dur < 0.4 ? 1 : n;
      const out = [];
      const c = document.createElement('canvas');
      const s = Math.min(1, 768 / Math.max(v.videoWidth || 1, v.videoHeight || 1));
      c.width = Math.max(1, Math.round((v.videoWidth || 640) * s));
      c.height = Math.max(1, Math.round((v.videoHeight || 360) * s));
      const cctx = c.getContext('2d');
      for (let i = 0; i < count; i++) {
        // 4 evenly spaced keyframes across 10% -> 90% of video duration
        const ts = count === 1 ? 0 : dur * (0.10 + (0.80 * i) / (count - 1));
        v.currentTime = Math.min(Math.max(0, ts), Math.max(0, dur - 0.02));
        await new Promise((res, rej) => {
          const st = setTimeout(() => rej(new Error('Frame seek timed out')), 5000);
          v.onseeked = () => { clearTimeout(st); res(); };
          v.onerror = () => { clearTimeout(st); rej(new Error('Frame seek failed')); };
        });
        cctx.drawImage(v, 0, 0, c.width, c.height);
        out.push({
          data: c.toDataURL('image/jpeg', 0.84).split(',')[1],
          label: `KF${i + 1} · ${ts.toFixed(1)}s`,
        });
      }
      return out;
    } finally {
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
      } catch { /* ignore */ }
      URL.revokeObjectURL(url);
    }
  }

  function safeHttpUrl(raw) {
    let s = String(raw || '').trim();
    if (!s) return null;
    if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(s)) s = 'https://' + s;
    try {
      const u = new URL(s);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (u.username || u.password) return null;
      return u.href;
    } catch {
      return null;
    }
  }

  function buildProxiedUrl(proxyRaw, targetUrl) {
    const cleanProxy = String(proxyRaw || '').trim();
    if (!cleanProxy) return null;
    try {
      if (cleanProxy.includes('{url}')) {
        const candidate = cleanProxy.replace('{url}', encodeURIComponent(targetUrl));
        return safeHttpUrl(candidate);
      }
      const pUrl = safeHttpUrl(cleanProxy);
      if (!pUrl) return null;
      return pUrl + (pUrl.endsWith('=') || pUrl.endsWith('?') || pUrl.endsWith('/') ? '' : '?url=') + encodeURIComponent(targetUrl);
    } catch {
      return null;
    }
  }

  function extractYouTubeId(urlStr) {
    try {
      const u = new URL(urlStr);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = u.pathname.replace(/^\//, '').split('/')[0];
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
        const v = u.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = u.pathname.match(/\/(?:shorts|embed|live)\/([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
      }
    } catch { /* ignore */ }
    return null;
  }

  async function fetchMediaBlob(urlStr, timeoutMs = 15000) {
    const ac = new AbortController();
    const to = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const r = await fetch(urlStr, { signal: ac.signal, mode: 'cors', credentials: 'omit' });
      if (!r.ok) {
        const err = new Error(`HTTP ${r.status}`);
        err.status = r.status;
        throw err;
      }
      const blob = await r.blob();
      const ct = (blob.type || r.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/json')) {
        const err = new Error('URL returned a webpage instead of a direct image/video file.');
        err.isHtml = true;
        throw err;
      }
      return { blob, contentType: ct };
    } finally {
      clearTimeout(to);
    }
  }

  function pushRefFrames(entries) {
    entries.forEach((e) => {
      if (!e || !e.data) return;
      state.refs.push(e.data);
      state.refLabels.push(e.label || `Frame ${state.refs.length}`);
    });
    if (state.refs.length > 8) {
      const excess = state.refs.length - 8;
      state.refs = state.refs.slice(excess);
      state.refLabels = state.refLabels.slice(excess);
    }
  }

  function renderRefMedia() {
    const listEl = $('refUrlList');
    if (listEl) {
      listEl.textContent = '';
      state.refUrls.forEach((entry, idx) => {
        const chip = document.createElement('span');
        chip.className = 'ref-url-chip';
        const wrap = document.createElement('span');
        const label = document.createElement('span');
        label.className = 'ref-url-text';
        label.textContent = entry.label;
        wrap.appendChild(label);
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'ref-url-rm';
        rm.setAttribute('aria-label', 'Remove source chip');
        rm.textContent = '×';
        rm.onclick = () => {
          state.refUrls.splice(idx, 1);
          renderRefMedia();
        };
        chip.appendChild(wrap);
        chip.appendChild(rm);
        listEl.appendChild(chip);
      });
    }

    const thumbs = $('refThumbs');
    if (thumbs) {
      thumbs.textContent = '';
      state.refs.forEach((b, idx) => {
        const wrap = document.createElement('div');
        wrap.style.cssText = 'position:relative; display:inline-flex; flex-direction:column; align-items:center; gap:2px;';
        const img = document.createElement('img');
        img.src = 'data:image/jpeg;base64,' + b;
        img.alt = state.refLabels[idx] || `Reference frame ${idx + 1}`;
        img.title = state.refLabels[idx] || `Reference frame ${idx + 1}`;
        const cap = document.createElement('span');
        cap.className = 'mono';
        cap.style.cssText = 'font-size:8.5px; color:#94a3b8; line-height:1;';
        cap.textContent = state.refLabels[idx] || `F${idx + 1}`;
        wrap.appendChild(img);
        wrap.appendChild(cap);
        thumbs.appendChild(wrap);
      });
      if (state.refs.length || state.refUrls.length) {
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'btn sm';
        clr.id = 'clrRef';
        clr.textContent = 'Clear';
        clr.onclick = () => {
          state.refs = [];
          state.refLabels = [];
          state.refUrls = [];
          if ($('refTitleInput')) $('refTitleInput').value = '';
          setRefStatus('');
          renderRefMedia();
        };
        thumbs.appendChild(clr);
      }
    }
  }

  async function addRefFromUrl(rawUrl) {
    const urlStr = safeHttpUrl(rawUrl);
    if (!urlStr) {
      setRefStatus('Enter a valid http(s) direct image or MP4/WEBM URL.', 'bad');
      showToast('Enter a valid http(s) direct image or video URL.', 'bad');
      return;
    }
    const btn = $('refUrlBtn');
    const input = $('refUrlInput');
    const proxyRaw = (refProxyInput ? refProxyInput.value : state.corsProxy || '').trim();
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Fetching…';
    }
    setRefStatus('Fetching actual pixels for Gemini Vision…', 'cy');

    try {
      const ytId = extractYouTubeId(urlStr);
      const isDirectVid = /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(urlStr);
      const fetchTarget = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : urlStr;

      let fetched = null;
      let usedProxy = false;

      try {
        fetched = await fetchMediaBlob(fetchTarget, 15000);
      } catch (err) {
        if (err && err.isHtml) throw err;
        const proxied = buildProxiedUrl(proxyRaw, fetchTarget);
        if (proxied) {
          setRefStatus('Direct fetch blocked by CORS — trying configured CORS proxy…', 'am');
          usedProxy = true;
          fetched = await fetchMediaBlob(proxied, 20000);
        } else {
          throw new Error(
            'Blocked by CORS (or unreachable). Upload the Image / MP4 directly, or enter a CORS-safe proxy prefix above.'
          );
        }
      }

      const ct = fetched.contentType || '';
      const blob = fetched.blob;
      const looksLikeVideo = ct.startsWith('video/') || (!ct.startsWith('image/') && isDirectVid);

      if (looksLikeVideo) {
        setRefStatus('Extracting 4 evenly spaced keyframes onto canvas…', 'cy');
        const frames = await videoFrames(blob, 4);
        pushRefFrames(frames);
        const host = new URL(urlStr).hostname.replace(/^www\./i, '');
        state.refUrls = [...state.refUrls, { label: `${host} · ${frames.length} KFs${usedProxy ? ' (proxy)' : ''}` }].slice(-4);
        setRefStatus(`Extracted ${frames.length} video keyframes → ready for Gemini Vision.`, 'ok');
        showToast(`Extracted ${frames.length} keyframes from video URL!`, 'ok');
      } else if (ct.startsWith('image/') || !ct || ytId) {
        const b64 = await blobOrFileToJpegB64(blob);
        const host = ytId ? `YouTube ${ytId}` : new URL(urlStr).hostname.replace(/^www\./i, '');
        pushRefFrames([{ data: b64, label: ytId ? 'YT Thumb' : 'Ref Img' }]);
        state.refUrls = [...state.refUrls, { label: `${host} · 1 image${usedProxy ? ' (proxy)' : ''}` }].slice(-4);
        setRefStatus(
          ytId
            ? 'Captured YouTube thumbnail pixels for Gemini Vision. For full motion matching, upload a short MP4/WEBM clip.'
            : `Captured reference image pixels${usedProxy ? ' via proxy' : ''} → ready for Gemini Vision.`,
          'ok'
        );
        showToast('Reference image pixels loaded for Gemini Vision!', 'ok');
      } else {
        throw new Error(`Unsupported MIME type (${ct || 'unknown'}). Use an image or MP4/WEBM file.`);
      }

      if (input) input.value = '';
      renderRefMedia();
    } catch (err) {
      const msg = (err && err.message) || 'Could not fetch reference media from URL.';
      setRefStatus(msg, 'bad');
      showToast(msg, 'bad');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Fetch URL';
      }
    }
  }

  async function addRefs(files) {
    if (!files || !files.length) return;
    setRefStatus('Processing uploaded reference media…', 'cy');
    let addedCount = 0;
    for (const f of files) {
      try {
        if (f.type.startsWith('video/') || /\.(mp4|webm|mov|m4v)$/i.test(f.name || '')) {
          setRefStatus(`Extracting 4 evenly spaced keyframes from ${f.name}…`, 'cy');
          const frames = await videoFrames(f, 4);
          pushRefFrames(frames);
          addedCount += frames.length;
        } else if (f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|avif|bmp)$/i.test(f.name || '')) {
          const b64 = await blobOrFileToJpegB64(f);
          pushRefFrames([{ data: b64, label: 'Ref Img' }]);
          addedCount += 1;
        } else {
          showToast('Unsupported file type: ' + f.name + ' (use PNG/JPG/WEBP or MP4/WEBM)', 'bad');
        }
      } catch (err) {
        showToast('Could not read ' + f.name + ': ' + ((err && err.message) || 'decode error'), 'bad');
      }
    }
    renderRefMedia();
    if (addedCount > 0) {
      setRefStatus(`Loaded ${addedCount} visual frame(s) → sent directly to Gemini Vision (inlineData).`, 'ok');
      showToast(`Extracted ${addedCount} reference frame(s) for Vision!`, 'ok');
    } else {
      setRefStatus('No valid image or video frames extracted.', 'bad');
    }
  }

  $('refDrop').onclick = () => $('refFile').click();
  $('refFile').onchange = (e) => {
    addRefs([...e.target.files]);
    e.target.value = '';
  };
  $('refDrop').ondragover = (e) => {
    e.preventDefault();
    $('refDrop').classList.add('drag');
  };
  $('refDrop').ondragleave = () => $('refDrop').classList.remove('drag');
  $('refDrop').ondrop = (e) => {
    e.preventDefault();
    $('refDrop').classList.remove('drag');
    addRefs([...e.dataTransfer.files]);
  };
  if ($('refUrlBtn')) {
    $('refUrlBtn').onclick = () => addRefFromUrl($('refUrlInput')?.value || '');
  }
  if ($('refUrlInput')) {
    $('refUrlInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addRefFromUrl(e.target.value);
      }
    });
  }
  if ($('refClearBtn')) {
    $('refClearBtn').onclick = () => {
      state.refs = [];
      state.refLabels = [];
      state.refUrls = [];
      renderRefMedia();
      setRefStatus('Cleared reference frames.', 'info');
      showToast('Reference frames cleared.', 'info');
    };
  }
  if ($('refGenShortcutBtn')) {
    $('refGenShortcutBtn').onclick = () => {
      setSourceMode('ref');
      generate();
    };
  }
  document.querySelectorAll('#refModeSeg button').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('#refModeSeg button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      state.refMode = b.dataset.refmode === 'remix' ? 'remix' : 'match';
      showToast(state.refMode === 'remix' ? 'Reference mode: Creative Remix' : 'Reference mode: Match Style & Motion', 'info');
    };
  });
  if ($('archMode')) {
    $('archMode').onchange = (e) => {
      state.visualArch = e.target.value === 'card' ? 'card' : 'open';
    };
  }

  // One-click Ctrl+V clipboard screenshot paste for Reference Vision Cloning
  window.addEventListener('paste', async (e) => {
    const items = e.clipboardData && e.clipboardData.items;
    if (!items || !items.length) return;
    const files = [];
    for (const it of items) {
      if (it.kind === 'file' && /^image\//i.test(it.type)) {
        const f = it.getAsFile();
        if (f) files.push(f);
      }
    }
    if (!files.length) return;
    e.preventDefault();
    setSourceMode('ref');
    if (typeof activateRailPane === 'function') activateRailPane('reference', true);
    await addRefs(files);
    showToast('Pasted clipboard screenshot into Reference Vision!', 'ok');
  });

  function setSourceMode(mode) {
    state.src = mode;
    document.querySelectorAll('#srcTabs button').forEach((x) => x.classList.toggle('on', x.dataset.src === mode));
    if ($('topicBox')) $('topicBox').classList.toggle('hidden', mode !== 'topic');
    if (mode === 'ref' && typeof activateRailPane === 'function') {
      activateRailPane('reference', true);
    }
  }

  document.querySelectorAll('#srcTabs button').forEach((b) => {
    b.onclick = () => setSourceMode(b.dataset.src);
  });

  /* ================================================================
     ART-DIRECTOR PROMPTS (STRUCTURED CATALOG + OPTIONAL AI FREEFORM)
  ================================================================ */
  function catalogText() {
    return `FAMILIES (family: variants):
- icon: single | badge | trio   (animated vector icon(s) from the ICONS list)
- icon_grid: grid6 | grid8 | row4 | row3   (set of animated icon tiles)
- infographic: ${VARIANTS.infographic.join(' | ')}   (no text, icons + shapes)
- loader: ${VARIANTS.loader.join(' | ')}   (UI elements; numbers allowed)
- transition: ${VARIANTS.transition.join(' | ')}   (full-frame wipes on key background)
- landscape: ${VARIANTS.landscape.join(' | ')}   (full flat scenery seamless loop, bg must be "scene")
- background: ${VARIANTS.background.join(' | ')}   (motion background loop, bg "scene"; use rarely)
ICONS (exact ids): ${ICON_NAMES.join(', ')}
ICON STYLES: flat, glossy, line, neon (only on black/white), badge.  ICON ANIMATIONS: ${ANIMS.join(', ')}
bg: green | blue | black | white (isolated overlay for keying) | scene (full environment).`;
  }

  /* ================================================================
     CHROMA-SAFE COLOR GUARD (HSL + ECO/NATURE AUTO-BLUE)
  ================================================================ */
  const SAFE_ON_GREEN = ['#1e293b', '#f59e0b', '#4f46e5', '#fb7185', '#f8fafc', '#fbbf24', '#ec4899', '#38bdf8'];
  const SAFE_ON_BLUE = ['#1e293b', '#f59e0b', '#10b981', '#fb7185', '#f8fafc', '#fbbf24', '#e11d48', '#22c55e'];
  const ECO_GREEN_CONCEPT_RE =
    /\b(eco|ecology|ecological|nature|natural|plant|plants|leaf|leaves|tree|trees|forest|grass|garden|recycle|recycling|renewable|sustainability|sustainable|organic|farm|farming|agriculture|agricultural|botanical|sprout|seed|seedling|earth|environment|environmental|salad|vegetable|broccoli|avocado|herb|herbs|frog|turtle|money bill|cash|dollar|clover|bamboo|moss|cactus|foliage|canopy|greenhouse|bio|biodegradable)\b/i;

  function hexToHsl(hex) {
    const clean = String(hex || '').replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { h: 0, s: 0, l: 0.5, r: 128, g: 128, b: 128 };
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      else if (max === g) h = ((b - r) / d + 2) * 60;
      else h = ((r - g) / d + 4) * 60;
    }
    return { h, s, l, r: r * 255, g: g * 255, b: b * 255 };
  }

  function isGreenHueHex(hex) {
    const { h, s, l } = hexToHsl(hex);
    return h >= 68 && h <= 172 && s >= 0.20 && l >= 0.10 && l <= 0.92;
  }

  function isBlueHueHex(hex) {
    const { h, s, l } = hexToHsl(hex);
    return h >= 194 && h <= 252 && s >= 0.28 && l >= 0.10 && l <= 0.90;
  }

  function isStrictChromaClash(hex, bg) {
    if (bg === 'green') return isGreenHueHex(hex);
    if (bg === 'blue') return isBlueHueHex(hex);
    return false;
  }

  function isEcoOrGreenConcept(text, catId) {
    if (['5', '11', '14'].includes(String(catId || ''))) return true;
    return ECO_GREEN_CONCEPT_RE.test(String(text || ''));
  }

  function enforceChromaSafePalette(pal, bg) {
    const list = Array.isArray(pal) ? pal.slice(0, 4) : ['#1e293b', '#f59e0b', '#4f46e5', '#fb7185'];
    while (list.length < 4) list.push(bg === 'blue' ? SAFE_ON_BLUE[list.length] : SAFE_ON_GREEN[list.length]);
    if (bg !== 'green' && bg !== 'blue') return list;
    const pool = bg === 'blue' ? SAFE_ON_BLUE : SAFE_ON_GREEN;
    let pIdx = 1;
    return list.map((hex, i) => {
      if (!/^#[0-9a-f]{6}$/i.test(hex || '') || isStrictChromaClash(hex, bg)) {
        const pick = i === 0 ? '#1e293b' : pool[pIdx++ % pool.length];
        return pick;
      }
      return hex;
    });
  }

  function buildStudioEasing(base) {
    const clampFn = (v, a, b) => Math.max(a, Math.min(b, v));
    const rawOutBack = (x) => {
      const k = clampFn(x, 0, 1);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
    };
    const rawInBack = (x) => {
      const k = clampFn(x, 0, 1);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return c3 * k * k * k - c1 * k * k;
    };
    return {
      clamp: (base && base.clamp) || clampFn,
      // Floor-clamped >= 0.78 so Frame 0 and final frame never collapse to 0 or empty screen
      easeOutBack: (x) => 0.78 + 0.22 * Math.max(0, rawOutBack(x)),
      easeInBack: (x) => 0.78 + 0.22 * Math.max(0, rawInBack(x)),
      easeOutCubic: (x) => {
        const k = clampFn(x, 0, 1);
        return 1 - Math.pow(1 - k, 3);
      },
      easeInOutCubic: (x) => {
        const k = clampFn(x, 0, 1);
        return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      },
    };
  }

  function getCombinedAntiRepeat() {
    const trackerList = window.KlorixTracker ? window.KlorixTracker.getAntiRepeatList(60) : [];
    const merged = [...new Set([...trackerList, ...getUsed().slice(-40)])];
    return merged.slice(0, 80).join('; ');
  }

  function getRefContextText() {
    if (state.src !== 'ref') return '';
    const refNote = ($('refTitleInput')?.value || '').trim();
    const isMatch = state.refMode !== 'remix';
    const parts = [];
    if (state.refs.length > 0) {
      const desc = state.refLabels.slice(0, state.refs.length).join(', ');
      parts.push(
        `GEMINI VISION REFERENCE ANALYSIS (${state.refs.length} attached inlineData frame(s): ${desc}):\n` +
        `MODE: ${isMatch ? 'MATCH REFERENCE STYLE & MOTION (closely preserve open/hollow silhouette, proportions, layer hierarchy, pacing & palette mood)' : 'CREATIVE REMIX (keep core concept & motion energy, invent a fresh original geometric design)'}.\n` +
        `Inspect the ACTUAL attached visual keyframes directly (never assume or guess external URLs). Reverse-engineer:\n` +
        `1. EXACT Adobe Stock Category ID (1–21) matching the visual subject — return integer "categoryId" in JSON!\n` +
        `2. Layout hierarchy (OPEN HOLLOW cutout vs GROUNDED CARD), focal proportions, negative space, and line weights;\n` +
        `3. MOTION choreography across keyframes (connected paths, rotations, reveals, secondary signals);\n` +
        `4. COLOR palette mood (strictly converted to chroma-safe colors — zero green/emerald/lime on green screen, zero blue on blue screen);\n` +
        `5. CORE visual metaphor — rebuild it as a 100% ORIGINAL, copyright-safe, multi-layer Canvas 2D vector animation.`
      );
    }
    if (refNote) {
      parts.push(`USER LAYOUT / MOTION NOTE: "${refNote}"`);
    }
    if (!parts.length) return '';
    return parts.join('\n') + '\nORIGINALITY RULE: Keep all geometry, silhouettes, and choreography 100% original (zero brand logos, zero trademark circles, zero text, zero watermarks, zero human faces).';
  }

  function specPrompt(cat, famPref) {
    const used = getCombinedAntiRepeat();
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const freshSeed = Math.random().toString(36).slice(2, 7).toUpperCase();
    const autoRefCat = state.src === 'ref' && $('catMode').value === 'AUTO';
    const ecoBlue = !autoRefCat && isEcoOrGreenConcept(topic, cat[0]);
    return `You are an elite Adobe Stock motion-graphics art director (Session #${freshSeed}). Design ONE cohesive, story-driven, high-demand 2D vector video ${autoRefCat ? 'matching the attached reference frames and auto-assigning the best Adobe Stock categoryId (1–21)' : `for Adobe Stock category #${cat[0]} "${cat[1]}"`}.
The video is drawn by a deterministic animation engine, so choose ONLY from this catalog:
${catalogText()}
${famPref && famPref !== 'AUTO' && famPref !== 'AI_BEST' ? `REQUIRED family: ${famPref}.` : 'Prefer cohesive storytelling families (infographic flowchart/timeline/rings/donut, loader ring_percent/bar_stripes, or connected icon_grid) — AVOID disconnected bouncing icons.'}
${topic ? `USER TOPIC: "${topic}" — build a fresh, crisp commercial match.` : ''}
${refCtx}
RULES:
- Practical, high-utility commercial concept video editors purchase on Adobe Stock. NEVER use human faces or cartoon characters.
- Do NOT repeat or closely paraphrase any already-used or blacklisted concepts: [${used}]
- palette: 4 harmonious hex colors with strong contrast. ${ecoBlue ? 'ECO/NATURE CONCEPT -> bg MUST be "blue" (#0047FF) and avoid blue hues.' : 'If bg is "green" (#00FF00), STRICTLY ban green, emerald, and lime (use gold, indigo, coral, white). If eco/nature needs green, set bg to "blue".'}
- icons: 3-6 exact ids that fit the concept (first one is the hero).
- titleBase: clean descriptive English (40-58 chars), NO trailing numbers, NO "4K"/"HD"/"AI"/"render".
- keywords: 45 English lowercase keywords ordered by commercial search importance. No brands.
Return JSON only:
{"categoryId":${Number(cat[0]) || 19},"topicName":"...","family":"infographic","variant":"flowchart","icons":["rocket","gear","chip"],"style":"flat","anim":"pulse","bg":"${ecoBlue ? 'blue' : 'green'}","palette":["#1e293b","#f59e0b","#4f46e5","#fb7185"],"titleBase":"...","keywords":["..."]}`;
  }

  function effectiveBg(result, catId, conceptText = '') {
    const combined = `${conceptText} ${(result && result.topicName) || ''} ${(result && result.subject) || ''} ${(result && result.titleBase) || ''} ${state.src === 'topic' ? $('manualTopic').value : ''}`;
    if (isEcoOrGreenConcept(combined, catId)) return 'blue';
    const rec = result && result.recommendedBg;
    if (rec && ['green', 'blue', 'black', 'white'].includes(rec)) return rec;
    return 'green';
  }

  function buildCommonRules(cat) {
    const used = getCombinedAntiRepeat();
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const freshSeed = Math.random().toString(36).slice(2, 7).toUpperCase();
    const autoRefCat = state.src === 'ref' && $('catMode').value === 'AUTO';
    const forceBlue = !autoRefCat && isEcoOrGreenConcept(topic, cat[0]);
    const isCard = state.visualArch === 'card';
    return `${autoRefCat ? `CATEGORY AUTO-DETECT: Inspect the reference frames and return the BEST official Adobe Stock "categoryId" (integer 1–21) from: ${CATS.map(([i, n]) => `${i}=${n}`).join(', ')}` : `OFFICIAL ADOBE STOCK CATEGORY #${cat[0]}: "${cat[1]}"`} (Session #${freshSeed})
${refCtx ? `${refCtx}\n` : ''}PERMANENT ANTI-REPEAT BLACKLIST (NEVER CREATE ANY OF THESE): [${used || 'none'}]
USER TOPIC OVERRIDE (if empty, invent a fresh best-selling cohesive storytelling concept): "${topic}"
DURATION: ${state.duration} seconds (normalized t in 0..1).

VISUAL ARCHITECTURE (${isCard ? 'GROUNDED UI CARD / DEVICE STAGE' : 'OPEN HOLLOW BOLD-OUTLINE FLAT 2D VECTOR — DEFAULT'}):
${isCard
  ? `- Build a crisp grounded dark/chroma-safe UI card, terminal, dashboard panel, or isometric device stage with THICK SOLID DARK OUTER BORDER (strokeStyle = '#0f172a', lineWidth >= 7 * u, lineJoin = 'round').
- Clip multi-stop gradients, subtle grid lines, and diagonal specular shine strictly inside the sealed container path.`
  : `- DEFAULT TO OPEN HOLLOW BOLD-OUTLINE FLAT 2D VECTOR: Do NOT place a big opaque dark backing circle, rectangle, or card behind HUD rings, magnifying glasses, icons, props, badges, or emblems!
- Keep the center/interiors open so the chroma key background (#00FF00 Green or #0047FF Blue) shows cleanly inside rings and between elements.
- Use bold, razor-sharp dark outlines (strokeStyle = '#0f172a', lineWidth = 6*u to 10*u, lineCap = 'round', lineJoin = 'round'), crisp flat vector fills with subtle highlight arcs, and zero mud/halo.`}

MULTI-LAYER EDITABLE CANVAS 2D CONTRACT (4–6 SEPARATE NAMED LAYERS):
Return a "layers" array with 4 to 6 separate logical layers ordered back-to-front so the user can toggle, drag, scale, rotate, recolor, and reorder each part individually:
  layers: [{ "name": "Layer Name", "color": "#hex", "drawCode": "const u = Math.min(W, H) / 1080; ..." }, ...]
- Each layer's drawCode is the body of a pure JS function with parameters (ctx, W, H, t, duration, palette, Easing, layerColor).
- Origin (0, 0) is ALREADY translated to the stage CENTER! Unit scale: const u = Math.min(W, H) / 1080;
- Use layerColor as the primary accent/fill inside that layer so live recoloring works cleanly.
- t is normalized looping time in [0, 1). Use integer cycles (Math.sin(t * Math.PI * 2 * k) or (t * k) % 1) so Frame t=0 and Frame t=0.999 loop seamlessly.
- Easing provides: clamp(v, min, max), easeOutBack(x) [>=0.78], easeInBack(x) [>=0.78], easeOutCubic(x), easeInOutCubic(x).
- Frame t=0 and final frame t=0.999 MUST be clearly visible (scale >= 0.78).
- NEVER use Math.random, Date.now, performance.now, fillText, strokeText, nonzero shadowBlur, images, or external URLs. Balance every ctx.save() with ctx.restore().
- Clamp all radii/lineWidths >= 0.01. Use single quotes for JS strings inside drawCode so JSON parses cleanly.
- Ensure real cause-and-effect motion (connected conduits, rotating gears, scanning rings, progress arcs, status pills — NOT disconnected bouncing icons!).

ADOBE STOCK COMPLIANCE RULES:
1. NO BRAND LOGOS: never draw overlapping trademark circles, Apple, YouTube, Visa, or copyrighted symbols.
2. NO TEXT OR LETTERS: ZERO fillText/strokeText, letters, or numbers. Use geometric rounded pill bars if UI labels are needed.
3. NO REALISTIC HUMAN FACES: geometric objects, mechanisms, UI, or commercial visual metaphors only.
4. ZERO ctx.shadowBlur: NEVER assign nonzero ctx.shadowBlur (prevents chroma spill).
5. CHROMA-SAFE COLORS:
   ${forceBlue
     ? '- This concept requires green/eco/nature visuals -> set recommendedBg to "blue" (#0047FF) and STRICTLY BAN blue/cobalt/azure/royal-blue hues!'
     : '- If recommendedBg is "green" (#00FF00), STRICTLY BAN ALL green, emerald, lime, mint, sage, chartreuse hues (#00ff00, #10b981, #22c55e, #84cc16, #4ade80, #34d399)! Use GOLD (#f59e0b / #fbbf24), INDIGO (#4f46e5 / #6366f1), CORAL (#fb7185 / #f43f5e), ROYAL BLUE (#2563eb / #38bdf8), SLATE (#1e293b / #0f172a), WHITE (#f8fafc).\n   - If your concept needs green (eco, plants, nature, cash), set recommendedBg to "blue" (#0047FF) and ban blue hues instead.'}
6. METADATA HYGIENE:
   - titleBase: clean descriptive English (40-58 chars), NO trailing numbers, NO AI/render/4K/HD/fps buzzwords.
   - keywords: 35-45 strictly relevant lowercase English keywords (zero filler, zero brands, zero AI buzzwords).`;
  }

  const ADVANCED_CRAFT = `STUDIO CRAFT STANDARD (Adobe Stock Broadcast Motion Quality):
- 4–6 clean, independently movable layers (e.g. Base Frame/Ring, Connected Conduit/Mechanism, Hero Focal Unit, Secondary Signal/Laser, Status Accents, Orbiting Sparkles).
- Total crisp geometry spanning roughly 540u–960u wide and 420u–680u tall (stay strictly inside ±440u vertically and ±800u horizontally).
- Thick solid dark borders (strokeStyle = '#0f172a', lineWidth = 6*u to 10*u, lineCap = 'round', lineJoin = 'round') on major silhouettes so edges key cleanly.
- Ensure real cause-and-effect motion across layers (e.g. traveling packet pulses along paths, interlocking gears, sweeping scanner arc, pulsing rings, rotating reticles).
- 6–8 orbiting crisp 4-point sparkles or solid-stroked data nodes in the top Accent Layer with zero shadowBlur.
- SEAMLESS LOOP: integer cycles over t in [0, 1) and hero scale >= 0.78 on Frame 0 and final frame.`;

  function buildSimplePrompt(cat) {
    const rules = buildCommonRules(cat);
    const defaultBg = isEcoOrGreenConcept($('manualTopic').value.trim(), cat[0]) ? 'blue' : 'green';
    return `You are an Elite Adobe Stock Motion Graphics Engineer. Build ONE 100% ORIGINAL, studio-grade, MULTI-LAYER 2D vector looping overlay.
${rules}

SIMPLE MODE EXECUTION (fast & complete): Return 4 to 6 clean editable layers (each drawCode 20–55 lines). Smooth seamless loop, zero fillText/strokeText, zero shadowBlur, thick #0f172a strokes.
Return ONLY a valid raw JSON object:
{"categoryId":${Number(cat[0]) || 19},"topicName":"Short distinct concept name","subject":"2-3 word noun","layout":"open|card|isometric|workflow","motion":"conduit|gear|scan|progress","recommendedBg":"${defaultBg}","primaryColor":"#1e293b","secondaryColor":"#f59e0b","accentColor":"#4f46e5","titleBase":"Clean Descriptive English Commercial Title","keywords":["relevant","lowercase","keywords"],"layers":[{"name":"Base Ring","color":"#1e293b","drawCode":"const u = Math.min(W, H) / 1080; ..."}]}`;
  }

  function buildPlanPrompt(cat) {
    const rules = buildCommonRules(cat);
    const defaultBg = isEcoOrGreenConcept($('manualTopic').value.trim(), cat[0]) ? 'blue' : 'green';
    return `You are an elite Adobe Stock motion-graphics art director. Create a DETAILED 4–6 LAYER DESIGN PLAN (no code yet) for ONE 100% unique commercial 2D vector looping overlay.
${rules}

Return ONLY a valid raw JSON object:
{"categoryId":${Number(cat[0]) || 19},"topicName":"Short distinct concept name","subject":"2-3 word noun","layout":"open|card|isometric|workflow","motion":"conduit|gear|scan|progress","recommendedBg":"${defaultBg}","primaryColor":"#1e293b","secondaryColor":"#f59e0b","accentColor":"#4f46e5","titleBase":"Clean Descriptive English Commercial Title","keywords":["relevant","lowercase","keywords"],"layerPlan":["Layer 1: ...","Layer 2: ...","Layer 3: ...","Layer 4: ...","Layer 5: ..."],"motionPlan":["5-7 strings: cause-and-effect motion, t-range, easing, integer seamless loop"],"composition":"size in u, hollow vs card, border width 6u-10u"}`;
  }

  function buildCodePrompt(cat, planJson) {
    return `You are an Elite Adobe Stock Motion Graphics Engineer. Implement this DESIGN PLAN faithfully as 4–6 separate editable Canvas 2D layers.

DESIGN PLAN:
${planJson}

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

Return ONLY a valid raw JSON object: {"layers":[{"name":"Layer Name","color":"#f59e0b","drawCode":"const u = Math.min(W, H) / 1080; ..."}]}`;
  }

  function buildRepairPrompt(cat, planJson, badCode, errMsg) {
    return `Your multi-layer canvas animation FAILED automatic quality/compliance testing. Fix EVERY issue completely and return the corrected layers array.

TEST FAILURE: ${errMsg}

DESIGN PLAN:
${planJson}

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

BROKEN CODE:
${badCode}

Return ONLY a valid raw JSON object: {"layers":[{"name":"Layer Name","color":"#f59e0b","drawCode":"const u = Math.min(W, H) / 1080; ..."}]}`;
  }

  function buildRefinePrompt(cat, planJson, goodPayload) {
    return `This multi-layer canvas animation PASSED all tests. Upgrade its broadcast visual craft (sharper #0f172a strokes, smoother timing, cleaner orbiting sparkles) WITHOUT breaking loop seamlessness, Frame 0 scale >= 0.78, chroma-safe colors, or compliance rules.

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

DESIGN PLAN:
${planJson}

WORKING LAYERS:
${goodPayload}

Return ONLY a valid raw JSON object: {"layers":[{"name":"Layer Name","color":"#f59e0b","drawCode":"const u = Math.min(W, H) / 1080; ..."}]}`;
  }

  function codePrompt(cat) {
    return buildSimplePrompt(cat);
  }

  function analyzeFrameCenter(x, w, h) {
    const img = x.getImageData(0, 0, w, h).data;
    const sample = (px, py) => {
      const idx = (py * w + px) * 4;
      return [img[idx], img[idx + 1], img[idx + 2]];
    };
    const c0 = sample(4, 4);
    const c1 = sample(w - 5, 4);
    const c2 = sample(4, h - 5);
    const c3 = sample(w - 5, h - 5);
    const median = (arr) => arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
    const bgR = median([c0[0], c1[0], c2[0], c3[0]]);
    const bgG = median([c0[1], c1[1], c2[1], c3[1]]);
    const bgB = median([c0[2], c1[2], c2[2], c3[2]]);

    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = w, maxX = 0, minY = h, maxY = 0;
    let edgeHits = 0;

    for (let py = 0; py < h; py += 2) {
      for (let px = 0; px < w; px += 2) {
        const idx = (py * w + px) * 4;
        const dr = img[idx] - bgR;
        const dg = img[idx + 1] - bgG;
        const db = img[idx + 2] - bgB;
        if (dr * dr + dg * dg + db * db > 900) {
          count++;
          sumX += px;
          sumY += py;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
          if (px <= 6 || px >= w - 7 || py <= 6 || py >= h - 7) edgeHits++;
        }
      }
    }
    if (count === 0) return { count: 0, cx: w / 2, cy: h / 2, dist: 1, edgeRatio: 1, span: 0, bw: 0, bh: 0 };
    const cx = sumX / count;
    const cy = sumY / count;
    const dx = (cx - w / 2) / (w / 2);
    const dy = (cy - h / 2) / (h / 2);
    const dist = Math.hypot(dx, dy);
    const edgeRatio = edgeHits / count;
    const bw = (maxX - minX + 1) / w;
    const bh = (maxY - minY + 1) / h;
    const span = (bw + bh) / 2;
    return { count, cx, cy, dist, edgeRatio, span, bw, bh };
  }

  function frameDiffScore(dataA, dataB) {
    let diffSum = 0;
    let samples = 0;
    for (let i = 0; i < dataA.length; i += 16) {
      diffSum += Math.abs(dataA[i] - dataB[i]) + Math.abs(dataA[i + 1] - dataB[i + 1]) + Math.abs(dataA[i + 2] - dataB[i + 2]);
      samples += 3;
    }
    return samples ? diffSum / samples : 0;
  }

  function validateDrawCode(code, recBg, palObj, durationSec, level = 'simple') {
    const adv = level === 'advanced';
    if (!code || typeof code !== 'string') throw new Error('No drawCode returned');
    if (/\b(fillText|strokeText)\b/.test(code)) throw new Error('Text not allowed (fillText/strokeText banned)');
    // Block any nonzero or dynamic shadowBlur assignment while permitting shadowBlur = 0
    if (/shadowBlur\s*=(?!\s*0(?:\.0+)?\s*[;,\)\n}])/.test(code)) {
      throw new Error('ctx.shadowBlur must be 0 or omitted (zero chroma bleed)');
    }
    if (/Math\.random|Date\.now|performance\.now|new Date/.test(code)) {
      throw new Error('Non-deterministic code (Math.random/Date) causes flicker');
    }
    if (!/lineWidth/.test(code)) {
      throw new Error('Missing crisp dark outer border (use lineWidth >= 7 * u)');
    }
    if (code.split('\n').length > 780) throw new Error('drawCode too long (>780 lines)');

    const safeEasing = buildStudioEasing(Easing);
    const fn = new Function('ctx', 'W', 'H', 't', 'duration', 'palette', 'Easing', code);
    const dur = Number(durationSec) || state.duration || 10;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 270;
    const x = c.getContext('2d', { willReadFrequently: true });
    const testTimes = adv ? [0, 0.16, 0.33, 0.5, 0.67, 0.84, 0.999] : [0, 0.25, 0.5, 0.75, 0.999];
    const testBg = (typeof BG_HEX === 'object' && recBg && BG_HEX[recBg]) ? BG_HEX[recBg] : '#00FF00';
    const safePalArr = enforceChromaSafePalette(
      [palObj?.primary, palObj?.secondary, palObj?.accent, '#f8fafc'],
      recBg
    );
    const testPal = { primary: safePalArr[0], secondary: safePalArr[1], accent: safePalArr[2] };

    const evalMode = (mode) => {
      let minCount = Infinity;
      let count0 = 0;
      let countEnd = 0;
      let maxDist = 0;
      let avgDist = 0;
      let avgEdge = 0;
      let avgCount = 0;
      let maxMotion = 0;
      let maxBw = 0;
      let maxBh = 0;
      let img0 = null;
      let imgPrev = null;
      let imgEnd = null;
      let totalMs = 0;
      for (const t of testTimes) {
        const tStart = performance.now();
        x.save();
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = testBg;
        x.fillRect(0, 0, 480, 270);
        if (mode === 'center') x.translate(240, 135);
        fn(x, 480, 270, t, dur, testPal, safeEasing);
        x.restore();
        totalMs += performance.now() - tStart;
        const m = analyzeFrameCenter(x, 480, 270);
        const data = x.getImageData(0, 0, 480, 270).data;
        if (t === 0) { img0 = data; count0 = m.count; }
        if (t === 0.999) { imgEnd = data; countEnd = m.count; }
        if (imgPrev && t !== 0.999) {
          maxMotion = Math.max(maxMotion, frameDiffScore(imgPrev, data));
        }
        imgPrev = data;
        minCount = Math.min(minCount, m.count);
        maxDist = Math.max(maxDist, m.dist);
        maxBw = Math.max(maxBw, m.bw || 0);
        maxBh = Math.max(maxBh, m.bh || 0);
        avgDist += m.dist;
        avgEdge += m.edgeRatio;
        avgCount += m.count;
      }
      avgDist /= testTimes.length;
      avgEdge /= testTimes.length;
      avgCount /= testTimes.length;
      const loopDiff = img0 && imgEnd ? frameDiffScore(img0, imgEnd) : 0;
      const avgMs = totalMs / testTimes.length;
      const score = minCount < 140 ? -1000 : avgCount * Math.max(0.08, 1 - avgDist * 1.15) * (1 - avgEdge * 0.45);
      return { mode, minCount, count0, countEnd, maxDist, avgDist, avgEdge, avgCount, maxMotion, maxBw, maxBh, loopDiff, avgMs, score };
    };

    const resCenter = evalMode('center');
    const resTop = evalMode('topleft');
    const best = resTop.score > resCenter.score * 1.15 ? resTop : resCenter;

    if (best.minCount < (adv ? 900 : 450)) {
      throw new Error('Empty or sparse frame — build a grounded 6-layer container/stage visible at t=0 (scale >= 0.78)');
    }
    if (best.count0 < best.avgCount * 0.65 || best.countEnd < best.avgCount * 0.65) {
      throw new Error('Frame 0 or final frame collapsed — clamp start/end scale >= 0.78 so hero is always visible');
    }
    if (best.avgDist > 0.36) {
      throw new Error('Off-center composition (stuck near corner)');
    }
    if (best.avgMs > 280) {
      throw new Error('Drawing code is too slow (>280ms/frame)');
    }
    if (best.maxMotion < 0.25) {
      throw new Error('Animation looks almost static — add connected conduit, gear, or scanning motion');
    }
    if (best.loopDiff > (adv ? 18 : 26)) {
      throw new Error(`Loop jump detected (seam diff ${best.loopDiff.toFixed(1)}). Use integer cycles of Math.PI*2*k*t`);
    }
    if (adv && (best.maxBw > 0.95 || best.maxBh > 0.95)) {
      throw new Error(`Artwork too large/cropped (${Math.round(best.maxBw * 100)}%x${Math.round(best.maxBh * 100)}%). Keep within ±440u vertically`);
    }

    // Strict Chroma-Safe pixel spill check (bans green/emerald/lime on Green Screen, blue on Blue Screen)
    if (recBg === 'green' || recBg === 'blue') {
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = '#000000';
      x.fillRect(0, 0, 480, 270);
      if (best.mode === 'center') x.translate(240, 135);
      fn(x, 480, 270, 0.5, dur, testPal, safeEasing);
      x.restore();
      const d2 = x.getImageData(0, 0, 480, 270).data;
      let nb = 0;
      let spill = 0;
      const hist = new Map();
      for (let i = 0; i < d2.length; i += 4) {
        const r = d2[i], g = d2[i + 1], b = d2[i + 2];
        if (r | g | b) {
          nb++;
          if (recBg === 'green') {
            // Catches pure green, emerald, mint, and lime sub-elements
            if (g > 95 && g > r + 18 && g > b + 12) spill++;
          } else {
            if (b > 120 && b > r + 24 && b > g + 16) spill++;
          }
          if (adv) {
            const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
            hist.set(k, (hist.get(k) || 0) + 1);
          }
        }
      }
      if (nb > 0 && spill / nb > (adv ? 0.02 : 0.035)) {
        throw new Error(
          recBg === 'green'
            ? `Chroma clash: ${(spill / nb * 100).toFixed(1)}% green/emerald/lime pixels inside artwork. Replace with gold, indigo, coral, or white!`
            : `Chroma clash: ${(spill / nb * 100).toFixed(1)}% blue pixels inside artwork. Replace with gold, emerald, coral, or white!`
        );
      }
      if (adv && nb > 0) {
        let sig = 0;
        hist.forEach((v) => { if (v / nb > 0.006) sig++; });
        if (sig < 3) throw new Error('Too few distinct colors — add multi-stop internal gradients and accent details');
      }
    }

    return { fn, mode: best.mode, loopDiff: best.loopDiff };
  }

  async function runSelfReview(fn, mode, recBg, palObj, dur, onStatus) {
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 270;
    const x = c.getContext('2d');
    const testBg = (typeof BG_HEX === 'object' && recBg && BG_HEX[recBg]) ? BG_HEX[recBg] : '#000000';
    const times = [0, 0.16, 0.33, 0.5, 0.66, 0.83];
    const imgs = [];
    for (const t of times) {
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = testBg;
      x.fillRect(0, 0, 480, 270);
      if (mode === 'center') x.translate(240, 135);
      fn(x, 480, 270, t, dur, palObj, buildStudioEasing(Easing));
      x.restore();
      imgs.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.72).split(',')[1] } });
    }
    const prompt = `Review these 6 animation frames (t=0, 0.16, 0.33, 0.50, 0.66, 0.83) for Adobe Stock commercial quality.
Score each metric strictly 1–10 (10=excellent).
Return JSON only: {"composition":8,"readability":8,"motion":8,"defects":8,"note":"short 1-sentence feedback"}`;
    const r = await callGemini([{ text: prompt }, ...imgs], onStatus, 'fast');
    const comp = Math.max(1, Math.min(10, Number(r.composition) || 7));
    const read = Math.max(1, Math.min(10, Number(r.readability) || 7));
    const mot = Math.max(1, Math.min(10, Number(r.motion) || 7));
    const def = Math.max(1, Math.min(10, Number(r.defects) || 7));
    const passed = comp >= 7 && read >= 7 && mot >= 7 && def >= 7;
    return { comp, read, mot, def, passed, note: String(r.note || '').slice(0, 140) };
  }

  function showReviewBox(rev) {
    const box = $('reviewBox');
    if (!box) return;
    if (!rev) {
      box.classList.add('hidden');
      return;
    }
    const cls = (n) => (n >= 7 ? 'ok' : 'bad');
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="fld-row" style="margin-bottom:2px;">
        <span style="font-weight:700;" class="${rev.passed ? 'ok' : 'am'}">${rev.passed ? '✓ AI Review Passed' : '⚠ AI Review Low'}</span>
        <span class="mono muted-txt">min ${Math.min(rev.comp, rev.read, rev.mot, rev.def)}/10</span>
      </div>
      <div class="review-scores mono">
        <div class="review-pill">Comp <strong class="${cls(rev.comp)}">${rev.comp}</strong></div>
        <div class="review-pill">Read <strong class="${cls(rev.read)}">${rev.read}</strong></div>
        <div class="review-pill">Move <strong class="${cls(rev.mot)}">${rev.mot}</strong></div>
        <div class="review-pill">Clean <strong class="${cls(rev.def)}">${rev.def}</strong></div>
      </div>
      ${rev.note ? `<div style="margin-top:4px; color:#94a3b8;">${rev.note.replace(/</g, '&lt;')}</div>` : ''}
    `;
  }

  /* ================================================================
     CATEGORY ROTATION & GENERATION FLOW
  ================================================================ */
  function fillCats() {
    $('catMode').innerHTML =
      '<option value="AUTO">Auto-rotate all 21 categories</option>' +
      CATS.map(([i, n]) => `<option value="${i}">${i} — ${n}</option>`).join('');
    $('catSel').innerHTML = CATS.map(([i, n]) => `<option value="${i}|${n}">${i} — ${n}</option>`).join('');
  }

  function nextCatLabel() {
    const m = $('catMode').value;
    if (m === 'AUTO') {
      const c = CATS[rotIdx % 21];
      $('nextCat').textContent = `Next: #${c[0]} ${c[1]}`;
    } else {
      $('nextCat').textContent = 'Locked';
    }
  }

  function pickCat() {
    const m = $('catMode').value;
    if (m === 'AUTO') {
      const c = CATS[rotIdx % 21];
      rotIdx = (rotIdx + 1) % 21;
      lsSet('as_cat_rot_idx_v2', String(rotIdx));
      nextCatLabel();
      return c;
    }
    return CATS.find((c) => c[0] === m) || CATS[18];
  }

  let progTicker = null;
  let timerInterval = null;
  let progHideTimer = null;
  let currentProg = 0;
  let activeGenIsRef = false;

  function setProgress(p, txtStr) {
    if (progHideTimer) { clearTimeout(progHideTimer); progHideTimer = null; }
    currentProg = Math.max(0, Math.min(1, p));
    const pctNum = Math.round(currentProg * 100);
    const pctText = pctNum + '%';
    const isRef = activeGenIsRef || state.src === 'ref';

    if ($('aiBox')) $('aiBox').classList.remove('hidden');
    if ($('aiBar')) $('aiBar').style.width = pctText;
    if ($('aiPct')) $('aiPct').textContent = pctText;
    if (txtStr && $('aiStep')) $('aiStep').textContent = txtStr;

    // Live Center Stage Overlay (always visible regardless of open drawer pane)
    if ($('stageGenOverlay')) $('stageGenOverlay').classList.remove('hidden');
    if ($('stageGenBar')) $('stageGenBar').style.width = pctText;
    if ($('stageGenPct')) $('stageGenPct').textContent = pctText;
    if ($('stageGenKicker')) $('stageGenKicker').textContent = isRef ? 'Reference Vision' : 'AI Studio Working';
    if ($('stageGenTitle')) {
      $('stageGenTitle').textContent = pctNum >= 100
        ? 'Scene Ready!'
        : (isRef ? 'Generating From Reference...' : (state.genMode === 'advanced' ? 'Building 4-Pass Scene...' : 'Generating Motion Scene...'));
    }
    if (txtStr && $('stageGenStep')) $('stageGenStep').textContent = txtStr;

    // Inline Ref Pane Progress Card
    if (isRef && $('refProgBox')) {
      $('refProgBox').classList.remove('hidden');
      if ($('refProgBar')) $('refProgBar').style.width = pctText;
      if ($('refProgPct')) $('refProgPct').textContent = pctText;
      if (txtStr && $('refProgStep')) $('refProgStep').textContent = txtStr;
      if ($('refProgMode')) $('refProgMode').textContent = state.refMode === 'remix' ? 'Creative Remix' : 'Match Style & Motion';
    }
    if (isRef && $('refGenShortcutBtn') && $('refGenShortcutBtn').disabled) {
      $('refGenShortcutBtn').textContent = pctNum >= 100 ? 'Complete (100%)' : `Generating ${pctText}...`;
    }
  }

  function hideAllProgress(delayMs = 0) {
    if (progHideTimer) { clearTimeout(progHideTimer); progHideTimer = null; }
    const doHide = () => {
      if ($('aiBox')) $('aiBox').classList.add('hidden');
      if ($('stageGenOverlay')) $('stageGenOverlay').classList.add('hidden');
      if ($('refProgBox')) $('refProgBox').classList.add('hidden');
      if ($('refGenShortcutBtn')) {
        $('refGenShortcutBtn').disabled = false;
        $('refGenShortcutBtn').textContent = 'Generate From Reference';
      }
      activeGenIsRef = false;
    };
    if (delayMs > 0) progHideTimer = setTimeout(doHide, delayMs);
    else doHide();
  }

  function startProgressTicker(targetCap = 0.88) {
    stopProgressTicker();
    const t0 = Date.now();
    ['aiTimerText', 'stageGenTimer', 'refProgTimer'].forEach((id) => {
      if ($(id)) $(id).textContent = '0s';
    });
    timerInterval = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      const tLabel = s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`;
      ['aiTimerText', 'stageGenTimer', 'refProgTimer'].forEach((id) => {
        if ($(id)) $(id).textContent = tLabel;
      });
      if (currentProg < targetCap) {
        const speed = state.genMode === 'advanced' ? 42 : 22;
        const autoP = Math.min(targetCap, Math.max(currentProg + 0.004, targetCap * (1 - Math.exp(-s / speed))));
        let autoMsg = null;
        if (activeGenIsRef && currentProg < 0.25 && autoP >= 0.25) autoMsg = 'Analyzing reference frames & palette...';
        else if (activeGenIsRef && currentProg < 0.52 && autoP >= 0.52) autoMsg = 'Designing editable motion layers...';
        else if (currentProg < 0.72 && autoP >= 0.72) autoMsg = 'Compiling & validating scene layers...';
        setProgress(autoP, autoMsg);
      }
    }, 300);
  }

  function stopProgressTicker() {
    if (progTicker) { clearInterval(progTicker); progTicker = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function setGenMode(m) {
    state.genMode = m === 'advanced' ? 'advanced' : 'simple';
    lsSet('as_gen_mode_v1', state.genMode);
    const adv = state.genMode === 'advanced';
    if ($('genModeSimple')) $('genModeSimple').classList.toggle('on', !adv);
    if ($('genModeAdvanced')) $('genModeAdvanced').classList.toggle('on', adv);
    if ($('genModeTimeHint')) {
      $('genModeTimeHint').textContent = adv ? '~1–3 min' : '~15–40s';
      $('genModeTimeHint').className = 'mono ' + (adv ? 'am' : 'ok');
    }
    if ($('genModeDesc')) {
      $('genModeDesc').textContent = adv
        ? '6-layer plan → detailed code → strict auto-test & repair → polish.'
        : 'Single fast pass · 6-layer grounded storytelling scene & smooth loop.';
    }
    if ($('genBtn') && !state.batchRunning) {
      $('genBtn').textContent = adv ? 'Generate Video (Advanced)' : 'Generate Video (Simple)';
    }
  }
  if ($('genModeSimple')) $('genModeSimple').onclick = () => setGenMode('simple');
  if ($('genModeAdvanced')) $('genModeAdvanced').onclick = () => setGenMode('advanced');

  function setEngineBadge(mode, text) {
    const el = $('engineBadge');
    if (!el) return;
    el.textContent = text;
    el.className = 'badge-sm mono ' + (mode === 'ai' ? 'ai-live' : 'demo-note');
  }

  function highlightKeyRequired(msg) {
    const card = $('apiKeyCard');
    const alertBox = $('aiKeyAlert');
    if (card) card.classList.add('key-needed');
    if (alertBox) {
      alertBox.classList.remove('hidden');
      if (msg) alertBox.textContent = msg;
    }
    const input = $('apiKeysInput');
    if (input) input.focus();
  }

  function clearKeyRequired() {
    const card = $('apiKeyCard');
    const alertBox = $('aiKeyAlert');
    if (card) card.classList.remove('key-needed');
    if (alertBox) alertBox.classList.add('hidden');
  }

  function makeLayerId() {
    return 'ly_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function compileLayerObjects(rawLayers, fallbackCode, fallbackTitle, safeArr) {
    const out = [];
    if (Array.isArray(rawLayers) && rawLayers.length > 0) {
      rawLayers.forEach((lr, idx) => {
        if (!lr || typeof lr.drawCode !== 'string' || !lr.drawCode.trim()) return;
        const code = lr.drawCode;
        if (/\b(fillText|strokeText)\b/.test(code)) throw new Error(`Layer "${lr.name || idx + 1}" contains banned fillText/strokeText`);
        if (/shadowBlur\s*=(?!\s*0(?:\.0+)?\s*[;,\)\n}])/.test(code)) throw new Error(`Layer "${lr.name || idx + 1}" uses nonzero shadowBlur`);
        if (/Math\.random|Date\.now|performance\.now|new Date/.test(code)) throw new Error(`Layer "${lr.name || idx + 1}" uses non-deterministic code`);
        const fn = new Function('ctx', 'W', 'H', 't', 'duration', 'palette', 'Easing', 'layerColor', code);
        const col = /^#[0-9a-f]{6}$/i.test(lr.color || '') ? lr.color : (safeArr[idx % safeArr.length] || '#f59e0b');
        out.push({
          id: makeLayerId(),
          name: String(lr.name || `Layer ${idx + 1}`).slice(0, 36),
          color: col,
          visible: true,
          x: 0,
          y: 0,
          scale: 1,
          rot: 0,
          code,
          fn,
        });
      });
    } else if (typeof fallbackCode === 'string' && fallbackCode.trim()) {
      const fn = new Function('ctx', 'W', 'H', 't', 'duration', 'palette', 'Easing', 'layerColor', fallbackCode);
      out.push({
        id: makeLayerId(),
        name: String(fallbackTitle || 'Main Scene').slice(0, 36),
        color: safeArr[1] || '#f59e0b',
        visible: true,
        x: 0,
        y: 0,
        scale: 1,
        rot: 0,
        code: fallbackCode,
        fn,
      });
    }
    if (!out.length) throw new Error('No valid layer drawCode returned');
    return out;
  }

  function makeCompositeFnFromLayers(layers) {
    return (c, W, H, t, dur, pal, ease) => {
      const uScale = Math.min(W, H) / 1080;
      for (const lr of layers) {
        if (!lr.visible || typeof lr.fn !== 'function') continue;
        c.save();
        c.translate((lr.x || 0) * uScale, (lr.y || 0) * uScale);
        if (lr.rot) c.rotate((lr.rot * Math.PI) / 180);
        if (lr.scale && lr.scale !== 1) c.scale(lr.scale, lr.scale);
        try {
          lr.fn(c, W, H, t, dur, pal, ease, lr.color || pal.secondary || '#f59e0b');
        } catch (err) {
          console.error('Layer draw error:', lr.name, err);
        }
        c.restore();
      }
    };
  }

  function validateLayersOrCode(resObj, recBg, palObj, durationSec, level = 'simple') {
    const safeArr = [palObj.primary, palObj.secondary, palObj.accent, '#f8fafc'];
    const layers = compileLayerObjects(resObj?.layers, resObj?.drawCode, resObj?.topicName, safeArr);
    // Validate combined code via existing visual/seam/chroma pipeline
    const combinedCode = layers.map((l) => `// ${l.name}\n(function(layerColor){ ${l.code} })('${l.color}');`).join('\n');
    const v = validateDrawCode(combinedCode, recBg, palObj, durationSec, level);
    const compFn = makeCompositeFnFromLayers(layers);
    return Object.assign({}, v, { fn: compFn, mode: 'center', layers, rawCode: combinedCode });
  }

  function applyDetectedRefCategory(resObj, currentCat) {
    if (state.src !== 'ref' || $('catMode').value !== 'AUTO') return currentCat;
    const cid = String(resObj && resObj.categoryId ? parseInt(resObj.categoryId, 10) : '');
    const found = CATS.find((c) => c[0] === cid);
    if (found) {
      showToast(`Vision auto-detected category #${found[0]} — ${found[1]}`, 'info');
      return found;
    }
    return currentCat;
  }

  async function runSimplePipeline(cat, refParts, doReview) {
    const parts = [{ text: buildSimplePrompt(cat) }, ...refParts];
    let lastBad = null;
    let lastRev = null;
    for (let a = 1; a <= 3; a++) {
      const res = await callGemini(
        parts,
        (m) => setProgress(Math.max(currentProg, 0.16 + a * 0.2), `Simple Try ${a}/3 · ${m}`),
        'code',
        { timeoutMs: 90000, maxTokens: 32768, temperature: 0.72 }
      );
      try {
        if (state.src !== 'ref') {
          const origCheck = checkOriginality({
            subject: res.subject || res.topicName,
            topicName: res.topicName,
            layout: res.layout || 'center',
            motion: res.motion || 'loop',
          });
          if (!origCheck.ok) throw new Error(origCheck.reason);
          if (window.KlorixTracker && window.KlorixTracker.isBlacklisted(res.topicName || res.titleBase || '')) {
            throw new Error(`Concept "${res.topicName}" is on the anti-repeat blacklist`);
          }
        }
        const resolvedCat = applyDetectedRefCategory(res, cat);
        const recBg = effectiveBg(res, resolvedCat[0], `${res.topicName || ''} ${res.subject || ''} ${res.titleBase || ''}`);
        const safeArr = enforceChromaSafePalette(
          [res.primaryColor || '#1e293b', res.secondaryColor || '#f59e0b', res.accentColor || '#4f46e5', '#f8fafc'],
          recBg
        );
        res.primaryColor = safeArr[0];
        res.secondaryColor = safeArr[1];
        res.accentColor = safeArr[2];
        const palObj = { primary: safeArr[0], secondary: safeArr[1], accent: safeArr[2] };
        setProgress(Math.max(currentProg, 0.85), 'Validating multi-layer loop & chroma edges...');
        const v = validateLayersOrCode(res, recBg, palObj, state.duration, 'simple');
        if (doReview) {
          const rev = await runSelfReview(v.fn, v.mode, recBg, palObj, state.duration, (m) =>
            setProgress(Math.max(currentProg, 0.88), `Review · ${m}`)
          );
          lastRev = rev;
          showReviewBox(rev);
          if (!rev.passed && a < 3) {
            lastBad = new Error(`Self-review score low (${rev.note || 'retry'})`);
            continue;
          }
        }
        return { res, validated: v, recBg, review: lastRev, resolvedCat };
      } catch (e) {
        lastBad = e;
      }
    }
    throw lastBad || new Error('Simple mode could not generate valid multi-layer animation.');
  }

  async function runAdvancedPipeline(cat, refParts, doReview) {
    setProgress(0.05, 'Step 1/4 · Planning multi-layer scene...');
    let plan = null;
    for (let a = 1; a <= 2 && !plan; a++) {
      try {
        const p = await callGemini(
          [{ text: buildPlanPrompt(cat) }, ...refParts],
          (m) => setProgress(Math.max(currentProg, 0.08 + a * 0.05), `Step 1/4 · Plan (${a}/2) · ${m}`),
          'code',
          { timeoutMs: 120000, maxTokens: 32768, temperature: 0.85 }
        );
        if (p && (p.topicName || p.titleBase)) {
          if (state.src !== 'ref') {
            const origCheck = checkOriginality({
              subject: p.subject || p.topicName,
              topicName: p.topicName,
              layout: p.layout || 'center',
              motion: p.motion || 'loop',
            });
            if (!origCheck.ok && a === 1) continue;
          }
          plan = p;
        }
      } catch (e) {
        if (a === 2) throw e;
      }
    }
    if (!plan) throw new Error('Design plan could not be created.');
    const resolvedCat = applyDetectedRefCategory(plan, cat);
    setProgress(0.22, 'Step 2/4 · Writing editable layer scripts...');

    const recBg = effectiveBg(plan, resolvedCat[0], `${plan.topicName || ''} ${plan.subject || ''} ${plan.titleBase || ''}`);
    const safeArr = enforceChromaSafePalette(
      [plan.primaryColor || '#1e293b', plan.secondaryColor || '#f59e0b', plan.accentColor || '#4f46e5', '#f8fafc'],
      recBg
    );
    plan.primaryColor = safeArr[0];
    plan.secondaryColor = safeArr[1];
    plan.accentColor = safeArr[2];
    const palObj = { primary: safeArr[0], secondary: safeArr[1], accent: safeArr[2] };
    const planJson = JSON.stringify(plan);
    let payload = null;
    let validated = null;
    let lastErr = null;

    for (let attempt = 1; attempt <= 2 && !validated; attempt++) {
      try {
        const r = await callGemini(
          [{ text: buildCodePrompt(resolvedCat, planJson) }, ...refParts],
          (m) => setProgress(Math.max(currentProg, attempt === 1 ? 0.34 : 0.56), `Step 2/4 · Coding (${attempt}/2) · ${m}`),
          'code',
          { timeoutMs: 180000, maxTokens: 32768, temperature: 0.6 }
        );
        if (r && (Array.isArray(r.layers) || r.drawCode)) payload = r;
      } catch (e) {
        lastErr = e;
        continue;
      }
      if (!payload) continue;

      for (let rep = 0; rep <= 3; rep++) {
        try {
          setProgress(Math.max(currentProg, 0.52 + rep * 0.06), `Step 3/4 · Strict test${rep ? ` (fix ${rep}/3)` : ''}...`);
          validated = validateLayersOrCode(payload, recBg, palObj, state.duration, 'advanced');
          break;
        } catch (ve) {
          lastErr = ve;
          if (rep === 3) break;
          try {
            setProgress(Math.max(currentProg, 0.54 + rep * 0.06), `Step 3/4 · Auto-repair (${rep + 1}/3)...`);
            const badStr = JSON.stringify(payload.layers || payload.drawCode || '').slice(0, 12000);
            const fx = await callGemini(
              [{ text: buildRepairPrompt(resolvedCat, planJson, badStr, ve.message) }],
              (m) => setProgress(Math.max(currentProg, 0.56 + rep * 0.06), `Repair ${rep + 1}/3 · ${m}`),
              'code',
              { timeoutMs: 180000, maxTokens: 32768, temperature: 0.3 }
            );
            if (fx && (Array.isArray(fx.layers) || fx.drawCode)) payload = fx;
          } catch (e2) {
            lastErr = e2;
            break;
          }
        }
      }
    }
    if (!validated) throw lastErr || new Error('Advanced mode validation failed.');

    try {
      setProgress(0.84, 'Step 4/4 · Polishing motion & silhouettes...');
      const pr = await callGemini(
        [{ text: buildRefinePrompt(resolvedCat, planJson, JSON.stringify(payload.layers || payload.drawCode || '').slice(0, 12000)) }],
        (m) => setProgress(0.88, `Step 4/4 · Polish · ${m}`),
        'code',
        { timeoutMs: 180000, maxTokens: 32768, temperature: 0.45 }
      );
      if (pr && (Array.isArray(pr.layers) || pr.drawCode)) {
        const refined = validateLayersOrCode(pr, recBg, palObj, state.duration, 'advanced');
        payload = pr;
        validated = refined;
      }
    } catch {
      /* keep validated version */
    }

    let lastRev = null;
    if (doReview) {
      try {
        lastRev = await runSelfReview(validated.fn, validated.mode, recBg, palObj, state.duration, (m) =>
          setProgress(0.92, `Review · ${m}`)
        );
        showReviewBox(lastRev);
      } catch { /* non-fatal */ }
    }
    return { res: Object.assign({}, plan, payload), validated, recBg, review: lastRev, resolvedCat };
  }

  async function generate() {
    const famPref = $('famMode').value;
    const engine = $('engineMode').value;
    const keys = getKeys();

    if (engine === 'ai' && !keys.length) {
      highlightKeyRequired('Gemini API key কানেক্ট করা নেই। নতুন ও ইউনিক AI ভিডিও জেনারেট করতে উপরে আপনার API key পেস্ট করে Save Keys করুন।');
      $('genStatus').textContent = 'Key Needed';
      showToast('Connect your Gemini API key first to generate fresh AI videos.', 'bad');
      return null;
    }
    clearKeyRequired();

    // FIX Reference Category Override Bug: do NOT force random rotated category when Reference + Auto-rotate is active
    const autoRefDetect = state.src === 'ref' && $('catMode').value === 'AUTO';
    let cat = autoRefDetect ? (CATS.find((c) => c[0] === '19') || CATS[18]) : pickCat();
    activeGenIsRef = state.src === 'ref';
    $('genStatus').textContent = autoRefDetect ? 'Vision Detect...' : `Cat #${cat[0]}...`;
    $('genBtn').disabled = true;
    if ($('refGenShortcutBtn')) $('refGenShortcutBtn').disabled = true;
    setProgress(
      0.06,
      activeGenIsRef
        ? 'Sending reference frame(s) to Gemini Vision...'
        : (state.genMode === 'advanced' ? 'Starting Advanced 4-pass studio...' : 'Generating multi-layer scene...')
    );
    startProgressTicker(0.88);
    let spec = null;
    let usedAiMode = 'demo';

    try {
      if (engine === 'ai' && state.src === 'ref' && state.refs.length === 0 && !($('refTitleInput')?.value || '').trim()) {
        stopProgressTicker();
        hideAllProgress(0);
        $('genBtn').disabled = false;
        $('genStatus').textContent = 'Ref Needed';
        setRefStatus('Upload a reference Image / MP4 / WEBM (or Ctrl+V paste) before generating.', 'am');
        showToast('Upload or paste a reference frame first so Gemini Vision can analyze pixels.', 'bad');
        return null;
      }

      const refParts = state.src === 'ref'
        ? state.refs.map((d) => ({ inlineData: { mimeType: 'image/jpeg', data: d } }))
        : [];
      const doReview = !!($('selfReviewChk') && $('selfReviewChk').checked);
      showReviewBox(null);

      if (engine === 'local') {
        setProgress(0.65, 'Building offline quick template...');
        state.layers = [];
        state.selectedLayerId = null;
        if (typeof renderLayerList === 'function') renderLayerList();
        spec = localSpec(cat[0], famPref === 'AI_BEST' || famPref === 'ai_code' ? 'AUTO' : famPref, getUsed());
        usedAiMode = 'local';
      } else if (famPref === 'ai_code' || famPref === 'AI_BEST') {
        let out = null;
        let lastBad = null;
        try {
          out = state.genMode === 'advanced'
            ? await runAdvancedPipeline(cat, refParts, doReview)
            : await runSimplePipeline(cat, refParts, doReview);
        } catch (e) {
          lastBad = e;
        }
        if (out && out.validated && out.res) {
          if (out.resolvedCat) cat = out.resolvedCat;
          const studioEase = buildStudioEasing(Easing);
          state.layers = out.validated.layers || [];
          state.selectedLayerId = state.layers.length ? state.layers[0].id : null;
          customDrawFunction = (c, W, H, t, dur, pal) => makeCompositeFnFromLayers(state.layers)(c, W, H, t, dur, pal, studioEase);
          customDrawMode = 'center';
          const safePal = enforceChromaSafePalette(
            [
              out.res.primaryColor || '#1e293b',
              out.res.secondaryColor || '#f59e0b',
              out.res.accentColor || '#4f46e5',
              '#f8fafc',
            ],
            out.recBg
          );
          spec = normSpec(
            {
              family: 'ai_code',
              variant: `${state.layers.length} layers`,
              bg: out.recBg,
              palette: safePal,
              titleBase: out.res.titleBase,
              keywords: out.res.keywords,
              topicName: out.res.topicName,
            },
            cat[0]
          );
          spec._meta = {
            subject: out.res.subject || out.res.topicName,
            layout: out.res.layout || state.visualArch,
            motion: out.res.motion || 'loop',
            loopDiff: out.validated.loopDiff,
            review: out.review,
          };
          usedAiMode = 'ai_custom';
          if (typeof renderLayerList === 'function') renderLayerList();
        } else if (famPref === 'AI_BEST') {
          setProgress(0.76, 'Refining with Art-Directed Vector Engine...');
          const specParts = [{ text: specPrompt(cat, 'AUTO') }, ...refParts];
          const specRes = await callGemini(specParts, (m) => setProgress(Math.max(currentProg, 0.8), m), state.src === 'ref' ? 'code' : 'fast');
          cat = applyDetectedRefCategory(specRes, cat);
          state.layers = [];
          state.selectedLayerId = null;
          if (typeof renderLayerList === 'function') renderLayerList();
          spec = normSpec(specRes, cat[0]);
          usedAiMode = 'ai_catalog';
        } else {
          throw new Error('Custom AI animation failed (' + (lastBad && lastBad.message) + ')');
        }
      } else {
        const parts = [{ text: specPrompt(cat, famPref) }, ...refParts];
        const res = await callGemini(parts, (m) => setProgress(Math.max(currentProg, 0.42), m), state.src === 'ref' ? 'code' : 'fast');
        cat = applyDetectedRefCategory(res, cat);
        if (famPref !== 'AUTO') res.family = famPref;
        state.layers = [];
        state.selectedLayerId = null;
        if (typeof renderLayerList === 'function') renderLayerList();
        spec = normSpec(res, cat[0]);
        usedAiMode = 'ai_catalog';
      }

      stopProgressTicker();
      setProgress(0.95, 'Preparing preview & Adobe Stock SEO...');
      applySpec(spec, true);
      addUsed(`${spec.topicName} [${signature(spec)}]`);
      if (window.KlorixTracker) {
        window.KlorixTracker.logAsset({
          title: $('seoTitle').value || spec.titleBase || spec.topicName,
          categoryId: cat[0],
          categoryName: cat[1],
          tool: 'Vector Video',
          status: 'Draft',
        });
      }
      if (engine !== 'local') {
        recordOriginality({
          topicName: spec.topicName,
          subject: (spec._meta && spec._meta.subject) || spec.topicName,
          layout: (spec._meta && spec._meta.layout) || spec.variant,
          motion: (spec._meta && spec._meta.motion) || spec.anim,
          family: spec.family,
          bg: spec.bg,
          cat: cat[0],
        });
      }
      if (usedAiMode === 'ai_custom') {
        const ld = spec._meta && typeof spec._meta.loopDiff === 'number' ? ` · Seam ${spec._meta.loopDiff.toFixed(1)}` : '';
        setEngineBadge('ai', `${state.genMode === 'advanced' ? 'AI Pro' : 'AI Layers'}${ld}`);
      } else if (usedAiMode === 'ai_catalog') {
        setEngineBadge('ai', 'AI Catalog');
      } else {
        setEngineBadge('demo', 'Offline Template');
      }
      $('genStatus').textContent = `Cat #${cat[0]} Ready`;
      setProgress(1, `Completed — ${spec.topicName} (${state.layers.length || 1} layer${state.layers.length === 1 ? '' : 's'})`);
      showToast(`Generated: ${spec.topicName} (Cat #${cat[0]})`, 'ok');
      hideAllProgress(950);
    } catch (e) {
      stopProgressTicker();
      $('genStatus').textContent = 'Error';
      showToast('Generation error: ' + (e.message || 'Check API key or retry'), 'bad');
      hideAllProgress(0);
    }
    $('genBtn').disabled = false;
    if ($('refGenShortcutBtn')) {
      $('refGenShortcutBtn').disabled = false;
      if (!progHideTimer) $('refGenShortcutBtn').textContent = 'Generate From Reference';
    }
    return spec;
  }

  $('genBtn').onclick = generate;
  $('catMode').onchange = () => {
    nextCatLabel();
    if ($('catMode').value !== 'AUTO') {
      const c = CATS.find((x) => x[0] === $('catMode').value);
      if (c) {
        $('catSel').value = c[0] + '|' + c[1];
        syncSeo();
      }
    }
  };

  function applySpec(spec, fresh) {
    state.spec = spec;
    const conceptHint = `${spec.topicName || ''} ${spec.titleBase || ''}`;
    let nextBg = spec.bg;
    if (nextBg === 'green' && isEcoOrGreenConcept(conceptHint, spec.cat)) {
      nextBg = 'blue';
      spec.bg = 'blue';
    }
    state.bg = nextBg;
    state.palette = enforceChromaSafePalette(spec.palette.slice(), state.bg);
    if (fresh) {
      state.offX = 0;
      state.offY = 0;
      state.scale = 1;
      state.rotDeg = 0;
      $('xR').value = 0;
      $('yR').value = 0;
      $('scaleR').value = 100;
      $('rotR').value = 0;
      updatePosLabels();
    }
    const c = CATS.find((item) => item[0] === spec.cat) || CATS[18];
    $('catSel').value = c[0] + '|' + c[1];
    $('catLabel').textContent = `Category #${c[0]} · ${c[1]}`;
    $('conceptName').textContent = spec.topicName;
    $('specLine').textContent = `${spec.family} · ${spec.variant}${
      spec.family === 'icon' || spec.family === 'icon_grid'
        ? ' · ' + spec.style + (spec.family === 'icon' ? ' · ' + spec.anim : '')
        : ''
    }${spec.family === 'character' ? ' · ' + spec.character.type + (spec.bg === 'scene' ? ' @ ' + spec.character.scene : '') : ''}`;
    state.conceptTitleBase = spec.titleBase;
    state.baseKeywords = spec.keywords;
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
      $(id).value = state.palette[i];
    });
    $('styleSel').value = spec.style;
    $('animSel').value = spec.anim;
    setBgButtons();
    state.time = 0;
    syncSeo();
  }

  /* ================================================================
     12 INSTANT SAMPLE PRESETS (Clean 2D Flat Explainer Style)
  ================================================================ */
  const FlatEasing = {
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    easeOutBack: (x) => { x = Math.max(0, Math.min(1, x)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
    easeOutCubic: (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3),
    easeInOutCubic: (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  };
  function presetShadowColor() {
    return ({ green: '#059669', blue: '#0030b8', black: '#1c1c1c', white: '#d4d4d8' })[state.bg] || '#059669';
  }
  function presetStar(c, r, k) {
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * (k || 0.28);
      const a = (i * Math.PI) / 4;
      if (i) c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    c.closePath();
  }
  function presetShadow(c, x, y, rx, ry) {
    c.fillStyle = presetShadowColor();
    c.beginPath();
    c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    c.fill();
  }
  const SAMPLE_PRESETS = {
    parcel_box: {
      cat: '20', bg: 'green', title: 'Express Delivery Parcel Box Checkmark Animation',
      pri: '#e09f5a', sec: '#f59e0b', acc: '#2563eb',
      kws: ['parcel', 'delivery', 'cardboard box', 'shipping', 'package', 'courier', 'express', 'logistics', 'order', 'checkmark', 'verified', 'ecommerce'],
      fn(c, W, H, t, d, pal, E) {
        const u = Math.min(W, H) / 1080, cy = (t * 2) % 1;
        let sx = 0;
        if (cy < 0.18) sx = -650 * u * (1 - E.easeOutCubic(cy / 0.18));
        else if (cy > 0.85) sx = 650 * u * E.easeInOutCubic((cy - 0.85) / 0.15);
        const fy = Math.sin(cy * Math.PI * 4) * 16 * u;
        c.save(); c.translate(sx, 0);
        const ss = 1 - fy / (120 * u); presetShadow(c, 0, 210 * u, 185 * u * ss, 22 * u * ss);
        if (cy < 0.25 || cy > 0.8) {
          c.strokeStyle = '#fff'; c.lineWidth = 10 * u; c.lineCap = 'round';
          [-90, -25, 40].forEach((ly, i) => { const lx = (-260 - (i % 2) * 55) * u; c.beginPath(); c.moveTo(lx - 130 * u, ly * u); c.lineTo(lx, ly * u); c.stroke(); });
        }
        c.translate(0, fy);
        const bw = 370 * u, bh = 270 * u;
        c.fillStyle = pal.primary; c.beginPath(); c.roundRect(-bw / 2, -bh / 2, bw, bh, 26 * u); c.fill();
        c.fillStyle = '#c8823b'; c.beginPath(); c.roundRect(-bw / 2, bh / 2 - 42 * u, bw, 42 * u, [0, 0, 26 * u, 26 * u]); c.fill();
        c.fillStyle = '#f8fafc'; c.fillRect(-26 * u, -bh / 2, 52 * u, bh);
        c.fillStyle = pal.secondary; c.beginPath(); c.roundRect(-203 * u, -bh / 2 - 18 * u, 406 * u, 76 * u, 22 * u); c.fill();
        c.fillStyle = '#fff'; c.fillRect(-26 * u, -bh / 2 - 18 * u, 52 * u, 76 * u);
        c.beginPath(); c.roundRect(48 * u, 18 * u, 105 * u, 66 * u, 12 * u); c.fill();
        c.fillStyle = '#1e293b'; c.beginPath(); c.roundRect(62 * u, 34 * u, 52 * u, 10 * u, 5 * u); c.roundRect(62 * u, 54 * u, 76 * u, 10 * u, 5 * u); c.fill();
        const bs = cy > 0.22 && cy < 0.82 ? E.easeOutBack((cy - 0.22) / 0.14) : 0;
        if (bs > 0.01) {
          c.save(); c.translate(-105 * u, 42 * u); c.scale(bs, bs);
          c.fillStyle = pal.accent; c.beginPath(); c.arc(0, 0, 74 * u, 0, 6.2832); c.fill();
          c.strokeStyle = '#fff'; c.lineWidth = 16 * u; c.lineCap = c.lineJoin = 'round';
          c.beginPath(); c.moveTo(-28 * u, 2 * u); c.lineTo(-7 * u, 23 * u); c.lineTo(32 * u, -20 * u); c.stroke(); c.restore();
          c.save(); c.translate(215 * u, -155 * u); c.scale(bs, bs); c.fillStyle = '#facc15'; presetStar(c, 44 * u, 0.27); c.fill(); c.restore();
        }
        c.restore();
      },
    },
    books_laptop: {
      cat: '13', bg: 'green', title: 'Online Education Books Laptop Graduation Cap',
      pri: '#1e293b', sec: '#f59e0b', acc: '#ef4444',
      kws: ['education', 'online learning', 'books', 'laptop', 'graduation cap', 'study', 'university', 'school', 'e-learning', 'degree', 'student', 'knowledge'],
      fn(c, W, H, t, d, pal, E) {
        const u = Math.min(W, H) / 1080, cy = (t * 2) % 1;
        presetShadow(c, 0, 210 * u, 440 * u, 22 * u);
        const cols = ['#1e293b', '#ef4444', '#0f172a', '#1e293b'];
        for (let b = 0; b < 4; b++) {
          const p = E.clamp((cy - b * 0.04) / 0.14, 0, 1), by = 145 * u - b * 62 * u - (1 - E.easeOutCubic(p)) * 180 * u, bx = -380 * u;
          c.fillStyle = cols[b]; c.beginPath(); c.roundRect(bx, by, 310 * u, 56 * u, 14 * u); c.fill();
          c.fillStyle = '#f1f5f9'; c.beginPath(); c.roundRect(bx + 26 * u, by + 8 * u, 276 * u, 40 * u, 8 * u); c.fill();
          c.fillStyle = '#f59e0b'; c.fillRect(bx + (85 + b * 45) * u, by + 8 * u, 18 * u, 52 * u);
        }
        const ls = E.easeOutBack((cy - 0.12) / 0.16);
        c.save(); c.translate(185 * u, 195 * u); c.scale(ls, ls);
        const sw = 360 * u, sh = 235 * u;
        c.fillStyle = '#e2e8f0'; c.beginPath(); c.roundRect(-sw / 2, -sh - 16 * u, sw, sh, 18 * u); c.fill();
        c.fillStyle = '#38bdf8'; c.beginPath(); c.roundRect(-sw / 2 + 16 * u, -sh, sw - 32 * u, sh - 32 * u, 10 * u); c.fill();
        c.fillStyle = '#7dd3fc'; c.beginPath(); c.moveTo(-60 * u, -sh); c.lineTo(40 * u, -sh); c.lineTo(-40 * u, -32 * u); c.lineTo(-140 * u, -32 * u); c.closePath(); c.fill();
        c.fillStyle = '#94a3b8'; c.beginPath(); c.roundRect(-sw * 0.58, -18 * u, sw * 1.16, 22 * u, 10 * u); c.fill();
        c.restore();
        const cp = E.clamp((cy - 0.24) / 0.2, 0, 1);
        if (cp > 0) {
          const sc = E.easeOutBack(cp);
          c.save(); c.translate(295 * u, -155 * u + Math.sin(cy * Math.PI * 4) * 18 * u); c.rotate(-0.22 + Math.sin(cy * Math.PI * 2) * 0.08); c.scale(sc, sc);
          c.fillStyle = '#1e293b'; c.beginPath(); c.roundRect(-62 * u, 8 * u, 124 * u, 42 * u, [0, 0, 22 * u, 22 * u]); c.fill();
          c.fillStyle = '#0f172a'; c.beginPath(); c.moveTo(0, -45 * u); c.lineTo(135 * u, 0); c.lineTo(0, 45 * u); c.lineTo(-135 * u, 0); c.closePath(); c.fill();
          c.strokeStyle = '#f59e0b'; c.lineWidth = 6 * u; c.beginPath(); c.moveTo(0, 0); c.lineTo(45 * u, 25 * u); c.lineTo(45 * u, 85 * u); c.stroke();
          c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(45 * u, 85 * u, 10 * u, 0, 6.2832); c.fill(); c.restore();
        }
      },
    },
    delivery_truck: {
      cat: '20', bg: 'green', title: 'Express Cargo Delivery Truck Driving Animation',
      pri: '#f8fafc', sec: '#3b82f6', acc: '#1e293b',
      kws: ['delivery truck', 'cargo truck', 'van', 'shipping', 'transport', 'logistics', 'driving', 'courier', 'freight', 'vehicle', 'speed', 'road'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080, by = Math.sin(t * Math.PI * 16) * 6 * u, wr = t * Math.PI * 16;
        presetShadow(c, 0, 175 * u, 360 * u, 24 * u);
        c.strokeStyle = '#fff'; c.lineWidth = 8 * u; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) { const lx = -390 * u - ((t * 600 + i * 80) % 160) * u, ly = (-70 + i * 55) * u; c.beginPath(); c.moveTo(lx - 90 * u, ly); c.lineTo(lx, ly); c.stroke(); }
        c.save(); c.translate(0, by);
        c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(-310 * u, -165 * u, 390 * u, 265 * u, 14 * u); c.fill();
        c.fillStyle = '#cbd5e1'; c.beginPath(); c.roundRect(-240 * u, -45 * u, 180 * u, 14 * u, 7 * u); c.roundRect(-240 * u, -15 * u, 240 * u, 14 * u, 7 * u); c.fill();
        c.fillStyle = '#3b82f6'; c.beginPath(); c.moveTo(80 * u, -95 * u); c.lineTo(205 * u, -95 * u); c.quadraticCurveTo(275 * u, -95 * u, 295 * u, 10 * u); c.lineTo(295 * u, 100 * u); c.lineTo(80 * u, 100 * u); c.closePath(); c.fill();
        c.fillStyle = '#93c5fd'; c.beginPath(); c.moveTo(145 * u, -72 * u); c.lineTo(205 * u, -72 * u); c.quadraticCurveTo(255 * u, -72 * u, 270 * u, 5 * u); c.lineTo(145 * u, 5 * u); c.closePath(); c.fill();
        c.fillStyle = '#1e293b'; c.fillRect(-310 * u, 86 * u, 605 * u, 22 * u);
        for (const wx of [-155 * u, 185 * u]) {
          c.save(); c.translate(wx, 110 * u); c.rotate(wr);
          c.fillStyle = '#0f172a'; c.beginPath(); c.arc(0, 0, 62 * u, 0, 6.2832); c.fill();
          c.fillStyle = '#94a3b8'; c.beginPath(); c.arc(0, 0, 32 * u, 0, 6.2832); c.fill();
          c.strokeStyle = '#1e293b'; c.lineWidth = 6 * u;
          for (let s = 0; s < 3; s++) { c.beginPath(); c.moveTo(Math.cos(s * 1.05) * -30 * u, Math.sin(s * 1.05) * -30 * u); c.lineTo(Math.cos(s * 1.05) * 30 * u, Math.sin(s * 1.05) * 30 * u); c.stroke(); }
          c.restore();
        }
        c.restore();
      },
    },
    blue_shield: {
      cat: '19', bg: 'green', title: 'Cybersecurity Shield Checkmark Verified Animation',
      pri: '#1e3a8a', sec: '#3b82f6', acc: '#facc15',
      kws: ['security', 'shield', 'checkmark', 'verified', 'protection', 'antivirus', 'cybersecurity', 'safe', 'guard', 'privacy', 'trust', 'secure'],
      fn(c, W, H, t, d, pal, E) {
        const u = Math.min(W, H) / 1080, cy = (t * 2) % 1;
        c.save(); c.translate(0, Math.sin(t * Math.PI * 4) * 12 * u);
        const shield = (k) => { const s = k * u; c.beginPath(); c.moveTo(0, -310 * s); c.lineTo(240 * s, -220 * s); c.bezierCurveTo(240 * s, 40 * s, 155 * s, 215 * s, 0, 310 * s); c.bezierCurveTo(-155 * s, 215 * s, -240 * s, 40 * s, -240 * s, -220 * s); c.closePath(); };
        c.fillStyle = '#172554'; shield(1); c.fill();
        c.save(); shield(0.86); c.clip();
        c.fillStyle = '#3b82f6'; c.fillRect(-300 * u, -350 * u, 300 * u, 700 * u);
        c.fillStyle = '#2563eb'; c.fillRect(0, -350 * u, 300 * u, 700 * u); c.restore();
        const cp = E.clamp((cy - 0.12) / 0.25, 0, 1);
        if (cp > 0) {
          c.strokeStyle = '#fff'; c.lineWidth = 42 * u; c.lineCap = c.lineJoin = 'round';
          c.beginPath(); c.moveTo(-95 * u, 10 * u);
          if (cp < 0.4) { const p = cp / 0.4; c.lineTo((-95 + 70 * p) * u, (10 + 70 * p) * u); }
          else { c.lineTo(-25 * u, 80 * u); const p = (cp - 0.4) / 0.6; c.lineTo((-25 + 135 * p) * u, (80 - 150 * p) * u); }
          c.stroke();
        }
        [{ x: -295, y: -120, r: 42, col: '#fff' }, { x: 295, y: -115, r: 30, col: '#facc15' }].forEach((s) => {
          const sp = Math.max(0, Math.sin(cy * Math.PI * 2)); if (sp < 0.02) return;
          c.save(); c.translate(s.x * u, s.y * u); c.scale(sp, sp); c.fillStyle = s.col; presetStar(c, s.r * u, 0.25); c.fill(); c.restore();
        });
        c.restore();
      },
    },
    phone_bell: {
      cat: '19', bg: 'green', title: 'Smartphone Notification Bell Heart Message',
      pri: '#1e293b', sec: '#facc15', acc: '#3b82f6',
      kws: ['smartphone', 'notification', 'bell', 'alert', 'message', 'like', 'heart', 'social media', 'mobile app', 'ringing', 'phone', 'reminder'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080, K = '#0f172a', pw = 320 * u, ph = 580 * u;
        c.strokeStyle = K; c.lineJoin = 'round';
        c.fillStyle = '#1e293b'; c.lineWidth = 8 * u; c.beginPath(); c.roundRect(-pw / 2, -ph / 2, pw, ph, 44 * u); c.fill(); c.stroke();
        c.fillStyle = '#38bdf8'; c.lineWidth = 6 * u; c.beginPath(); c.roundRect(-pw / 2 + 20 * u, -ph / 2 + 52 * u, pw - 40 * u, ph - 115 * u, 20 * u); c.fill(); c.stroke();
        c.fillStyle = K; c.beginPath(); c.roundRect(-35 * u, ph / 2 - 38 * u, 70 * u, 12 * u, 6 * u); c.fill();
        const hb = 0.92 + 0.1 * Math.sin(t * Math.PI * 8);
        c.save(); c.translate(-10 * u, -155 * u); c.scale(hb, hb);
        c.fillStyle = '#3b82f6'; c.lineWidth = 7 * u; c.beginPath(); c.roundRect(-80 * u, -62 * u, 160 * u, 115 * u, 28 * u); c.fill(); c.stroke();
        c.fillStyle = '#fff'; c.lineWidth = 5 * u; c.beginPath(); c.moveTo(0, 26 * u);
        c.bezierCurveTo(-45 * u, -5 * u, -45 * u, -42 * u, -18 * u, -42 * u); c.bezierCurveTo(-5 * u, -42 * u, 0, -30 * u, 0, -26 * u);
        c.bezierCurveTo(0, -30 * u, 5 * u, -42 * u, 18 * u, -42 * u); c.bezierCurveTo(45 * u, -42 * u, 45 * u, -5 * u, 0, 26 * u); c.closePath(); c.fill(); c.stroke(); c.restore();
        c.save(); c.translate(15 * u, 45 * u); c.rotate(Math.sin(t * Math.PI * 12) * 0.25);
        c.fillStyle = '#facc15'; c.lineWidth = 7 * u; c.beginPath(); c.arc(0, -30 * u, 82 * u, Math.PI, 0); c.lineTo(105 * u, 75 * u); c.lineTo(-105 * u, 75 * u); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(0, 82 * u, 24 * u, 0, 6.2832); c.fill(); c.stroke();
        c.fillStyle = '#ef4444'; c.beginPath(); c.arc(68 * u, -55 * u, 30 * u, 0, 6.2832); c.fill(); c.stroke(); c.restore();
        [[-245, -195, 32], [255, -155, 28], [-255, 135, 30], [245, 145, 34]].forEach((s, i) => {
          const sc = 0.75 + 0.35 * Math.sin(t * Math.PI * 8 + i);
          c.save(); c.translate(s[0] * u, s[1] * u); c.scale(sc, sc); c.fillStyle = '#facc15'; c.lineWidth = 5 * u; presetStar(c, s[2] * u, 0.3); c.fill(); c.stroke(); c.restore();
        });
      },
    },
    monitor_code: {
      cat: '19', bg: 'green', title: 'Computer Monitor Software Coding Lines Animation',
      pri: '#1e293b', sec: '#38bdf8', acc: '#f43f5e',
      kws: ['computer', 'monitor', 'coding', 'programming', 'software', 'developer', 'code', 'screen', 'display', 'technology', 'desktop', 'app development'],
      fn(c, W, H, t, d, pal, E) {
        const u = Math.min(W, H) / 1080, mw = 680 * u, mh = 430 * u;
        c.fillStyle = '#1e293b'; c.fillRect(-55 * u, 140 * u, 110 * u, 95 * u);
        c.fillStyle = '#0f172a'; c.beginPath(); c.roundRect(-165 * u, 225 * u, 330 * u, 34 * u, 16 * u); c.fill();
        c.fillStyle = '#1e293b'; c.beginPath(); c.roundRect(-mw / 2, -265 * u, mw, mh, 32 * u); c.fill();
        c.fillStyle = '#090d16'; c.beginPath(); c.roundRect(-mw / 2 + 24 * u, -241 * u, mw - 48 * u, mh - 48 * u, 18 * u); c.fill();
        const cols = ['#38bdf8', '#fb7185', '#cbd5e1', '#facc15'];
        for (let r = 0; r < 9; r++) {
          const ry = -205 * u + r * 38 * u;
          c.fillStyle = '#475569'; c.beginPath(); c.roundRect(-285 * u, ry, 18 * u, 12 * u, 6 * u); c.fill();
          let x = -240 * u + (r % 3) * 35 * u;
          for (let s = 0; s < 3; s++) {
            const ap = (t * 3 + r * 0.08 + s * 0.1) % 1, w = (45 + ((r * 37 + s * 53) % 95)) * u * E.clamp(ap * 2.5, 0, 1);
            if (w > 1) { c.fillStyle = cols[(r + s) % 4]; c.beginPath(); c.roundRect(x, ry, w, 12 * u, 6 * u); c.fill(); }
            x += w + 16 * u;
          }
        }
      },
    },
    gold_bars: {
      cat: '3', bg: 'green', title: 'Golden Bullion Bars Wealth Pyramid Animation',
      pri: '#f59e0b', sec: '#fbbf24', acc: '#d97706',
      kws: ['gold bars', 'bullion', 'wealth', 'finance', 'investment', 'gold', 'treasure', 'money', 'banking', 'economy', 'ingot', 'rich'],
      fn(c, W, H, t, d, pal, E) {
        const u = Math.min(W, H) / 1080, cy = (t * 2) % 1;
        const ingot = (x, y, s) => {
          if (s <= 0.02) return; c.save(); c.translate(x, y); c.scale(s, s);
          const bw = 210 * u, tw = 150 * u, h = 88 * u;
          c.fillStyle = '#fbbf24'; c.beginPath(); c.moveTo(-tw / 2, -h / 2); c.lineTo(25 * u, -h / 2); c.lineTo(45 * u, h / 2); c.lineTo(-bw / 2, h / 2); c.closePath(); c.fill();
          c.fillStyle = '#f59e0b'; c.beginPath(); c.moveTo(25 * u, -h / 2); c.lineTo(tw / 2, -h / 2); c.lineTo(bw / 2, h / 2); c.lineTo(45 * u, h / 2); c.closePath(); c.fill();
          c.fillStyle = '#d97706'; c.fillRect(-bw / 2, h / 2 - 12 * u, bw, 12 * u); c.restore();
        };
        [[-195, 120, 0], [0, 120, 0.05], [195, 120, 0.1], [-98, 32, 0.16], [98, 32, 0.22], [0, -56, 0.28]].forEach((b) => ingot(b[0] * u, b[1] * u, 0.6 + 0.4 * E.easeOutBack((cy - b[2]) / 0.14)));
        const sp = E.clamp((cy - 0.36) / 0.15, 0, 1);
        if (sp > 0) { c.save(); c.translate(78 * u, -52 * u); c.scale(sp, sp); c.fillStyle = '#fff'; presetStar(c, 48 * u, 0.29); c.fill(); c.restore(); }
      },
    },
    radar_dish: {
      cat: '16', bg: 'green', title: 'Satellite Radar Dish Wireless Signal Animation',
      pri: '#38bdf8', sec: '#f8fafc', acc: '#facc15',
      kws: ['satellite dish', 'radar', 'antenna', 'wireless', 'signal', 'communication', 'broadcast', 'space', 'radio', 'technology', 'receiver', 'transmission'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080;
        c.fillStyle = '#f8fafc'; c.beginPath(); c.roundRect(-185 * u, 185 * u, 370 * u, 36 * u, 18 * u); c.fill();
        c.fillStyle = '#0284c7'; c.beginPath(); c.arc(0, 185 * u, 115 * u, Math.PI, 0); c.fill();
        c.save(); c.translate(0, 85 * u); c.rotate(-0.65 + Math.sin(t * Math.PI * 4) * 0.12);
        c.fillStyle = '#cbd5e1'; c.beginPath(); c.roundRect(-52 * u, -65 * u, 104 * u, 70 * u, 20 * u); c.fill();
        c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(0, -75 * u, 210 * u, 0, Math.PI); c.closePath(); c.fill();
        c.fillStyle = '#f8fafc'; c.beginPath(); c.ellipse(0, -75 * u, 210 * u, 36 * u, 0, 0, 6.2832); c.fill();
        c.strokeStyle = '#f8fafc'; c.lineWidth = 7 * u; c.beginPath(); c.moveTo(-165 * u, -75 * u); c.lineTo(0, -235 * u); c.lineTo(165 * u, -75 * u); c.stroke();
        c.fillStyle = '#facc15'; c.beginPath(); c.arc(0, -235 * u, 22 * u, 0, 6.2832); c.fill();
        c.strokeStyle = '#facc15'; c.lineWidth = 12 * u; c.lineCap = 'round';
        for (let r = 1; r <= 3; r++) if (((t * 4) % 1) >= r * 0.22) { c.beginPath(); c.arc(0, -245 * u, r * 55 * u, -Math.PI * 0.78, -Math.PI * 0.22); c.stroke(); }
        c.restore();
      },
    },
    sunglasses: {
      cat: '12', bg: 'green', title: 'Cool Black Sunglasses Lens Reflection Animation',
      pri: '#0f172a', sec: '#ffffff', acc: '#1e293b',
      kws: ['sunglasses', 'eyewear', 'glasses', 'cool', 'summer', 'fashion', 'shades', 'style', 'accessory', 'reflection', 'sun', 'vacation'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080;
        c.save(); c.translate(0, Math.sin(t * Math.PI * 4) * 10 * u);
        c.fillStyle = '#090d16'; c.beginPath(); c.roundRect(-410 * u, -110 * u, 820 * u, 46 * u, 14 * u); c.fill();
        [-205 * u, 205 * u].forEach((lx, i) => {
          c.save(); c.translate(lx, -10 * u);
          c.fillStyle = '#090d16'; c.beginPath(); c.roundRect(-175 * u, -95 * u, 350 * u, 225 * u, [24 * u, 24 * u, 130 * u, 130 * u]); c.fill();
          c.beginPath(); c.roundRect(-152 * u, -74 * u, 304 * u, 184 * u, [18 * u, 18 * u, 110 * u, 110 * u]); c.clip();
          const sw = -320 * u + ((t * 2 + i * 0.15) % 1) * 640 * u;
          c.fillStyle = '#fff';
          c.beginPath(); c.moveTo(sw, -120 * u); c.lineTo(sw + 46 * u, -120 * u); c.lineTo(sw + 135 * u, 140 * u); c.lineTo(sw + 89 * u, 140 * u); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(sw + 70 * u, -120 * u); c.lineTo(sw + 94 * u, -120 * u); c.lineTo(sw + 183 * u, 140 * u); c.lineTo(sw + 159 * u, 140 * u); c.closePath(); c.fill();
          c.restore();
        });
        c.restore();
      },
    },
    table_fan: {
      cat: '8', bg: 'green', title: 'Spinning White Electric Cooling Fan Animation',
      pri: '#ffffff', sec: '#e2e8f0', acc: '#cbd5e1',
      kws: ['fan', 'electric fan', 'table fan', 'cooling', 'ventilator', 'air', 'propeller', 'blades', 'spinning', 'appliance', 'summer', 'breeze'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080;
        c.fillStyle = '#f8fafc'; c.beginPath(); c.moveTo(-45 * u, 120 * u); c.lineTo(45 * u, 120 * u); c.lineTo(75 * u, 490 * u); c.lineTo(-75 * u, 490 * u); c.closePath(); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 18 * u; c.beginPath(); c.arc(0, -20 * u, 330 * u, 0, 6.2832); c.stroke();
        c.lineWidth = 8 * u; c.beginPath(); c.arc(0, -20 * u, 215 * u, 0, 6.2832); c.stroke();
        for (let a = 0; a < 4; a++) { const g = (a * Math.PI) / 2; c.beginPath(); c.moveTo(-Math.cos(g) * 330 * u, -20 * u - Math.sin(g) * 330 * u); c.lineTo(Math.cos(g) * 330 * u, -20 * u + Math.sin(g) * 330 * u); c.stroke(); }
        c.save(); c.translate(0, -20 * u); c.rotate(t * Math.PI * 16); c.fillStyle = '#fff';
        for (let b = 0; b < 4; b++) { c.save(); c.rotate((b * Math.PI) / 2); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(95 * u, -65 * u, 255 * u, -120 * u, 275 * u, -20 * u); c.bezierCurveTo(285 * u, 65 * u, 140 * u, 95 * u, 0, 0); c.closePath(); c.fill(); c.restore(); }
        c.fillStyle = '#f8fafc'; c.strokeStyle = '#cbd5e1'; c.lineWidth = 10 * u; c.beginPath(); c.arc(0, 0, 82 * u, 0, 6.2832); c.fill(); c.stroke(); c.restore();
      },
    },
    googly_eyes: {
      cat: '9', bg: 'green', title: 'Cartoon Googly Eyes Looking Blinking Animation',
      pri: '#ffffff', sec: '#0f172a', acc: '#1e293b',
      kws: ['eyes', 'cartoon eyes', 'googly eyes', 'looking', 'funny', 'meme', 'expression', 'watching', 'comic', 'character', 'blinking', 'reaction'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080, lx = Math.sin(t * Math.PI * 4) * 58 * u, ly = Math.cos(t * Math.PI * 2) * 18 * u;
        const bp = (t * 3) % 1, blink = bp > 0.93 ? 1 - Math.sin(((bp - 0.93) / 0.07) * Math.PI) * 0.92 : 1;
        [-195 * u, 195 * u].forEach((ex) => {
          c.save(); c.translate(ex, 0); c.scale(1, blink);
          c.fillStyle = '#fff'; c.strokeStyle = '#090d16'; c.lineWidth = 14 * u; c.beginPath(); c.ellipse(0, 0, 165 * u, 245 * u, 0, 0, 6.2832); c.fill(); c.stroke();
          c.fillStyle = '#090d16'; c.beginPath(); c.arc(lx, 20 * u + ly, 72 * u, 0, 6.2832); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(lx - 24 * u, -4 * u + ly, 22 * u, 0, 6.2832); c.fill(); c.restore();
        });
      },
    },
    comic_boom: {
      cat: '8', bg: 'green', title: 'Cartoon Comic Explosion Smoke Cloud Animation',
      pri: '#f97316', sec: '#facc15', acc: '#cbd5e1',
      kws: ['explosion', 'comic explosion', 'boom', 'blast', 'smoke cloud', 'cartoon fx', 'vfx', 'burst', 'fire', 'impact', 'bang', 'effect'],
      fn(c, W, H, t) {
        const u = Math.min(W, H) / 1080, cy = (t * 2) % 1, K = '#1e1b4b';
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2, dist = (60 + cy * 210) * u, pr = (135 - cy * 95) * u;
          if (pr > 8 * u) { c.fillStyle = i % 2 ? '#cbd5e1' : '#e2e8f0'; c.strokeStyle = K; c.lineWidth = 9 * u; c.beginPath(); c.arc(Math.cos(a) * dist, Math.sin(a) * dist, pr, 0, 6.2832); c.fill(); c.stroke(); }
        }
        if (cy < 0.68) {
          const s = Math.max(0.05, Math.sin((cy / 0.68) * Math.PI)); c.save(); c.scale(s, s);
          const burst = (R, r, rot) => { c.beginPath(); for (let k = 0; k < 32; k++) { const rad = (k % 2 ? r : R) * u, a = (k * Math.PI) / 16 + rot; if (k) c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); else c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); } c.closePath(); };
          c.fillStyle = '#f97316'; c.strokeStyle = K; c.lineWidth = 10 * u; burst(340, 165, 0); c.fill(); c.stroke();
          c.fillStyle = '#facc15'; burst(210, 95, 0.12); c.fill(); c.restore();
        }
      },
    },
  };

  function loadSamplePreset(key) {
    const p = SAMPLE_PRESETS[key];
    if (!p) return;
    state.layers = [
      {
        id: makeLayerId(),
        name: p.title.slice(0, 28),
        color: p.sec || '#f59e0b',
        visible: true,
        x: 0,
        y: 0,
        scale: 1,
        rot: 0,
        code: '',
        fn: (c, W, H, t, d, pal) => p.fn(c, W, H, t, d, pal, FlatEasing),
      },
    ];
    state.selectedLayerId = state.layers[0].id;
    customDrawFunction = (c, W, H, t, d, pal) => makeCompositeFnFromLayers(state.layers)(c, W, H, t, d, pal, FlatEasing);
    customDrawMode = 'center';
    if (typeof renderLayerList === 'function') renderLayerList();
    const spec = normSpec(
      {
        family: 'ai_code',
        variant: '1 layer',
        bg: p.bg || 'green',
        palette: [p.pri, p.sec, p.acc, '#38bdf8'],
        titleBase: p.title,
        keywords: p.kws,
        topicName: p.title,
      },
      p.cat
    );
    applySpec(spec, true);
    setEngineBadge('ai', 'Sample Preset');
    showToast(`Loaded editable preset: ${p.title}`, 'ok');
  }
  if ($('samplePresetSelect')) {
    $('samplePresetSelect').addEventListener('change', (e) => loadSamplePreset(e.target.value));
  }

  /* ================================================================
     CHROMA-SAFE MICRO-GRAIN (EXPORT ONLY — HOLDS 60/35 MBPS BITRATE)
  ================================================================ */
  let __exportFrameIdx = -1;
  const __grainCache = {};
  function getGrainTile(hex) {
    if (__grainCache[hex]) return __grainCache[hex];
    const n = parseInt(hex.replace('#', ''), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const adj = (v, dir) => Math.max(0, Math.min(255, v + dir));
    const dr = r > 127 ? -2 : 2;
    const dg = g > 127 ? -2 : 2;
    const db = b > 127 ? -2 : 2;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    const img = x.createImageData(128, 128);
    let seed = 1337;
    const nextBit = () => { seed = (seed * 16807) % 2147483647; return (seed & 1) === 1; };
    for (let i = 0; i < 128 * 128; i++) {
      const alt = nextBit();
      img.data[i * 4] = alt ? adj(r, dr) : r;
      img.data[i * 4 + 1] = alt ? adj(g, dg) : g;
      img.data[i * 4 + 2] = alt ? adj(b, db) : b;
      img.data[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return (__grainCache[hex] = cv);
  }

  /* ================================================================
     FRAME RENDERING PIPELINE
  ================================================================ */
  function renderFrame(target, W, H, t01) {
    ctx = target;
    CURK = { t: t01, d: state.duration, s: t01 * state.duration };
    const spec = state.spec;
    if (!spec) return;
    PAL = {
      a: state.palette[0],
      b: state.palette[1],
      c: state.palette[2],
      e: state.palette[3],
      d: '#0f172a',
      l: '#ffffff',
      m: '#cbd5e1',
      w: '#9a6b4b',
      bg: state.bg,
    };
    ctx.setTransform(W / LW, 0, 0, H / LH, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    const bgHex = state.bg === 'scene' ? '#000000' : (BG_HEX[state.bg] || '#00FF00');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, LW, LH);
    if (__exportFrameIdx >= 0 && state.bg !== 'scene') {
      const pat = ctx.createPattern(getGrainTile(bgHex), 'repeat');
      if (pat) {
        const ox = (__exportFrameIdx * 37) % 128;
        const oy = (__exportFrameIdx * 53) % 128;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.fillStyle = pat;
        ctx.fillRect(-ox, -oy, LW, LH);
        ctx.restore();
      }
    }
    ctx.save();
    if (!SCENE_FAMS.includes(spec.family) && spec.family !== 'transition' && !(spec.family === 'character' && state.bg === 'scene')) {
      const baseY = state.layout === 'lowerThird' ? LH * 0.72 : LH / 2;
      ctx.translate(LW / 2 + state.offX * LW, baseY + state.offY * LH);
      if (state.rotDeg !== 0) ctx.rotate((state.rotDeg * Math.PI) / 180);
      ctx.scale(state.scale, state.scale);
      ctx.translate(-LW / 2, -LH / 2);
    }
    const s2 = Object.assign({}, spec, { bg: state.bg });
    try {
      FAM[spec.family](s2);
    } catch (e) {
      console.error('Render error:', e);
    }
    // PREVIEW-ONLY tight bounding box, corner handles & name tag for hovered/selected editable layer (NEVER rendered in MP4 export!)
    if (__exportFrameIdx < 0 && state.showLayerGuides && spec.family === 'ai_code' && state.layers.length) {
      const drawGuideBox = (lr, isSelected) => {
        if (!lr || !lr.visible) return;
        const box = getLayerScreenBbox(lr, t01);
        if (!box) return;
        ctx.save();
        ctx.setTransform(W / LW, 0, 0, H / LH, 0, 0);
        ctx.strokeStyle = isSelected ? 'rgba(59, 130, 246, 0.95)' : 'rgba(96, 165, 250, 0.55)';
        ctx.lineWidth = isSelected ? 2.5 : 1.75;
        ctx.setLineDash(isSelected ? [9, 6] : [5, 5]);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.setLineDash([]);
        if (isSelected) {
          const hs = 8;
          ctx.fillStyle = '#3b82f6';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]].forEach(([hx, hy]) => {
            ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
            ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
          });
        }
        // Small crisp layer name pill above top-left corner
        const label = String(lr.name || 'Layer').slice(0, 24);
        ctx.font = '600 13px Inter, sans-serif';
        const tw = ctx.measureText(label).width;
        const pillW = tw + 14;
        const pillH = 22;
        const py = box.y >= pillH + 6 ? box.y - pillH - 4 : box.y + 4;
        ctx.fillStyle = isSelected ? 'rgba(37, 99, 235, 0.94)' : 'rgba(15, 23, 42, 0.86)';
        ctx.fillRect(box.x, py, pillW, pillH);
        ctx.fillStyle = '#f8fafc';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, box.x + 7, py + pillH / 2 + 0.5);
        ctx.restore();
      };
      ctx.restore();
      if (state.hoveredLayerId && state.hoveredLayerId !== state.selectedLayerId) {
        const hLr = state.layers.find((l) => l.id === state.hoveredLayerId);
        if (hLr) drawGuideBox(hLr, false);
      }
      if (state.selectedLayerId) {
        const sLr = state.layers.find((l) => l.id === state.selectedLayerId);
        if (sLr) drawGuideBox(sLr, true);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      return;
    }
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ================================================================
     SEO METADATA SYNC (STRICTLY 55–70 CHARS, ZERO TRAILING NUMBERS)
  ================================================================ */
  const TITLE_BUZZWORD_RE =
    /\b(ai\s*generated|ai\s*powered|ai|artificial\s*intelligence|midjourney|gemini|chatgpt|dalle|stable\s*diffusion|render|rendered|rendering|3d\s*render|octane|unreal|blender|4k|8k|uhd|full\s*hd|hd|1080p|2160p|fps|30fps|60fps|mp4|mov|webm|video\s*asset|stock\s*footage|royalty\s*free|prompt|canvas|shader|script|code\s*generated|generator|generated)\b/gi;

  function stripTitleBuzzwordsAndNumbers(str) {
    return String(str || '')
      .replace(/[^a-zA-Z0-9\s]+/g, ' ')
      .replace(TITLE_BUZZWORD_RE, ' ')
      // Strip trailing standalone numbers or version suffixes (e.g. "...Background 4", "Scene 02")
      .replace(/\b\d+\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ')
      .replace(/\s+\d+\s*$/g, '')
      .trim();
  }

  function sanitizeCsvTitle(str) {
    let cleaned = stripTitleBuzzwordsAndNumbers(str);
    if (cleaned.length > 70) {
      cleaned = cleaned.slice(0, 70).replace(/\s+\S*$/, '').trim();
    }
    return cleaned.replace(/\s+\d+\s*$/g, '').trim();
  }

  function buildCleanStockTitle(rawBase, bg, catName) {
    const bgPhrase = {
      green: 'on Green Screen',
      blue: 'on Blue Screen',
      black: 'on Black Backdrop',
      white: 'on White Backdrop',
      scene: 'Seamless Loop',
    }[bg] || 'on Green Screen';

    let base = stripTitleBuzzwordsAndNumbers(rawBase) || stripTitleBuzzwordsAndNumbers(`${catName || 'Digital Workflow'} Motion Graphic`);
    // Avoid duplicating the bgPhrase if already present
    base = base
      .replace(/\b(on\s+green\s+screen|on\s+blue\s+screen|on\s+black\s+background|on\s+black\s+backdrop|on\s+white\s+background|on\s+white\s+backdrop|green\s+screen|blue\s+screen|seamless\s+loop|background)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!base) base = 'Commercial Workflow Motion Graphic';

    const trimWordsTo = (txt, maxLen) => {
      if (txt.length <= maxLen) return txt;
      const cut = txt.slice(0, maxLen);
      const lastSp = cut.lastIndexOf(' ');
      return (lastSp > 12 ? cut.slice(0, lastSp) : cut).trim();
    };

    const maxBase = Math.max(18, 70 - bgPhrase.length - 1);
    let candidate = `${trimWordsTo(base, maxBase)} ${bgPhrase}`.replace(/\s+/g, ' ').trim();

    // Pad cleanly with descriptive buyer-focused phrases until strictly inside 55–70 chars
    const fillers = [
      'Seamless Looping Vector Motion Graphic',
      'Clean Seamless Vector Motion Graphic',
      'Smooth Seamless Vector Overlay Loop',
      'Animated Flat Vector Motion Graphic',
      'Modern Seamless Motion Graphic Loop',
      'Clean Flat Design Motion Overlay',
      'Smooth Looping Motion Graphic',
      'Clean Animated Vector Overlay',
      'Seamless Vector Motion Loop',
      'Modern Motion Graphic Loop',
      'Seamless Motion Overlay',
      'Clean Animated Loop',
      'Seamless Loop Visual',
      'Motion Graphic Loop',
      'Animated Overlay',
      'Seamless Motion',
      'Clean Graphic',
      'Looping Icon',
    ];

    if (candidate.length < 55) {
      let best = candidate;
      for (const f of fillers) {
        const attempt = `${base} ${f} ${bgPhrase}`.replace(/\s+/g, ' ').trim();
        if (attempt.length >= 55 && attempt.length <= 70) {
          best = attempt;
          break;
        }
        const shortAttempt = `${trimWordsTo(base, maxBase)} ${f}`.replace(/\s+/g, ' ').trim();
        if (shortAttempt.length >= 55 && shortAttempt.length <= 70) {
          best = shortAttempt;
          break;
        }
      }
      if (best.length < 55) {
        const suffixPool = ['Seamless Looping Vector', 'Clean Motion Graphic', 'Flat Design Overlay', 'Animated Graphic', 'Modern Vector Loop', 'Motion Overlay', 'Graphic Design', 'Clean Vector', 'Smooth Loop'];
        let cur = candidate;
        for (const s of suffixPool) {
          if (cur.length >= 55) break;
          const next = `${cur} ${s}`.replace(/\s+/g, ' ').trim();
          if (next.length <= 70) cur = next;
        }
        best = cur;
      }
      candidate = best;
    }

    // Final hard guarantee: <= 70 chars, clean word boundary, zero trailing digits
    candidate = trimWordsTo(candidate, 70).replace(/\s+\d+\s*$/g, '').trim();
    if (candidate.length < 55) {
      const words = ['Animated', 'Seamless', 'Looping', 'Clean', 'Modern', 'Vector', 'Motion', 'Graphic', 'Design', 'Overlay'];
      for (const w of words) {
        if (candidate.length >= 55) break;
        if (!new RegExp(`\\b${w}\\b`, 'i').test(candidate) && candidate.length + 1 + w.length <= 70) {
          candidate = `${candidate} ${w}`;
        }
      }
    }
    return candidate.replace(/\s+\d+\s*$/g, '').trim();
  }

  function syncSeo() {
    const bgKw = {
      green: ['green screen', 'chroma key', 'green background', 'isolated'],
      blue: ['blue screen', 'chroma key', 'blue background', 'isolated'],
      black: ['black background', 'luma matte', 'isolated on black', 'overlay'],
      white: ['white background', 'isolated on white', 'clean background', 'cutout'],
      scene: ['seamless loop', 'background', 'looping'],
    }[state.bg];
    const catName = $('catSel').value.split('|')[1] || '';
    const title = buildCleanStockTitle(state.conceptTitleBase || 'Animated Vector Graphic', state.bg, catName);
    $('seoTitle').value = title;
    const catKw = catName
      .toLowerCase()
      .split(/\s+and\s+|\s+/)
      .filter((w) => w.length > 2 && w !== 'the');
    const banned = new Set([
      'mastercard', 'visa', 'youtube', 'netflix', 'apple', 'the',
      'video asset', 'asset', 'ai', 'ai generated', 'midjourney', 'gemini', 'render', '3d render',
    ]);
    const all = [...state.baseKeywords.slice(0, 14), ...bgKw, 'seamless loop', 'motion graphics', 'animation', ...catKw, ...state.baseKeywords.slice(14)];
    const out = [];
    const seen = new Set();
    for (const k of all) {
      const w = String(k).toLowerCase().replace(/[^a-z0-9\s-]+/g, '').trim();
      if (w && !seen.has(w) && !banned.has(w) && !/^video asset\s*\d*$/i.test(w)) {
        seen.add(w);
        out.push(w);
      }
      if (out.length >= 45) break; // Optimal 25–45 relevant keywords (max 49)
    }
    $('seoKw').value = out.join(', ');
    updateSeoCounts();
    checkClash();
  }

  function getExportSeq() {
    const n = parseInt(lsGet('klorix_export_seq_v1', '1'), 10);
    return Number.isFinite(n) && n >= 1 ? n : 1;
  }
  function nextExportSeq() {
    const n = getExportSeq();
    lsSet('klorix_export_seq_v1', String(n + 1));
    return n;
  }

  // Strictly <= 30 characters including ".mp4" (e.g. c19-cloud-sync-01.mp4)
  function buildVideoFileName(catId, catName, title, seqNum) {
    const cid = String(catId || '19').padStart(2, '0');
    const seq = String(seqNum != null ? seqNum : getExportSeq()).padStart(2, '0').slice(-3);
    const prefix = `c${cid}-`;
    const suffix = `-${seq}.mp4`;
    const maxSlug = Math.max(4, 30 - prefix.length - suffix.length);
    const slug = String(title || catName || 'motion')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxSlug)
      .replace(/-+$/g, '') || 'clip';
    return `${prefix}${slug}${suffix}`.slice(0, 30);
  }

  function getCsvRows() {
    try {
      const raw = lsGet('klorix_video_csv_v1', '[]');
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function updateCsvCount() {
    const el = $('csvCount');
    if (el) el.textContent = String(getCsvRows().length);
  }
  function addCsvRow(row) {
    const rows = getCsvRows().filter((r) => r.Filename !== row.Filename);
    rows.push(row);
    lsSet('klorix_video_csv_v1', JSON.stringify(rows.slice(-500)));
    updateCsvCount();
  }
  function csvCell(val) {
    const s = String(val == null ? '' : val);
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function exportSessionCsv() {
    const rows = getCsvRows();
    if (!rows.length) {
      showToast('No exported videos in CSV queue yet. Download an MP4 first.', 'info');
      return;
    }
    const header = 'Filename,Title,Keywords,Category,Releases';
    const body = rows.map((r) =>
      [csvCell(r.Filename), csvCell(sanitizeCsvTitle(r.Title)), csvCell(r.Keywords), r.Category, ''].join(',')
    );
    const csv = [header, ...body].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `klorix-stock-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    showToast(`Exported Adobe Stock CSV (${rows.length} rows)`, 'ok');
  }
  if ($('csvExportBtn')) $('csvExportBtn').onclick = exportSessionCsv;
  if ($('csvClearBtn')) {
    $('csvClearBtn').onclick = () => {
      lsSet('klorix_video_csv_v1', '[]');
      updateCsvCount();
      showToast('Session CSV queue cleared.', 'info');
    };
  }

  function updateStockGuideAndFileName() {
    const [catId, catName] = ($('catSel').value || '19|Technology').split('|');
    const title = $('seoTitle').value.trim();
    const fnEl = $('fileNamePreview');
    if (fnEl) {
      const fn = buildVideoFileName(catId, catName, title);
      fnEl.textContent = `File (${fn.length}/30): ${fn}`;
    }
    const gCat = $('guideCat');
    if (gCat) gCat.textContent = `#${catId} — ${catName}`;
    const gAi = $('guideGenAi');
    if (gAi) gAi.innerHTML = '<span class="guide-pill uncheck">Unchecked</span>';
    const gFic = $('guideFictional');
    if (gFic) gFic.innerHTML = '<span class="guide-pill uncheck">Unchecked</span>';
    const gRel = $('guideRelease');
    if (gRel) gRel.innerHTML = '<span class="guide-pill no">No</span>';
  }

  function updateSeoCounts() {
    const tVal = $('seoTitle').value.trim();
    const t = tVal.length;
    const endsWithNum = /\d\s*$/.test(tVal);
    const k = $('seoKw')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean).length;
    $('titleCount').textContent = `${t}/70${endsWithNum ? ' (no #)' : ''}`;
    $('titleCount').className = 'mono ' + (t > 70 || endsWithNum ? 'bad' : t < 55 ? 'am' : 'ok');
    $('kwCount').textContent = k + '/49';
    $('kwCount').className = 'mono ' + (k > 49 || k < 25 ? 'bad' : 'ok');
    updateStockGuideAndFileName();
  }

  $('seoTitle').oninput = updateSeoCounts;
  $('seoKw').oninput = updateSeoCounts;
  $('catSel').onchange = () => {
    const [i, n] = $('catSel').value.split('|');
    $('catLabel').textContent = `Category #${i} · ${n}`;
    syncSeo();
  };
  $('copyMeta').onclick = async (e) => {
    try {
      await navigator.clipboard.writeText($('seoTitle').value + '\n\n' + $('seoKw').value);
      const orig = e.currentTarget.textContent;
      e.currentTarget.textContent = 'Copied to Clipboard';
      setTimeout(() => { e.currentTarget.textContent = orig; }, 1400);
    } catch {
      showToast('Clipboard blocked — copy manually from the fields.', 'bad');
    }
  };
  function checkClash() {
    $('clashWarn').classList.toggle('hidden', !state.palette.some((c) => isStrictChromaClash(c, state.bg)));
  }

  /* ================================================================
     STAGE & CUSTOMIZATION CONTROLS
  ================================================================ */
  function setBgButtons() {
    document.querySelectorAll('#bgBtns button').forEach((b) => {
      b.classList.toggle('on', b.dataset.bg === state.bg);
      const sp = state.spec;
      const sceneOnly = sp && SCENE_FAMS.includes(sp.family);
      const sceneOk = sp && ['character', 'landscape', 'background'].includes(sp.family);
      b.disabled = (sceneOnly && b.dataset.bg !== 'scene') || (!sceneOk && b.dataset.bg === 'scene');
    });
  }

  document.querySelectorAll('#bgBtns button').forEach((b) => {
    b.onclick = () => {
      state.bg = b.dataset.bg;
      if (state.spec) state.spec.bg = state.bg;
      if ((state.bg === 'green' || state.bg === 'blue') && state.palette.some((c) => isStrictChromaClash(c, state.bg))) {
        state.palette = enforceChromaSafePalette(state.palette, state.bg);
        ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => { $(id).value = state.palette[i]; });
      }
      setBgButtons();
      syncSeo();
    };
  });

  ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
    $(id).oninput = (e) => {
      state.palette[i] = e.target.value;
      checkClash();
    };
  });

  $('palBtn').onclick = () => {
    state.palette = enforceChromaSafePalette(safePalette(state.bg === 'scene' ? 'any' : state.bg), state.bg);
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => { $(id).value = state.palette[i]; });
    checkClash();
  };

  $('styleSel').innerHTML = STYLES.map((s) => `<option value="${s}">${s.charAt(0).toUpperCase() + s.slice(1)} style</option>`).join('');
  $('animSel').innerHTML = ANIMS.map((a) => `<option value="${a}">${ANIM_WORD[a]} motion</option>`).join('');
  $('styleSel').onchange = (e) => {
    if (!state.spec) return;
    state.spec.style = e.target.value;
    const m = buildMeta(state.spec);
    state.conceptTitleBase = m.title;
    syncSeo();
  };
  $('animSel').onchange = (e) => {
    if (!state.spec) return;
    state.spec.anim = e.target.value;
    const m = buildMeta(state.spec);
    state.conceptTitleBase = m.title;
    syncSeo();
  };

  function updatePosLabels() {
    $('scaleVal').textContent = $('scaleR').value + '%';
    $('xVal').textContent = $('xR').value;
    $('yVal').textContent = $('yR').value;
    $('rotVal').textContent = $('rotR').value + '°';
  }
  ['scaleR', 'xR', 'yR', 'rotR'].forEach((id) => {
    $(id).oninput = () => {
      state.scale = $('scaleR').value / 100;
      state.offX = $('xR').value / 100;
      state.offY = $('yR').value / 100;
      state.rotDeg = Number($('rotR').value) || 0;
      updatePosLabels();
    };
  });
  $('resetPosBtn').onclick = () => {
    state.scale = 1;
    state.offX = 0;
    state.offY = 0;
    state.rotDeg = 0;
    $('scaleR').value = 100;
    $('xR').value = 0;
    $('yR').value = 0;
    $('rotR').value = 0;
    updatePosLabels();
  };
  document.querySelectorAll('.nudge-btn').forEach((b) => {
    b.addEventListener('click', () => {
      const [dx, dy] = (b.dataset.nudge || '0,0').split(',').map(Number);
      $('xR').value = Math.max(-40, Math.min(40, Number($('xR').value) + dx));
      $('yR').value = Math.max(-40, Math.min(40, Number($('yR').value) + dy));
      state.offX = Number($('xR').value) / 100;
      state.offY = Number($('yR').value) / 100;
      updatePosLabels();
    });
  });
  if ($('layoutSelect')) {
    $('layoutSelect').addEventListener('change', (e) => {
      state.layout = e.target.value === 'lowerThird' ? 'lowerThird' : 'center';
    });
  }

  $('remixBtn').onclick = () => {
    if (!state.spec) return;
    const s = Object.assign({}, state.spec, {
      seed: Math.floor(Math.random() * 1e9),
      palette: safePalette(state.bg === 'scene' ? 'any' : state.bg),
    });
    if (s.family === 'icon') {
      s.anim = ANIMS[Math.floor(Math.random() * ANIMS.length)];
      s.style = ['flat', 'glossy', 'line', 'badge'][Math.floor(Math.random() * 4)];
      s.titleBase = '';
    }
    s.icons = s.icons.slice(1).concat(s.icons[0]);
    if (s.family === 'icon') s.icons = [state.spec.icons[0], ...s.icons.filter((n) => n !== state.spec.icons[0])];
    applySpec(
      normSpec(
        Object.assign(s, {
          titleBase: s.family === 'icon' ? '' : s.titleBase,
          keywords: s.family === 'icon' ? [] : s.keywords,
        }),
        s.cat
      ),
      false
    );
  };

  $('resSel').onchange = (e) => {
    const [w, h] = e.target.value.split('x').map(Number);
    state.width = w;
    state.height = h;
    if ($('renderBtn')) {
      $('renderBtn').textContent =
        w === 3840 ? 'Download 4K MP4 (60 Mbps CBR · XMP ✓)' : 'Download 1080p MP4 (35 Mbps CBR · XMP ✓)';
    }
    syncSeo();
  };
  $('fpsSel').onchange = (e) => {
    state.fps = +e.target.value;
    updateStockGuideAndFileName();
  };
  $('durSel').onchange = (e) => {
    state.duration = +e.target.value;
    state.time = 0;
    updateStockGuideAndFileName();
  };
  $('playBtn').onclick = (e) => {
    state.playing = !state.playing;
    e.currentTarget.textContent = state.playing ? 'Pause' : 'Play';
  };
  $('stepBackBtn').onclick = () => {
    state.playing = false;
    $('playBtn').textContent = 'Play';
    state.time = (state.time - 1 / state.fps + state.duration) % state.duration;
  };
  $('stepFwdBtn').onclick = () => {
    state.playing = false;
    $('playBtn').textContent = 'Play';
    state.time = (state.time + 1 / state.fps) % state.duration;
  };
  $('scrub').oninput = (e) => {
    state.playing = false;
    $('playBtn').textContent = 'Play';
    state.time = (e.target.value / 1000) * state.duration;
  };

  let lastPerf = performance.now();
  function previewLoop(now) {
    const dt = (now - lastPerf) / 1000;
    lastPerf = now;
    if (state.playing) state.time = (state.time + dt) % state.duration;
    const t = state.time / state.duration;
    renderFrame(stageCtx, stage.width, stage.height, t);
    $('scrub').value = Math.round(t * 1000);
    $('timeLbl').textContent = `${state.time.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    requestAnimationFrame(previewLoop);
  }

  /* ================================================================
     MP4 BINARY XMP UUID & UDTA METADATA INJECTOR + VERIFIER
  ================================================================ */
  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder();

  function xmlEscape(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function writeBox(typeStr, payloadUint8) {
    const totalSize = 8 + payloadUint8.byteLength;
    const buf = new Uint8Array(totalSize);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, totalSize, false);
    for (let i = 0; i < 4; i++) buf[4 + i] = typeStr.charCodeAt(i);
    buf.set(payloadUint8, 8);
    return buf;
  }

  function concatUint8Arrays(arrays) {
    const totalLen = arrays.reduce((acc, a) => acc + a.byteLength, 0);
    const out = new Uint8Array(totalLen);
    let offset = 0;
    for (const a of arrays) {
      out.set(a, offset);
      offset += a.byteLength;
    }
    return out;
  }

  function buildItunesDataAtom(fourCC, strValue) {
    const strBytes = textEncoder.encode(strValue);
    const dataPayload = new Uint8Array(8 + strBytes.byteLength);
    const dv = new DataView(dataPayload.buffer);
    dv.setUint32(0, 1, false);
    dv.setUint32(4, 0, false);
    dataPayload.set(strBytes, 8);
    const dataBox = writeBox('data', dataPayload);
    return writeBox(fourCC, dataBox);
  }

  function buildUdtaBox(title, keywordsArray, categoryName, categoryId) {
    const hdlrPayload = new Uint8Array(25);
    const hdlrDv = new DataView(hdlrPayload.buffer);
    hdlrDv.setUint32(0, 0, false);
    hdlrDv.setUint32(4, 0, false);
    hdlrPayload[8] = 'm'.charCodeAt(0);
    hdlrPayload[9] = 'd'.charCodeAt(0);
    hdlrPayload[10] = 'i'.charCodeAt(0);
    hdlrPayload[11] = 'r'.charCodeAt(0);
    hdlrPayload[12] = 'a'.charCodeAt(0);
    hdlrPayload[13] = 'p'.charCodeAt(0);
    hdlrPayload[14] = 'p'.charCodeAt(0);
    hdlrPayload[15] = 'l'.charCodeAt(0);
    const hdlrBox = writeBox('hdlr', hdlrPayload);

    const namAtom = buildItunesDataAtom('\xA9nam', title);
    const descAtom = buildItunesDataAtom('desc', title);
    const keywAtom = buildItunesDataAtom('keyw', keywordsArray.join(', '));
    const grpAtom = buildItunesDataAtom('\xA9grp', categoryName);
    const catgAtom = buildItunesDataAtom('catg', `${categoryId}:${categoryName}`);

    const ilstBox = writeBox('ilst', concatUint8Arrays([namAtom, descAtom, keywAtom, grpAtom, catgAtom]));
    const metaHeader = new Uint8Array(4);
    const metaBox = writeBox('meta', concatUint8Arrays([metaHeader, hdlrBox, ilstBox]));
    return writeBox('udta', metaBox);
  }

  function buildXmpUuidBox(title, keywordsArray, categoryName, categoryId) {
    const escapedTitle = xmlEscape(title);
    const escapedCat = xmlEscape(categoryName);
    const escapedCatId = xmlEscape(categoryId);
    const kwItems = keywordsArray.map((k) => `            <rdf:li>${xmlEscape(k)}</rdf:li>`).join('\n');

    const xmpXml = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Klorix Stock Motion Studio">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
        xmlns:dc="http://purl.org/dc/elements/1.1/"
        xmlns:xmp="http://ns.adobe.com/xap/1.0/"
        xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
        xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">
      <xmp:CreatorTool>Klorix Stock Motion Studio</xmp:CreatorTool>
      <photoshop:Category>${escapedCat}</photoshop:Category>
      <photoshop:SupplementalCategories>
        <rdf:Bag>
          <rdf:li>${escapedCat}</rdf:li>
          <rdf:li>ADOBE_STOCK_CATEGORY_ID:${escapedCatId}</rdf:li>
        </rdf:Bag>
      </photoshop:SupplementalCategories>
      <Iptc4xmpCore:SubjectCode>
        <rdf:Bag>
          <rdf:li>${escapedCatId}</rdf:li>
        </rdf:Bag>
      </Iptc4xmpCore:SubjectCode>
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapedTitle}</rdf:li>
        </rdf:Alt>
      </dc:title>
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escapedTitle}</rdf:li>
        </rdf:Alt>
      </dc:description>
      <dc:subject>
        <rdf:Bag>
${kwItems}
        </rdf:Bag>
      </dc:subject>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

    const xmpBytes = textEncoder.encode(xmpXml);
    const adobeXmpUuid = new Uint8Array([
      0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8,
      0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac,
    ]);
    return writeBox('uuid', concatUint8Arrays([adobeXmpUuid, xmpBytes]));
  }

  function injectAdobeStockMetadata(mp4ArrayBuffer, title, keywordsArray, categoryName, categoryId) {
    const src = new Uint8Array(mp4ArrayBuffer);
    const dv = new DataView(mp4ArrayBuffer);
    let offset = 0;
    let mdatOffset = -1;
    let moovOffset = -1;
    let moovSize = 0;

    while (offset + 8 <= src.byteLength) {
      let size = dv.getUint32(offset, false);
      const type = String.fromCharCode(src[offset + 4], src[offset + 5], src[offset + 6], src[offset + 7]);
      let headerSize = 8;
      if (size === 1) {
        const high = dv.getUint32(offset + 8, false);
        const low = dv.getUint32(offset + 12, false);
        size = high * 4294967296 + low;
        headerSize = 16;
      } else if (size === 0) {
        size = src.byteLength - offset;
      }
      if (type === 'mdat') mdatOffset = offset;
      if (type === 'moov') {
        moovOffset = offset;
        moovSize = size;
      }
      if (size < headerSize) break;
      offset += size;
    }

    if (moovOffset === -1 || mdatOffset === -1 || mdatOffset > moovOffset) {
      throw new Error('MP4 structure error: mdat must precede moov (fastStart: false required).');
    }

    const udtaBox = buildUdtaBox(title, keywordsArray, categoryName, categoryId);
    const xmpUuidBox = buildXmpUuidBox(title, keywordsArray, categoryName, categoryId);

    const beforeMoov = src.subarray(0, moovOffset);
    const moovBytes = src.subarray(moovOffset, moovOffset + moovSize);
    const afterMoov = src.subarray(moovOffset + moovSize);

    const newMoov = new Uint8Array(moovSize + udtaBox.byteLength);
    newMoov.set(moovBytes, 0);
    newMoov.set(udtaBox, moovSize);
    new DataView(newMoov.buffer).setUint32(0, newMoov.byteLength, false);

    return concatUint8Arrays([beforeMoov, newMoov, afterMoov, xmpUuidBox]).buffer;
  }

  function verifyMp4(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const dv = new DataView(arrayBuffer);
    const expectedUuid = [
      0xbe, 0x7a, 0xcf, 0xcb, 0x97, 0xa9, 0x42, 0xe8,
      0x9c, 0x71, 0x99, 0x94, 0x91, 0xe3, 0xaf, 0xac,
    ];
    const readType = (pos) =>
      String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
    const readSize = (pos, end) => {
      let s = dv.getUint32(pos, false);
      let hdr = 8;
      if (s === 1 && pos + 16 <= end) {
        s = dv.getUint32(pos + 8, false) * 4294967296 + dv.getUint32(pos + 12, false);
        hdr = 16;
      } else if (s === 0) {
        s = end - pos;
      }
      return { size: s, hdr };
    };

    let offset = 0;
    const topBoxes = [];
    let foundXmp = false;
    let foundUdta = false;
    let foundIlst = false;
    let foundAudio = false;
    const ilstTags = [];
    let extractedTitle = '';
    let extractedKws = [];
    let extractedCat = '';
    let extractedCatId = '';

    while (offset + 8 <= bytes.byteLength) {
      const { size, hdr } = readSize(offset, bytes.byteLength);
      const type = readType(offset);
      const boxEnd = Math.min(bytes.byteLength, offset + size);
      topBoxes.push(type);

      // Parse moov children to verify udta/meta/ilst AND confirm muted audio (zero 'soun' track)
      if (type === 'moov') {
        const moovSlice = textDecoder.decode(bytes.subarray(offset, boxEnd));
        if (moovSlice.includes('soun')) foundAudio = true;
        let p = offset + hdr;
        while (p + 8 <= boxEnd) {
          const ch = readSize(p, boxEnd);
          const chType = readType(p);
          const chEnd = Math.min(boxEnd, p + ch.size);
          if (chType === 'udta') {
            foundUdta = true;
            let u = p + ch.hdr;
            while (u + 8 <= chEnd) {
              const mb = readSize(u, chEnd);
              if (readType(u) === 'meta') {
                // meta is a full box (+4 version/flags)
                let mp = u + mb.hdr + 4;
                const mEnd = Math.min(chEnd, u + mb.size);
                while (mp + 8 <= mEnd) {
                  const sub = readSize(mp, mEnd);
                  if (readType(mp) === 'ilst') {
                    foundIlst = true;
                    let ip = mp + sub.hdr;
                    const iEnd = Math.min(mEnd, mp + sub.size);
                    while (ip + 8 <= iEnd) {
                      const atom = readSize(ip, iEnd);
                      ilstTags.push(readType(ip).replace('\xA9', '©'));
                      if (atom.size < 8) break;
                      ip += atom.size;
                    }
                  }
                  if (sub.size < 8) break;
                  mp += sub.size;
                }
              }
              if (mb.size < 8) break;
              u += mb.size;
            }
          }
          if (ch.size < 8) break;
          p += ch.size;
        }
      }

      if (type === 'uuid' && size > 24) {
        let uuidMatch = true;
        for (let i = 0; i < 16; i++) {
          if (bytes[offset + 8 + i] !== expectedUuid[i]) { uuidMatch = false; break; }
        }
        if (uuidMatch) {
          const xmlStr = textDecoder.decode(bytes.subarray(offset + 24, boxEnd));
          if (xmlStr.includes('x:xmpmeta')) {
            foundXmp = true;
            const tMatch = xmlStr.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/);
            if (tMatch) extractedTitle = tMatch[1];
            const cMatch = xmlStr.match(/<photoshop:Category>([\s\S]*?)<\/photoshop:Category>/);
            if (cMatch) extractedCat = cMatch[1];
            const idMatch = xmlStr.match(/ADOBE_STOCK_CATEGORY_ID:(\d+)/);
            if (idMatch) extractedCatId = idMatch[1];
            const sMatch = xmlStr.match(/<dc:subject>[\s\S]*?<rdf:Bag>([\s\S]*?)<\/rdf:Bag>/);
            if (sMatch) {
              const liMatches = [...sMatch[1].matchAll(/<rdf:li>([\s\S]*?)<\/rdf:li>/g)];
              extractedKws = liMatches.map((m) => m[1]);
            }
          }
        }
      }
      if (size < hdr) break;
      offset += size;
    }

    const fileSizeMB = (bytes.byteLength / (1024 * 1024)).toFixed(2);
    const reportEl = $('verifyReportBox');
    const allOk = foundXmp && foundUdta && foundIlst && !foundAudio;
    if (reportEl) {
      reportEl.innerHTML = allOk
        ? `
          <div class="ok" style="font-weight:700">✓ VERIFIED MP4 (${fileSizeMB} MB) — ADOBE STOCK READY</div>
          <div>• Boxes: <span class="wht">${topBoxes.join(' → ')}</span></div>
          <div>• XMP UUID: <span class="ok">✓ Verified</span> · UDTA/ILST: <span class="ok">✓ (${ilstTags.join(', ')})</span></div>
          <div>• Audio: <span class="ok">Muted (0 tracks)</span> · Cat: <span class="ok">#${extractedCatId} — ${extractedCat}</span></div>
          <div>• XMP Title (${extractedTitle.length}c): <span class="cy">${extractedTitle}</span></div>
          <div>• Keywords: <span class="am">${extractedKws.length} tags embedded</span></div>
        `
        : `
          <div class="bad" style="font-weight:700">⚠ MP4 Check (${fileSizeMB} MB): XMP=${foundXmp ? '✓' : '✗'} · UDTA=${foundUdta ? '✓' : '✗'} · ILST=${foundIlst ? '✓' : '✗'} · Audio=${foundAudio ? 'PRESENT!' : 'Muted'}</div>
        `;
    }
    return { foundXmp, foundUdta, foundIlst, foundAudio, extractedTitle, extractedKws };
  }

  $('verifyFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    verifyMp4(buf);
  });

  /* ================================================================
     WEBCODECS H.264 4K (60 MBPS CBR) / 1080P (35 MBPS CBR) EXPORT
  ================================================================ */
  const yieldCh = new MessageChannel();
  function fastYield() {
    return new Promise((r) => {
      yieldCh.port1.onmessage = r;
      yieldCh.port2.postMessage(null);
    });
  }

  (function checkEncoder() {
    const c = $('encChip');
    if (typeof VideoEncoder === 'undefined') {
      c.textContent = 'WebCodecs unavailable (use Chrome/Edge)';
      c.className = 'bad';
    } else {
      c.textContent = 'H.264 CBR Ready';
      c.className = 'ok';
    }
  })();

  async function renderAndDownload() {
    if (typeof VideoEncoder === 'undefined') {
      showToast('WebCodecs is required for MP4 export. Please use Chrome or Edge.', 'bad');
      return false;
    }
    if (typeof Mp4Muxer === 'undefined') {
      showToast('MP4 muxer library failed to load. Check internet connection and reload.', 'bad');
      return false;
    }
    const W = state.width;
    const H = state.height;
    const fps = state.fps;
    const dur = state.duration;
    const total = fps * dur;
    // Constant bitrate: 60 Mbps for 4K UHD (3840x2160), 35 Mbps for 1080p HD (1920x1080)
    const bitrate = W === 3840 ? 60_000_000 : 35_000_000;
    const codec = W === 3840 ? (fps === 60 ? 'avc1.640034' : 'avc1.640033') : 'avc1.64002a';
    const [catId, catName] = $('catSel').value.split('|');
    const title = sanitizeCsvTitle($('seoTitle').value.trim()) || buildCleanStockTitle(state.conceptTitleBase, state.bg, catName);
    const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 49);

    $('renderBtn').disabled = true;
    $('hud').classList.remove('hidden');
    $('rStatus').textContent = `Encoding H.264 (${W === 3840 ? '60' : '35'} Mbps CBR)…`;
    const wasPlaying = state.playing;
    state.playing = false;

    try {
      // Strictly prefer constant bitrate (CBR) across hardware then software before any VBR fallback
      const cfgs = [
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-hardware', bitrateMode: 'constant', avc: { format: 'avc' } },
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'no-preference', bitrateMode: 'constant', avc: { format: 'avc' } },
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-software', bitrateMode: 'constant', avc: { format: 'avc' } },
        { codec: 'avc1.640034', width: W, height: H, bitrate, framerate: fps, bitrateMode: 'constant', avc: { format: 'avc' } },
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-hardware', avc: { format: 'avc' } },
        { codec, width: W, height: H, bitrate, framerate: fps },
      ];
      let cfg = null;
      for (const c of cfgs) {
        try {
          if ((await VideoEncoder.isConfigSupported(c)).supported) {
            cfg = c;
            break;
          }
        } catch {
          // try next codec config
        }
      }
      if (!cfg) throw new Error(`H.264 at ${W}×${H} is not supported on this device. Switch to 1080p.`);

      const activeModeLabel = cfg.bitrateMode === 'constant' ? `CBR ${bitrate / 1e6} Mbps` : `Target ${bitrate / 1e6} Mbps`;

      // Video-only MP4 (strictly muted audio — no audio track created)
      const muxer = new Mp4Muxer.Muxer({
        target: new Mp4Muxer.ArrayBufferTarget(),
        video: { codec: 'avc', width: W, height: H, frameRate: fps },
        fastStart: false,
      });
      let encErr = null;
      const enc = new VideoEncoder({
        output: (ch, meta) => muxer.addVideoChunk(ch, meta),
        error: (e) => { encErr = e; },
      });
      enc.configure(cfg);

      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const cx = cv.getContext('2d', { alpha: false });
      const t0 = performance.now();
      // Keyframe every 10 frames for crisp Adobe Stock scrubbing and low-latency seeking
      const kfi = 10;

      for (let i = 0; i < total; i++) {
        if (encErr) throw encErr;
        __exportFrameIdx = i;
        renderFrame(cx, W, H, i / total);
        const fr_ = new VideoFrame(cv, {
          timestamp: Math.round((i * 1e6) / fps),
          duration: Math.round(1e6 / fps),
        });
        enc.encode(fr_, { keyFrame: i % kfi === 0 });
        fr_.close();
        while (enc.encodeQueueSize > 24) await fastYield();
        if (i % 10 === 0 || i === total - 1) {
          const pct = Math.round(((i + 1) / total) * 100);
          const el = (performance.now() - t0) / 1000;
          const rate = (i + 1) / Math.max(0.05, el);
          $('rPct').textContent = pct + '%';
          $('rBar').style.width = pct + '%';
          $('rFrame').textContent = `Frame ${i + 1} / ${total}`;
          $('rEta').textContent = `${Math.round(rate)} fps · ETA ${((total - i - 1) / rate).toFixed(0)}s`;
          await fastYield();
        }
      }

      $('rStatus').textContent = 'Embedding XMP UUID & udta/ilst metadata…';
      await enc.flush();
      if (encErr) throw encErr;
      try { enc.close(); } catch { /* already closed */ }
      muxer.finalize();

      const out = injectAdobeStockMetadata(muxer.target.buffer, title, kws, catName, catId);
      const vReport = verifyMp4(out);

      const seqNum = nextExportSeq();
      const name = buildVideoFileName(catId, catName, title, seqNum);
      const cleanTitle = sanitizeCsvTitle(title);

      // Pre-download QC checks
      const qcIssues = [];
      if (W < 1920 || H < 1080) qcIssues.push('Low resolution');
      if (dur < 5 || dur > 20) qcIssues.push(`Duration ${dur}s outside 5–20s`);
      if (total !== fps * dur) qcIssues.push('Frame count mismatch');
      if (name.length > 30) qcIssues.push(`Filename ${name.length} > 30 chars`);
      if (kws.length > 49) qcIssues.push(`Keywords ${kws.length} > 49`);
      if (cleanTitle.length < 55 || cleanTitle.length > 70) qcIssues.push(`Title ${cleanTitle.length} chars (target 55–70)`);
      if (/\d\s*$/.test(cleanTitle)) qcIssues.push('Title ends with a digit');
      if (!vReport.foundXmp) qcIssues.push('Missing XMP UUID');
      if (!vReport.foundUdta || !vReport.foundIlst) qcIssues.push('Missing udta/ilst');
      if (vReport.foundAudio) qcIssues.push('Audio track present');

      const qcBox = $('verifyReportBox');
      if (qcBox) {
        const qcLine = qcIssues.length
          ? `<div class="am">⚠ QC: ${qcIssues.join(' · ')}</div>`
          : `<div class="ok">✓ QC Passed: ${W}×${H} · ${activeModeLabel} · kfi=${kfi}f · Muted · Title ${cleanTitle.length}c · ${kws.length} kw</div>`;
        qcBox.innerHTML += qcLine;
      }

      // Append exact matching row to Adobe Stock CSV session manifest
      addCsvRow({
        Filename: name,
        Title: cleanTitle,
        Keywords: kws.slice(0, 49).join(', '),
        Category: parseInt(catId, 10) || 19,
        Releases: '',
      });
      if (window.KlorixTracker) {
        window.KlorixTracker.logAsset({
          title: cleanTitle,
          categoryId: catId,
          categoryName: catName,
          tool: 'Vector Video',
          status: 'Exported',
        });
      }

      const url = URL.createObjectURL(new Blob([out], { type: 'video/mp4' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);

      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      $('rStatus').textContent = `✓ Done in ${sec}s (${activeModeLabel})`;
      showToast(`Downloaded ${name} (${activeModeLabel}, kfi=10f, muted) + XMP/UDTA verified`, 'ok');
      return true;
    } catch (e) {
      $('rStatus').textContent = 'Render failed: ' + (e && e.message ? e.message : 'Encoder error');
      showToast('Render error: ' + (e && e.message ? e.message : 'Encoder error'), 'bad');
      return false;
    } finally {
      __exportFrameIdx = -1;
      $('renderBtn').disabled = false;
      state.playing = wasPlaying;
    }
  }

  $('renderBtn').onclick = renderAndDownload;

  $('batchBtn').onclick = async () => {
    if (state.batchRunning) {
      state.batchCancel = true;
      $('batchBtn').textContent = 'Stopping…';
      return;
    }
    const n = Math.max(1, Math.min(50, +$('batchN').value || 1));
    state.batchRunning = true;
    state.batchCancel = false;
    $('genBtn').disabled = true;
    for (let i = 0; i < n; i++) {
      if (state.batchCancel) break;
      $('batchBtn').textContent = `Stop (${i + 1}/${n})`;
      const s = await generate();
      if (!s || state.batchCancel) break;
      await new Promise((r) => setTimeout(r, 350));
      const ok = await renderAndDownload();
      if (!ok || state.batchCancel) break;
      await new Promise((r) => setTimeout(r, 700));
    }
    state.batchRunning = false;
    state.batchCancel = false;
    $('genBtn').disabled = false;
    $('batchBtn').textContent = 'Batch Generate + Render';
  };

  /* ================================================================
     PRO IDE SHELL: RAIL, COLLAPSIBLE DRAWER, LAYERS, DRAG & TRACKER
  ================================================================ */
  let activePane = 'generate';
  function activateRailPane(pane, forceOpen = false) {
    const shell = $('proShell');
    if (!shell) return;
    if (!forceOpen && activePane === pane && !shell.classList.contains('drawer-collapsed')) {
      shell.classList.add('drawer-collapsed');
      document.querySelectorAll('.pro-rail .rail-btn').forEach((b) => b.classList.remove('active'));
      return;
    }
    shell.classList.remove('drawer-collapsed');
    activePane = pane;
    document.querySelectorAll('.pro-rail .rail-btn').forEach((b) => b.classList.toggle('active', b.dataset.pane === pane));
    document.querySelectorAll('.pro-drawer .drawer-pane').forEach((p) => p.classList.toggle('active', p.dataset.pane === pane));
  }
  document.querySelectorAll('.pro-rail .rail-btn').forEach((btn) => {
    btn.addEventListener('click', () => activateRailPane(btn.dataset.pane, false));
  });
  if ($('topTrackerChip')) {
    $('topTrackerChip').addEventListener('click', () => activateRailPane('tracker', true));
  }

  // Stage Zoom Controls
  function setStageZoom(mode) {
    state.stageZoom = mode;
    const shell = $('canvasShellPro');
    const cv = $('stage');
    if (!shell || !cv) return;
    if (mode === 'fit') {
      shell.style.width = '';
      shell.style.height = '';
      cv.style.width = '';
      cv.style.height = '';
      cv.style.maxWidth = '100%';
      cv.style.maxHeight = '100%';
    } else {
      const pct = mode === '100' ? 1 : 0.75;
      cv.style.maxWidth = 'none';
      cv.style.maxHeight = 'none';
      cv.style.width = Math.round(1280 * pct) + 'px';
      cv.style.height = Math.round(720 * pct) + 'px';
      shell.style.width = cv.style.width;
      shell.style.height = cv.style.height;
    }
  }
  if ($('stageZoomFit')) $('stageZoomFit').onclick = () => setStageZoom('fit');
  if ($('stageZoom75')) $('stageZoom75').onclick = () => setStageZoom('75');
  if ($('stageZoom100')) $('stageZoom100').onclick = () => setStageZoom('100');

  // Editable Layers Stack UI
  function syncLayerProps() {
    const sel = state.layers.find((l) => l.id === state.selectedLayerId);
    const nameEl = $('layerSelectedName');
    const colInp = $('layerColorInp');
    if (!sel) {
      if (nameEl) nameEl.textContent = state.layers.length ? 'Select a layer above' : 'No layers loaded';
      return;
    }
    if (nameEl) nameEl.textContent = sel.name;
    if (colInp && /^#[0-9a-f]{6}$/i.test(sel.color || '')) colInp.value = sel.color;
    if ($('layerXR')) $('layerXR').value = Math.round(sel.x || 0);
    if ($('layerYR')) $('layerYR').value = Math.round(sel.y || 0);
    if ($('layerScaleR')) $('layerScaleR').value = Math.round((sel.scale || 1) * 100);
    if ($('layerRotR')) $('layerRotR').value = Math.round(sel.rot || 0);
    if ($('layerXVal')) $('layerXVal').textContent = String(Math.round(sel.x || 0));
    if ($('layerYVal')) $('layerYVal').textContent = String(Math.round(sel.y || 0));
    if ($('layerScaleVal')) $('layerScaleVal').textContent = Math.round((sel.scale || 1) * 100) + '%';
    if ($('layerRotVal')) $('layerRotVal').textContent = Math.round(sel.rot || 0) + '°';
  }

  function renderLayerList() {
    const listEl = $('layerList');
    const badgeEl = $('layerCountBadge');
    if (badgeEl) badgeEl.textContent = String(state.layers.length);
    if (!listEl) return;
    if (!state.layers.length) {
      listEl.innerHTML = '<div class="muted-txt" style="padding:8px 4px;">Generate an AI scene or load a starter preset to edit layers.</div>';
      syncLayerProps();
      return;
    }
    // Display top-most layer first in stack (standard creative suite convention)
    listEl.innerHTML = state.layers
      .slice()
      .reverse()
      .map((l) => {
        const isSel = l.id === state.selectedLayerId;
        const safeName = String(l.name || 'Layer').replace(/</g, '&lt;');
        return `<div class="layer-row${isSel ? ' selected' : ''}${l.visible ? '' : ' hidden-layer'}" data-lid="${l.id}">
          <span class="layer-dot" style="background:${l.color || '#f59e0b'};"></span>
          <span class="layer-name">${safeName}</span>
          <button type="button" class="layer-eye" data-eye="${l.id}" title="${l.visible ? 'Hide layer' : 'Show layer'}">
            ${l.visible
              ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
              : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'}
          </button>
        </div>`;
      })
      .join('');
    listEl.querySelectorAll('.layer-row').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('[data-eye]')) return;
        state.selectedLayerId = row.dataset.lid;
        renderLayerList();
      };
    });
    listEl.querySelectorAll('[data-eye]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const lr = state.layers.find((x) => x.id === btn.dataset.eye);
        if (lr) {
          lr.visible = !lr.visible;
          renderLayerList();
        }
      };
    });
    if ($('stage')) $('stage').classList.toggle('draggable-layer', state.layers.length > 0);
    syncLayerProps();
  }

  function mutateSelectedLayer(fn) {
    const sel = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!sel) return;
    fn(sel);
    syncLayerProps();
  }

  if ($('showGuidesChk')) $('showGuidesChk').onchange = (e) => { state.showLayerGuides = e.target.checked; };
  if ($('layerXR')) $('layerXR').oninput = (e) => mutateSelectedLayer((l) => { l.x = Number(e.target.value) || 0; });
  if ($('layerYR')) $('layerYR').oninput = (e) => mutateSelectedLayer((l) => { l.y = Number(e.target.value) || 0; });
  if ($('layerScaleR')) $('layerScaleR').oninput = (e) => mutateSelectedLayer((l) => { l.scale = (Number(e.target.value) || 100) / 100; });
  if ($('layerRotR')) $('layerRotR').oninput = (e) => mutateSelectedLayer((l) => { l.rot = Number(e.target.value) || 0; });
  if ($('layerColorInp')) $('layerColorInp').oninput = (e) => {
    mutateSelectedLayer((l) => { l.color = e.target.value; });
    renderLayerList();
  };
  document.querySelectorAll('.layer-nudge').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const step = e.shiftKey ? 8 : 1;
      const [dx, dy] = (btn.dataset.ln || '0,0').split(',').map(Number);
      mutateSelectedLayer((l) => {
        l.x = Math.max(-640, Math.min(640, (l.x || 0) + dx * step));
        l.y = Math.max(-420, Math.min(420, (l.y || 0) + dy * step));
      });
    });
  });
  if ($('layerUpBtn')) $('layerUpBtn').onclick = () => {
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx >= 0 && idx < state.layers.length - 1) {
      const tmp = state.layers[idx];
      state.layers[idx] = state.layers[idx + 1];
      state.layers[idx + 1] = tmp;
      renderLayerList();
    }
  };
  if ($('layerDownBtn')) $('layerDownBtn').onclick = () => {
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx > 0) {
      const tmp = state.layers[idx];
      state.layers[idx] = state.layers[idx - 1];
      state.layers[idx - 1] = tmp;
      renderLayerList();
    }
  };
  if ($('layerDupBtn')) $('layerDupBtn').onclick = () => {
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx < 0) return;
    const src = state.layers[idx];
    const copy = Object.assign({}, src, {
      id: makeLayerId(),
      name: (src.name + ' Copy').slice(0, 36),
      x: (src.x || 0) + 32,
      y: (src.y || 0) + 24,
    });
    state.layers.splice(idx + 1, 0, copy);
    state.selectedLayerId = copy.id;
    renderLayerList();
    showToast(`Duplicated "${src.name}"`, 'ok');
  };
  function deleteSelectedLayer() {
    if (!state.selectedLayerId || !state.layers.length) return;
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx < 0) return;
    const removed = state.layers.splice(idx, 1)[0];
    state.selectedLayerId = state.layers.length ? state.layers[Math.min(idx, state.layers.length - 1)].id : null;
    renderLayerList();
    showToast(`Removed layer "${removed.name}"`, 'info');
  }
  if ($('layerDelBtn')) $('layerDelBtn').onclick = deleteSelectedLayer;
  if ($('resetAllLayersBtn')) $('resetAllLayersBtn').onclick = () => {
    state.layers.forEach((l) => {
      l.x = 0; l.y = 0; l.scale = 1; l.rot = 0; l.visible = true;
    });
    renderLayerList();
    showToast('Reset all layer transforms and visibility.', 'info');
  };

  /* ================================================================
     DIRECT CANVAS LAYER HIT-TESTING, TIGHT BBOX & INSTANT DRAG
  ================================================================ */
  const HIT_W = 240;
  const HIT_H = 135;
  const hitCv = document.createElement('canvas');
  hitCv.width = HIT_W;
  hitCv.height = HIT_H;
  const hitCtx = hitCv.getContext('2d', { willReadFrequently: true });
  const layerBboxCache = new Map();
  let lastBboxSweepTs = 0;

  function renderSingleLayerToHit(lr, t01) {
    if (!lr || !lr.visible || typeof lr.fn !== 'function' || !state.spec) return null;
    const prevCtx = ctx;
    const prevLW = LW;
    const prevLH = LH;
    const sx = HIT_W / LW;
    const sy = HIT_H / LH;
    const dur = state.duration || 10;
    const tSec = Math.max(0, Math.min(dur, (t01 || 0) * dur));
    const palArr = state.pal || state.spec.palette || ['#1e293b', '#f59e0b', '#3b82f6', '#f8fafc'];
    const palObj = { primary: palArr[0], secondary: palArr[1] || palArr[0], accent: palArr[2] || palArr[0], bg: state.bg };
    const studioEase = buildStudioEasing(Easing);
    try {
      hitCtx.setTransform(1, 0, 0, 1, 0, 0);
      hitCtx.clearRect(0, 0, HIT_W, HIT_H);
      hitCtx.save();
      hitCtx.scale(sx, sy);
      // Apply exact same stage transform as renderFrame()
      if (state.flipX || state.flipY) {
        hitCtx.translate(LW / 2, LH / 2);
        hitCtx.scale(state.flipX ? -1 : 1, state.flipY ? -1 : 1);
        hitCtx.translate(-LW / 2, -LH / 2);
      }
      if (state.layout !== 'full') {
        const baseY = state.layout === 'lowerThird' ? LH * 0.72 : LH / 2;
        hitCtx.translate(LW / 2 + state.offX * LW, baseY + state.offY * LH);
        if (state.rotDeg !== 0) hitCtx.rotate((state.rotDeg * Math.PI) / 180);
        hitCtx.scale(state.scale, state.scale);
        hitCtx.translate(-LW / 2, -LH / 2);
      }
      const uScale = Math.min(LW, LH) / 1080;
      hitCtx.translate((lr.x || 0) * uScale, (lr.y || 0) * uScale);
      if (lr.rot) hitCtx.rotate((lr.rot * Math.PI) / 180);
      if (lr.scale && lr.scale !== 1) hitCtx.scale(lr.scale, lr.scale);
      lr.fn(hitCtx, LW, LH, tSec, dur, palObj, studioEase, lr.color || palObj.secondary || '#f59e0b');
      hitCtx.restore();
      return hitCtx.getImageData(0, 0, HIT_W, HIT_H).data;
    } catch {
      return null;
    } finally {
      ctx = prevCtx;
      LW = prevLW;
      LH = prevLH;
    }
  }

  function computeBboxFromAlpha(data) {
    let minX = HIT_W, minY = HIT_H, maxX = -1, maxY = -1, opaqueCount = 0;
    for (let y = 0; y < HIT_H; y++) {
      const rowOff = y * HIT_W * 4;
      for (let x = 0; x < HIT_W; x++) {
        if (data[rowOff + x * 4 + 3] > 20) {
          opaqueCount++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;
    const pad = 8;
    const x = Math.max(4, (minX / HIT_W) * LW - pad);
    const y = Math.max(4, (minY / HIT_H) * LH - pad);
    const w = Math.min(LW - x - 4, ((maxX - minX + 1) / HIT_W) * LW + pad * 2);
    const h = Math.min(LH - y - 4, ((maxY - minY + 1) / HIT_H) * LH + pad * 2);
    return { x, y, w: Math.max(28, w), h: Math.max(28, h), coverage: opaqueCount / (HIT_W * HIT_H) };
  }

  function getLayerScreenBbox(lr, t01) {
    const now = performance.now();
    const key = `${lr.id}:${Math.round(lr.x || 0)}:${Math.round(lr.y || 0)}:${Math.round((lr.scale || 1) * 100)}:${Math.round(lr.rot || 0)}`;
    const cached = layerBboxCache.get(lr.id);
    if (cached && cached.key === key && (now - cached.ts) < 180) return cached.box;
    if (now - lastBboxSweepTs < 35 && cached && cached.key === key) return cached.box;
    lastBboxSweepTs = now;
    const data = renderSingleLayerToHit(lr, t01);
    const box = data ? computeBboxFromAlpha(data) : null;
    layerBboxCache.set(lr.id, { key, ts: now, box });
    return box;
  }

  function hitTestLayerAtClient(clientX, clientY) {
    if (!state.spec || state.spec.family !== 'ai_code' || !state.layers.length) return null;
    const rect = stage.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    const px = Math.min(HIT_W - 1, Math.max(0, Math.floor(nx * HIT_W)));
    const py = Math.min(HIT_H - 1, Math.max(0, Math.floor(ny * HIT_H)));
    const t01 = state.t || 0;
    let fallbackBg = null;

    // Reverse painter's order (topmost layer first)
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const lr = state.layers[i];
      if (!lr.visible) continue;
      const data = renderSingleLayerToHit(lr, t01);
      if (!data) continue;
      let hit = false;
      const r = 3; // ±3px hit tolerance so thin strokes/rings are easy to click
      for (let dy = -r; dy <= r && !hit; dy++) {
        const yy = py + dy;
        if (yy < 0 || yy >= HIT_H) continue;
        for (let dx = -r; dx <= r; dx++) {
          const xx = px + dx;
          if (xx < 0 || xx >= HIT_W) continue;
          if (data[(yy * HIT_W + xx) * 4 + 3] > 20) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) continue;
      const box = computeBboxFromAlpha(data);
      if (box) {
        const key = `${lr.id}:${Math.round(lr.x || 0)}:${Math.round(lr.y || 0)}:${Math.round((lr.scale || 1) * 100)}:${Math.round(lr.rot || 0)}`;
        layerBboxCache.set(lr.id, { key, ts: performance.now(), box });
      }
      // Prioritize foreground/subject layers over huge full-canvas backdrops
      if (box && box.coverage >= 0.85) {
        if (!fallbackBg) fallbackBg = lr;
        continue;
      }
      return lr;
    }
    return fallbackBg;
  }

  // Click directly on ANY layer on the canvas to select, inspect, and drag immediately
  let dragState = null;
  stage.addEventListener('pointerdown', (e) => {
    if (!state.spec || !state.layers.length || state.spec.family !== 'ai_code') return;
    const hitLr = hitTestLayerAtClient(e.clientX, e.clientY);
    if (!hitLr) {
      if (state.selectedLayerId) {
        state.selectedLayerId = null;
        renderLayerList();
      }
      return;
    }
    state.selectedLayerId = hitLr.id;
    renderLayerList();
    activateRailPane('layers', true);
    const rect = stage.getBoundingClientRect();
    dragState = {
      layerId: hitLr.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: hitLr.x || 0,
      origY: hitLr.y || 0,
      scaleX: LW / Math.max(1, rect.width),
      scaleY: LH / Math.max(1, rect.height),
    };
    stage.classList.add('layer-dragging');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (dragState) {
      const dx = (e.clientX - dragState.startX) * dragState.scaleX;
      const dy = (e.clientY - dragState.startY) * dragState.scaleY;
      mutateSelectedLayer((l) => {
        l.x = Math.max(-640, Math.min(640, Math.round(dragState.origX + dx / Math.max(0.2, state.scale))));
        l.y = Math.max(-420, Math.min(420, Math.round(dragState.origY + dy / Math.max(0.2, state.scale))));
      });
      return;
    }
    if (state.spec && state.spec.family === 'ai_code' && state.layers.length) {
      const hLr = hitTestLayerAtClient(e.clientX, e.clientY);
      state.hoveredLayerId = hLr ? hLr.id : null;
      stage.classList.toggle('layer-hover', !!hLr);
    } else {
      state.hoveredLayerId = null;
      stage.classList.remove('layer-hover');
    }
  });
  stage.addEventListener('pointerup', () => {
    dragState = null;
    stage.classList.remove('layer-dragging');
  });
  stage.addEventListener('pointercancel', () => {
    dragState = null;
    stage.classList.remove('layer-dragging');
  });
  stage.addEventListener('pointerleave', () => {
    if (!dragState) {
      state.hoveredLayerId = null;
      stage.classList.remove('layer-hover');
    }
  });

  // Keyboard shortcuts (Delete/Backspace, Arrows w/ Shift=8px, Space)
  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedLayerId && state.layers.length) {
      e.preventDefault();
      deleteSelectedLayer();
    } else if (e.key === ' ') {
      e.preventDefault();
      state.playing = !state.playing;
      if ($('playBtn')) $('playBtn').textContent = state.playing ? 'Pause' : 'Play';
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && state.selectedLayerId) {
      e.preventDefault();
      const step = e.shiftKey ? 8 : 1;
      mutateSelectedLayer((l) => {
        if (e.key === 'ArrowLeft') l.x = Math.max(-640, (l.x || 0) - step);
        if (e.key === 'ArrowRight') l.x = Math.min(640, (l.x || 0) + step);
        if (e.key === 'ArrowUp') l.y = Math.max(-420, (l.y || 0) - step);
        if (e.key === 'ArrowDown') l.y = Math.min(420, (l.y || 0) + step);
      });
    }
  });

  // Mount unified Portfolio & Anti-Repeat Tracker
  if (window.KlorixTracker) {
    const syncTopCount = (stats) => {
      if ($('trackerCountTop')) $('trackerCountTop').textContent = String(stats.total);
    };
    window.KlorixTracker.onUpdate(syncTopCount);
    syncTopCount(window.KlorixTracker.getStats());
    window.KlorixTracker.mountTrackerPanel($('trackerPanelRoot'), showToast);
  }

  /* ================================================================
     INIT
  ================================================================ */
  fillCats();
  fillModels(FREE_FLASH_MODELS);
  nextCatLabel();
  renderUsed();
  updateCsvCount();
  updateKeyBadges();
  setGenMode(state.genMode);
  applySpec(localSpec('19', 'icon', getUsed()), true);
  renderLayerList();
  setEngineBadge('demo', getKeys().length ? 'Demo — Ready' : 'Connect API Key');
  requestAnimationFrame(previewLoop);

  if ($('saveKeysBtn')) {
    $('saveKeysBtn').addEventListener('click', () => {
      if (getKeys().length) clearKeyRequired();
    });
  }

  (async () => {
    const k = getKeys();
    if (k.length) {
      clearKeyRequired();
      const [ms, active] = await Promise.all([loadModels(k[0]), scanWorkingFreeModels(k[0])]);
      if (active.length) VERIFIED_FAST_MODELS = active.map((a) => a.model);
      if (ms.length) MODEL_LIST = ms;
      fillModels(MODEL_LIST);
    }
  })();
})();
