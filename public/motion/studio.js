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
    refUrls: [],
    batchRunning: false,
    batchCancel: false,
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
     REFERENCE MEDIA (IMAGES & VIDEO KEYFRAME EXTRACTOR)
  ================================================================ */
  async function fileToJpegB64(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = url;
    });
    const c = document.createElement('canvas');
    const s = Math.min(1, 768 / Math.max(img.width, img.height));
    c.width = Math.round(img.width * s);
    c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  }

  async function videoFrames(file, n = 6) {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true;
    v.src = url;
    v.preload = 'auto';
    await new Promise((res, rej) => {
      v.onloadeddata = res;
      v.onerror = rej;
    });
    const out = [];
    const c = document.createElement('canvas');
    const s = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * s);
    c.height = Math.round(v.videoHeight * s);
    for (let i = 0; i < n; i++) {
      v.currentTime = v.duration * (0.08 + (0.84 * i) / (n - 1));
      await new Promise((r) => { v.onseeked = r; });
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
      out.push(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
    }
    URL.revokeObjectURL(url);
    return out;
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
    } catch {}
    return null;
  }

  function imageUrlToJpegB64(urlStr) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const timer = setTimeout(() => {
        img.src = '';
        reject(new Error('Image URL timeout'));
      }, 7000);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const s = Math.min(1, 512 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((img.naturalWidth || 512) * s));
          c.height = Math.max(1, Math.round((img.naturalHeight || 512) * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Could not load image from URL'));
      };
      img.src = urlStr;
    });
  }

  function videoUrlFrames(urlStr, n = 6) {
    return new Promise((resolve, reject) => {
      const v = document.createElement('video');
      v.crossOrigin = 'anonymous';
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        try {
          v.pause();
          v.removeAttribute('src');
          v.load();
        } catch {}
      };
      const fail = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      };
      const timer = setTimeout(() => fail(new Error('Video URL timeout')), 9000);
      v.onerror = () => fail(new Error('Video blocked or unreadable'));
      v.onloadeddata = async () => {
        try {
          const dur = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 1;
          const s = Math.min(1, 512 / Math.max(v.videoWidth || 1, v.videoHeight || 1));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round((v.videoWidth || 512) * s));
          c.height = Math.max(1, Math.round((v.videoHeight || 288) * s));
          const out = [];
          const steps = dur < 0.5 ? 1 : n;
          for (let i = 0; i < steps; i++) {
            v.currentTime = steps === 1 ? 0 : dur * (0.08 + (0.84 * i) / (steps - 1));
            await new Promise((r, j) => {
              const st = setTimeout(() => j(new Error('Seek timeout')), 3000);
              v.onseeked = () => { clearTimeout(st); r(); };
              v.onerror = () => { clearTimeout(st); j(new Error('Seek failed')); };
            });
            c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
            out.push(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
          }
          if (!settled) {
            settled = true;
            cleanup();
            resolve(out);
          }
        } catch (err) {
          fail(err);
        }
      };
      v.src = urlStr;
    });
  }

  function parseUrlTopicClues(urlStr) {
    try {
      const u = new URL(urlStr);
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();
      const segments = u.pathname
        .split('/')
        .map((s) => decodeURIComponent(s || '').trim())
        .filter((s) => s && !/^\d+$/.test(s));

      // Remove common stock route noise segments
      const stop = new Set([
        'video', 'videos', 'clip', 'clips', 'footage', 'stock', 'photo', 'photos',
        'image', 'images', 'vector', 'vectors', 'illustration', 'illustrations',
        'template', 'templates', 'en', 'us', 'uk', 'watch', 'shorts', 'embed',
        'item', 'asset', 'assets', 'media', 'search', 'free', 'download', 'html', 'mp4', 'webm', 'mov',
      ]);

      let best = '';
      for (const seg of segments) {
        const cleaned = seg
          .replace(/\.[a-z0-9]{2,5}$/i, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\b\d{5,}\b/g, ' ')
          .replace(/[^a-zA-Z0-9\s]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const words = cleaned.split(' ').filter((w) => w.length > 1 && !stop.has(w.toLowerCase()));
        const candidate = words.join(' ').trim();
        if (candidate.length > best.length) best = candidate;
      }

      const site = /adobe\./i.test(host)
        ? 'Adobe Stock'
        : /shutterstock\./i.test(host)
          ? 'Shutterstock'
          : /pexels\./i.test(host)
            ? 'Pexels'
            : /pixabay\./i.test(host)
              ? 'Pixabay'
              : /vecteezy\./i.test(host)
                ? 'Vecteezy'
                : /youtube\.|youtu\.be/i.test(host)
                  ? 'YouTube'
                  : /vimeo\./i.test(host)
                    ? 'Vimeo'
                    : /istockphoto\./i.test(host)
                      ? 'iStock'
                      : /gettyimages\./i.test(host)
                        ? 'Getty'
                        : host;

      const clue = best ? best.charAt(0).toUpperCase() + best.slice(1) : '';
      return { site, clue: clue.slice(0, 120) };
    } catch {
      return { site: 'Link', clue: '' };
    }
  }

  function renderRefMedia() {
    const listEl = $('refUrlList');
    if (listEl) {
      listEl.textContent = '';
      state.refUrls.forEach((entry, idx) => {
        const chip = document.createElement('span');
        chip.className = 'ref-url-chip';
        chip.title = entry.url;
        const wrap = document.createElement('span');
        const label = document.createElement('span');
        label.className = 'ref-url-text';
        label.textContent = entry.label;
        wrap.appendChild(label);
        if (entry.clue) {
          const clueEl = document.createElement('small');
          clueEl.className = 'ref-url-clue';
          clueEl.textContent = 'Topic: ' + entry.clue;
          wrap.appendChild(clueEl);
        }
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'ref-url-rm';
        rm.setAttribute('aria-label', 'Remove URL');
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
      state.refs.forEach((b) => {
        const img = document.createElement('img');
        img.src = 'data:image/jpeg;base64,' + b;
        img.alt = 'Reference frame';
        thumbs.appendChild(img);
      });
      if (state.refs.length || state.refUrls.length) {
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'btn sm';
        clr.id = 'clrRef';
        clr.textContent = 'Clear';
        clr.onclick = () => {
          state.refs = [];
          state.refUrls = [];
          if ($('refTitleInput')) $('refTitleInput').value = '';
          renderRefMedia();
        };
        thumbs.appendChild(clr);
      }
    }
  }

  async function scanReferenceUrlWithAI(urlStr, isYouTube, fallbackClue, extraFrames = []) {
    const keys = getKeys();
    if (!keys.length) return '';
    const cands = modelCandidates('fast').slice(0, 3);
    const key = keys[currentKeyIndex % keys.length];
    const promptTxt = isYouTube
      ? `Watch this video carefully and describe ONLY its visual design so a 2D vector motion animator can recreate an ORIGINAL video with the same vibe:
1) Main subject & objects
2) Visual style (flat/gradient/line/HUD/outline)
3) Dominant colors & background type
4) Exact motion/animation behavior & looping rhythm.
Keep it concise (max 80 words, plain English, no markdown, no brands/logos).`
      : `Inspect this webpage URL (${urlStr}) and extract the exact visual concept, subject, objects, color palette, background type, style, and motion described on the page${fallbackClue ? ` (URL hint: "${fallbackClue}")` : ''}.
Keep it concise (max 80 words, plain English, no markdown, no brands/logos/watermarks). If you cannot inspect the page directly, reply with: NONE`;

    for (const m of cands) {
      try {
        const parts = [{ text: promptTxt }];
        if (isYouTube) {
          parts.push({ file_data: { file_uri: urlStr } });
        }
        extraFrames.slice(0, 3).forEach((b64) => {
          parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
        });
        const body = {
          contents: [{ role: 'user', parts }],
          generationConfig: { maxOutputTokens: 280 },
        };
        if (!isYouTube) {
          body.tools = [{ url_context: {} }];
        }
        bumpApiCalls();
        const r = await gfetch(m, key, body, 22000);
        if (!r.ok) continue;
        const d = await r.json();
        const out = (d.candidates?.[0]?.content?.parts || [])
          .filter((p) => !p.thought && p.text)
          .map((p) => p.text.trim())
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (out && !/^NONE\b/i.test(out) && out.length > 12) {
          return out.slice(0, 420);
        }
      } catch {
        // try next model cleanly
      }
    }
    return '';
  }

  async function addRefFromUrl(rawUrl) {
    const urlStr = safeHttpUrl(rawUrl);
    if (!urlStr) {
      showToast('Enter a valid http(s) Adobe Stock, YouTube, MP4, or image URL', 'bad');
      return;
    }
    const btn = $('refUrlBtn');
    const input = $('refUrlInput');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Scanning…';
    }
    try {
      const ytId = extractYouTubeId(urlStr);
      const { site, clue } = parseUrlTopicClues(urlStr);
      const isDirectImg = /\.(png|jpe?g|webp|gif|avif|bmp)(\?|$)/i.test(urlStr);
      const isDirectVid = /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(urlStr);
      let label = site + (clue ? ' · ' + clue.slice(0, 34) : ' reference');
      if (label.length > 46) label = label.slice(0, 43) + '…';
      let captured = 0;
      const newFrames = [];

      if (ytId) {
        label = 'YouTube: ' + ytId;
        try {
          const b64 = await imageUrlToJpegB64(`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`);
          newFrames.push(b64);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      } else if (isDirectImg) {
        try {
          const b64 = await imageUrlToJpegB64(urlStr);
          newFrames.push(b64);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      } else if (isDirectVid) {
        try {
          const frames = await videoUrlFrames(urlStr, 6);
          newFrames.push(...frames);
          state.refs.push(...frames);
          captured = frames.length;
        } catch {}
      } else {
        try {
          const b64 = await imageUrlToJpegB64(urlStr);
          newFrames.push(b64);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      }

      // Deep AI link scan (native YouTube video watch OR server-side url_context page read bypassing CORS)
      let aiSummary = '';
      if (getKeys().length && (ytId || (!isDirectImg && !isDirectVid))) {
        if (btn) btn.textContent = ytId ? 'Analyzing Video…' : 'AI Scanning…';
        aiSummary = await scanReferenceUrlWithAI(urlStr, !!ytId, clue, newFrames);
      }

      const bestTitle = aiSummary ? aiSummary.slice(0, 180) : clue;
      if (bestTitle && $('refTitleInput') && !$('refTitleInput').value.trim()) {
        $('refTitleInput').value = bestTitle;
      }

      if (!state.refUrls.some((x) => x.url === urlStr)) {
        state.refUrls.push({ url: urlStr, label, site, clue, aiSummary, isYouTube: !!ytId });
        state.refUrls = state.refUrls.slice(-4);
      }
      state.refs = state.refs.slice(-8);
      renderRefMedia();
      if (input) input.value = '';
      if (aiSummary) {
        showToast(`AI scanned ${site}${captured ? ` + ${captured} frame(s)` : ''} — ready to generate!`, 'ok');
      } else if (captured > 0) {
        showToast(`Scanned ${site} (${captured} frame${captured > 1 ? 's' : ''} captured${clue ? ' + title' : ''})`, 'ok');
      } else if (clue) {
        showToast(`Scanned ${site} title: "${clue}" — add a screenshot too for exact pixel matching`, 'info');
      } else {
        showToast('Link saved — add a screenshot or description for an even closer match', 'info');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Scan URL';
      }
    }
  }

  async function addRefs(files) {
    for (const f of files) {
      try {
        if (f.type.startsWith('video/')) {
          const fr_ = await videoFrames(f);
          state.refs.push(...fr_);
        } else if (f.type.startsWith('image/')) {
          state.refs.push(await fileToJpegB64(f));
        }
      } catch {
        showToast('Could not read reference file: ' + f.name, 'bad');
      }
    }
    state.refs = state.refs.slice(-8);
    renderRefMedia();
  }

  $('refDrop').onclick = () => $('refFile').click();
  $('refFile').onchange = (e) => addRefs([...e.target.files]);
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

  document.querySelectorAll('#srcTabs button').forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll('#srcTabs button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      state.src = b.dataset.src;
      $('topicBox').classList.toggle('hidden', state.src !== 'topic');
      $('refBox').classList.toggle('hidden', state.src !== 'ref');
    };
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

  function getRefContextText() {
    if (state.src !== 'ref') return '';
    const refTitle = ($('refTitleInput')?.value || '').trim();
    const clueLines = state.refUrls
      .map((x) => {
        if (x.aiSummary) return `${x.site} AI SCAN: ${x.aiSummary} (${x.url})`;
        return x.clue ? `${x.site}: "${x.clue}" (${x.url})` : x.url;
      })
      .join('\n');
    const parts = [];
    if (refTitle) parts.push(`PRIMARY REFERENCE CONCEPT / STYLE: "${refTitle}"`);
    if (clueLines) parts.push(`REFERENCE SOURCE ANALYSIS:\n${clueLines}`);
    if (state.refs.length > 0) {
      parts.push(`ATTACHED REFERENCE FRAMES (${state.refs.length} image(s)): Study the EXACT subject, silhouette, layout balance, focal composition, color mood, and motion style shown in these frames and build a high-craft vector recreation inspired directly by it.`);
    }
    if (!parts.length) return '';
    return parts.join('\n') + '\nHIGH-FIDELITY ADAPTATION RULE: Match the core subject, structure, palette mood, and commercial utility of this reference closely — do NOT invent an unrelated topic! Keep all drawing code, geometry, and details 100% original (zero logos, brands, text, faces, or watermarks).';
  }

  function specPrompt(cat, famPref) {
    const used = getUsed().slice(-80).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const freshSeed = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `You are an elite Adobe Stock motion-graphics art director (Session #${freshSeed}). Design ONE brand-new, high-demand, commercially sellable 2D vector video for Adobe Stock category #${cat[0]} "${cat[1]}".
The video is drawn by a deterministic animation engine, so choose ONLY from this catalog:
${catalogText()}
${famPref && famPref !== 'AUTO' && famPref !== 'AI_BEST' ? `REQUIRED family: ${famPref}.` : 'Choose the family that sells best for this exact concept and category.'}
${topic ? `USER TOPIC: "${topic}" — build a fresh, crisp commercial match.` : ''}
${refCtx}
RULES:
- Practical, high-utility commercial concept video editors actually purchase on Adobe Stock. NEVER use human faces or cartoon characters.
- Do NOT repeat or closely paraphrase any already-used concepts: [${used}]
- palette: 4 harmonious hex colors with strong contrast. If bg is green use no green; if bg is blue use no blue.
- icons: 3-6 exact ids that fit the concept (first one is the hero).
- titleBase: English, 34-52 characters, buyer-focused & SEO-friendly, no brand names, no "4K" or background color.
- keywords: 45 English lowercase keywords ordered by commercial search importance. No brands.
Return JSON only:
{"topicName":"...","family":"icon","variant":"single","icons":["rocket","gear","chip"],"style":"glossy","anim":"pop","bg":"green","palette":["#1e293b","#f59e0b","#ec4899","#38bdf8"],"titleBase":"...","keywords":["..."]}`;
  }

  function effectiveBg(result, catId) {
    const rec = result && result.recommendedBg;
    if (rec && ['green', 'blue', 'black', 'white'].includes(rec)) return rec;
    return ['5', '14', '11'].includes(String(catId)) ? 'blue' : 'green';
  }

  function buildCommonRules(cat) {
    const used = getUsed().slice(-60).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const freshSeed = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `OFFICIAL ADOBE STOCK CATEGORY #${cat[0]}: "${cat[1]}" (Session #${freshSeed})
${refCtx ? `${refCtx}\n` : `ANTI-REPETITION BLACKLIST (NEVER CREATE ANY OF THESE): [${used || 'none'}]`}
USER TOPIC OVERRIDE (if empty, invent a fresh best-selling concept for "${cat[1]}"): "${topic}"
DURATION: ${state.duration} seconds (normalized t in 0..1).

ADOBE STOCK COMPLIANCE RULES:
1. NO BRAND LOGOS: never draw overlapping red/orange circles, Apple, YouTube, Netflix, Visa, or copyrighted icons.
2. NO TEXT OR LETTERS: never call fillText or strokeText. Use clean rounded geometric pill bars for UI lines.
3. NO REALISTIC HUMAN FACES: use stylized faceless geometric symbols or commercial objects only.
4. NEVER START EMPTY: frame t=0 must already show the complete crisp artwork (minimum scale 0.78).
5. RAZOR-SHARP CHROMA EDGES: NO ctx.shadowBlur, NO semi-transparent outer glows bleeding onto key colors. Every outer silhouette has a crisp dark stroke (#0f172a, lineWidth >= 5*u) at 100% opacity.
6. ANTI-SPILL: if recommendedBg is "green", NEVER use green (#00ff00, #22c55e, #10b981 or green-ish) anywhere in the artwork. If artwork needs green (Plants, Environment, Food, Animals), set recommendedBg to "blue" and avoid blue-ish colors instead.

CODE CONTRACT: write ONLY the body of a pure JS function with parameters (ctx, W, H, t, duration, palette, Easing).
- Origin (0, 0) is ALREADY translated to the EXACT CENTER of the stage! Unit scale: const u = Math.min(W, H) / 1080;
- t is real normalized time in [0, 1). palette = { primary, secondary, accent }.
- Easing ONLY has: clamp(v, min, max), easeOutBack(x), easeInBack(x), easeInOutCubic(x). Define easeOutCubic locally if needed.
- NEVER use Math.random, Date.now, performance.now, fillText, strokeText, shadowBlur, images, or external URLs. Every ctx.save() needs a matching ctx.restore().
- Clamp radii/widths >= 0.01 so nothing turns negative or NaN.
- Use single quotes for JS strings inside drawCode so JSON stays clean.`;
  }

  const ADVANCED_CRAFT = `ADVANCED CRAFT RULES (professional 2D flat explainer quality):
- 140-260 lines of clean code. Define small helpers at the top (rr for rounded rects, star(r) for 4/8-pt sparkles, shadowOval, easeOutCubic).
- 12-18 layered parts, back-to-front. Two-tone flat shading on major parts: lighter face + darker side/bottom + subtle white rounded highlight stripe. Solid crisp colors (no soft gradients bleeding out).
- Hero object large (500u-700u). Whole composition within ±420u vertically and ±760u horizontally. Reacting flat ground-shadow oval under floating objects.
- Motion feels crafted: anticipation + gentle overshoot (easeOutBack), staggered entrances of sub-parts, secondary motion (floating, wobble, twinkling sparkles, white speed lines), ONE clear hero action.
- SEAMLESS LOOP: every periodic motion uses integer cycles over t in [0, 1) (Math.sin(t * Math.PI * 2 * k) or (t * k) % 1 with integer k) so frame t=0 matches t=0.999 identically!`;

  function buildSimplePrompt(cat) {
    const rules = buildCommonRules(cat);
    return `You are an Elite Adobe Stock Motion Graphics Engineer. Create ONE 100% UNIQUE, high-demand, commercial 2D flat vector looping video overlay.
${rules}

SIMPLE MODE STYLE (fast & reliable): Clean 2D flat style with 6-12 bold layered shapes, two-tone flat shading, solid colors, rounded corners, optional white speed lines, 4-point sparkles, ground-shadow oval, ONE clear looping motion (slide, bounce, spin, pop-in badge, checkmark wipe). Keep drawCode SHORT & CLEAN: 45-95 lines. Seamless loop with integer cycles of t.
- keywords: 30-45 strictly relevant English lowercase keywords (NO filler like "video asset", NO brands), most important first.
- titleBase: 30-50 chars, English alphanumeric and spaces ONLY (no bg color or "4K").

Return ONLY a valid raw JSON object:
{"topicName":"Short distinct concept name","subject":"2-3 word noun","layout":"center|split|grid|orbit","motion":"pulse|rotate|wave|pop|reveal","recommendedBg":"green","primaryColor":"#1e293b","secondaryColor":"#f59e0b","accentColor":"#ec4899","titleBase":"Clean English Commercial Title","keywords":["relevant","lowercase","keywords"],"drawCode":"const u = Math.min(W, H) / 1080; ..."}`;
  }

  function buildPlanPrompt(cat) {
    const rules = buildCommonRules(cat);
    return `You are an elite Adobe Stock motion-graphics art director. Create a DETAILED DESIGN PLAN (no code yet) for ONE 100% unique, high-demand, commercial 2D flat vector looping video overlay.
${rules}

- keywords: 30-45 strictly relevant English lowercase keywords (NO filler like "video asset", NO brands), most important first.
- titleBase: 30-50 chars, English alphanumeric and spaces ONLY (no bg color or "4K").

Return ONLY a valid raw JSON object:
{"topicName":"Short distinct concept name","subject":"2-3 word noun","layout":"center|split|grid|orbit","motion":"pulse|rotate|wave|pop|reveal","recommendedBg":"green","primaryColor":"#1e293b","secondaryColor":"#f59e0b","accentColor":"#ec4899","titleBase":"Clean English Commercial Title","keywords":["relevant","lowercase","keywords"],"layers":["12-16 strings back-to-front: name | shape | size & pos in u | color role | shading"],"motionPlan":["5-7 strings: what moves, t-range, easing, integer seamless loop"],"composition":"hero size in u, bounding box in u, ground-shadow, sparkle positions"}`;
  }

  function buildCodePrompt(cat, planJson) {
    return `You are an Elite Adobe Stock Motion Graphics Engineer. Implement this DESIGN PLAN faithfully as complete, bug-free Canvas 2D drawing code using palette.primary, palette.secondary, palette.accent plus neutrals (#0f172a, #ffffff, light/dark tints).

DESIGN PLAN:
${planJson}

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

Return ONLY a valid raw JSON object: {"drawCode":"full function body here"}`;
  }

  function buildRepairPrompt(cat, planJson, badCode, errMsg) {
    return `Your canvas animation code FAILED automatic testing. Fix it completely and return the corrected function body.

TEST FAILURE: ${errMsg}

DESIGN PLAN:
${planJson}

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

BROKEN CODE:
${badCode}

Return ONLY a valid raw JSON object: {"drawCode":"full corrected function body"}`;
  }

  function buildRefinePrompt(cat, planJson, goodCode) {
    return `This canvas animation code PASSED all tests. Upgrade its visual craft (finer two-tone shading, crisp highlight stripes, staggered timing, twinkling sparkles) WITHOUT breaking loop seamlessness, framing, or compliance rules. No text, no shadowBlur, no Math.random.

${buildCommonRules(cat)}

${ADVANCED_CRAFT}

DESIGN PLAN:
${planJson}

WORKING CODE:
${goodCode}

Return ONLY a valid raw JSON object: {"drawCode":"full upgraded function body"}`;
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
    if (/fillText|strokeText/.test(code)) throw new Error('Text not allowed (fillText/strokeText)');
    if (/shadowBlur\s*=\s*[1-9]/.test(code)) throw new Error('shadowBlur not allowed');
    if (/Math\.random|Date\.now|performance\.now|new Date/.test(code)) {
      throw new Error('Non-deterministic code (Math.random/Date) causes flicker');
    }
    if (code.split('\n').length > 720) throw new Error('drawCode too long (>720 lines)');
    const fn = new Function('ctx', 'W', 'H', 't', 'duration', 'palette', 'Easing', code);
    const dur = Number(durationSec) || state.duration || 10;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 270;
    const x = c.getContext('2d', { willReadFrequently: true });
    const testTimes = adv ? [0, 0.16, 0.33, 0.5, 0.67, 0.84, 0.999] : [0, 0.25, 0.5, 0.75, 0.999];
    const testBg = (typeof BG_HEX === 'object' && recBg && BG_HEX[recBg]) ? BG_HEX[recBg] : '#00FF00';
    const testPal = palObj || { primary: '#1e293b', secondary: '#f59e0b', accent: '#ec4899' };

    const evalMode = (mode) => {
      let minCount = Infinity;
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
        fn(x, 480, 270, t, dur, testPal, Easing);
        x.restore();
        totalMs += performance.now() - tStart;
        const m = analyzeFrameCenter(x, 480, 270);
        const data = x.getImageData(0, 0, 480, 270).data;
        if (t === 0) img0 = data;
        if (t === 0.999) imgEnd = data;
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
      return { mode, minCount, maxDist, avgDist, avgEdge, avgCount, maxMotion, maxBw, maxBh, loopDiff, avgMs, score };
    };

    const resCenter = evalMode('center');
    const resTop = evalMode('topleft');
    // Prefer center when scores are close since our prompt specifies origin (0,0) center
    const best = resTop.score > resCenter.score * 1.15 ? resTop : resCenter;

    if (best.minCount < (adv ? 500 : 140)) {
      throw new Error('Empty or low-contrast frame (hero must be visible at t=0)');
    }
    if (best.avgDist > 0.36) {
      throw new Error('Off-center composition (stuck near corner)');
    }
    if (best.avgMs > 260) {
      throw new Error('Drawing code is too slow (>260ms/frame)');
    }
    if (best.maxMotion < 0.25) {
      throw new Error('Animation looks almost static — add clear looping motion');
    }
    if (best.loopDiff > (adv ? 18 : 26)) {
      throw new Error(`Loop jump detected (seam diff ${best.loopDiff.toFixed(1)}). Use integer cycles of Math.PI*2*k*t`);
    }
    if (adv && (best.maxBw > 0.94 || best.maxBh > 0.94)) {
      throw new Error(`Artwork too large/cropped (${Math.round(best.maxBw * 100)}%x${Math.round(best.maxBh * 100)}%). Keep within ±420u vertically`);
    }

    // Chroma-key spill + color variety check on black backdrop (green/blue only)
    if (recBg === 'green' || recBg === 'blue') {
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = '#000000';
      x.fillRect(0, 0, 480, 270);
      if (best.mode === 'center') x.translate(240, 135);
      fn(x, 480, 270, 0.5, dur, testPal, Easing);
      x.restore();
      const d2 = x.getImageData(0, 0, 480, 270).data;
      let nb = 0;
      let spill = 0;
      const hist = new Map();
      for (let i = 0; i < d2.length; i += 4) {
        const r = d2[i], g = d2[i + 1], b = d2[i + 2];
        if (r | g | b) {
          nb++;
          if (recBg === 'blue' ? (b > 150 && b > r * 1.35 && b > g * 1.25) : (g > 150 && g > r * 1.35 && g > b * 1.35)) {
            spill++;
          }
          if (adv) {
            const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
            hist.set(k, (hist.get(k) || 0) + 1);
          }
        }
      }
      if (nb > 0 && spill / nb > (adv ? 0.03 : 0.05)) {
        throw new Error(`Chroma clash: ${(spill / nb * 100).toFixed(1)}% ${recBg} pixels inside artwork`);
      }
      if (adv && nb > 0) {
        let sig = 0;
        hist.forEach((v) => { if (v / nb > 0.006) sig++; });
        if (sig < 3) throw new Error('Too few distinct colors — add two-tone shading and accent details');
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
      fn(x, 480, 270, t, dur, palObj, Easing);
      x.restore();
      imgs.push({ inline_data: { mime_type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.72).split(',')[1] } });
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
  let currentProg = 0;

  function setProgress(p, txtStr) {
    currentProg = Math.max(0, Math.min(1, p));
    const pctNum = Math.round(currentProg * 100);
    $('aiBox').classList.remove('hidden');
    $('aiBar').style.width = pctNum + '%';
    const pctEl = $('aiPct');
    if (pctEl) pctEl.textContent = pctNum + '%';
    if (txtStr) $('aiStep').textContent = txtStr;
  }

  function startProgressTicker(targetCap = 0.88) {
    stopProgressTicker();
    const t0 = Date.now();
    const timerEl = $('aiTimerText');
    if (timerEl) timerEl.textContent = '0s';
    timerInterval = setInterval(() => {
      const s = (Date.now() - t0) / 1000;
      if (timerEl) timerEl.textContent = s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`;
      if (state.genMode === 'simple' && currentProg < targetCap) {
        setProgress(Math.min(targetCap, targetCap * (1 - Math.exp(-s / 24))));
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
        ? 'Plan → detailed code → strict auto-test & repair → polish.'
        : 'Single fast pass with clean flat 2D shapes and smooth loop.';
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
        }
        const recBg = effectiveBg(res, cat[0]);
        const palObj = {
          primary: res.primaryColor || '#1e293b',
          secondary: res.secondaryColor || '#f59e0b',
          accent: res.accentColor || '#ec4899',
        };
        setProgress(Math.max(currentProg, 0.85), 'Validating loop & framing…');
        const v = validateDrawCode(res.drawCode, recBg, palObj, state.duration, 'simple');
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
        return { res, validated: v, recBg, review: lastRev };
      } catch (e) {
        lastBad = e;
      }
    }
    throw lastBad || new Error('Simple mode could not generate valid animation.');
  }

  async function runAdvancedPipeline(cat, refParts, doReview) {
    setProgress(0.05, 'Step 1/4 · Planning concept & layers…');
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
    setProgress(0.22, 'Step 2/4 · Writing detailed animation code…');

    const recBg = effectiveBg(plan, cat[0]);
    const palObj = {
      primary: plan.primaryColor || '#1e293b',
      secondary: plan.secondaryColor || '#f59e0b',
      accent: plan.accentColor || '#ec4899',
    };
    const planJson = JSON.stringify(plan);
    let code = null;
    let validated = null;
    let lastErr = null;

    for (let attempt = 1; attempt <= 2 && !validated; attempt++) {
      try {
        const r = await callGemini(
          [{ text: buildCodePrompt(cat, planJson) }, ...refParts],
          (m) => setProgress(Math.max(currentProg, attempt === 1 ? 0.34 : 0.56), `Step 2/4 · Coding (${attempt}/2) · ${m}`),
          'code',
          { timeoutMs: 180000, maxTokens: 32768, temperature: 0.6 }
        );
        if (r && r.drawCode) code = r.drawCode;
      } catch (e) {
        lastErr = e;
        continue;
      }
      if (!code) continue;

      for (let rep = 0; rep <= 3; rep++) {
        try {
          setProgress(Math.max(currentProg, 0.52 + rep * 0.06), `Step 3/4 · Strict test${rep ? ` (fix ${rep}/3)` : ''}…`);
          validated = validateDrawCode(code, recBg, palObj, state.duration, 'advanced');
          break;
        } catch (ve) {
          lastErr = ve;
          if (rep === 3) break;
          try {
            setProgress(Math.max(currentProg, 0.54 + rep * 0.06), `Step 3/4 · Auto-repair (${rep + 1}/3)…`);
            const fx = await callGemini(
              [{ text: buildRepairPrompt(cat, planJson, code, ve.message) }],
              (m) => setProgress(Math.max(currentProg, 0.56 + rep * 0.06), `Repair ${rep + 1}/3 · ${m}`),
              'code',
              { timeoutMs: 180000, maxTokens: 32768, temperature: 0.3 }
            );
            if (fx && fx.drawCode) code = fx.drawCode;
          } catch (e2) {
            lastErr = e2;
            break;
          }
        }
      }
    }
    if (!validated) throw lastErr || new Error('Advanced mode validation failed.');

    // Step 4: Polish pass (kept ONLY if it passes strict validation)
    try {
      setProgress(0.84, 'Step 4/4 · Polishing motion & shading…');
      const pr = await callGemini(
        [{ text: buildRefinePrompt(cat, planJson, code) }],
        (m) => setProgress(0.88, `Step 4/4 · Polish · ${m}`),
        'code',
        { timeoutMs: 180000, maxTokens: 32768, temperature: 0.45 }
      );
      if (pr && pr.drawCode) {
        const refined = validateDrawCode(pr.drawCode, recBg, palObj, state.duration, 'advanced');
        code = pr.drawCode;
        validated = refined;
      }
    } catch {
      /* keep validated version if polish fails */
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
    return { res: Object.assign({}, plan, { drawCode: code }), validated, recBg, review: lastRev };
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

    const cat = pickCat();
    $('genStatus').textContent = `Cat #${cat[0]}…`;
    $('genBtn').disabled = true;
    setProgress(0.06, state.genMode === 'advanced' ? 'Starting Advanced 4-step studio…' : 'Generating fresh concept…');
    startProgressTicker(0.86);
    let spec = null;
    let usedAiMode = 'demo';

    try {
      const ytRef = state.src === 'ref' ? state.refUrls.find((x) => x.isYouTube) : null;
      const refParts = state.src === 'ref'
        ? [
            ...state.refs.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } })),
            ...(ytRef ? [{ file_data: { file_uri: ytRef.url } }] : []),
          ]
        : [];
      const doReview = !!($('selfReviewChk') && $('selfReviewChk').checked);
      showReviewBox(null);

      if (engine === 'local') {
        setProgress(0.65, 'Building offline quick template…');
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
          customDrawFunction = out.validated.fn;
          customDrawMode = out.validated.mode;
          spec = normSpec(
            {
              family: 'ai_code',
              variant: 'custom',
              bg: out.recBg,
              palette: [
                out.res.primaryColor || '#1e293b',
                out.res.secondaryColor || '#f59e0b',
                out.res.accentColor || '#ec4899',
                '#38bdf8',
              ],
              titleBase: out.res.titleBase,
              keywords: out.res.keywords,
              topicName: out.res.topicName,
            },
            cat[0]
          );
          spec._meta = {
            subject: out.res.subject || out.res.topicName,
            layout: out.res.layout || 'center',
            motion: out.res.motion || 'loop',
            loopDiff: out.validated.loopDiff,
            review: out.review,
          };
          usedAiMode = 'ai_custom';
        } else if (famPref === 'AI_BEST') {
          setProgress(0.76, 'Refining with Art-Directed Vector Engine…');
          const specParts = [{ text: specPrompt(cat, 'AUTO') }, ...refParts];
          const specRes = await callGemini(specParts, (m) => setProgress(Math.max(currentProg, 0.8), m), 'fast');
          spec = normSpec(specRes, cat[0]);
          usedAiMode = 'ai_catalog';
        } else {
          throw new Error('Custom AI animation failed (' + (lastBad && lastBad.message) + ')');
        }
      } else {
        const parts = [{ text: specPrompt(cat, famPref) }, ...refParts];
        const res = await callGemini(parts, (m) => setProgress(Math.max(currentProg, 0.42), m), 'fast');
        if (famPref !== 'AUTO') res.family = famPref;
        spec = normSpec(res, cat[0]);
        usedAiMode = 'ai_catalog';
      }

      stopProgressTicker();
      setProgress(0.95, 'Preparing preview & Adobe Stock SEO…');
      applySpec(spec, true);
      addUsed(`${spec.topicName} [${signature(spec)}]`);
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
        setEngineBadge('ai', `${state.genMode === 'advanced' ? 'AI Pro' : 'AI Custom'}${ld}`);
      } else if (usedAiMode === 'ai_catalog') {
        setEngineBadge('ai', 'AI Art-Directed');
      } else {
        setEngineBadge('demo', 'Offline Template');
      }
      $('genStatus').textContent = `Cat #${cat[0]} Ready`;
      setProgress(1, 'Completed!');
      showToast(`Generated: ${spec.topicName}`, 'ok');
    } catch (e) {
      stopProgressTicker();
      $('genStatus').textContent = 'Error';
      showToast('Generation error: ' + (e.message || 'Check API key or retry'), 'bad');
    }
    $('genBtn').disabled = false;
    setTimeout(() => $('aiBox').classList.add('hidden'), 1600);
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
    state.bg = spec.bg;
    state.palette = spec.palette.slice();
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
    customDrawFunction = (c, W, H, t, d, pal) => p.fn(c, W, H, t, d, pal, FlatEasing);
    customDrawMode = 'center';
    const spec = normSpec(
      {
        family: 'ai_code',
        variant: 'custom',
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
    showToast(`Loaded preset: ${p.title}`, 'ok');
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
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ================================================================
     SEO METADATA SYNC
  ================================================================ */
  function sanitizeCsvTitle(str) {
    return String(str || '')
      .replace(/[^a-zA-Z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 70);
  }

  function syncSeo() {
    const bgLabel = {
      green: 'on Green Screen',
      blue: 'on Blue Screen',
      black: 'on Black Background',
      white: 'on White Background',
      scene: '',
    }[state.bg];
    const bgKw = {
      green: ['green screen', 'chroma key', 'green background', 'isolated'],
      blue: ['blue screen', 'chroma key', 'blue background', 'isolated'],
      black: ['black background', 'luma matte', 'isolated on black', 'overlay'],
      white: ['white background', 'isolated on white', 'clean background', 'cutout'],
      scene: ['seamless loop', 'background', 'looping'],
    }[state.bg];
    const res = state.width === 3840 ? '4K' : 'Full HD';
    const base = sanitizeCsvTitle(state.conceptTitleBase || 'Animated Vector Graphic');
    const suffix = `${bgLabel} ${res}`.trim();
    let title = sanitizeCsvTitle(`${base} ${suffix}`);
    if (title.length > 70) title = sanitizeCsvTitle(`${base.slice(0, Math.max(10, 70 - suffix.length - 1)).trim()} ${suffix}`);
    $('seoTitle').value = title;
    const catName = $('catSel').value.split('|')[1] || '';
    const catKw = catName
      .toLowerCase()
      .split(/\s+and\s+|\s+/)
      .filter((w) => w.length > 2 && w !== 'the');
    const banned = new Set(['mastercard', 'visa', 'youtube', 'netflix', 'apple', 'the', 'video asset', 'asset']);
    const all = [...state.baseKeywords.slice(0, 12), ...bgKw, res.toLowerCase(), 'animation', ...catKw, ...state.baseKeywords.slice(12)];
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
    if (gAi) gAi.innerHTML = '<span class="guide-pill uncheck">☐ খালি রাখুন (Uncheck)</span>';
    const gFic = $('guideFictional');
    if (gFic) gFic.innerHTML = '<span class="guide-pill uncheck">☐ খালি রাখুন</span>';
    const gRel = $('guideRelease');
    if (gRel) gRel.innerHTML = '<span class="guide-pill no">No সিলেক্ট করুন</span>';
  }

  function updateSeoCounts() {
    const t = $('seoTitle').value.trim().length;
    const k = $('seoKw')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean).length;
    $('titleCount').textContent = t + '/70';
    $('titleCount').className = 'mono ' + (t > 70 ? 'bad' : 'ok');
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
    $('clashWarn').classList.toggle('hidden', !state.palette.some((c) => clashes(c, state.bg)));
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
      if ((state.bg === 'green' || state.bg === 'blue') && state.palette.some((c) => clashes(c, state.bg))) {
        state.palette = safePalette(state.bg);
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
    state.palette = safePalette(state.bg === 'scene' ? 'any' : state.bg);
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
    let offset = 0;
    const topBoxes = [];
    let foundXmp = false;
    let extractedTitle = '';
    let extractedKws = [];
    let extractedCat = '';
    let extractedCatId = '';

    while (offset + 8 <= bytes.byteLength) {
      let size = dv.getUint32(offset, false);
      const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
      if (size === 1) {
        const high = dv.getUint32(offset + 8, false);
        const low = dv.getUint32(offset + 12, false);
        size = high * 4294967296 + low;
      } else if (size === 0) {
        size = bytes.byteLength - offset;
      }
      topBoxes.push(type);

      if (type === 'uuid' && size > 24) {
        const xmlStr = textDecoder.decode(bytes.subarray(offset + 24, offset + size));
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
      if (size < 8) break;
      offset += size;
    }

    const fileSizeMB = (bytes.byteLength / (1024 * 1024)).toFixed(2);
    const reportEl = $('verifyReportBox');
    if (foundXmp) {
      reportEl.innerHTML = `
        <div class="ok" style="font-weight:700">✓ VERIFIED MP4 (${fileSizeMB} MB) — READY FOR ADOBE STOCK</div>
        <div>• Boxes: <span class="wht">${topBoxes.join(' → ')}</span></div>
        <div>• Category: <span class="ok">#${extractedCatId} — ${extractedCat}</span></div>
        <div>• XMP Title: <span class="cy">${extractedTitle}</span></div>
        <div>• Keywords: <span class="am">${extractedKws.length} tags embedded</span></div>
      `;
    } else {
      reportEl.innerHTML = `<div class="bad" style="font-weight:700">✗ No Adobe XMP UUID metadata found in file (${fileSizeMB} MB).</div>`;
    }
  }

  $('verifyFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const buf = await file.arrayBuffer();
    verifyMp4(buf);
  });

  /* ================================================================
     WEBCODECS H.264 4K / 1080P EXPORT & BATCH RENDER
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
      c.textContent = 'H.264 Hardware Ready';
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
    const bitrate = W === 3840 ? 60_000_000 : 35_000_000;
    const codec = W === 3840 ? (fps === 60 ? 'avc1.640034' : 'avc1.640033') : 'avc1.64002a';
    const title = $('seoTitle').value.trim();
    const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean);
    const [catId, catName] = $('catSel').value.split('|');

    $('renderBtn').disabled = true;
    $('hud').classList.remove('hidden');
    $('rStatus').textContent = 'Encoding H.264…';
    const wasPlaying = state.playing;
    state.playing = false;

    try {
      const cfgs = [
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-hardware', bitrateMode: 'constant', avc: { format: 'avc' } },
        { codec, width: W, height: H, bitrate, framerate: fps, hardwareAcceleration: 'prefer-hardware' },
        { codec, width: W, height: H, bitrate, framerate: fps },
        { codec: 'avc1.640034', width: W, height: H, bitrate, framerate: fps },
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
      const kfi = fps;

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

      $('rStatus').textContent = 'Embedding XMP title, keywords & category…';
      await enc.flush();
      if (encErr) throw encErr;
      try { enc.close(); } catch { /* already closed */ }
      muxer.finalize();

      const out = injectAdobeStockMetadata(muxer.target.buffer, title, kws, catName, catId);
      verifyMp4(out);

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
      const qcBox = $('verifyReportBox');
      if (qcBox) {
        const qcLine = qcIssues.length
          ? `<div class="am">⚠ QC: ${qcIssues.join(' · ')}</div>`
          : `<div class="ok">✓ QC Passed: ${W}×${H} · ${dur}s (${total}f) · ${name.length}/30 chars · ${kws.length} kw · kfi=${kfi}f</div>`;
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

      const url = URL.createObjectURL(new Blob([out], { type: 'video/mp4' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 20000);

      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      $('rStatus').textContent = `✓ Done in ${sec}s`;
      showToast(`Downloaded ${name} (${W === 3840 ? '4K' : '1080p'}) + CSV row saved`, 'ok');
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
  setEngineBadge('demo', getKeys().length ? 'Demo — Click Generate' : 'Demo — Connect API Key');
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
