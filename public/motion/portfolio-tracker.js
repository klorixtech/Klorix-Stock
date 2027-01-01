'use strict';
/* ============================================================================
   KLORIX STOCK PRO SUITE — UNIFIED PORTFOLIO & ANTI-REPEAT TRACKER
   Shared across Vector Video, Image Studio, Video Tagger & Image Tagger.
   Persisted in localStorage with JSON Export/Import backup & category #1-#21 coverage.
   ============================================================================ */
(function initKlorixPortfolioTracker() {
  const STORAGE_KEY = 'klorix_portfolio_tracker_v1';

  const ADOBE_CATEGORIES = [
    ['1', 'Animals'],
    ['2', 'Buildings and Architecture'],
    ['3', 'Business'],
    ['4', 'Drinks'],
    ['5', 'The Environment'],
    ['6', 'States of Mind'],
    ['7', 'Food'],
    ['8', 'Graphic Resources'],
    ['9', 'Hobbies and Leisure'],
    ['10', 'Industry'],
    ['11', 'Landscapes'],
    ['12', 'Lifestyle'],
    ['13', 'People'],
    ['14', 'Plants and Flowers'],
    ['15', 'Culture and Religion'],
    ['16', 'Science'],
    ['17', 'Social Issues'],
    ['18', 'Sports'],
    ['19', 'Technology'],
    ['20', 'Transport'],
    ['21', 'Travel'],
  ];

  // Permanent anti-repeat portfolio blacklist (never re-generate these "Similar Content" concepts)
  const PERMANENT_BLACKLIST = [
    'Movie Clapperboard',
    'Rising Bar Chart',
    'Location Pin',
    'Lightbulb',
    'Wi-Fi Waves',
    'Fingerprint/Padlock Shield',
    'ECG Heartbeat',
    '5-Star Banner',
    'Stopwatch',
    'Warning Triangle',
    'Shopping Cart',
    'Notification Bell',
    'Target Bullseye',
    'Podcast Mic',
    'Flash Sale Badge',
    'Eco Leaf Circle',
    'Branded Credit Card',
  ];

  const STATUS_OPTIONS = ['Draft', 'Exported', 'Uploaded', 'Approved', 'Rejected'];

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.assets)) {
          return {
            assets: parsed.assets,
            customBlacklist: Array.isArray(parsed.customBlacklist) ? parsed.customBlacklist : [],
          };
        }
      }
    } catch {}
    return { assets: [], customBlacklist: [] };
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        assets: data.assets.slice(-800),
        customBlacklist: data.customBlacklist.slice(-200),
      }));
    } catch {}
  }

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function categoryNameById(catId) {
    const found = ADOBE_CATEGORIES.find((c) => c[0] === String(catId));
    return found ? found[1] : 'Business';
  }

  function logAsset(entry) {
    const data = loadData();
    const title = String(entry.title || 'Untitled Stock Asset').trim();
    const catId = String(entry.categoryId || '3');
    const tool = String(entry.tool || 'Studio');
    const status = STATUS_OPTIONS.includes(entry.status) ? entry.status : 'Draft';
    const normTitle = normalizeText(title);

    // Update existing draft from same session/title if matched within last 15 items
    const recentIdx = data.assets.findIndex(
      (a) => a.tool === tool && normalizeText(a.title) === normTitle
    );
    const now = new Date().toISOString().slice(0, 10);
    if (recentIdx >= 0 && status === 'Exported') {
      data.assets[recentIdx].status = 'Exported';
      data.assets[recentIdx].categoryId = catId;
      data.assets[recentIdx].categoryName = entry.categoryName || categoryNameById(catId);
      data.assets[recentIdx].date = now;
    } else if (recentIdx < 0) {
      data.assets.unshift({
        id: 'ast_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        title,
        categoryId: catId,
        categoryName: entry.categoryName || categoryNameById(catId),
        tool,
        date: now,
        status,
        reason: String(entry.reason || '').trim(),
      });
    }
    saveData(data);
    emitUpdate();
  }

  function updateAsset(id, patch) {
    const data = loadData();
    const item = data.assets.find((a) => a.id === id);
    if (!item) return;
    if (patch.status && STATUS_OPTIONS.includes(patch.status)) item.status = patch.status;
    if (typeof patch.reason === 'string') item.reason = patch.reason.trim();
    saveData(data);
    emitUpdate();
  }

  function deleteAsset(id) {
    const data = loadData();
    data.assets = data.assets.filter((a) => a.id !== id);
    saveData(data);
    emitUpdate();
  }

  function addBlacklistTerm(term) {
    const clean = String(term || '').trim();
    if (!clean) return;
    const data = loadData();
    if (!data.customBlacklist.some((t) => normalizeText(t) === normalizeText(clean))) {
      data.customBlacklist.push(clean);
      saveData(data);
      emitUpdate();
    }
  }

  function getBlacklist() {
    const data = loadData();
    return [...PERMANENT_BLACKLIST, ...data.customBlacklist];
  }

  function getAntiRepeatList(maxAssets = 60) {
    const data = loadData();
    const titles = data.assets.slice(0, maxAssets).map((a) => a.title);
    return [...new Set([...getBlacklist(), ...titles])];
  }

  function isBlacklisted(text) {
    const norm = normalizeText(text);
    if (!norm) return false;
    const all = getAntiRepeatList(200);
    return all.some((b) => {
      const nb = normalizeText(b);
      if (!nb) return false;
      return norm === nb || (nb.length >= 6 && norm.includes(nb));
    });
  }

  function getCategoryCoverage() {
    const data = loadData();
    const counts = {};
    for (const [id] of ADOBE_CATEGORIES) counts[id] = 0;
    for (const a of data.assets) {
      const cid = String(a.categoryId || '3');
      if (counts[cid] !== undefined) counts[cid] += 1;
    }
    return ADOBE_CATEGORIES.map(([id, name]) => ({ id, name, count: counts[id] || 0 }));
  }

  function getStats() {
    const data = loadData();
    const total = data.assets.length;
    const exported = data.assets.filter((a) => a.status === 'Exported' || a.status === 'Uploaded' || a.status === 'Approved').length;
    const approved = data.assets.filter((a) => a.status === 'Approved').length;
    const rejected = data.assets.filter((a) => a.status === 'Rejected').length;
    return { total, exported, approved, rejected, blacklistCount: getBlacklist().length };
  }

  function exportJsonBackup() {
    const data = loadData();
    const payload = {
      app: 'Klorix Stock Pro Suite',
      version: 1,
      exportedAt: new Date().toISOString(),
      permanentBlacklist: PERMANENT_BLACKLIST,
      customBlacklist: data.customBlacklist,
      assets: data.assets,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Klorix_Portfolio_Tracker_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return payload.assets.length;
  }

  async function importJsonBackup(file) {
    const txt = await file.text();
    const parsed = JSON.parse(txt);
    if (!parsed || !Array.isArray(parsed.assets)) throw new Error('Invalid tracker backup JSON');
    const data = loadData();
    const existingIds = new Set(data.assets.map((x) => x.id));
    let added = 0;
    for (const a of parsed.assets) {
      if (!a || !a.title || existingIds.has(a.id)) continue;
      data.assets.push({
        id: a.id || 'imp_' + Math.random().toString(36).slice(2, 9),
        title: String(a.title),
        categoryId: String(a.categoryId || '3'),
        categoryName: String(a.categoryName || categoryNameById(a.categoryId)),
        tool: String(a.tool || 'Imported'),
        date: String(a.date || new Date().toISOString().slice(0, 10)),
        status: STATUS_OPTIONS.includes(a.status) ? a.status : 'Draft',
        reason: String(a.reason || ''),
      });
      added++;
    }
    if (Array.isArray(parsed.customBlacklist)) {
      for (const term of parsed.customBlacklist) {
        if (term && !data.customBlacklist.some((x) => normalizeText(x) === normalizeText(term))) {
          data.customBlacklist.push(String(term));
        }
      }
    }
    saveData(data);
    emitUpdate();
    return added;
  }

  const mountedContainers = new Set();
  const updateCallbacks = new Set();

  function emitUpdate() {
    mountedContainers.forEach((el) => renderPanelInto(el, el.__klorixNotify));
    updateCallbacks.forEach((fn) => {
      try { fn(getStats()); } catch {}
    });
  }

  function renderPanelInto(container, notifyFn) {
    if (!container) return;
    container.__klorixNotify = notifyFn;
    const notify = typeof notifyFn === 'function' ? notifyFn : () => {};
    const data = loadData();
    const stats = getStats();
    const coverage = getCategoryCoverage();
    const maxCov = Math.max(1, ...coverage.map((c) => c.count));
    const blacklist = getBlacklist();

    const activeFilter = container.dataset.filter || 'ALL';
    const filteredAssets = activeFilter === 'ALL'
      ? data.assets
      : data.assets.filter((a) => a.status === activeFilter);

    container.innerHTML = `
      <div class="tracker-stats">
        <div class="tracker-stat-card">
          <div class="tracker-stat-num">${stats.total}</div>
          <div class="tracker-stat-lbl">Logged</div>
        </div>
        <div class="tracker-stat-card">
          <div class="tracker-stat-num ok">${stats.approved}</div>
          <div class="tracker-stat-lbl">Approved</div>
        </div>
        <div class="tracker-stat-card">
          <div class="tracker-stat-num bad">${stats.blacklistCount}</div>
          <div class="tracker-stat-lbl">Blocked</div>
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-head">
          <span class="panel-title">Backup &amp; Sync</span>
        </div>
        <div class="grid-2">
          <button type="button" class="btn sm" data-tr-action="export">Export JSON</button>
          <label class="btn sm" style="margin:0;">
            Import JSON
            <input type="file" accept="application/json,.json" data-tr-action="import" class="hidden" />
          </label>
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-head">
          <span class="panel-title">Anti-Repeat Blacklist (${blacklist.length})</span>
        </div>
        <div class="blacklist-chips">
          ${blacklist.map((t) => `<span class="bl-chip">${escHtml(t)}</span>`).join('')}
        </div>
        <div class="row">
          <input type="text" placeholder="Add blocked concept..." data-tr-input="bl" />
          <button type="button" class="btn sm" data-tr-action="add-bl">Add</button>
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-head">
          <span class="panel-title">Asset Log (${filteredAssets.length})</span>
          <select data-tr-input="filter" style="width:auto;padding:2px 5px;font-size:10px;">
            <option value="ALL" ${activeFilter === 'ALL' ? 'selected' : ''}>All</option>
            ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${activeFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;max-height:240px;overflow-y:auto;">
          ${filteredAssets.slice(0, 80).map((a) => `
            <div class="tracker-item" data-id="${escHtml(a.id)}">
              <div class="fld-row">
                <span class="tracker-item-title" title="${escHtml(a.title)}">${escHtml(a.title)}</span>
                <button type="button" class="layer-eye" title="Delete entry" data-tr-action="del" data-id="${escHtml(a.id)}">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
                </button>
              </div>
              <div class="fld-row" style="gap:4px;">
                <span class="badge">${escHtml(a.tool)} · #${escHtml(a.categoryId)}</span>
                <select data-tr-action="status" data-id="${escHtml(a.id)}" style="width:auto;padding:2px 4px;font-size:10px;">
                  ${STATUS_OPTIONS.map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
              ${a.status === 'Rejected' ? `<input type="text" placeholder="Rejection reason note..." value="${escHtml(a.reason || '')}" data-tr-action="reason" data-id="${escHtml(a.id)}" style="font-size:10px;padding:3px 5px;" />` : ''}
            </div>
          `).join('') || '<div class="muted-txt" style="padding:8px 2px;">No tracked assets match this filter yet.</div>'}
        </div>
      </div>

      <div class="panel-box">
        <div class="panel-head">
          <span class="panel-title">Category Coverage (#1–#21)</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;max-height:190px;overflow-y:auto;">
          ${coverage.map((c) => `
            <div class="cat-cov-row">
              <span class="mono" style="width:22px;color:#94a3b8;">#${c.id}</span>
              <span style="width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escHtml(c.name)}">${escHtml(c.name)}</span>
              <div class="cat-cov-track"><div class="cat-cov-fill" style="width:${Math.round((c.count / maxCov) * 100)}%;${c.count === 0 ? 'background:transparent;' : ''}"></div></div>
              <span class="mono" style="width:20px;text-align:right;color:${c.count === 0 ? '#64748b' : '#e6ebf2'};">${c.count}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    // Wire events
    const expBtn = container.querySelector('[data-tr-action="export"]');
    if (expBtn) expBtn.onclick = () => {
      const cnt = exportJsonBackup();
      notify(`Exported portfolio tracker backup (${cnt} assets).`, 'ok');
    };
    const impInput = container.querySelector('[data-tr-action="import"]');
    if (impInput) impInput.onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const added = await importJsonBackup(f);
        notify(`Imported ${added} asset record(s) into tracker.`, 'ok');
      } catch (err) {
        notify('Import failed: ' + err.message, 'bad');
      }
      e.target.value = '';
    };
    const addBlBtn = container.querySelector('[data-tr-action="add-bl"]');
    const blInput = container.querySelector('[data-tr-input="bl"]');
    if (addBlBtn && blInput) {
      addBlBtn.onclick = () => {
        if (!blInput.value.trim()) return;
        addBlacklistTerm(blInput.value.trim());
        notify('Added concept to anti-repeat blacklist.', 'ok');
      };
    }
    const filterSel = container.querySelector('[data-tr-input="filter"]');
    if (filterSel) {
      filterSel.onchange = (e) => {
        container.dataset.filter = e.target.value;
        renderPanelInto(container, notify);
      };
    }
    container.querySelectorAll('[data-tr-action="del"]').forEach((btn) => {
      btn.onclick = () => {
        deleteAsset(btn.dataset.id);
        notify('Removed asset from tracker.', 'info');
      };
    });
    container.querySelectorAll('[data-tr-action="status"]').forEach((sel) => {
      sel.onchange = () => updateAsset(sel.dataset.id, { status: sel.value });
    });
    container.querySelectorAll('[data-tr-action="reason"]').forEach((inp) => {
      inp.onchange = () => updateAsset(inp.dataset.id, { reason: inp.value });
    });
  }

  function mountTrackerPanel(container, notifyFn) {
    if (!container) return;
    mountedContainers.add(container);
    renderPanelInto(container, notifyFn);
  }

  function onUpdate(fn) {
    if (typeof fn === 'function') updateCallbacks.add(fn);
  }

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) emitUpdate();
  });

  window.KlorixTracker = {
    STORAGE_KEY,
    ADOBE_CATEGORIES,
    PERMANENT_BLACKLIST,
    STATUS_OPTIONS,
    logAsset,
    updateAsset,
    deleteAsset,
    addBlacklistTerm,
    getBlacklist,
    getAntiRepeatList,
    isBlacklisted,
    getCategoryCoverage,
    getStats,
    exportJsonBackup,
    importJsonBackup,
    mountTrackerPanel,
    onUpdate,
  };
})();
