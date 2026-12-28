'use strict';
/* ================================================================
   KLORIX STOCK — COMMERCIAL VECTOR IMAGE STUDIO CONTROLLER
   Reuses the 8-family deterministic Commercial Vector Engine +
   Reference Image/Video Analyzer + Offline Engine + 16MP JPEG APP1 XMP
================================================================ */
(function initStockImageStudio() {
  const stage = $('stage');
  const stageCtx = stage.getContext('2d', { alpha: false });

  const IMG_BG_HEX = {
    white: '#FFFFFF',
    soft: '#F8FAFC',
    dark: '#0B1120',
    green: '#00FF00',
    scene: '#000000',
  };

  // Meaningful commercial stock illustration families (zero spinners / zero awkward faces)
  const MEANINGFUL_FAMS = ['icon', 'icon_grid', 'infographic', 'landscape'];
  const IMG_FAMS = ['icon', 'icon_grid', 'infographic', 'landscape', 'background'];

  const state = {
    spec: null,
    mode: 'vector', // 'vector' | 'raster'
    rasterImg: null,
    bg: 'white',
    palette: ['#1e293b', '#f59e0b', '#ec4899', '#38bdf8'],
    scale: 1,
    offX: 0,
    offY: 0,
    rotDeg: 0,
    flipX: false,
    flipY: false,
    poseT: 0.28, // 0..1 keyframe pose inside the vector engine
    exportW: 5120,
    exportH: 2880,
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }

  /* ================================================================
     USED IMAGE TOPICS (SYNCED WITH KLORIX DASHBOARD as_used_img_topics_v2)
  ================================================================ */
  let rotIdx = parseInt(lsGet('as_img_cat_rot_v2', '0'), 10) % 21;
  if (!Number.isFinite(rotIdx) || rotIdx < 0) rotIdx = 0;

  function getUsed() {
    try {
      const arr = JSON.parse(lsGet('as_used_img_topics_v2', '[]'));
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function addUsed(s) {
    const u = getUsed();
    u.push(s);
    lsSet('as_used_img_topics_v2', JSON.stringify(u.slice(-400)));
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
            `<div class="used-row"><span class="ok">✓</span> <span>${u.length - i}. ${String(t).replace(/</g, '&lt;')}</span></div>`
        )
        .join('') || '<span class="muted-txt">No history yet.</span>';
  }
  $('clearHist').onclick = () => {
    lsSet('as_used_img_topics_v2', '[]');
    renderUsed();
    showToast('Image topic history cleared.', 'info');
  };

  /* ================================================================
     GEMINI MULTI-KEY ROTATION & MODEL AUTO-DISCOVERY (SHARED KEYS)
  ================================================================ */
  const apiKeysInput = $('apiKeysInput');
  apiKeysInput.value = lsGet('as_gemini_api_keys_v1', '');
  let currentKeyIndex = 0;
  let MODEL_LIST = [];
  let IMAGE_MODEL_LIST = [];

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
    lsSet('sms_img_model', $('modelSelect').value);
  };

  const FAST_TEXT_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite-preview',
  ];
  const EXTRA_FREE_SELECTABLE = [
    'gemini-3.5-flash',
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
  ];
  const PAID_OR_BLOCKED_RE =
    /(3\.8|3\.9|gemini-4|argon|hydrogen|neon|carbon|pro|thinking|tts|image|embedding|live|audio|omni|1\.5|2\.0|exp|robotics|computer-use)/i;
  let VERIFIED_FAST_MODELS = [];
  const MODEL_LATENCY_MS = {};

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
      if (!r.ok) return { text: [], image: [] };
      const all = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'));
      const rawText = all
        .filter((m) => /gemini/i.test(m.name) && /flash/i.test(m.name) && !PAID_OR_BLOCKED_RE.test(m.name))
        .map((m) => m.name.replace('models/', ''));
      const order = [...FAST_TEXT_MODELS, ...EXTRA_FREE_SELECTABLE];
      const priority = (n) => {
        const idx = order.indexOf(n);
        return idx >= 0 ? idx : 50;
      };
      const text = [...new Set(rawText)].sort((a, b) => priority(a) - priority(b));
      const image = all
        .filter((m) => /gemini/i.test(m.name) && /image/i.test(m.name) && !/(1\.5|2\.0)/i.test(m.name))
        .map((m) => m.name.replace('models/', ''));
      return { text, image };
    } catch {
      return { text: [], image: [] };
    }
  }

  async function scanWorkingFreeModels(key) {
    const probes = await Promise.all(FAST_TEXT_MODELS.map((m) => probeModelFast(m, key)));
    const active = probes.filter((p) => p.ok).sort((a, b) => a.ms - b.ms);
    for (const p of active) MODEL_LATENCY_MS[p.model] = p.ms;
    return active;
  }

  function fillModels(list) {
    const sel = $('modelSelect');
    const keep = lsGet('sms_img_model', 'AUTO');
    const cleanList = [
      ...new Set([...VERIFIED_FAST_MODELS, ...FAST_TEXT_MODELS, ...EXTRA_FREE_SELECTABLE, ...(list || [])]),
    ].filter((m) => !PAID_OR_BLOCKED_RE.test(m));
    sel.innerHTML = '<option value="AUTO">Auto (Fastest Free: 3.5-lite → 3.1-lite → 3-flash)</option>';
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
      lsSet('sms_img_model', 'AUTO');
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
    let foundText = [];
    let foundImg = [];
    let activeModels = [];
    for (let i = 0; i < keys.length; i++) {
      const [res, active] = await Promise.all([loadModels(keys[i]), scanWorkingFreeModels(keys[i])]);
      if (res.text.length && !foundText.length) foundText = res.text;
      if (res.image.length && !foundImg.length) foundImg = res.image;
      if (active.length && !activeModels.length) activeModels = active;
      const short = keys[i].slice(0, 6) + '…' + keys[i].slice(-4);
      lines.push(
        active.length
          ? `<div class="ok">✓ Key #${i + 1} (${short}): ${active.map((a) => `${a.model} (${a.ms}ms)`).slice(0, 3).join(', ')}</div>`
          : res.text.length
            ? `<div class="am">⚠ Key #${i + 1} (${short}): Connected (select a model from dropdown)</div>`
            : `<div class="bad">✗ Key #${i + 1} (${short}): failed</div>`
      );
    }
    box.innerHTML = lines.join('');
    if (activeModels.length) VERIFIED_FAST_MODELS = activeModels.map((a) => a.model);
    if (foundText.length) MODEL_LIST = foundText;
    fillModels(MODEL_LIST);
    if (foundImg.length) IMAGE_MODEL_LIST = foundImg;
  };

  function getAdminFastModel() {
    try {
      const raw = lsGet('klorix_admin_ai_config_v1', '') || sessionStorage.getItem('klorix_admin_ai_config_v1') || '';
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.fastModel === 'string' && parsed.fastModel.trim() && !PAID_OR_BLOCKED_RE.test(parsed.fastModel)) {
          return parsed.fastModel.trim();
        }
      }
    } catch {}
    return '';
  }

  function modelCandidates() {
    const v = $('modelSelect').value;
    if (v === 'CUSTOM') return [$('customModelInput').value.trim() || 'gemini-3.5-flash-lite'];
    const adminFast = getAdminFastModel();
    const auto = [...new Set([...(adminFast ? [adminFast] : []), ...VERIFIED_FAST_MODELS, ...FAST_TEXT_MODELS])].slice(0, 5);
    return v === 'AUTO' ? auto : [v, ...auto.filter((m) => m !== v)];
  }

  function parseJSON(text) {
    const t = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('No JSON object in model output');
    return JSON.parse(t.slice(a, b + 1));
  }

  async function callGeminiJson(parts, onStatus) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key first (or switch Engine to Offline Commercial Engine).');
    let last = null;
    const maxKeyTries = Math.min(keys.length, 3);
    const cands = modelCandidates().slice(0, 3);
    for (let ka = 0; ka < maxKeyTries; ka++) {
      const ki = (currentKeyIndex + ka) % keys.length;
      const key = keys[ki];
      currentKeyIndex = ki;
      updateKeyBadges();
      for (const m of cands) {
        try {
          if (onStatus) onStatus(`Fast AI Plan · Key #${ki + 1} → ${m}`);
          const genCfg = { responseMimeType: 'application/json', maxOutputTokens: 2048, temperature: 0.75 };
          const r = await gfetch(
            m,
            key,
            {
              contents: [{ role: 'user', parts }],
              generationConfig: genCfg,
            },
            18000
          );
          if (!r.ok) {
            const t = await r.text();
            if (r.status === 401 || r.status === 403) throw new Error('AUTH_' + r.status + ': ' + t.slice(0, 90));
            if (r.status === 400 && parts.some((p) => p && p.file_data)) {
              const stripped = parts.filter((p) => !(p && p.file_data));
              if (stripped.length) {
                parts = stripped;
                continue;
              }
            }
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
        }
      }
    }
    throw last || new Error('All keys and models failed.');
  }

  async function callGeminiImageGen(promptText, refParts, onStatus) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key to use Real AI Image mode.');
    const imgModels = IMAGE_MODEL_LIST.length
      ? IMAGE_MODEL_LIST
      : ['gemini-2.5-flash-image', 'gemini-3.1-flash-image-preview'];
    let last = null;
    for (let ka = 0; ka < keys.length; ka++) {
      const ki = (currentKeyIndex + ka) % keys.length;
      const key = keys[ki];
      currentKeyIndex = ki;
      updateKeyBadges();
      for (const m of imgModels) {
        try {
          if (onStatus) onStatus(`Rendering AI Illustration · Key #${ki + 1} → ${m}`);
          const parts = [{ text: promptText }, ...refParts];
          const r = await gfetch(
            m,
            key,
            {
              contents: [{ role: 'user', parts }],
              generationConfig: { responseModalities: ['IMAGE'] },
            },
            90000
          );
          if (!r.ok) {
            const t = await r.text();
            if (r.status === 401 || r.status === 403) throw new Error('AUTH_' + r.status + ': ' + t.slice(0, 90));
            throw new Error(`HTTP ${r.status} on ${m}`);
          }
          const d = await r.json();
          const pList = d.candidates?.[0]?.content?.parts || [];
          const imgPart = pList.find((p) => p.inlineData?.data || p.inline_data?.data);
          if (!imgPart) throw new Error('No image returned by ' + m);
          const idata = imgPart.inlineData || imgPart.inline_data;
          const mime = idata.mimeType || idata.mime_type || 'image/png';
          return `data:${mime};base64,${idata.data}`;
        } catch (e) {
          last = e;
          if (String(e.message).startsWith('AUTH_')) break;
        }
      }
    }
    throw last || new Error('No Gemini Image model succeeded with current API keys.');
  }

  /* ================================================================
     REFERENCE MEDIA (IMAGES & VIDEO KEYFRAME EXTRACTOR — SAME AS VIDEO!)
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

  async function videoFrames(file, n = 4) {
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
      v.currentTime = v.duration * (0.1 + (0.8 * i) / (n - 1));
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

  function videoUrlFrames(urlStr, n = 4) {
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
            v.currentTime = steps === 1 ? 0 : dur * (0.1 + (0.8 * i) / (steps - 1));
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

  function renderRefMedia() {
    const listEl = $('refUrlList');
    if (listEl) {
      listEl.textContent = '';
      state.refUrls.forEach((entry, idx) => {
        const chip = document.createElement('span');
        chip.className = 'ref-url-chip';
        chip.title = entry.url;
        const label = document.createElement('span');
        label.className = 'ref-url-text';
        label.textContent = entry.label;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'ref-url-rm';
        rm.setAttribute('aria-label', 'Remove URL');
        rm.textContent = '×';
        rm.onclick = () => {
          state.refUrls.splice(idx, 1);
          renderRefMedia();
        };
        chip.appendChild(label);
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
        img.alt = 'Reference';
        thumbs.appendChild(img);
      });
      if (state.refs.length || state.refUrls.length) {
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'btn sm ghost';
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

  function parseUrlTopicClues(urlStr) {
    try {
      const u = new URL(urlStr);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      let site = host;
      if (host.includes('stock.adobe.com')) site = 'Adobe Stock';
      else if (host.includes('shutterstock.com')) site = 'Shutterstock';
      else if (host.includes('freepik.com')) site = 'Freepik';
      else if (host.includes('vecteezy.com')) site = 'Vecteezy';
      else if (host.includes('youtube.com') || host.includes('youtu.be')) site = 'YouTube';
      else if (host.includes('pinterest.')) site = 'Pinterest';

      const segs = u.pathname
        .split('/')
        .map((s) => decodeURIComponent(s).trim())
        .filter((s) => s && !/^\d+$/.test(s) && !/^(video|images|image|photo|illustration|vector|clip|watch|pin|shorts|free-vector|premium-vector|en|stock-photo)$/i.test(s));
      const longest = segs.sort((a, b) => b.length - a.length)[0] || '';
      const clue = longest
        .replace(/\.[a-z0-9]{2,5}$/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\d{5,}\b/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120);
      return { site, clue };
    } catch {
      return { site: 'Reference', clue: '' };
    }
  }

  async function scanReferenceUrlWithAI(urlStr, isYouTube, fallbackClue, extraFrames = []) {
    const keys = getKeys();
    if (!keys.length) return '';
    const cands = modelCandidates().slice(0, 3);
    const key = keys[currentKeyIndex % keys.length];
    const promptTxt = isYouTube
      ? `Watch this video and summarize its visual design for an ORIGINAL commercial 2D vector illustration:
1) Main subject & objects
2) Visual style (flat/line/badge/infographic/landscape)
3) Dominant colors & background.
Keep it concise (max 70 words, plain English, no markdown, no brands/logos).`
      : `Inspect this webpage URL (${urlStr}) and summarize the exact subject, visual style, dominant colors, composition, and background${fallbackClue ? ` (URL hint: "${fallbackClue}")` : ''}.
Keep it concise (max 70 words, plain English, no markdown, no brands/logos/watermarks). If unreadable, reply: NONE`;

    for (const m of cands) {
      try {
        const parts = [{ text: promptTxt }];
        if (isYouTube) parts.push({ file_data: { file_uri: urlStr } });
        extraFrames.slice(0, 3).forEach((b64) => {
          parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
        });
        const body = {
          contents: [{ role: 'user', parts }],
          generationConfig: { maxOutputTokens: 260 },
        };
        if (!isYouTube) body.tools = [{ url_context: {} }];
        const r = await gfetch(m, key, body, 22000);
        if (!r.ok) continue;
        const d = await r.json();
        const out = (d.candidates?.[0]?.content?.parts || [])
          .filter((p) => !p.thought && p.text)
          .map((p) => p.text.trim())
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (out && !/^NONE\b/i.test(out) && out.length > 12) return out.slice(0, 380);
      } catch {}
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
          const frames = await videoUrlFrames(urlStr, 4);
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

      let aiSummary = '';
      if (getKeys().length && (ytId || (!isDirectImg && !isDirectVid))) {
        if (btn) btn.textContent = ytId ? 'Analyzing…' : 'AI Scanning…';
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
        showToast(`AI scanned ${site}${captured ? ` + ${captured} frame(s)` : ''} — ready!`, 'ok');
      } else if (captured > 0) {
        showToast(`Added URL reference (${captured} frame${captured > 1 ? 's' : ''} captured)`, 'ok');
      } else if (clue) {
        showToast(`Scanned ${site} title: "${clue}" — add a screenshot too for exact visual matching`, 'info');
      } else {
        showToast('URL saved as reference context (add screenshot for closer visual match)', 'info');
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
          state.refs.push(...(await videoFrames(f)));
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
     COMMERCIAL STOCK ILLUSTRATION PROMPTS
  ================================================================ */
  function imageCatalogText() {
    return `FAMILIES (family: variants):
- icon: single | badge | trio   (bold commercial vector illustration / emblem from ICONS)
- icon_grid: grid6 | grid8 | row4 | row3   (commercial vector icon pack set)
- infographic: ${VARIANTS.infographic.join(' | ')}   (clean data charts & workflow graphics, no gibberish text)
- landscape: ${VARIANTS.landscape.join(' | ')}   (full flat editorial vector landscape, bg must be "scene")
- background: ${VARIANTS.background.join(' | ')}   (clean geometric/wave vector background — ONLY if explicitly requested)
ICONS (exact ids): ${ICON_NAMES.join(', ')}
ICON STYLES: flat, glossy, line, badge.
bg: white | soft | dark | green (isolated commercial stock graphic) | scene (full environment).`;
  }

  function getRefContextText() {
    if (state.src !== 'ref') return '';
    const refTitle = ($('refTitleInput')?.value || '').trim();
    const lines = state.refUrls
      .map((x) => (x.aiSummary ? `${x.site} AI SCAN: ${x.aiSummary} (${x.url})` : x.clue ? `${x.site}: "${x.clue}" (${x.url})` : x.url))
      .join('\n');
    const out = [];
    if (refTitle) out.push(`REFERENCE CONCEPT / STYLE NOTE: "${refTitle}"`);
    if (lines) out.push(`REFERENCE URL ANALYSIS:\n${lines}`);
    if (state.refs.length > 0) out.push(`ATTACHED REFERENCE IMAGES/FRAMES (${state.refs.length}): match subject, colors, mood & layout closely while keeping artwork 100% original.`);
    return out.join('\n');
  }

  function imageSpecPrompt(cat, famPref) {
    const used = getUsed().slice(-60).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    return `You are an Adobe Stock commercial vector illustration art director. Design ONE high-demand, genuinely useful 2D vector stock image for Adobe Stock category #${cat[0]} "${cat[1]}".
The illustration is rendered natively at 16MP by a deterministic commercial vector engine, so choose ONLY from this catalog:
${imageCatalogText()}
${famPref && famPref !== 'AUTO' ? `REQUIRED family: ${famPref}.` : 'Choose the most sellable commercial illustration family for this category.'}
${topic ? `USER TOPIC: "${topic}" — pick the closest commercial match from the catalog.` : ''}
${refCtx}
RULES:
- Practical, high-utility commercial concept buyers actually purchase on Adobe Stock (icons, icon packs, business charts, UI elements, flat landscapes). NEVER include human faces or cartoon people.
- Do NOT repeat these already-used concepts: [${used}]
- Prefer bg "white" or "soft" for isolated vectors/icons/infographics, or "scene" for landscapes/backgrounds.
- palette: 4 harmonious commercial hex colors with strong contrast against bg.
- icons: 3-6 exact ids from ICONS (first is the hero).
- poseT: a number between 0.15 and 0.85 representing the most iconic visual composition.
- titleBase: English, 32-48 characters, descriptive, no brand names, no "AI" or "16MP" or background color.
- keywords: 44 English lowercase keywords ordered by importance. No brands.
Return JSON only:
{"topicName":"...","family":"icon","variant":"single","icons":["rocket","gear","chip"],"style":"glossy","bg":"white","poseT":0.3,"palette":["#1e293b","#f59e0b","#ec4899","#38bdf8"],"titleBase":"...","keywords":["..."]}`;
  }

  function rasterPlanPrompt(cat) {
    const used = getUsed().slice(-40).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    return `You are an Adobe Stock commercial vector art director. Plan ONE ultra-clean, flat/3D-flat commercial vector stock illustration for category #${cat[0]} "${cat[1]}".
Avoid used topics: [${used}]. ${topic ? `User topic: "${topic}".` : ''} ${refCtx}
STRICT RULE: NEVER depict human faces, recognizable people, or brand logos — focus on crisp commercial objects, icons, nature, or flat scenes.
Return JSON only:
{"topicName":"...","imagePrompt":"Detailed commercial Adobe Stock vector illustration prompt on clean solid pure white background, no human faces, no text, no watermark, crisp vector edges, balanced studio lighting","titleBase":"32-48 char English title","keywords":["44 lowercase english keywords"]}`;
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
      lsSet('as_img_cat_rot_v2', String(rotIdx));
      nextCatLabel();
      return c;
    }
    return CATS.find((c) => c[0] === m) || CATS[3];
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

  function finalizeStillSpec(sp) {
    if (sp.family === 'icon') {
      // Keep icons 100% upright, full-scale, never squished mid-flip or half-drawn
      sp.anim = 'still';
      sp.poseT = 0.5;
    } else if (sp.family === 'infographic') {
      // Render charts & workflows 100% grown and meaningful
      sp.poseT = 0.78;
    } else if (sp.family === 'icon_grid') {
      sp.poseT = 0.65;
    } else {
      sp.poseT = typeof sp.poseT === 'number' && sp.poseT >= 0.25 && sp.poseT <= 0.85 ? sp.poseT : 0.45;
    }
    return sp;
  }

  function pickCategoryImageFamily(catId, famPref) {
    if (famPref && famPref !== 'AUTO' && IMG_FAMS.includes(famPref)) return famPref;
    const cm = CATMAP[catId] || CATMAP['4'];
    const catFams = (cm.fams || []).filter((f) => MEANINGFUL_FAMS.includes(f));
    const pool = catFams.length ? catFams : ['icon', 'icon_grid', 'infographic'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function localImageSpec(catId, famPref) {
    const useFam = pickCategoryImageFamily(catId, famPref);
    const sp = localSpec(catId, useFam, getUsed());
    // Default isolated stock illustrations to clean white or soft studio background
    if (!SCENE_FAMS.includes(sp.family) && sp.bg !== 'scene') {
      sp.bg = Math.random() < 0.78 ? 'white' : 'soft';
      sp.palette = safePalette('any');
    }
    return finalizeStillSpec(sp);
  }

  function normalizeImageBg(bg, fam) {
    if (SCENE_FAMS.includes(fam)) return 'scene';
    if (['white', 'soft', 'dark', 'green'].includes(bg)) return bg;
    if (bg === 'scene' && fam === 'character') return 'scene';
    if (bg === 'black') return 'dark';
    return 'white';
  }

  async function generate() {
    const cat = pickCat();
    const famPref = $('famMode').value;
    const engine = $('engineMode').value;
    $('genStatus').textContent = `Cat #${cat[0]}…`;
    $('genBtn').disabled = true;
    setProgress(0.12, 'Planning meaningful commercial vector…');
    startProgressTicker(0.86);
    let okResult = null;
    try {
      if (engine === 'ai_raster') {
        const ytRef = state.src === 'ref' ? state.refUrls.find((x) => x.isYouTube) : null;
        const imgRefParts = state.src === 'ref' ? state.refs.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } })) : [];
        const planParts = [...imgRefParts, ...(ytRef ? [{ file_data: { file_uri: ytRef.url } }] : [])];
        const plan = await callGeminiJson([{ text: rasterPlanPrompt(cat) }, ...planParts], (m) => setProgress(Math.max(currentProg, 0.35), m));
        const dataUrl = await callGeminiImageGen(
          (plan.imagePrompt || plan.topicName) + ', clean commercial flat-3D vector stock illustration, pure white background, no text, no watermarks, crisp vector artwork',
          imgRefParts,
          (m) => setProgress(Math.max(currentProg, 0.68), m)
        );
        const img = new Image();
        await new Promise((res, rej) => {
          img.onload = res;
          img.onerror = rej;
          img.src = dataUrl;
        });
        state.mode = 'raster';
        state.rasterImg = img;
        state.bg = 'white';
        state.spec = normSpec({
          family: 'icon',
          variant: 'single',
          bg: 'white',
          topicName: plan.topicName || 'Commercial Stock Illustration',
          titleBase: plan.titleBase || plan.topicName || 'Commercial Vector Illustration',
          keywords: Array.isArray(plan.keywords) ? plan.keywords : [],
        }, cat[0]);
        applySpec(state.spec, true, true);
        addUsed(`${state.spec.topicName} [ai_image]`);
        okResult = state.spec;
      } else if (engine === 'ai' && getKeys().length) {
        try {
          const ytRef = state.src === 'ref' ? state.refUrls.find((x) => x.isYouTube) : null;
          const parts = [
            { text: imageSpecPrompt(cat, famPref) },
            ...(state.src === 'ref' ? state.refs.map((d) => ({ inline_data: { mime_type: 'image/jpeg', data: d } })) : []),
            ...(ytRef ? [{ file_data: { file_uri: ytRef.url } }] : []),
          ];
          const res = await callGeminiJson(parts, (m) => setProgress(Math.max(currentProg, 0.42), m));
          if (famPref !== 'AUTO' && IMG_FAMS.includes(famPref)) res.family = famPref;
          else if (!MEANINGFUL_FAMS.includes(res.family)) res.family = pickCategoryImageFamily(cat[0], 'AUTO');
          const sp = normSpec(res, cat[0]);
          sp.bg = normalizeImageBg(res.bg, sp.family);
          sp.poseT = typeof res.poseT === 'number' && res.poseT >= 0.25 && res.poseT <= 0.85 ? res.poseT : 0.5;
          finalizeStillSpec(sp);
          state.mode = 'vector';
          state.rasterImg = null;
          applySpec(sp, true, false);
          addUsed(`${sp.topicName} [${signature(sp)}]`);
          okResult = sp;
        } catch (aiErr) {
          setProgress(0.85, 'AI slow/busy — instant Offline Commercial Vector');
          showToast('AI slow/busy — generated instantly via Commercial Vector Engine.', 'info');
          const sp = localImageSpec(cat[0], famPref);
          state.mode = 'vector';
          state.rasterImg = null;
          applySpec(sp, true, false);
          addUsed(`${sp.topicName} [${signature(sp)}]`);
          okResult = sp;
        }
      } else {
        if (engine === 'ai') {
          setProgress(0.6, 'No API key — using Offline Commercial Engine');
          showToast('No API key found; generated using Offline Commercial Engine.', 'info');
        }
        const sp = localImageSpec(cat[0], famPref);
        state.mode = 'vector';
        state.rasterImg = null;
        applySpec(sp, true, false);
        addUsed(`${sp.topicName} [${signature(sp)}]`);
        okResult = sp;
      }
      stopProgressTicker();
      $('genStatus').textContent = `Cat #${cat[0]} Ready`;
      setProgress(1, 'Completed!');
    } catch (e) {
      stopProgressTicker();
      $('genStatus').textContent = 'Error';
      showToast('Generation error: ' + e.message, 'bad');
    }
    $('genBtn').disabled = false;
    setTimeout(() => $('aiBox').classList.add('hidden'), 1400);
    return okResult;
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

  function applySpec(spec, fresh, isRaster) {
    state.spec = spec;
    state.bg = isRaster ? 'white' : normalizeImageBg(spec.bg, spec.family);
    state.palette = (spec.palette || safePalette('any')).slice();
    state.poseT = typeof spec.poseT === 'number' ? spec.poseT : 0.28;
    $('poseScrub').value = Math.round(state.poseT * 100);
    $('poseLbl').textContent = `Pose ${Math.round(state.poseT * 100)}%`;

    if (fresh) {
      state.offX = 0;
      state.offY = 0;
      state.scale = 1;
      state.rotDeg = 0;
      state.flipX = false;
      state.flipY = false;
      $('xR').value = 0;
      $('yR').value = 0;
      $('scaleR').value = 100;
      $('rotR').value = 0;
      updatePosLabels();
    }

    const c = CATS.find((item) => item[0] === spec.cat) || CATS[3];
    $('catSel').value = c[0] + '|' + c[1];
    $('catLabel').textContent = `Category #${c[0]} · ${c[1]}`;
    $('conceptName').textContent = spec.topicName;
    $('specLine').textContent = isRaster
      ? 'AI Studio Illustration · 16MP Ready'
      : `${spec.family} · ${spec.variant}${
          spec.family === 'icon' || spec.family === 'icon_grid' ? ' · ' + spec.style : ''
        }${spec.family === 'character' ? ' · ' + spec.character.type : ''}`;

    state.conceptTitleBase = spec.titleBase;
    state.baseKeywords = spec.keywords;
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
      $(id).value = state.palette[i];
    });
    $('styleSel').value = spec.style || 'glossy';
    setBgButtons();
    syncSeo();
    redrawStage();
  }

  /* ================================================================
     NATIVE 16MP VECTOR RENDERING PIPELINE
  ================================================================ */
  function renderIllustration(target, W, H) {
    ctx = target;
    CURK = { t: state.poseT, d: 8, s: state.poseT * 8 };
    const spec = state.spec;
    if (!spec) return;

    const bgFill = IMG_BG_HEX[state.bg] || '#FFFFFF';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, W, H);

    if (state.mode === 'raster' && state.rasterImg) {
      ctx.save();
      ctx.translate(W / 2 + state.offX * W, H / 2 + state.offY * H);
      if (state.rotDeg !== 0) ctx.rotate((state.rotDeg * Math.PI) / 180);
      ctx.scale((state.flipX ? -1 : 1) * state.scale, (state.flipY ? -1 : 1) * state.scale);
      const iw = state.rasterImg.naturalWidth || W;
      const ih = state.rasterImg.naturalHeight || H;
      const fit = Math.min((W * 0.9) / iw, (H * 0.9) / ih);
      ctx.drawImage(state.rasterImg, (-iw * fit) / 2, (-ih * fit) / 2, iw * fit, ih * fit);
      ctx.restore();
      return;
    }

    const mappedBg = state.bg === 'dark' ? 'black' : state.bg === 'soft' ? 'white' : state.bg;
    PAL = {
      a: state.palette[0],
      b: state.palette[1],
      c: state.palette[2],
      e: state.palette[3],
      d: '#0f172a',
      l: '#ffffff',
      m: '#cbd5e1',
      w: '#9a6b4b',
      bg: mappedBg,
    };

    const isFullScene = SCENE_FAMS.includes(spec.family) || (spec.family === 'character' && state.bg === 'scene');
    // Cover-fit for full scenes, contain-fit for isolated vector objects (handles 16:9, 3:2, and 1:1 cleanly!)
    const sx = W / LW;
    const sy = H / LH;
    const uniform = isFullScene ? Math.max(sx, sy) : Math.min(sx, sy);
    const ox = (W - LW * uniform) / 2;
    const oy = (H - LH * uniform) / 2;

    ctx.setTransform(uniform, 0, 0, uniform, ox, oy);
    ctx.save();
    if (!isFullScene) {
      ctx.translate(LW / 2 + state.offX * LW, LH / 2 + state.offY * LH);
      if (state.rotDeg !== 0) ctx.rotate((state.rotDeg * Math.PI) / 180);
      ctx.scale((state.flipX ? -1 : 1) * state.scale, (state.flipY ? -1 : 1) * state.scale);
      ctx.translate(-LW / 2, -LH / 2);
    }
    const s2 = Object.assign({}, spec, { bg: mappedBg });
    try {
      FAM[spec.family](s2);
    } catch (e) {
      console.error('Image render error:', e);
    }
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  function redrawStage() {
    // Match stage preview & shell aspect to selected export aspect ratio (zero black bars)
    const asp = state.exportW / state.exportH;
    const pw = 1600;
    const ph_ = Math.round(pw / asp);
    if (stage.width !== pw || stage.height !== ph_) {
      stage.width = pw;
      stage.height = ph_;
    }
    const shell = stage.parentElement;
    if (shell) {
      shell.style.aspectRatio = `${state.exportW} / ${state.exportH}`;
      shell.style.maxWidth = `calc(49vh * ${asp.toFixed(4)})`;
    }
    renderIllustration(stageCtx, stage.width, stage.height);
  }

  /* ================================================================
     ADOBE STOCK SEO METADATA & FILENAME PREVIEW
  ================================================================ */
  function buildCategoryFileName(categoryId, categoryName, title, ext) {
    const cleanCat = (categoryName || 'Illustration').replace(/[<>:"/\\|?*]+/g, '').trim();
    const cleanTitle = (title || 'Commercial Vector Illustration')
      .replace(/[<>:"/\\|?*]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 56);
    return `Cat${categoryId || '4'} - ${cleanCat} - ${cleanTitle}.${ext}`;
  }

  function syncSeo() {
    const bgLabel = {
      white: 'Isolated on White Background',
      soft: 'on Clean Light Background',
      dark: 'on Dark Background',
      green: 'on Green Background',
      scene: 'Vector Illustration',
    }[state.bg];
    const bgKw = {
      white: ['isolated', 'white background', 'cutout', 'clean background', 'vector'],
      soft: ['light background', 'minimalist', 'clean background', 'modern', 'vector'],
      dark: ['dark background', 'modern', 'graphic', 'bold', 'vector'],
      green: ['green background', 'isolated', 'cutout', 'chroma', 'vector'],
      scene: ['illustration', 'flat design', 'scenery', 'editorial', 'vector'],
    }[state.bg];

    const base = (state.conceptTitleBase || 'Commercial Vector Illustration')
      .replace(/\b(animation|animated|loop|motion|4k|video)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    let title = `${base} ${bgLabel}`.replace(/\s+/g, ' ').trim();
    if (title.length > 70) title = `${base.slice(0, Math.max(12, 70 - bgLabel.length - 1)).trim()} ${bgLabel}`;
    $('seoTitle').value = title;

    const catName = $('catSel').value.split('|')[1] || '';
    const catKw = catName
      .toLowerCase()
      .split(/\s+and\s+|\s+/)
      .filter((w) => w.length > 2 && w !== 'the');
    const all = [
      ...bgKw,
      'illustration',
      'commercial',
      'graphic',
      'flat',
      ...catKw,
      ...state.baseKeywords.filter((w) => !/^(animation|animated|motion|video|4k|loop|looping|greenscreen|bluescreen)$/i.test(w)),
      'clipart',
      'emblem',
      'icon',
      'symbol',
      'artwork',
      'design',
      'digital',
      'concept',
      'modern',
      'template',
    ];
    const out = [];
    const seen = new Set();
    for (const k of all) {
      const w = String(k).toLowerCase().trim();
      if (w && !seen.has(w) && !['mastercard', 'visa', 'youtube', 'netflix', 'apple', 'the'].includes(w)) {
        seen.add(w);
        out.push(w);
      }
      if (out.length >= 49) break;
    }
    $('seoKw').value = out.join(', ');
    updateSeoCounts();
    updateFileNamePreview();
  }

  function updateFileNamePreview() {
    const [catId, catName] = ($('catSel').value || '4|Drinks').split('|');
    const title = $('seoTitle').value.trim();
    $('fileNamePreview').textContent = 'File: ' + buildCategoryFileName(catId, catName, title, 'jpg');

    const isAiRaster = state.mode === 'raster';
    const gCat = $('guideCat');
    if (gCat) gCat.textContent = `#${catId} — ${catName}`;
    const gBadge = $('guideModeBadge');
    if (gBadge) {
      gBadge.textContent = isAiRaster ? 'AI Image Mode' : 'Zero Release Risk ✓';
      gBadge.className = 'badge-sm ' + (isAiRaster ? 'cyan' : 'emerald');
    }
    const gAi = $('guideGenAi');
    if (gAi) {
      gAi.innerHTML = isAiRaster
        ? '<span class="guide-pill check">☑ টিক দিন (Check)</span>'
        : '<span class="guide-pill uncheck">☐ খালি রাখুন (Uncheck)</span>';
    }
    const gFic = $('guideFictional');
    if (gFic) {
      gFic.innerHTML = isAiRaster
        ? '<span class="guide-pill check">☑ টিক দিন (Check)</span>'
        : '<span class="guide-pill uncheck">☐ খালি রাখুন</span>';
    }
    const gRel = $('guideRelease');
    if (gRel) gRel.innerHTML = '<span class="guide-pill no">No সিলেক্ট করুন</span>';
  }

  function updateSeoCounts() {
    const t = $('seoTitle').value.trim().length;
    const k = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).length;
    $('titleCount').textContent = t + '/70';
    $('titleCount').className = 'mono ' + (t > 70 ? 'bad' : 'ok');
    $('kwCount').textContent = k + '/49';
    $('kwCount').className = 'mono ' + (k > 49 || k < 25 ? 'bad' : 'ok');
    updateFileNamePreview();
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
      e.currentTarget.textContent = 'Copied';
      setTimeout(() => { e.currentTarget.textContent = orig; }, 1300);
    } catch {
      showToast('Clipboard blocked — copy manually.', 'bad');
    }
  };

  /* ================================================================
     STAGE CONTROLS (BG, PALETTE, POSE SCRUB, TRANSFORM, REMIX)
  ================================================================ */
  function setBgButtons() {
    document.querySelectorAll('#bgBtns button').forEach((b) => {
      b.classList.toggle('on', b.dataset.bg === state.bg);
      const sp = state.spec;
      const sceneOnly = state.mode === 'vector' && sp && SCENE_FAMS.includes(sp.family);
      const sceneOk = state.mode === 'vector' && sp && ['character', 'landscape', 'background'].includes(sp.family);
      b.disabled = (sceneOnly && b.dataset.bg !== 'scene') || (!sceneOk && b.dataset.bg === 'scene');
    });
  }

  document.querySelectorAll('#bgBtns button').forEach((b) => {
    b.onclick = () => {
      state.bg = b.dataset.bg;
      if (state.spec) state.spec.bg = state.bg;
      setBgButtons();
      syncSeo();
      redrawStage();
    };
  });

  ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
    $(id).oninput = (e) => {
      state.palette[i] = e.target.value;
      redrawStage();
    };
  });

  $('palBtn').onclick = () => {
    state.palette = safePalette(state.bg === 'green' ? 'green' : 'any');
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => { $(id).value = state.palette[i]; });
    redrawStage();
  };

  $('styleSel').innerHTML = ['flat', 'glossy', 'line', 'badge', 'neon']
    .map((s) => `<option value="${s}">${s.charAt(0).toUpperCase() + s.slice(1)} style</option>`)
    .join('');
  $('styleSel').onchange = (e) => {
    if (!state.spec) return;
    state.spec.style = e.target.value;
    redrawStage();
  };

  $('poseScrub').oninput = (e) => {
    state.poseT = Number(e.target.value) / 100;
    $('poseLbl').textContent = `Pose ${e.target.value}%`;
    redrawStage();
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
      redrawStage();
    };
  });
  $('flipXBtn').onclick = () => { state.flipX = !state.flipX; redrawStage(); };
  $('flipYBtn').onclick = () => { state.flipY = !state.flipY; redrawStage(); };
  $('resetPosBtn').onclick = () => {
    state.scale = 1;
    state.offX = 0;
    state.offY = 0;
    state.rotDeg = 0;
    state.flipX = false;
    state.flipY = false;
    $('scaleR').value = 100;
    $('xR').value = 0;
    $('yR').value = 0;
    $('rotR').value = 0;
    updatePosLabels();
    redrawStage();
  };

  $('remixBtn').onclick = () => {
    if (!state.spec || state.mode !== 'vector') return;
    const s = Object.assign({}, state.spec, {
      seed: Math.floor(Math.random() * 1e9),
      palette: safePalette(state.bg === 'green' ? 'green' : 'any'),
      poseT: 0.45,
    });
    if (s.family === 'icon') {
      s.style = ['flat', 'glossy', 'line', 'badge'][Math.floor(Math.random() * 4)];
    }
    s.icons = s.icons.slice(1).concat(s.icons[0]);
    if (s.family === 'icon') s.icons = [state.spec.icons[0], ...s.icons.filter((n) => n !== state.spec.icons[0])];
    const nSpec = normSpec(s, s.cat);
    nSpec.bg = state.bg;
    finalizeStillSpec(nSpec);
    applySpec(nSpec, false, false);
  };

  $('aspectSel').onchange = (e) => {
    const [w, h] = e.target.value.split('x').map(Number);
    state.exportW = w;
    state.exportH = h;
    const mp = ((w * h) / 1e6).toFixed(1);
    $('resBadgeTop').textContent = `${w} × ${h} px (${mp} MP)`;
    redrawStage();
  };

  /* ================================================================
     BINARY JPEG APP1 (0xFFE1) ADOBE XMP INJECTOR & VERIFIER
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

  function buildAdobeXmpPacket(title, keywordsArray, categoryName, categoryId) {
    const escTitle = xmlEscape(title);
    const escCat = xmlEscape(categoryName);
    const escCatId = xmlEscape(categoryId);
    const kwItems = keywordsArray.map((k) => `            <rdf:li>${xmlEscape(k)}</rdf:li>`).join('\n');

    return `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Klorix Stock Image Studio">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
        xmlns:dc="http://purl.org/dc/elements/1.1/"
        xmlns:xmp="http://ns.adobe.com/xap/1.0/"
        xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"
        xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">
      <xmp:CreatorTool>Klorix Stock Image Studio</xmp:CreatorTool>
      <photoshop:Headline>${escTitle}</photoshop:Headline>
      <photoshop:Category>${escCat}</photoshop:Category>
      <photoshop:SupplementalCategories>
        <rdf:Bag>
          <rdf:li>${escCat}</rdf:li>
          <rdf:li>ADOBE_STOCK_CATEGORY_ID:${escCatId}</rdf:li>
        </rdf:Bag>
      </photoshop:SupplementalCategories>
      <Iptc4xmpCore:SubjectCode>
        <rdf:Bag>
          <rdf:li>${escCatId}</rdf:li>
        </rdf:Bag>
      </Iptc4xmpCore:SubjectCode>
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escTitle}</rdf:li>
        </rdf:Alt>
      </dc:title>
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">${escTitle}</rdf:li>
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
  }

  function encodeIptcDataset(record, dataset, valueStr) {
    const val = textEncoder.encode(String(valueStr || ''));
    const len = Math.min(val.byteLength, 32767);
    const out = new Uint8Array(5 + len);
    out[0] = 0x1c;
    out[1] = record & 0xff;
    out[2] = dataset & 0xff;
    out[3] = (len >> 8) & 0xff;
    out[4] = len & 0xff;
    out.set(val.subarray(0, len), 5);
    return out;
  }

  function buildIptcApp13Segment(title, keywordsArray, categoryName) {
    const datasets = [
      encodeIptcDataset(1, 90, '\x1b%G'), // UTF-8 Coded Character Set
      encodeIptcDataset(2, 0, '\x00\x04'), // Record Version
      encodeIptcDataset(2, 5, title.slice(0, 64)), // Object Name (Title)
      encodeIptcDataset(2, 105, title.slice(0, 200)), // Headline
      encodeIptcDataset(2, 120, title.slice(0, 200)), // Caption-Abstract
      encodeIptcDataset(2, 15, (categoryName || 'Graphic').slice(0, 32)), // Category
    ];
    for (const kw of keywordsArray.slice(0, 49)) {
      if (kw) datasets.push(encodeIptcDataset(2, 25, kw.slice(0, 64)));
    }
    const iptcLen = datasets.reduce((sum, a) => sum + a.byteLength, 0);
    const iptcData = new Uint8Array(iptcLen);
    let p = 0;
    for (const a of datasets) {
      iptcData.set(a, p);
      p += a.byteLength;
    }

    // Wrap IPTC inside Photoshop 3.0 8BIM resource ID 0x0404 (APP13 0xFFED)
    const psHeader = textEncoder.encode('Photoshop 3.0\x00');
    const pad = iptcLen % 2;
    const bimHeader = new Uint8Array(12);
    bimHeader[0] = 0x38; bimHeader[1] = 0x42; bimHeader[2] = 0x49; bimHeader[3] = 0x4d; // '8BIM'
    bimHeader[4] = 0x04; bimHeader[5] = 0x04; // IPTC-NAA Resource ID
    bimHeader[6] = 0x00; bimHeader[7] = 0x00; // Empty Pascal string (padded to even)
    bimHeader[8] = (iptcLen >>> 24) & 0xff;
    bimHeader[9] = (iptcLen >>> 16) & 0xff;
    bimHeader[10] = (iptcLen >>> 8) & 0xff;
    bimHeader[11] = iptcLen & 0xff;

    const segLen = 2 + psHeader.byteLength + bimHeader.byteLength + iptcLen + pad;
    const app13 = new Uint8Array(2 + segLen);
    app13[0] = 0xff;
    app13[1] = 0xed;
    app13[2] = (segLen >> 8) & 0xff;
    app13[3] = segLen & 0xff;
    let o = 4;
    app13.set(psHeader, o); o += psHeader.byteLength;
    app13.set(bimHeader, o); o += bimHeader.byteLength;
    app13.set(iptcData, o);
    return app13;
  }

  function injectJpegXmpMetadata(jpegArrayBuffer, title, keywordsArray, categoryName, categoryId) {
    const src = new Uint8Array(jpegArrayBuffer);
    if (src.byteLength < 4 || src[0] !== 0xff || src[1] !== 0xd8) {
      throw new Error('Invalid JPEG binary.');
    }
    const xmpUtf8 = textEncoder.encode(buildAdobeXmpPacket(title, keywordsArray, categoryName, categoryId));
    const nsBytes = textEncoder.encode('http://ns.adobe.com/xap/1.0/\x00');
    const segLen = 2 + nsBytes.byteLength + xmpUtf8.byteLength;
    const app1 = new Uint8Array(2 + segLen);
    app1[0] = 0xff;
    app1[1] = 0xe1;
    app1[2] = (segLen >> 8) & 0xff;
    app1[3] = segLen & 0xff;
    app1.set(nsBytes, 4);
    app1.set(xmpUtf8, 4 + nsBytes.byteLength);

    const app13 = buildIptcApp13Segment(title, keywordsArray, categoryName);

    let insertPos = 2;
    if (src[2] === 0xff && src[3] === 0xe0) {
      insertPos = 4 + ((src[4] << 8) | src[5]);
    }
    const out = new Uint8Array(src.byteLength + app1.byteLength + app13.byteLength);
    out.set(src.subarray(0, insertPos), 0);
    out.set(app1, insertPos);
    out.set(app13, insertPos + app1.byteLength);
    out.set(src.subarray(insertPos), insertPos + app1.byteLength + app13.byteLength);
    return out.buffer;
  }

  function verifyJpegXmp(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const reportEl = $('verifyReportBox');
    if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      reportEl.innerHTML = '<div class="bad" style="font-weight:700">✗ Not a valid JPEG file.</div>';
      return;
    }
    let offset = 2;
    let found = false;
    let title = '';
    let kws = [];
    let cat = '';
    let catId = '';
    while (offset + 4 < bytes.byteLength && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
      if (marker === 0xe1 && segLen > 32) {
        const str = textDecoder.decode(bytes.subarray(offset + 4, offset + 2 + segLen));
        if (str.includes('http://ns.adobe.com/xap/1.0/')) {
          found = true;
          const tm = str.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/);
          if (tm) title = tm[1];
          const cm = str.match(/<photoshop:Category>([\s\S]*?)<\/photoshop:Category>/);
          if (cm) cat = cm[1];
          const idm = str.match(/ADOBE_STOCK_CATEGORY_ID:(\d+)/);
          if (idm) catId = idm[1];
          const sm = str.match(/<dc:subject>[\s\S]*?<rdf:Bag>([\s\S]*?)<\/rdf:Bag>/);
          if (sm) kws = [...sm[1].matchAll(/<rdf:li>([\s\S]*?)<\/rdf:li>/g)].map((m) => m[1]);
          break;
        }
      }
      offset += 2 + segLen;
    }
    const mb = (bytes.byteLength / (1024 * 1024)).toFixed(2);
    if (found) {
      reportEl.innerHTML = `
        <div class="ok" style="font-weight:700">✓ VERIFIED 16MP JPEG APP1 XMP (${mb} MB)</div>
        <div>• Category: <span class="ok">#${catId} — ${cat}</span></div>
        <div>• Title: <span class="cy">${title}</span></div>
        <div>• Keywords: <span class="am">${kws.length} tags embedded</span></div>
      `;
    } else {
      reportEl.innerHTML = `<div class="bad" style="font-weight:700">✗ No Adobe APP1 XMP segment found (${mb} MB).</div>`;
    }
  }

  $('verifyFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    verifyJpegXmp(await file.arrayBuffer());
  });

  function applyAntiBandingDither(targetCtx, W, H) {
    const imgData = targetCtx.getImageData(0, 0, W, H);
    const data = imgData.data;
    let seed = 1337;
    for (let i = 0; i < data.length; i += 16) {
      seed = (seed * 1664525 + 1013904223) | 0;
      const d = seed & 1 ? 1 : -1;
      data[i] = Math.max(0, Math.min(255, data[i] + d));
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + d));
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + d));
    }
    targetCtx.putImageData(imgData, 0, 0);
  }

  /* ================================================================
     ADOBE STOCK SESSION CSV TRACKER (AUTO-FILLS CATEGORY ON BULK UPLOAD)
  ================================================================ */
  const exportedCsvRows = [];

  function updateCsvButton() {
    const btn = $('exportCsvBtn');
    if (!btn) return;
    btn.disabled = exportedCsvRows.length === 0;
    btn.textContent = exportedCsvRows.length
      ? `Download Adobe Stock CSV (${exportedCsvRows.length} ${exportedCsvRows.length === 1 ? 'file' : 'files'})`
      : 'Adobe Stock CSV (Export Images First)';
  }

  function downloadSessionCsv(rowsList) {
    const list = rowsList && rowsList.length ? rowsList : exportedCsvRows;
    if (!list.length) return;
    const esc = (v) => `"${String(v || '').replace(/"/g, '""')}"`;
    const lines = ['Filename,Title,Keywords,Category,Releases'];
    for (const r of list) {
      lines.push([esc(r.fileName), esc(r.title), esc(r.keywords), String(r.categoryId), ''].join(','));
    }
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Adobe_Stock_Vector_Batch_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast(`Downloaded Adobe Stock CSV (${list.length} rows — auto-fills Category!)`, 'ok');
  }

  if ($('exportCsvBtn')) {
    $('exportCsvBtn').onclick = () => downloadSessionCsv(exportedCsvRows);
  }

  /* ================================================================
     16MP JPEG / PNG EXPORT & BATCH AUTO-GENERATE
  ================================================================ */
  async function export16MpJpeg() {
    const W = state.exportW;
    const H = state.exportH;
    const title = $('seoTitle').value.trim() || 'Commercial Vector Illustration';
    const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean);
    const [catId, catName] = $('catSel').value.split('|');

    $('exportJpegBtn').disabled = true;
    $('hud').classList.remove('hidden');
    const setHud = (p, msg) => {
      $('rPct').textContent = p + '%';
      $('rBar').style.width = p + '%';
      $('rStatus').textContent = msg;
    };

    try {
      setHud(20, `Rendering ${W}×${H} native vector…`);
      await new Promise((r) => setTimeout(r, 20));
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const cx = cv.getContext('2d', { alpha: false });
      renderIllustration(cx, W, H);

      setHud(60, 'Applying anti-banding micro-dither…');
      await new Promise((r) => setTimeout(r, 20));
      applyAntiBandingDither(cx, W, H);

      setHud(82, 'Encoding JPEG & injecting Dual XMP + IPTC…');
      const encodeJpeg = (q) =>
        new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('JPEG encoding failed'))), 'image/jpeg', q));
      let rawBlob = await encodeJpeg(0.98);
      if (rawBlob.size > 42 * 1024 * 1024) rawBlob = await encodeJpeg(0.94);
      if (rawBlob.size > 42 * 1024 * 1024) rawBlob = await encodeJpeg(0.90);

      const out = injectJpegXmpMetadata(await rawBlob.arrayBuffer(), title, kws, catName, catId);
      verifyJpegXmp(out);

      const fileName = buildCategoryFileName(catId, catName, title, 'jpg');
      const url = URL.createObjectURL(new Blob([out], { type: 'image/jpeg' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);

      exportedCsvRows.push({
        fileName,
        title,
        keywords: kws.join(', '),
        categoryId: catId,
      });
      updateCsvButton();

      setHud(100, `✓ Downloaded ${fileName}`);
      showToast(`Downloaded 16MP JPEG (Cat #${catId}: ${catName})`, 'ok');
      return true;
    } catch (e) {
      setHud(0, 'Export error');
      showToast('Export error: ' + e.message, 'bad');
      return false;
    } finally {
      $('exportJpegBtn').disabled = false;
      setTimeout(() => $('hud').classList.add('hidden'), 1800);
    }
  }

  $('exportJpegBtn').onclick = export16MpJpeg;

  $('exportPngBtn').onclick = async () => {
    const W = state.exportW;
    const H = state.exportH;
    const title = $('seoTitle').value.trim() || 'Commercial Vector Illustration';
    const [catId, catName] = $('catSel').value.split('|');
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    renderIllustration(cv.getContext('2d', { alpha: false }), W, H);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildCategoryFileName(catId, catName, title, 'png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    showToast('Downloaded Ultra-HD PNG.', 'ok');
  };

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
    const batchStartIdx = exportedCsvRows.length;
    for (let i = 0; i < n; i++) {
      if (state.batchCancel) break;
      $('batchBtn').textContent = `Stop (${i + 1}/${n})`;
      const s = await generate();
      if (!s || state.batchCancel) break;
      await new Promise((r) => setTimeout(r, 250));
      const ok = await export16MpJpeg();
      if (!ok || state.batchCancel) break;
      await new Promise((r) => setTimeout(r, 550));
    }
    const batchRows = exportedCsvRows.slice(batchStartIdx);
    if (batchRows.length > 0) {
      downloadSessionCsv(batchRows);
    }
    state.batchRunning = false;
    state.batchCancel = false;
    $('genBtn').disabled = false;
    $('batchBtn').textContent = 'Batch Generate + Download';
  };

  /* ================================================================
     INIT
  ================================================================ */
  fillCats();
  fillModels(FAST_TEXT_MODELS);
  nextCatLabel();
  renderUsed();
  updateKeyBadges();
  applySpec(localImageSpec('4', 'icon'), true, false);

  (async () => {
    const k = getKeys();
    if (k.length) {
      const [res, active] = await Promise.all([loadModels(k[0]), scanWorkingFreeModels(k[0])]);
      if (active.length) VERIFIED_FAST_MODELS = active.map((a) => a.model);
      if (res.text.length) MODEL_LIST = res.text;
      fillModels(MODEL_LIST);
      if (res.image.length) IMAGE_MODEL_LIST = res.image;
    }
  })();
})();
