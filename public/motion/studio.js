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
  $('modelSelect').onchange = () => {
    $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'CUSTOM');
    lsSet('sms_model', $('modelSelect').value);
  };

  // Task-smart model routing using the user's real free-tier Gemini models:
  // - Heavy vector video coding & reference screenshot matching -> 3.7-flash > 3.6-flash > 3.5-flash > 3-flash-preview > 3.5-lite
  // - Fast planning, catalog specs & 6-frame review -> 3.5-lite > 3.1-lite > flash-lite-latest > 3.5-flash
  // Excluded (wrong modality / deprecated / paid-only): TTS, embeddings, image, live, 1.5/2.0/2.5, pro, gemini-4-*
  const CODE_PRIORITY_MODELS = [
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
  ];
  const FREE_FLASH_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.1-flash-lite-preview',
  ];
  const EXTRA_FREE_SELECTABLE = [
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash',
  ];
  const PAID_OR_BLOCKED_RE =
    /(gemini-4|argon|hydrogen|neon|carbon|pro|thinking|tts|image|embedding|live|audio|omni|1\.5|2\.0|2\.5|exp|robotics|computer-use)/i;
  const NO_TEMPERATURE_RE = /(helium|3\.[6-9]|gemini-4|argon|hydrogen|neon|carbon)/i;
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
    const keep = lsGet('sms_model', 'AUTO');
    const cleanList = [
      ...new Set([...VERIFIED_FAST_MODELS, ...FREE_FLASH_MODELS, ...EXTRA_FREE_SELECTABLE, ...(list || [])]),
    ].filter((m) => !PAID_OR_BLOCKED_RE.test(m));
    sel.innerHTML = '<option value="AUTO">Auto (Smart: 3.7/3.6 Code · 3.5-lite Fast)</option>';
    for (const m of cleanList) {
      const o = document.createElement('option');
      o.value = m;
      const ms = MODEL_LATENCY_MS[m];
      o.textContent = ms ? `✓ ${m} (${ms}ms — Free Active)` : m;
      sel.appendChild(o);
    }
    const c = document.createElement('option');
    c.value = 'CUSTOM';
    c.textContent = 'Custom model name...';
    sel.appendChild(c);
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
    const v = $('modelSelect').value;
    if (v === 'CUSTOM') return [$('customModelInput').value.trim() || 'gemini-3.5-flash-lite'];
    const basePool =
      taskType === 'code'
        ? [...CODE_PRIORITY_MODELS, ...VERIFIED_FAST_MODELS]
        : [...VERIFIED_FAST_MODELS, ...FREE_FLASH_MODELS];
    const auto = [...new Set(basePool)].filter((m) => !PAID_OR_BLOCKED_RE.test(m)).slice(0, 6);
    return v === 'AUTO' ? auto : [v, ...auto.filter((m) => m !== v)];
  }

  function parseJSON(text) {
    const t = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('No JSON object in model output');
    return JSON.parse(t.slice(a, b + 1));
  }

  async function callGemini(parts, onStatus, taskType = 'fast') {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key first (or switch Engine to Offline Random).');
    let last = null;
    const maxKeyTries = Math.min(keys.length, 4);
    const cands = modelCandidates(taskType).slice(0, 6);
    for (let ka = 0; ka < maxKeyTries; ka++) {
      const ki = (currentKeyIndex + ka) % keys.length;
      const key = keys[ki];
      currentKeyIndex = ki;
      updateKeyBadges();
      for (const m of cands) {
        // Omit deprecated temperature for helium / 3.6+ / gemini-4 models
        const genCfg = { responseMimeType: 'application/json', maxOutputTokens: 3200 };
        if (!NO_TEMPERATURE_RE.test(m)) genCfg.temperature = 0.85;

        // 429 exponential backoff retry before moving to the next model
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            if (onStatus) {
              onStatus(attempt > 0 ? `Rate limit — retrying ${m}…` : `Key #${ki + 1} → ${m}`);
            }
            bumpApiCalls();
            const r = await gfetch(
              m,
              key,
              {
                contents: [{ role: 'user', parts }],
                generationConfig: genCfg,
              },
              22000
            );
            if (r.status === 429) {
              const waitMs = attempt === 0 ? 1200 : 2500;
              last = new Error(`Rate limited (429) on ${m}`);
              if (attempt === 0) {
                await new Promise((res) => setTimeout(res, waitMs));
                continue;
              }
              break; // switch to next model after backoff retry
            }
            if (!r.ok) {
              const t = await r.text();
              if (r.status === 401 || r.status === 403) throw new Error('AUTH_' + r.status + ': ' + t.slice(0, 90));
              throw new Error(`HTTP ${r.status} on ${m}`);
            }
            const d = await r.json();
            const txtOut = (d.candidates?.[0]?.content?.parts || [])
              .filter((p) => !p.thought)
              .map((p) => p.text || '')
              .join('')
              .trim();
            if (!txtOut) throw new Error('Empty output from ' + m);
            return parseJSON(txtOut);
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

      if (ytId) {
        label = 'YouTube: ' + ytId;
        try {
          const b64 = await imageUrlToJpegB64(`https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      } else if (isDirectImg) {
        try {
          const b64 = await imageUrlToJpegB64(urlStr);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      } else if (isDirectVid) {
        try {
          const frames = await videoUrlFrames(urlStr, 6);
          state.refs.push(...frames);
          captured = frames.length;
        } catch {}
      } else {
        try {
          const b64 = await imageUrlToJpegB64(urlStr);
          state.refs.push(b64);
          captured = 1;
        } catch {}
      }

      if (clue && $('refTitleInput') && !$('refTitleInput').value.trim()) {
        $('refTitleInput').value = clue;
      }

      if (!state.refUrls.some((x) => x.url === urlStr)) {
        state.refUrls.push({ url: urlStr, label, site, clue });
        state.refUrls = state.refUrls.slice(-4);
      }
      state.refs = state.refs.slice(-8);
      renderRefMedia();
      if (input) input.value = '';
      if (captured > 0) {
        showToast(`Scanned ${site} (${captured} frame${captured > 1 ? 's' : ''} captured${clue ? ' + title' : ''})`, 'ok');
      } else if (clue) {
        showToast(`Scanned ${site} title: "${clue}" — upload a screenshot too for exact visual matching`, 'info');
      } else {
        showToast('Link saved — add a screenshot or title note for an even closer match', 'info');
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
      .map((x) => (x.clue ? `${x.site}: "${x.clue}" (${x.url})` : x.url))
      .join('; ');
    const parts = [];
    if (refTitle) parts.push(`PRIMARY REFERENCE CONCEPT / STYLE: "${refTitle}"`);
    if (clueLines) parts.push(`REFERENCE SOURCE LINKS: ${clueLines}`);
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

  function codePrompt(cat) {
    const used = getUsed().slice(-80).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const freshSeed = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `You are an elite Adobe Stock motion graphics director & Canvas 2D engineer (Session #${freshSeed}). Invent ONE brand-new, commercially useful 2D vector motion graphic animation for Adobe Stock category #${cat[0]} "${cat[1]}" (duration: ${state.duration}s).
${refCtx ? `${refCtx}\n` : `Avoid ALL already-used concepts (do NOT just change color, bg, or speed): [${used}].\n${topic ? `USER TOPIC: "${topic}" — design an original, visually rich animated graphic specifically for this topic.` : 'Pick a fresh, high-demand commercial concept buyers actually license on Adobe Stock (fintech widgets, analytics charts, medical icons, sustainability visuals, logistics, cybersecurity shields, ecommerce badges, abstract geometric loops, UI progress meters, etc.).'}`}` + `
ART DIRECTION:
- One clear hero subject, one clear buyer use case, harmonious 3–4 color palette, generous empty negative space (keep hero spanning ~55–70% of frame).
MOTION DESIGN:
- Apply anticipation, gentle overshoot, follow-through, and staggered timing for secondary elements around one clear hero action.
- SEAMLESS LOOP RULE: ALL periodic motion MUST use whole-integer cycles of (Math.PI * 2 * k * t) where k is an integer (1, 2, 3...) so frame t=0 matches t=1 identically with ZERO jump!
DRAWING & HELPERS:
- Include compact local helper functions (roundedRect, sparkle, groundShadow, drawRing) scaled by u = Math.min(W, H) / 1080.
- Frame t=0 MUST already look complete, balanced, and full-scale.
- COORDINATE SYSTEM: Standard 16:9 Canvas 2D coordinates where (0, 0) is TOP-LEFT, width is W, height is H, and EXACT CENTER is (W / 2, H / 2). Always center your main hero symmetrically around (W / 2, H / 2)!
CHROMA KEY & ADOBE STOCK SAFETY:
- If recommendedBg is "green" or "blue": draw crisp SOLID opaque vector shapes, NO alpha glow halos bleeding onto the key color, and NEVER use the key color anywhere inside the artwork!
- NO shadowBlur, ZERO text (NEVER call fillText or strokeText), ZERO logos, brands, watermarks, faces, people, characters, or named artist styles.
- Write 140–240+ lines of clean, bug-free Canvas 2D JavaScript (BODY only of: function(ctx, W, H, t, duration, palette, Easing)).
- keywords: 30–45 strictly relevant English lowercase keywords (NO filler like "video asset", NO brands), ordered most important first.
- titleBase: 32–50 chars, English, alphanumeric and spaces ONLY (no commas or special punctuation).
Return JSON only: {"topicName":"...","subject":"short 2-3 word noun","layout":"center|split|grid|orbit","motion":"pulse|rotate|wave|pop|reveal","recommendedBg":"black","primaryColor":"#0f172a","secondaryColor":"#38bdf8","accentColor":"#f59e0b","titleBase":"Clean English Commercial Title","keywords":["relevant lowercase keywords"],"drawCode":"..."}`;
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
    if (count === 0) return { count: 0, cx: w / 2, cy: h / 2, dist: 1, edgeRatio: 1, span: 0 };
    const cx = sumX / count;
    const cy = sumY / count;
    const dx = (cx - w / 2) / (w / 2);
    const dy = (cy - h / 2) / (h / 2);
    const dist = Math.hypot(dx, dy);
    const edgeRatio = edgeHits / count;
    const span = ((maxX - minX) / w + (maxY - minY) / h) / 2;
    return { count, cx, cy, dist, edgeRatio, span };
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

  function validateDrawCode(code, recBg, palObj, durationSec) {
    if (!code || typeof code !== 'string') throw new Error('No drawCode');
    if (/fillText|strokeText/.test(code)) throw new Error('Text not allowed in freeform vector code');
    if (/shadowBlur\s*=\s*[1-9]/.test(code)) throw new Error('shadowBlur not allowed');
    const fn = new Function('ctx', 'W', 'H', 't', 'duration', 'palette', 'Easing', code);
    const dur = Number(durationSec) || state.duration || 10;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 270;
    const x = c.getContext('2d', { willReadFrequently: true });
    const testTimes = [0, 0.25, 0.5, 0.75, 0.999];
    const testBg = (typeof BG_HEX === 'object' && recBg && BG_HEX[recBg]) ? BG_HEX[recBg] : '#00FF00';
    const testPal = palObj || { primary: '#1e293b', secondary: '#f59e0b', accent: '#ec4899' };

    const evalMode = (mode) => {
      let minCount = Infinity;
      let maxDist = 0;
      let avgDist = 0;
      let avgEdge = 0;
      let avgCount = 0;
      let img0 = null;
      let imgEnd = null;
      for (const t of testTimes) {
        x.save();
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = testBg;
        x.fillRect(0, 0, 480, 270);
        if (mode === 'center') x.translate(240, 135);
        fn(x, 480, 270, t, dur, testPal, Easing);
        x.restore();
        const m = analyzeFrameCenter(x, 480, 270);
        if (t === 0) img0 = x.getImageData(0, 0, 480, 270).data;
        if (t === 0.999) imgEnd = x.getImageData(0, 0, 480, 270).data;
        minCount = Math.min(minCount, m.count);
        maxDist = Math.max(maxDist, m.dist);
        avgDist += m.dist;
        avgEdge += m.edgeRatio;
        avgCount += m.count;
      }
      avgDist /= testTimes.length;
      avgEdge /= testTimes.length;
      avgCount /= testTimes.length;
      const loopDiff = img0 && imgEnd ? frameDiffScore(img0, imgEnd) : 0;
      const score = minCount < 140 ? -1000 : avgCount * Math.max(0.08, 1 - avgDist * 1.15) * (1 - avgEdge * 0.45);
      return { mode, minCount, maxDist, avgDist, avgEdge, avgCount, loopDiff, score };
    };

    const resTop = evalMode('topleft');
    const resCenter = evalMode('center');
    const best = resCenter.score > resTop.score * 1.05 ? resCenter : resTop;

    if (best.minCount < 140) {
      throw new Error('Empty or low-contrast frame');
    }
    if (best.avgDist > 0.36) {
      throw new Error('Off-center composition (stuck near corner)');
    }
    if (best.loopDiff > 24) {
      throw new Error(`Loop jump detected (seam diff ${best.loopDiff.toFixed(1)})`);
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
    progTicker = setInterval(() => {
      if (currentProg < targetCap) {
        setProgress(Math.min(targetCap, currentProg + 0.04));
      }
    }, 320);
  }

  function stopProgressTicker() {
    if (progTicker) {
      clearInterval(progTicker);
      progTicker = null;
    }
  }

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

  async function generate() {
    const famPref = $('famMode').value;
    const engine = $('engineMode').value;
    const keys = getKeys();

    // STOP silently faking AI videos with offline templates when API key is missing!
    if ((engine === 'ai' || famPref === 'ai_code' || famPref === 'AI_BEST') && engine === 'ai' && !keys.length) {
      highlightKeyRequired('Gemini API key কানেক্ট করা নেই। নতুন ও ইউনিক AI ভিডিও জেনারেট করতে উপরে আপনার API key পেস্ট করে Save Keys করুন।');
      $('genStatus').textContent = 'Key Needed';
      showToast('Connect your Gemini API key first to generate fresh AI videos.', 'bad');
      return null;
    }
    clearKeyRequired();

    const cat = pickCat();
    $('genStatus').textContent = `Cat #${cat[0]}…`;
    $('genBtn').disabled = true;
    setProgress(0.1, 'Choosing a fresh Adobe Stock concept…');
    startProgressTicker(0.84);
    let spec = null;
    let usedAiMode = 'demo';

    try {
      const refParts = state.src === 'ref' ? state.refs.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } })) : [];

      if (engine === 'local') {
        setProgress(0.65, 'Building offline quick template…');
        spec = localSpec(cat[0], famPref === 'AI_BEST' || famPref === 'ai_code' ? 'AUTO' : famPref, getUsed());
        usedAiMode = 'local';
      } else if (famPref === 'ai_code' || famPref === 'AI_BEST') {
        const parts = [{ text: codePrompt(cat) }, ...refParts];
        const doReview = !!($('selfReviewChk') && $('selfReviewChk').checked);
        let validated = null;
        let res = null;
        let lastBad = null;
        let lastRev = null;
        const tries = famPref === 'ai_code' ? 3 : 2;
        showReviewBox(null);
        for (let a = 1; a <= tries && !validated; a++) {
          res = await callGemini(parts, (m) => setProgress(Math.max(currentProg, 0.20 + a * 0.18), `AI Custom Try ${a}/${tries} · ${m}`), 'code');
          try {
            // Phase 6: Originality guard rejects color/bg/speed clones & >3 variations (skip when iterating on user's own Reference)
            if (state.src !== 'ref') {
              const origCheck = checkOriginality({
                subject: res.subject || res.topicName,
                topicName: res.topicName,
                layout: res.layout || 'center',
                motion: res.motion || 'loop',
              });
              if (!origCheck.ok) {
                throw new Error(origCheck.reason);
              }
            }
            const palObj = {
              primary: res.primaryColor || '#1e293b',
              secondary: res.secondaryColor || '#38bdf8',
              accent: res.accentColor || '#f59e0b',
            };
            const v = validateDrawCode(res.drawCode, res.recommendedBg, palObj, state.duration);
            if (doReview) {
              setProgress(Math.max(currentProg, 0.65), `AI 6-Frame Self-Review (${a}/${tries})…`);
              const rev = await runSelfReview(v.fn, v.mode, res.recommendedBg, palObj, state.duration, (m) =>
                setProgress(Math.max(currentProg, 0.72), `Self-Review · ${m}`)
              );
              lastRev = rev;
              showReviewBox(rev);
              if (!rev.passed && a < tries) {
                lastBad = new Error(`Self-review score below 7 (${rev.note || 'low quality'})`);
                continue;
              }
            }
            validated = v;
          } catch (e) {
            lastBad = e;
          }
        }
        if (validated && res) {
          customDrawFunction = validated.fn;
          customDrawMode = validated.mode;
          const recBg = ['green', 'blue', 'black', 'white'].includes(res.recommendedBg) ? res.recommendedBg : 'black';
          spec = normSpec(
            {
              family: 'ai_code',
              variant: 'custom',
              bg: recBg,
              palette: [res.primaryColor, res.secondaryColor, res.accentColor, '#38bdf8'],
              titleBase: res.titleBase,
              keywords: res.keywords,
              topicName: res.topicName,
            },
            cat[0]
          );
          spec._meta = {
            subject: res.subject || res.topicName,
            layout: res.layout || 'center',
            motion: res.motion || 'loop',
            loopDiff: validated.loopDiff,
            review: lastRev,
          };
          usedAiMode = 'ai_custom';
        } else if (famPref === 'AI_BEST') {
          // Real Gemini AI Art-Directed fallback (still 100% live AI, NOT offline preset!)
          setProgress(0.72, 'Refining with AI Art-Directed Vector Engine…');
          const specParts = [{ text: specPrompt(cat, 'AUTO') }, ...refParts];
          const specRes = await callGemini(specParts, (m) => setProgress(Math.max(currentProg, 0.78), m), 'fast');
          spec = normSpec(specRes, cat[0]);
          usedAiMode = 'ai_catalog';
        } else {
          throw new Error('Custom AI animation validation failed (' + (lastBad && lastBad.message) + ')');
        }
      } else {
        const parts = [{ text: specPrompt(cat, famPref) }, ...refParts];
        const res = await callGemini(parts, (m) => setProgress(Math.max(currentProg, 0.42), m), 'fast');
        if (famPref !== 'AUTO') res.family = famPref;
        spec = normSpec(res, cat[0]);
        usedAiMode = 'ai_catalog';
      }

      stopProgressTicker();
      setProgress(0.92, 'Rendering live stage & Adobe Stock SEO…');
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
        setEngineBadge('ai', `AI Custom${ld}`);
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
      $('genStatus').textContent = 'AI Error';
      showToast('AI generation failed: ' + (e.message || 'Check API key or retry'), 'bad');
    }
    $('genBtn').disabled = false;
    setTimeout(() => $('aiBox').classList.add('hidden'), 1400);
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
    ctx.fillStyle = state.bg === 'scene' ? '#000' : BG_HEX[state.bg];
    ctx.fillRect(0, 0, LW, LH);
    ctx.save();
    if (!SCENE_FAMS.includes(spec.family) && spec.family !== 'transition' && !(spec.family === 'character' && state.bg === 'scene')) {
      ctx.translate(LW / 2 + state.offX * LW, LH / 2 + state.offY * LH);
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
        renderFrame(cx, W, H, i / total);
        const fr_ = new VideoFrame(cv, {
          timestamp: Math.round((i * 1e6) / fps),
          duration: Math.round(1e6 / fps),
        });
        enc.encode(fr_, { keyFrame: i % kfi === 0 });
        fr_.close();
        while (enc.encodeQueueSize > 16) await fastYield();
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
