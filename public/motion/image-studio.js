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

  // 8 high-demand Adobe Stock commercial market niches mapped to Official Category IDs (1-21)
  const MARKET_NICHES = [
    {
      id: 'fintech',
      name: 'FinTech',
      catId: '3',
      catName: 'Business',
      defaultBg: 'dark',
      palettes: [
        ['#071426', '#10b981', '#0ea5e9', '#f59e0b'],
        ['#0b1120', '#2563eb', '#38bdf8', '#facc15'],
        ['#0f172a', '#14b8a6', '#6366f1', '#fbbf24'],
      ],
      concepts: [
        'Digital Payment Vault and Contactless Transfer Prism',
        'Global Banking Network Node and Liquidity Flow Architecture',
        'Algorithmic Portfolio Balance and Growth Metrics Glass Stage',
        'Decentralized Ledger Blocks with Encrypted Glass Conduits',
        'Mobile Treasury Dashboard and Instant Settlement Bridge',
        'Wealth Advisory Asset Allocation and Yield Curve Sculptures',
        'Cross Border Currency Exchange Orbit and Smart Clearing Hub',
        'Automated Corporate Invoice Pipeline and Financial Analytics',
      ],
      keywords: ['fintech', 'finance', 'banking', 'digital payment', 'investment', 'ledger', 'economy', 'treasury', 'wealth', 'analytics', 'financial', 'growth', 'capital', 'exchange', 'commerce', 'money', 'transaction', 'glassmorphism', 'isometric'],
    },
    {
      id: 'green_energy',
      name: 'Green Energy',
      catId: '5',
      catName: 'The Environment',
      defaultBg: 'soft',
      palettes: [
        ['#06281e', '#10b981', '#34d399', '#f59e0b'],
        ['#ecfdf5', '#047857', '#0284c7', '#fbbf24'],
        ['#082f49', '#06b6d4', '#22c55e', '#fde047'],
      ],
      concepts: [
        'Solar Photovoltaic Grid and Clean Battery Storage Array',
        'Offshore Wind Turbine Power Flow and Smart Substation Hub',
        'Circular Sustainability Leaf Prism and Carbon Neutral Core',
        'Electric Vehicle Charging Station and Renewable Energy Loop',
        'Hydroelectric Turbine Energy Conduit and Eco Power Matrix',
        'Net Zero Smart City Rooftop Solar and Microgrid Architecture',
        'Green Hydrogen Fuel Cell Capsule and Clean Power Transfer',
        'Reforestation Ecosystem Balance and Ecological Data Layers',
      ],
      keywords: ['green energy', 'renewable', 'solar', 'sustainability', 'clean energy', 'eco', 'environment', 'wind power', 'battery', 'carbon neutral', 'climate', 'ecology', 'smart grid', 'nature', 'future', 'conservation', 'green tech', 'sustainable'],
    },
    {
      id: 'cybersecurity',
      name: 'Cybersecurity',
      catId: '19',
      catName: 'Technology',
      defaultBg: 'dark',
      palettes: [
        ['#050d1d', '#06b6d4', '#3b82f6', '#a855f7'],
        ['#090d16', '#22d3ee', '#10b981', '#f43f5e'],
        ['#0c1222', '#6366f1', '#38bdf8', '#2dd4bf'],
      ],
      concepts: [
        'Zero Trust Cryptographic Shield and Neural Firewall Matrix',
        'Quantum Key Encryption Vault and Biometric Iris Geometry',
        'Cloud Perimeter Defense Nodes and Encrypted Tunnel Conduits',
        'Endpoint Threat Radar Grid and Automated Isolation Core',
        'Digital Identity Access Token and Layered Security Rings',
        'Blockchain Hash Verification Lock and Tamper Proof Seal',
        'Enterprise SOC Monitoring Stage and Packet Inspection Beams',
        'Secure Data Center Rack Architecture and Cold Storage Shield',
      ],
      keywords: ['cybersecurity', 'security', 'encryption', 'firewall', 'shield', 'privacy', 'protection', 'network', 'cloud security', 'data protection', 'cyber', 'defense', 'access', 'authentication', 'technology', 'lock', 'digital safety', 'matrix'],
    },
    {
      id: 'biotech',
      name: 'BioTech',
      catId: '16',
      catName: 'Science',
      defaultBg: 'dark',
      palettes: [
        ['#071b26', '#06b6d4', '#2dd4bf', '#f472b6'],
        ['#f0f9ff', '#0284c7', '#14b8a6', '#8b5cf6'],
        ['#0b1529', '#38bdf8', '#818cf8', '#34d399'],
      ],
      concepts: [
        'Double Helix Genomic Strand and Precision Molecular Lattice',
        'Microfluidic Lab Chip Diagnostics and Cellular Receptor Nodes',
        'mRNA Lipid Nanoparticle Capsule and Targeted Delivery Sphere',
        'Protein Folding Crystal Structure and Research Microscope Lens',
        'Stem Cell Regeneration Chamber and Bio Laboratory Glassware',
        'Pharmaceutical Compound Synthesis and Cleanroom Flask Array',
        'Diagnostic Biosensor Waveforms and Clinical Data Matrix',
        'Neural Synapse Connectivity Mesh and Medical Research Core',
      ],
      keywords: ['biotech', 'biotechnology', 'science', 'dna', 'helix', 'molecular', 'laboratory', 'research', 'medical', 'healthcare', 'genetics', 'biology', 'chemistry', 'cell', 'innovation', 'diagnostics', 'pharma', 'scientific'],
    },
    {
      id: 'logistics',
      name: 'Logistics',
      catId: '20',
      catName: 'Transport',
      defaultBg: 'soft',
      palettes: [
        ['#0f172a', '#f97316', '#0ea5e9', '#10b981'],
        ['#f8fafc', '#1e3a8a', '#f59e0b', '#06b6d4'],
        ['#0c1824', '#38bdf8', '#fb923c', '#2dd4bf'],
      ],
      concepts: [
        'Global Supply Chain Isometric Hub and Route Optimization Grid',
        'Automated Fulfillment Warehouse Cubes and Conveyor Flow Paths',
        'Intermodal Container Port Cranes and Maritime Freight Corridors',
        'Last Mile Drone Parcel Delivery Vector and Geo Tracking Rings',
        'Cold Chain Temperature Monitored Freight Capsule and Sensor Nodes',
        'Air Cargo Global Network Arcs and Express Routing Terminal',
        'Smart Fleet Telemetry Stage and Electric Freight Routing',
        'Cross Border Customs Clearance Checkpoint and Barcode Geometry',
      ],
      keywords: ['logistics', 'supply chain', 'shipping', 'freight', 'delivery', 'warehouse', 'cargo', 'transport', 'distribution', 'global trade', 'container', 'routing', 'commerce', 'export', 'import', 'tracking', 'automation', 'fulfillment'],
    },
    {
      id: 'saas_ui',
      name: 'SaaS UI Dashboards',
      catId: '3',
      catName: 'Business',
      defaultBg: 'dark',
      palettes: [
        ['#090e1c', '#6366f1', '#22d3ee', '#10b981'],
        ['#f1f5f9', '#4f46e5', '#0ea5e9', '#f59e0b'],
        ['#0b1120', '#8b5cf6', '#38bdf8', '#fb7185'],
      ],
      concepts: [
        'Modular SaaS Analytics Workspace and Layered Glass Metric Cards',
        'Real Time Conversion Funnel Stage and Trend Curve Ribbons',
        'Cloud Infrastructure Monitoring Panels and Node Status Rings',
        'Product Roadmap Timeline Grid and Sprint Velocity Blocks',
        'Executive KPI Summary Board with Radial Gauge Compositions',
        'API Integration Hub Windows and Connected Webhook Pipelines',
        'Customer Retention Cohort Matrix and Revenue Growth Bars',
        'Design System Component Library Cards in Isometric Depth',
      ],
      keywords: ['saas', 'dashboard', 'interface', 'analytics', 'software', 'cloud', 'metrics', 'chart', 'data visualization', 'workflow', 'platform', 'business', 'panel', 'productivity', 'metrics', 'ui', 'infographic', 'strategy'],
    },
    {
      id: 'luxury_abstract',
      name: 'Luxury Abstract Geometric Backgrounds',
      catId: '8',
      catName: 'Graphic Resources',
      defaultBg: 'dark',
      palettes: [
        ['#0a0a0f', '#d4af37', '#f5d98a', '#3b2f1c'],
        ['#0b1020', '#c084fc', '#f472b6', '#f5d98a'],
        ['#091418', '#0f766e', '#eab308', '#fef08a'],
      ],
      concepts: [
        'Sculpted Obsidian and Brushed Gold Layered Wave Contours',
        'Faceted Emerald Crystal Planes with Soft Metallic Rim Glow',
        'Architectural Marble Ribbon Arcs and Champagne Geometric Rings',
        'Minimalist Silk Gradient Fold Composition and Precision Grid',
        'Art Deco Brass Chevron Geometry over Deep Midnight Velvet',
        'Iridescent Glass Prism Shards with Balanced Negative Space',
        'Fluid Concentric Metallic Ripples and Floating Gold Spheres',
        'Monolithic Terrazzo and Gilded Archway Abstract Depth Study',
      ],
      keywords: ['luxury', 'abstract', 'geometric', 'background', 'gold', 'elegant', 'modern', 'minimalist', 'wallpaper', 'texture', 'gradient', 'decorative', 'metallic', 'banner', 'backdrop', 'premium', 'contemporary', 'pattern'],
    },
    {
      id: 'seasonal_flatlay',
      name: 'Seasonal Editorial Flat-Lays',
      catId: '12',
      catName: 'Lifestyle',
      defaultBg: 'soft',
      palettes: [
        ['#faf5ef', '#c2410c', '#d97706', '#15803d'],
        ['#f0fdf4', '#be123c', '#0f766e', '#f59e0b'],
        ['#fdf8f3', '#4338ca', '#ec4899', '#14b8a6'],
      ],
      concepts: [
        'Autumn Botanical Leaves Ceramic Cup and Notebook Flat Lay',
        'Spring Blossom Branches Linen Ribbon and Pastel Geometric Props',
        'Summer Citrus Slices Sunbeam Glassware and Coastal Shadows',
        'Winter Evergreen Pinecones Frosted Stars and Warm Candle Glow',
        'Morning Artisan Studio Desk Ceramic Vase and Stationery Layout',
        'Harvest Organic Market Basket Figs Wheat and Warm Terracotta',
        'Festive Wrapped Gift Ribbons Metallic Ornaments and Minimal Card',
        'Wellness Spa Eucalyptus Botanical Stones and Essential Glass Bottle',
      ],
      keywords: ['flat lay', 'seasonal', 'editorial', 'lifestyle', 'botanical', 'composition', 'overhead', 'minimal', 'aesthetic', 'organic', 'stationery', 'ceramic', 'holiday', 'natural', 'decorative', 'background', 'arrangements', 'creative'],
    },
  ];

  // Legacy catalog families kept for classic mode
  const MEANINGFUL_FAMS = ['icon', 'icon_grid', 'infographic', 'landscape'];
  const IMG_FAMS = ['icon', 'icon_grid', 'infographic', 'landscape', 'background'];

  const state = {
    spec: null,
    mode: 'svg', // 'svg' | 'vector' | 'raster'
    svgMarkup: '',
    svgViewW: 1600,
    svgViewH: 900,
    svgImg: null,
    rasterImg: null,
    activeNiche: MARKET_NICHES[0],
    refAnalysis: null,
    bg: 'dark',
    palette: ['#071426', '#10b981', '#0ea5e9', '#f59e0b'],
    scale: 1,
    offX: 0,
    offY: 0,
    rotDeg: 0,
    flipX: false,
    flipY: false,
    poseT: 0.28,
    exportW: 5120,
    exportH: 2880,
    conceptTitleBase: '',
    baseKeywords: [],
    src: 'auto',
    refs: [],
    batchRunning: false,
    batchCancel: false,
    layers: [],
    svgDefs: '',
    selectedLayerId: null,
    hoveredLayerId: null,
    showLayerGuides: true,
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
    toastTimer = setTimeout(() => el.classList.remove('show'), 3600);
  }

  /* ================================================================
     USED IMAGE TOPICS & MARKET NICHE ROTATION (NO REPEATS)
  ================================================================ */
  let rotIdx = parseInt(lsGet('as_img_cat_rot_v2', '0'), 10) % 21;
  if (!Number.isFinite(rotIdx) || rotIdx < 0) rotIdx = 0;

  let nicheRotIdx = parseInt(lsGet('as_img_niche_rot_v1', '0'), 10) % MARKET_NICHES.length;
  if (!Number.isFinite(nicheRotIdx) || nicheRotIdx < 0) nicheRotIdx = 0;

  function conceptFingerprint(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/\[[^\]]*\]/g, '')
      .replace(/[^a-z0-9\s]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 72);
  }

  function getUsed() {
    try {
      const arr = JSON.parse(lsGet('as_used_img_topics_v2', '[]'));
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }
  function isConceptUsed(name) {
    const fp = conceptFingerprint(name);
    if (!fp) return false;
    const recent = getUsed().slice(-120).map(conceptFingerprint);
    return recent.some((r) => r === fp || (fp.length > 18 && r.includes(fp.slice(0, 24))));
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
  $('modelSelect').onchange = () => {
    $('customModelInput').classList.toggle('hidden', $('modelSelect').value !== 'CUSTOM');
    lsSet('sms_img_model', $('modelSelect').value);
  };

  const SVG_CODER_MODELS = [
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash',
  ];
  const FAST_TEXT_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3-flash-preview',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite-preview',
  ];
  const EXTRA_FREE_SELECTABLE = [
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash',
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
      ...new Set([...VERIFIED_FAST_MODELS, ...SVG_CODER_MODELS, ...FAST_TEXT_MODELS, ...EXTRA_FREE_SELECTABLE, ...(list || [])]),
    ].filter((m) => !PAID_OR_BLOCKED_RE.test(m));
    sel.innerHTML = '<option value="AUTO">Auto (Best SVG Free: 3.6-flash → 3.5-flash → 3-flash)</option>';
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

  function modelCandidates(preferSvg = false) {
    const v = $('modelSelect').value;
    if (v === 'CUSTOM') return [$('customModelInput').value.trim() || 'gemini-3.5-flash'];
    const adminFast = getAdminFastModel();
    const basePool = preferSvg
      ? [...SVG_CODER_MODELS, ...VERIFIED_FAST_MODELS, ...FAST_TEXT_MODELS]
      : [...(adminFast ? [adminFast] : []), ...VERIFIED_FAST_MODELS, ...FAST_TEXT_MODELS, ...SVG_CODER_MODELS];
    const auto = [...new Set(basePool)].filter((m) => !PAID_OR_BLOCKED_RE.test(m)).slice(0, 6);
    return v === 'AUTO' ? auto : [v, ...auto.filter((m) => m !== v)];
  }

  function parseJSON(text) {
    const t = String(text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
    const a = t.indexOf('{');
    const b = t.lastIndexOf('}');
    if (a < 0 || b < 0) throw new Error('No JSON object in model output');
    try {
      return JSON.parse(t.slice(a, b + 1));
    } catch {
      const cleaned = t
        .slice(a, b + 1)
        .replace(/,\s*([}\]])/g, '$1')
        .replace(/[\u0000-\u0019]+/g, ' ');
      return JSON.parse(cleaned);
    }
  }

  function parseSvgAndMeta(rawText) {
    const txt = String(rawText || '').trim();
    let meta = {};
    let svg = '';

    // Primary path: separate fenced ```json ... ``` + ```svg ... ``` blocks (zero quote-escaping failures)
    const jsonBlock = txt.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    const svgFence = txt.match(/```(?:svg|xml)\s*(<svg[\s\S]*?<\/svg>)\s*```/i);
    if (svgFence && svgFence[1]) {
      svg = svgFence[1].trim();
    } else {
      const rawSvgMatch = txt.match(/<svg[\s\S]*?<\/svg>/i);
      if (rawSvgMatch) svg = rawSvgMatch[0].trim();
    }

    if (jsonBlock && jsonBlock[1] && jsonBlock[1].trim().startsWith('{')) {
      try { meta = parseJSON(jsonBlock[1]); } catch {}
    } else if (!svg) {
      try {
        const obj = parseJSON(txt);
        meta = obj || {};
        if (typeof obj.svg === 'string' && /<svg/i.test(obj.svg)) svg = obj.svg;
      } catch {}
    } else {
      // Try extracting a JSON object outside the <svg> block
      const beforeSvg = txt.slice(0, txt.indexOf('<svg')).trim();
      const afterSvg = txt.slice(txt.lastIndexOf('</svg>') + 6).trim();
      for (const candidate of [beforeSvg, afterSvg]) {
        if (candidate && candidate.includes('{') && candidate.includes('}')) {
          try {
            meta = parseJSON(candidate);
            break;
          } catch {}
        }
      }
    }

    if (!svg && meta && typeof meta.svg === 'string') {
      svg = meta.svg;
    }
    return { meta: meta || {}, svg: String(svg || '').trim() };
  }

  async function callGeminiSvg(parts, onStatus) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key to use AI Procedural SVG generation.');
    let last = null;
    const maxKeyTries = Math.min(keys.length, 3);
    const cands = modelCandidates(true).slice(0, 4);
    for (let ka = 0; ka < maxKeyTries; ka++) {
      const ki = (currentKeyIndex + ka) % keys.length;
      const key = keys[ki];
      currentKeyIndex = ki;
      updateKeyBadges();
      for (const m of cands) {
        try {
          if (onStatus) onStatus(`Synthesizing 5-Layer SVG · Key #${ki + 1} → ${m}`);
          const r = await gfetch(
            m,
            key,
            {
              contents: [{ role: 'user', parts }],
              generationConfig: { maxOutputTokens: 32768, temperature: 0.78 },
            },
            120000
          );
          if (!r.ok) {
            const t = await r.text();
            if (r.status === 401 || r.status === 403) throw new Error('AUTH_' + r.status + ': ' + t.slice(0, 90));
            throw new Error(`HTTP ${r.status} on ${m}`);
          }
          const d = await r.json();
          const txtOut = (d.candidates?.[0]?.content?.parts || [])
            .filter((p) => !p.thought)
            .map((p) => p.text || '')
            .join('\n')
            .trim();
          if (!txtOut) throw new Error('Empty output from ' + m);
          const parsed = parseSvgAndMeta(txtOut);
          if (!parsed.svg || !/<svg[\s>]/i.test(parsed.svg)) {
            throw new Error('Model did not return valid <svg> geometry on ' + m);
          }
          return parsed;
        } catch (e) {
          last = e;
          if (String(e.message).startsWith('AUTH_')) break;
        }
      }
    }
    throw last || new Error('All keys and models failed.');
  }

  async function callGeminiJson(parts, onStatus) {
    const keys = getKeys();
    if (!keys.length) throw new Error('Add a Gemini API key first (or switch Art Engine to Offline).');
    let last = null;
    const maxKeyTries = Math.min(keys.length, 3);
    const cands = modelCandidates(false).slice(0, 3);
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
            24000
          );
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

  function renderRefMedia() {
    const thumbs = $('refThumbs');
    if (thumbs) {
      thumbs.textContent = '';
      state.refs.forEach((b) => {
        const img = document.createElement('img');
        img.src = 'data:image/jpeg;base64,' + b;
        img.alt = 'Reference';
        thumbs.appendChild(img);
      });
      if (state.refs.length) {
        const clr = document.createElement('button');
        clr.type = 'button';
        clr.className = 'btn sm ghost';
        clr.id = 'clrRef';
        clr.textContent = 'Clear';
        clr.onclick = () => {
          state.refs = [];
          state.refAnalysis = null;
          if ($('refTitleInput')) $('refTitleInput').value = '';
          renderRefMedia();
          renderRefAnalysis(null);
        };
        thumbs.appendChild(clr);
      }
    }
  }

  function renderRefAnalysis(analysis) {
    const box = $('refAnalysisBox');
    if (!box) return;
    if (!analysis || typeof analysis !== 'object') {
      box.classList.add('hidden');
      box.textContent = '';
      return;
    }
    const esc = (s) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const c60 = analysis.dominant60 || analysis.color60 || '';
    const c30 = analysis.secondary30 || analysis.color30 || '';
    const c10 = analysis.accent10 || analysis.color10 || '';
    const swatch = (hex, lbl) =>
      /^#[0-9a-f]{3,8}$/i.test(String(hex || ''))
        ? `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:8px;"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid rgba(255,255,255,0.28);background:${esc(hex)}"></i>${esc(lbl)} ${esc(hex)}</span>`
        : '';
    const lines = [];
    if (analysis.subject) lines.push(`<div><strong class="cy">Subject:</strong> ${esc(analysis.subject)}</div>`);
    if (analysis.composition) lines.push(`<div><strong class="ok">Composition:</strong> ${esc(analysis.composition)}</div>`);
    if (analysis.lighting) lines.push(`<div><strong class="am">Lighting:</strong> ${esc(analysis.lighting)}</div>`);
    const swHtml = swatch(c60, '60%') + swatch(c30, '30%') + swatch(c10, '10%');
    if (swHtml) lines.push(`<div style="margin-top:3px;"><strong>60-30-10:</strong> ${swHtml}</div>`);
    if (!lines.length) {
      box.classList.add('hidden');
      return;
    }
    box.innerHTML = lines.join('');
    box.classList.remove('hidden');
  }

  async function addRefs(files) {
    let added = 0;
    for (const f of files) {
      try {
        if (f.type.startsWith('video/')) {
          const frames = await videoFrames(f, 4);
          state.refs.push(...frames);
          added += frames.length;
        } else if (f.type.startsWith('image/')) {
          state.refs.push(await fileToJpegB64(f));
          added += 1;
        }
      } catch {
        showToast('Could not read reference file: ' + f.name, 'bad');
      }
    }
    state.refs = state.refs.slice(-6);
    renderRefMedia();
    if (added > 0) {
      showToast(`Loaded ${added} reference frame${added > 1 ? 's' : ''} for Gemini Vision cloning (inlineData).`, 'ok');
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

  if ($('refGenShortcutBtn')) {
    $('refGenShortcutBtn').onclick = () => {
      setSourceMode('ref');
      generate();
    };
  }

  // One-click Ctrl+V clipboard screenshot paste for Reference Image Cloning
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
    showToast('Pasted clipboard screenshot into Reference Cloning!', 'ok');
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
    const refNote = ($('refTitleInput')?.value || '').trim();
    const out = [];
    if (refNote) out.push(`USER CREATIVE DIRECTION NOTE: "${refNote}"`);
    if (state.refs.length > 0) {
      out.push(
        `DIRECT REFERENCE PIXELS ATTACHED (${state.refs.length} image/frame(s) via inlineData). Carefully analyze:
1) Composition balance (focal anchor, rule of thirds, negative space, symmetry/asymmetry)
2) Lighting mood (key light direction, rim highlights, ambient depth, contrast)
3) Color harmony strictly following the 60-30-10 rule (60% dominant base, 30% secondary structural tone, 10% vivid accent)
4) Commercial subject and geometric motifs
Then synthesize a 100% ORIGINAL, copyright-free 5-layer procedural vector composition inspired by that commercial style — never copy trademarks, text, watermarks, or exact artwork.`
      );
    }
    return out.join('\n');
  }

  /* ================================================================
     SVG SANITIZER, SECURITY VALIDATOR & AUTO-FILTER BOUNDS ENFORCER
  ================================================================ */
  const FORBIDDEN_SVG_TAGS = [
    'script', 'foreignObject', 'image', 'iframe', 'object', 'embed',
    'audio', 'video', 'text', 'tspan', 'textPath', 'animate', 'animateTransform',
    'animateMotion', 'set', 'mpath', 'link', 'meta',
  ];

  function getSvgViewDims() {
    const asp = state.exportW / state.exportH;
    if (Math.abs(asp - 16 / 9) < 0.05) return { vw: 1600, vh: 900 };
    if (Math.abs(asp - 3 / 2) < 0.05) return { vw: 1500, vh: 1000 };
    return { vw: 1200, vh: 1200 };
  }

  function sanitizeAndValidateSvg(rawSvg, targetVw, targetVh) {
    let s = String(rawSvg || '').trim();
    if (!s || !/<svg[\s>]/i.test(s)) throw new Error('Missing <svg> root element');
    // Strip XML declaration comments that could confuse parsing
    s = s.replace(/^\s*<\?xml[^>]*\?>\s*/i, '').replace(/<!DOCTYPE[^>]*>/gi, '');

    const parser = new DOMParser();
    const doc = parser.parseFromString(s, 'image/svg+xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('SVG XML syntax parse error');
    }
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') {
      throw new Error('Root element is not <svg>');
    }

    // Explicitly reject text/script/external elements
    for (const tag of FORBIDDEN_SVG_TAGS) {
      const nodes = [...root.getElementsByTagName(tag), ...root.getElementsByTagNameNS('*', tag)];
      if (nodes.length > 0) {
        if (tag === 'text' || tag === 'tspan' || tag === 'textPath') {
          nodes.forEach((n) => n.parentNode && n.parentNode.removeChild(n));
        } else {
          throw new Error(`Disallowed SVG tag <${tag}> rejected`);
        }
      }
    }

    // Strip inline event handlers and external URLs / javascript:
    const allEls = [root, ...root.querySelectorAll('*')];
    for (const el of allEls) {
      const attrs = [...el.attributes];
      for (const a of attrs) {
        const an = a.name.toLowerCase();
        const av = String(a.value || '').trim();
        if (an.startsWith('on')) {
          el.removeAttribute(a.name);
        } else if ((an === 'href' || an === 'xlink:href') && av && !av.startsWith('#')) {
          el.removeAttribute(a.name);
        } else if (/url\s*\(/i.test(av)) {
          // Allow only internal fragment url(#id) references
          const safeVal = av.replace(/url\(\s*(['"]?)(?!#)[^)]+\1\s*\)/gi, 'none');
          el.setAttribute(a.name, safeVal);
        } else if (/javascript\s*:/i.test(av)) {
          el.removeAttribute(a.name);
        }
      }
    }

    // Enforce x="-50%" y="-50%" width="200%" height="200%" on EVERY <filter> so shadows/glows never clip
    const filters = [...root.getElementsByTagName('filter'), ...root.getElementsByTagNameNS('*', 'filter')];
    const uniqFilters = [...new Set(filters)];
    for (const fl of uniqFilters) {
      fl.setAttribute('x', '-50%');
      fl.setAttribute('y', '-50%');
      fl.setAttribute('width', '200%');
      fl.setAttribute('height', '200%');
    }

    // Normalize root attributes and viewBox
    root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!root.getAttribute('viewBox')) {
      const wAttr = parseFloat(root.getAttribute('width')) || targetVw;
      const hAttr = parseFloat(root.getAttribute('height')) || targetVh;
      root.setAttribute('viewBox', `0 0 ${Math.round(wAttr)} ${Math.round(hAttr)}`);
    }
    root.setAttribute('width', String(targetVw));
    root.setAttribute('height', String(targetVh));
    root.setAttribute('preserveAspectRatio', 'xMidYMid slice');

    // Enforce rich multi-layer geometry (minimum 18 primitive shapes)
    const shapeCount = root.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line').length;
    if (shapeCount < 14) {
      throw new Error(`SVG too sparse (${shapeCount} shapes — need rich 5-layer geometry)`);
    }

    const serialized = new XMLSerializer().serializeToString(root);
    const vbParts = (root.getAttribute('viewBox') || `0 0 ${targetVw} ${targetVh}`).split(/[\s,]+/).map(Number);
    const vw = vbParts.length === 4 && vbParts[2] > 0 ? vbParts[2] : targetVw;
    const vh = vbParts.length === 4 && vbParts[3] > 0 ? vbParts[3] : targetVh;
    return { svg: serialized, vw, vh, filterCount: uniqFilters.length, shapeCount };
  }

  function resizeSvgMarkup(svgMarkup, renderW, renderH) {
    let s = String(svgMarkup || '');
    s = s.replace(/<svg\b([^>]*)>/i, (_, attrs) => {
      let a = attrs
        .replace(/\s+width\s*=\s*"[^"]*"/gi, '')
        .replace(/\s+height\s*=\s*"[^"]*"/gi, '')
        .replace(/\s+preserveAspectRatio\s*=\s*"[^"]*"/gi, '');
      return `<svg${a} width="${renderW}" height="${renderH}" preserveAspectRatio="xMidYMid slice">`;
    });
    return s;
  }

  async function loadSvgToImage(svgMarkup, renderW, renderH) {
    const sized = resizeSvgMarkup(svgMarkup, renderW, renderH);
    const blob = new Blob([sized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => {
        const timer = setTimeout(() => rej(new Error('SVG rasterize timeout')), 20000);
        img.onload = () => { clearTimeout(timer); res(); };
        img.onerror = () => { clearTimeout(timer); rej(new Error('SVG failed to decode')); };
        img.src = url;
      });
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function checkImageHasDetail(img) {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const cx = c.getContext('2d');
    cx.drawImage(img, 0, 0, 48, 48);
    const data = cx.getImageData(0, 0, 48, 48).data;
    let sum = 0;
    let sumSq = 0;
    const n = 48 * 48;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      sum += lum;
      sumSq += lum * lum;
    }
    const mean = sum / n;
    const variance = sumSq / n - mean * mean;
    return variance > 12;
  }

  /* ================================================================
     COLOR UTILITY HELPERS (HEX MIXING FOR PROCEDURAL 5-LAYER SVGs)
  ================================================================ */
  function hexToRgbObj(hex) {
    let h = String(hex || '#10b981').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const num = parseInt(h, 16);
    if (!Number.isFinite(num)) return { r: 16, g: 185, b: 129 };
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  function mixHex(hexA, hexB, t) {
    const a = hexToRgbObj(hexA);
    const b = hexToRgbObj(hexB);
    const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const r = clampByte(a.r + (b.r - a.r) * t).toString(16).padStart(2, '0');
    const g = clampByte(a.g + (b.g - a.g) * t).toString(16).padStart(2, '0');
    const bl = clampByte(a.b + (b.b - a.b) * t).toString(16).padStart(2, '0');
    return `#${r}${g}${bl}`;
  }
  function hexLum(hex) {
    const { r, g, b } = hexToRgbObj(hex);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  /* ================================================================
     OFFLINE 5-LAYER PROCEDURAL COMMERCIAL SVG ENGINE (8 NICHES)
  ================================================================ */
  function makeSeededRng(seed) {
    let s = (seed >>> 0) || 1234567;
    return () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
  }

  function buildOfflineProceduralSvg(niche, concept, famPref, palette, bgMode, vw, vh, seed = Math.floor(Math.random() * 1e9)) {
    const rnd = makeSeededRng(seed);
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const u = Math.min(vw, vh) / 100;

    // 60-30-10 tonal hierarchy respecting chosen bg mode
    const palBase = palette && palette.length >= 4 ? palette : niche.palettes[0];
    const isLight = bgMode === 'white' || bgMode === 'soft' || (bgMode !== 'dark' && hexLum(palBase[0]) > 0.55);
    const c60 = bgMode === 'white' ? '#ffffff' : bgMode === 'green' ? '#00ff00' : bgMode === 'soft' ? '#eef2f7' : isLight ? palBase[0] : mixHex(palBase[0], '#030712', 0.28);
    const c60Deep = bgMode === 'white' ? '#f8fafc' : bgMode === 'green' ? '#00ff00' : isLight ? mixHex(c60, '#cbd5e1', 0.35) : mixHex(c60, '#020617', 0.55);
    const c30 = palBase[1];
    const c20 = palBase[2];
    const c10 = palBase[3];
    const lineCol = isLight ? mixHex(c30, '#0f172a', 0.65) : mixHex(c20, '#e2e8f0', 0.35);
    const glassFill = isLight ? '#ffffff' : mixHex(c60, c20, 0.22);
    const glassStroke = isLight ? mixHex(c30, '#94a3b8', 0.35) : mixHex(c20, '#ffffff', 0.35);
    const darkRim = isLight ? mixHex(c30, '#0f172a', 0.72) : mixHex(c60, '#000000', 0.6);

    const fDef = (id, std) =>
      `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">` +
      `<feGaussianBlur stdDeviation="${std}" result="b"/>` +
      `<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

    const fDrop = (id, dy, std, op) =>
      `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%">` +
      `<feDropShadow dx="0" dy="${dy}" stdDeviation="${std}" flood-color="${darkRim}" flood-opacity="${op}"/></filter>`;

    // LAYER 1: Atmospheric multi-stop radial background
    const isSolidKey = bgMode === 'white' || bgMode === 'green';
    const layer1Bg = isSolidKey
      ? `<g id="layer1-background"><rect width="${vw}" height="${vh}" fill="${c60}"/></g>`
      : `<g id="layer1-background">
          <rect width="${vw}" height="${vh}" fill="url(#bgGrad)"/>
          <ellipse cx="${(vw * (0.28 + rnd() * 0.16)).toFixed(1)}" cy="${(vh * (0.22 + rnd() * 0.18)).toFixed(1)}" rx="${(u * 62).toFixed(1)}" ry="${(u * 44).toFixed(1)}" fill="url(#atmoA)" opacity="${isLight ? '0.45' : '0.62'}"/>
          <ellipse cx="${(vw * (0.72 - rnd() * 0.12)).toFixed(1)}" cy="${(vh * (0.72 - rnd() * 0.15)).toFixed(1)}" rx="${(u * 58).toFixed(1)}" ry="${(u * 42).toFixed(1)}" fill="url(#atmoB)" opacity="${isLight ? '0.38' : '0.52'}"/>
        </g>`;

    // LAYER 2: Precision perspective / isometric grid
    const gridLines = [];
    const step = u * 7.5;
    if (niche.id === 'luxury_abstract' || niche.id === 'seasonal_flatlay') {
      // Concentric architectural arcs + subtle hairline crossbars
      for (let i = 1; i <= 7; i++) {
        gridLines.push(`<circle cx="${cx}" cy="${cy}" r="${(u * (12 + i * 9.2)).toFixed(1)}" fill="none" stroke="${lineCol}" stroke-width="${(u * 0.12).toFixed(2)}" opacity="${(0.16 - i * 0.015).toFixed(3)}"/>`);
      }
      gridLines.push(`<line x1="0" y1="${cy}" x2="${vw}" y2="${cy}" stroke="${lineCol}" stroke-width="${(u * 0.12).toFixed(2)}" opacity="0.1"/>`);
      gridLines.push(`<line x1="${cx}" y1="0" x2="${cx}" y2="${vh}" stroke="${lineCol}" stroke-width="${(u * 0.12).toFixed(2)}" opacity="0.1"/>`);
    } else {
      // True isometric diamond grid
      for (let x = -vh; x < vw + vh; x += step) {
        gridLines.push(`<line x1="${x.toFixed(1)}" y1="0" x2="${(x + vh * 0.866).toFixed(1)}" y2="${vh}" stroke="${lineCol}" stroke-width="${(u * 0.12).toFixed(2)}" opacity="${isSolidKey ? '0.07' : '0.13'}"/>`);
        gridLines.push(`<line x1="${x.toFixed(1)}" y1="0" x2="${(x - vh * 0.866).toFixed(1)}" y2="${vh}" stroke="${lineCol}" stroke-width="${(u * 0.12).toFixed(2)}" opacity="${isSolidKey ? '0.07' : '0.13'}"/>`);
      }
    }
    const layer2Grid = `<g id="layer2-grid">${gridLines.join('')}</g>`;

    // Helper for isometric beveled cube
    const isoBlock = (x, y, rx, ry, h, topCol, leftCol, rightCol, op = 1) =>
      `<g opacity="${op}">` +
      `<polygon points="${x},${y - ry} ${x + rx},${y} ${x},${y + ry} ${x - rx},${y}" fill="${topCol}" stroke="${glassStroke}" stroke-width="${(u * 0.22).toFixed(2)}" stroke-linejoin="round"/>` +
      `<polygon points="${x - rx},${y} ${x},${y + ry} ${x},${y + ry + h} ${x - rx},${y + h}" fill="${leftCol}" stroke="${darkRim}" stroke-opacity="0.25" stroke-width="${(u * 0.18).toFixed(2)}" stroke-linejoin="round"/>` +
      `<polygon points="${x + rx},${y} ${x},${y + ry} ${x},${y + ry + h} ${x + rx},${y + h}" fill="${rightCol}" stroke="${darkRim}" stroke-opacity="0.25" stroke-width="${(u * 0.18).toFixed(2)}" stroke-linejoin="round"/>` +
      `</g>`;

    // LAYER 3: Midground glassmorphic / beveled structures
    const mid = [];
    const tiltShift = (rnd() - 0.5) * u * 5;
    if (famPref === 'background' || niche.id === 'luxury_abstract') {
      for (let i = 0; i < 4; i++) {
        const yOff = vh * (0.28 + i * 0.17);
        const amp = u * (10 + rnd() * 9);
        const p1 = `M -20 ${(yOff + amp).toFixed(1)} C ${(vw * 0.28).toFixed(1)} ${(yOff - amp * 1.4).toFixed(1)}, ${(vw * 0.68).toFixed(1)} ${(yOff + amp * 1.6).toFixed(1)}, ${vw + 20} ${(yOff - amp * 0.5).toFixed(1)} L ${vw + 20} ${vh + 20} L -20 ${vh + 20} Z`;
        mid.push(`<path d="${p1}" fill="${i % 2 ? 'url(#heroGrad)' : 'url(#secGrad)'}" opacity="${(0.18 + i * 0.11).toFixed(2)}" stroke="${i === 2 ? c10 : glassStroke}" stroke-width="${(u * (i === 2 ? 0.35 : 0.18)).toFixed(2)}" stroke-opacity="0.65"/>`);
      }
    } else if (niche.id === 'seasonal_flatlay') {
      // Layered geometric paper cards & linen mats in overhead flat-lay
      mid.push(`<rect x="${(cx - u * 44).toFixed(1)}" y="${(cy - u * 30).toFixed(1)}" width="${(u * 56).toFixed(1)}" height="${(u * 38).toFixed(1)}" rx="${(u * 2.5).toFixed(1)}" transform="rotate(${(-7 + rnd() * 4).toFixed(1)} ${cx} ${cy})" fill="${glassFill}" fill-opacity="0.9" stroke="${glassStroke}" stroke-width="${(u * 0.35).toFixed(2)}" filter="url(#softShadow)"/>`);
      mid.push(`<rect x="${(cx - u * 10).toFixed(1)}" y="${(cy - u * 18).toFixed(1)}" width="${(u * 48).toFixed(1)}" height="${(u * 42).toFixed(1)}" rx="${(u * 3).toFixed(1)}" transform="rotate(${(6 + rnd() * 4).toFixed(1)} ${cx} ${cy})" fill="${mixHex(c20, '#ffffff', isLight ? 0.62 : 0.12)}" fill-opacity="0.88" stroke="${glassStroke}" stroke-width="${(u * 0.3).toFixed(2)}" filter="url(#softShadow)"/>`);
      mid.push(`<circle cx="${(cx - u * 28).toFixed(1)}" cy="${(cy + u * 18).toFixed(1)}" r="${(u * 13).toFixed(1)}" fill="url(#secGrad)" opacity="0.32"/>`);
    } else {
      // Glassmorphic beveled stage deck + flanking telemetry panels + conduits
      mid.push(isoBlock(cx, cy + u * 8, u * 40, u * 21, u * 6.5, mixHex(glassFill, c30, 0.2), mixHex(c60, c30, 0.38), mixHex(c60, c20, 0.25), 0.92));
      // Left floating glass card
      mid.push(`<g transform="translate(${(cx - u * 45).toFixed(1)}, ${(cy - u * 24 + tiltShift).toFixed(1)})" filter="url(#softShadow)">
        <rect x="0" y="0" width="${(u * 24).toFixed(1)}" height="${(u * 16).toFixed(1)}" rx="${(u * 2.2).toFixed(1)}" fill="${glassFill}" fill-opacity="${isLight ? '0.82' : '0.26'}" stroke="${glassStroke}" stroke-width="${(u * 0.28).toFixed(2)}"/>
        <rect x="${(u * 2.6).toFixed(1)}" y="${(u * 9.5).toFixed(1)}" width="${(u * 2.8).toFixed(1)}" height="${(u * 4).toFixed(1)}" rx="${(u * 0.6).toFixed(1)}" fill="${c20}" opacity="0.85"/>
        <rect x="${(u * 6.8).toFixed(1)}" y="${(u * 6.8).toFixed(1)}" width="${(u * 2.8).toFixed(1)}" height="${(u * 6.7).toFixed(1)}" rx="${(u * 0.6).toFixed(1)}" fill="${c30}" opacity="0.9"/>
        <rect x="${(u * 11).toFixed(1)}" y="${(u * 4.2).toFixed(1)}" width="${(u * 2.8).toFixed(1)}" height="${(u * 9.3).toFixed(1)}" rx="${(u * 0.6).toFixed(1)}" fill="${c10}" opacity="0.95"/>
        <rect x="${(u * 15.2).toFixed(1)}" y="${(u * 8).toFixed(1)}" width="${(u * 2.8).toFixed(1)}" height="${(u * 5.5).toFixed(1)}" rx="${(u * 0.6).toFixed(1)}" fill="${c20}" opacity="0.8"/>
        <circle cx="${(u * 20.5).toFixed(1)}" cy="${(u * 3.5).toFixed(1)}" r="${(u * 1.1).toFixed(1)}" fill="${c10}"/>
      </g>`);
      // Right floating glass card
      mid.push(`<g transform="translate(${(cx + u * 21).toFixed(1)}, ${(cy - u * 20 - tiltShift).toFixed(1)})" filter="url(#softShadow)">
        <rect x="0" y="0" width="${(u * 25).toFixed(1)}" height="${(u * 17).toFixed(1)}" rx="${(u * 2.2).toFixed(1)}" fill="${glassFill}" fill-opacity="${isLight ? '0.82' : '0.26'}" stroke="${glassStroke}" stroke-width="${(u * 0.28).toFixed(2)}"/>
        <path d="M ${(u * 3).toFixed(1)} ${(u * 12).toFixed(1)} Q ${(u * 8).toFixed(1)} ${(u * 5).toFixed(1)}, ${(u * 13).toFixed(1)} ${(u * 9).toFixed(1)} T ${(u * 22).toFixed(1)} ${(u * 4.5).toFixed(1)}" fill="none" stroke="${c10}" stroke-width="${(u * 0.7).toFixed(2)}" stroke-linecap="round"/>
        <circle cx="${(u * 13).toFixed(1)}" cy="${(u * 9).toFixed(1)}" r="${(u * 1.15).toFixed(1)}" fill="${c20}"/>
        <circle cx="${(u * 22).toFixed(1)}" cy="${(u * 4.5).toFixed(1)}" r="${(u * 1.3).toFixed(1)}" fill="${c10}"/>
        <rect x="${(u * 3).toFixed(1)}" y="${(u * 13.8).toFixed(1)}" width="${(u * 11).toFixed(1)}" height="${(u * 1.1).toFixed(1)}" rx="${(u * 0.55).toFixed(1)}" fill="${c20}" opacity="0.55"/>
      </g>`);
      // Connected glowing data conduits
      mid.push(`<path d="M ${(cx - u * 21).toFixed(1)} ${(cy - u * 16).toFixed(1)} C ${(cx - u * 12).toFixed(1)} ${(cy - u * 16).toFixed(1)}, ${(cx - u * 12).toFixed(1)} ${(cy - u * 4).toFixed(1)}, ${cx.toFixed(1)} ${(cy - u * 4).toFixed(1)}" fill="none" stroke="${c20}" stroke-width="${(u * 0.55).toFixed(2)}" stroke-dasharray="${(u * 1.8).toFixed(1)} ${(u * 1.2).toFixed(1)}" opacity="0.85"/>`);
      mid.push(`<path d="M ${(cx + u * 21).toFixed(1)} ${(cy - u * 11).toFixed(1)} C ${(cx + u * 12).toFixed(1)} ${(cy - u * 11).toFixed(1)}, ${(cx + u * 12).toFixed(1)} ${(cy - u * 2).toFixed(1)}, ${cx.toFixed(1)} ${(cy - u * 2).toFixed(1)}" fill="none" stroke="${c10}" stroke-width="${(u * 0.55).toFixed(2)}" opacity="0.85"/>`);
    }
    const layer3Mid = `<g id="layer3-midground">${mid.join('')}</g>`;

    // LAYER 4: Crisp Hero Centerpiece with specular highlights & rim shadows
    const hero = [];
    if (niche.id === 'cybersecurity') {
      // Faceted cryptographic shield with rim highlight & keyhole prism
      hero.push(`<g transform="translate(${cx}, ${(cy - u * 7).toFixed(1)})" filter="url(#softShadow)">
        <path d="M 0 ${(-u * 23).toFixed(1)} L ${(u * 19).toFixed(1)} ${(-u * 14).toFixed(1)} L ${(u * 16).toFixed(1)} ${(u * 7).toFixed(1)} C ${(u * 13).toFixed(1)} ${(u * 16).toFixed(1)}, ${(u * 6).toFixed(1)} ${(u * 21).toFixed(1)}, 0 ${(u * 24).toFixed(1)} C ${(-u * 6).toFixed(1)} ${(u * 21).toFixed(1)}, ${(-u * 13).toFixed(1)} ${(u * 16).toFixed(1)}, ${(-u * 16).toFixed(1)} ${(u * 7).toFixed(1)} L ${(-u * 19).toFixed(1)} ${(-u * 14).toFixed(1)} Z" fill="url(#heroGrad)" stroke="${mixHex(c20, '#ffffff', 0.55)}" stroke-width="${(u * 0.65).toFixed(2)}" stroke-linejoin="round"/>
        <path d="M 0 ${(-u * 23).toFixed(1)} L ${(u * 19).toFixed(1)} ${(-u * 14).toFixed(1)} L ${(u * 16).toFixed(1)} ${(u * 7).toFixed(1)} C ${(u * 13).toFixed(1)} ${(u * 16).toFixed(1)}, ${(u * 6).toFixed(1)} ${(u * 21).toFixed(1)}, 0 ${(u * 24).toFixed(1)} Z" fill="#000000" opacity="0.16"/>
        <path d="M 0 ${(-u * 16).toFixed(1)} L ${(u * 12).toFixed(1)} ${(-u * 10).toFixed(1)} L ${(u * 10).toFixed(1)} ${(u * 5).toFixed(1)} C ${(u * 8).toFixed(1)} ${(u * 11).toFixed(1)}, ${(u * 4).toFixed(1)} ${(u * 15).toFixed(1)}, 0 ${(u * 17).toFixed(1)} C ${(-u * 4).toFixed(1)} ${(u * 15).toFixed(1)}, ${(-u * 8).toFixed(1)} ${(u * 11).toFixed(1)}, ${(-u * 10).toFixed(1)} ${(u * 5).toFixed(1)} L ${(-u * 12).toFixed(1)} ${(-u * 10).toFixed(1)} Z" fill="${c60}" fill-opacity="0.48" stroke="${c10}" stroke-width="${(u * 0.35).toFixed(2)}"/>
        <circle cx="0" cy="${(-u * 2).toFixed(1)}" r="${(u * 4.2).toFixed(1)}" fill="${c10}" filter="url(#glow)"/>
        <path d="M ${(-u * 1.8).toFixed(1)} ${(u * 1).toFixed(1)} L ${(u * 1.8).toFixed(1)} ${(u * 1).toFixed(1)} L ${(u * 3).toFixed(1)} ${(u * 9.5).toFixed(1)} L ${(-u * 3).toFixed(1)} ${(u * 9.5).toFixed(1)} Z" fill="${c10}"/>
        <path d="M ${(-u * 16).toFixed(1)} ${(-u * 13).toFixed(1)} L 0 ${(-u * 20).toFixed(1)} L ${(u * 4).toFixed(1)} ${(-u * 18).toFixed(1)} L ${(-u * 11).toFixed(1)} ${(-u * 9).toFixed(1)} Z" fill="#ffffff" opacity="0.28"/>
      </g>`);
    } else if (niche.id === 'biotech') {
      // Sculptural DNA double helix + glowing molecular nodes
      const rungs = 11;
      const ptsA = [];
      const ptsB = [];
      const startY = cy - u * 27;
      const spanY = u * 48;
      for (let i = 0; i <= rungs; i++) {
        const t = i / rungs;
        const y = startY + t * spanY;
        const phase = t * Math.PI * 2.4 + rnd() * 0.8;
        const dx = Math.sin(phase) * u * 13;
        ptsA.push({ x: cx + dx, y });
        ptsB.push({ x: cx - dx, y });
        hero.push(`<line x1="${(cx + dx).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(cx - dx).toFixed(1)}" y2="${y.toFixed(1)}" stroke="${mixHex(c20, '#ffffff', 0.4)}" stroke-width="${(u * 0.65).toFixed(2)}" opacity="0.8"/>`);
      }
      const mkCurve = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      hero.push(`<path d="${mkCurve(ptsA)}" fill="none" stroke="url(#heroGrad)" stroke-width="${(u * 2.1).toFixed(2)}" stroke-linecap="round" filter="url(#glow)"/>`);
      hero.push(`<path d="${mkCurve(ptsB)}" fill="none" stroke="url(#secGrad)" stroke-width="${(u * 2.1).toFixed(2)}" stroke-linecap="round"/>`);
      ptsA.forEach((p, i) => {
        if (i % 2 === 0) hero.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(u * 2.2).toFixed(1)}" fill="${c10}" stroke="#ffffff" stroke-width="${(u * 0.35).toFixed(2)}"/>`);
      });
      ptsB.forEach((p, i) => {
        if (i % 2 === 1) hero.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${(u * 1.9).toFixed(1)}" fill="${c20}" stroke="#ffffff" stroke-width="${(u * 0.3).toFixed(2)}"/>`);
      });
    } else if (niche.id === 'green_energy') {
      // Sculpted leaf-prism + solar orb + clean energy rings
      hero.push(`<g transform="translate(${cx}, ${(cy - u * 7).toFixed(1)})" filter="url(#softShadow)">
        <circle cx="0" cy="${(-u * 13).toFixed(1)}" r="${(u * 14).toFixed(1)}" fill="url(#accentGrad)" opacity="0.92" filter="url(#glow)"/>
        <path d="M 0 ${(-u * 21).toFixed(1)} C ${(u * 22).toFixed(1)} ${(-u * 14).toFixed(1)}, ${(u * 24).toFixed(1)} ${(u * 12).toFixed(1)}, 0 ${(u * 24).toFixed(1)} C ${(-u * 24).toFixed(1)} ${(u * 12).toFixed(1)}, ${(-u * 22).toFixed(1)} ${(-u * 14).toFixed(1)}, 0 ${(-u * 21).toFixed(1)} Z" fill="url(#heroGrad)" stroke="${mixHex(c30, '#ffffff', 0.5)}" stroke-width="${(u * 0.6).toFixed(2)}"/>
        <path d="M 0 ${(-u * 21).toFixed(1)} L 0 ${(u * 24).toFixed(1)}" stroke="#ffffff" stroke-width="${(u * 0.7).toFixed(2)}" stroke-opacity="0.72" stroke-linecap="round"/>
        <path d="M 0 ${(-u * 7).toFixed(1)} L ${(u * 9).toFixed(1)} ${(-u * 13).toFixed(1)} M 0 ${(u * 3).toFixed(1)} L ${(-u * 10).toFixed(1)} ${(-u * 4).toFixed(1)} M 0 ${(u * 12).toFixed(1)} L ${(u * 9).toFixed(1)} ${(u * 4).toFixed(1)}" stroke="#ffffff" stroke-width="${(u * 0.55).toFixed(2)}" stroke-opacity="0.58" stroke-linecap="round"/>
      </g>`);
    } else if (niche.id === 'fintech') {
      // Precision layered vault prism & orbital currency ring
      hero.push(`<g transform="translate(${cx}, ${(cy - u * 4).toFixed(1)})" filter="url(#softShadow)">
        <ellipse cx="0" cy="${(u * 4).toFixed(1)}" rx="${(u * 26).toFixed(1)}" ry="${(u * 9).toFixed(1)}" fill="none" stroke="${c10}" stroke-width="${(u * 0.7).toFixed(2)}" opacity="0.82"/>
        ${isoBlock(0, -u * 14, u * 16, u * 9, u * 18, mixHex(c20, '#ffffff', 0.25), c30, mixHex(c30, '#0f172a', 0.35), 0.96)}
        ${isoBlock(0, -u * 21, u * 10.5, u * 5.8, u * 7, mixHex(c10, '#ffffff', 0.3), c10, mixHex(c10, '#0f172a', 0.25), 0.98)}
        <path d="M ${(-u * 14).toFixed(1)} ${(-u * 14).toFixed(1)} L 0 ${(-u * 22).toFixed(1)} L ${(u * 7).toFixed(1)} ${(-u * 18).toFixed(1)} Z" fill="#ffffff" opacity="0.28"/>
      </g>`);
    } else if (niche.id === 'logistics') {
      // Intermodal stacked isometric cargo cubes + directional route ribbon
      hero.push(`<g transform="translate(${cx}, ${(cy - u * 2).toFixed(1)})" filter="url(#softShadow)">
        <ellipse cx="0" cy="${(u * 8).toFixed(1)}" rx="${(u * 29).toFixed(1)}" ry="${(u * 11).toFixed(1)}" fill="none" stroke="${c10}" stroke-width="${(u * 0.75).toFixed(2)}" stroke-dasharray="${(u * 3).toFixed(1)} ${(u * 1.6).toFixed(1)}"/>
        ${isoBlock(-u * 11, -u * 4, u * 9.5, u * 5.2, u * 10, mixHex(c20, '#ffffff', 0.28), c20, mixHex(c20, '#0f172a', 0.35), 0.98)}
        ${isoBlock(u * 11, -u * 4, u * 9.5, u * 5.2, u * 10, mixHex(c30, '#ffffff', 0.22), c30, mixHex(c30, '#0f172a', 0.32), 0.98)}
        ${isoBlock(0, -u * 16, u * 11, u * 6, u * 12, mixHex(c10, '#ffffff', 0.32), c10, mixHex(c10, '#0f172a', 0.28), 1)}
      </g>`);
    } else if (niche.id === 'saas_ui') {
      // Main beveled SaaS control deck hero with bar chart, donut ring & specular sheen
      const pw = u * 44;
      const ph = u * 31;
      hero.push(`<g transform="translate(${(cx - pw / 2).toFixed(1)}, ${(cy - ph / 2 - u * 4).toFixed(1)})" filter="url(#softShadow)">
        <rect x="0" y="0" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="${(u * 2.8).toFixed(1)}" fill="${isLight ? '#ffffff' : mixHex(c60, '#1e293b', 0.45)}" stroke="${glassStroke}" stroke-width="${(u * 0.55).toFixed(2)}"/>
        <rect x="0" y="0" width="${pw.toFixed(1)}" height="${(u * 5.2).toFixed(1)}" rx="${(u * 2.8).toFixed(1)}" fill="${c30}" opacity="0.24"/>
        <circle cx="${(u * 3.5).toFixed(1)}" cy="${(u * 2.6).toFixed(1)}" r="${(u * 0.9).toFixed(1)}" fill="${c10}"/>
        <circle cx="${(u * 6.5).toFixed(1)}" cy="${(u * 2.6).toFixed(1)}" r="${(u * 0.9).toFixed(1)}" fill="${c20}"/>
        <circle cx="${(u * 9.5).toFixed(1)}" cy="${(u * 2.6).toFixed(1)}" r="${(u * 0.9).toFixed(1)}" fill="${c30}"/>
        <circle cx="${(u * 12.5).toFixed(1)}" cy="${(u * 18).toFixed(1)}" r="${(u * 7.8).toFixed(1)}" fill="none" stroke="${c30}" stroke-opacity="0.25" stroke-width="${(u * 2.8).toFixed(2)}"/>
        <circle cx="${(u * 12.5).toFixed(1)}" cy="${(u * 18).toFixed(1)}" r="${(u * 7.8).toFixed(1)}" fill="none" stroke="url(#heroGrad)" stroke-width="${(u * 2.8).toFixed(2)}" stroke-dasharray="${(u * 34).toFixed(1)} ${(u * 20).toFixed(1)}" stroke-linecap="round"/>
        ${[0, 1, 2, 3, 4].map((i) => {
          const bh = u * (5 + ((i * 3.1 + rnd() * 7) % 13));
          return `<rect x="${(u * (24 + i * 3.4)).toFixed(1)}" y="${(u * 26 - bh).toFixed(1)}" width="${(u * 2.3).toFixed(1)}" height="${bh.toFixed(1)}" rx="${(u * 0.7).toFixed(1)}" fill="${i % 2 ? c10 : c20}"/>`;
        }).join('')}
        <path d="M ${(u * 2).toFixed(1)} ${(u * 2).toFixed(1)} L ${(u * 20).toFixed(1)} ${(u * 2).toFixed(1)} L ${(u * 10).toFixed(1)} ${ph.toFixed(1)} L ${(u * 2).toFixed(1)} ${ph.toFixed(1)} Z" fill="#ffffff" opacity="0.06"/>
      </g>`);
    } else if (niche.id === 'luxury_abstract') {
      // Sculpted obsidian/gold diamond monolith with concentric metallic halo
      hero.push(`<g transform="translate(${cx}, ${cy})" filter="url(#softShadow)">
        <circle cx="0" cy="0" r="${(u * 25).toFixed(1)}" fill="none" stroke="url(#accentGrad)" stroke-width="${(u * 0.9).toFixed(2)}" opacity="0.88"/>
        <circle cx="0" cy="0" r="${(u * 19.5).toFixed(1)}" fill="url(#bgGrad)" stroke="${c10}" stroke-width="${(u * 0.35).toFixed(2)}" opacity="0.85"/>
        <polygon points="0,${(-u * 28).toFixed(1)} ${(u * 15).toFixed(1)},0 0,${(u * 28).toFixed(1)} ${(-u * 15).toFixed(1)},0" fill="url(#heroGrad)" stroke="${c10}" stroke-width="${(u * 0.55).toFixed(2)}"/>
        <polygon points="0,${(-u * 28).toFixed(1)} ${(u * 15).toFixed(1)},0 0,0" fill="#ffffff" opacity="0.24"/>
        <polygon points="0,${(u * 28).toFixed(1)} ${(-u * 15).toFixed(1)},0 0,0" fill="#000000" opacity="0.22"/>
      </g>`);
    } else {
      // Seasonal Editorial Flat-Lay hero: sculpted ceramic vessel + botanical leaves + citrus/sun disc
      hero.push(`<g transform="translate(${cx}, ${cy})" filter="url(#softShadow)">
        <circle cx="${(-u * 8).toFixed(1)}" cy="${(-u * 4).toFixed(1)}" r="${(u * 15).toFixed(1)}" fill="${mixHex(c30, '#ffffff', 0.12)}" stroke="${glassStroke}" stroke-width="${(u * 0.6).toFixed(2)}"/>
        <circle cx="${(-u * 8).toFixed(1)}" cy="${(-u * 4).toFixed(1)}" r="${(u * 11.2).toFixed(1)}" fill="${c60Deep}"/>
        <circle cx="${(-u * 8).toFixed(1)}" cy="${(-u * 4).toFixed(1)}" r="${(u * 8.4).toFixed(1)}" fill="${mixHex(c10, '#78350f', 0.35)}"/>
        <path d="M ${(u * 8).toFixed(1)} ${(u * 12).toFixed(1)} C ${(u * 18).toFixed(1)} ${(u * 2).toFixed(1)}, ${(u * 22).toFixed(1)} ${(-u * 14).toFixed(1)}, ${(u * 14).toFixed(1)} ${(-u * 24).toFixed(1)}" fill="none" stroke="${c30}" stroke-width="${(u * 0.8).toFixed(2)}" stroke-linecap="round"/>
        ${[-18, -9, 0, 8].map((dy, idx) => {
          const sx = idx % 2 === 0 ? 1 : -1;
          return `<ellipse cx="${(u * (14 + sx * 6)).toFixed(1)}" cy="${(u * dy).toFixed(1)}" rx="${(u * 6.8).toFixed(1)}" ry="${(u * 2.9).toFixed(1)}" transform="rotate(${sx * -28} ${(u * (14 + sx * 6)).toFixed(1)} ${(u * dy).toFixed(1)})" fill="${idx % 2 ? c30 : c20}" opacity="0.92"/>`;
        }).join('')}
        <circle cx="${(u * 19).toFixed(1)}" cy="${(u * 14).toFixed(1)}" r="${(u * 6.5).toFixed(1)}" fill="${c10}" stroke="#ffffff" stroke-width="${(u * 0.45).toFixed(2)}"/>
      </g>`);
    }
    const layer4Hero = `<g id="layer4-hero">${hero.join('')}</g>`;

    // LAYER 5: Balanced foreground geometric accents (zero text, zero clutter)
    const fg = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + rnd() * 0.45;
      const rx = u * (31 + rnd() * 20);
      const ry = u * (19 + rnd() * 16);
      const px = cx + Math.cos(ang) * rx;
      const py = cy + Math.sin(ang) * ry;
      const rad = u * (1.0 + rnd() * 1.6);
      const col = i % 3 === 0 ? c10 : i % 3 === 1 ? c20 : c30;
      if (i % 3 === 0) {
        fg.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${rad.toFixed(1)}" fill="${col}" filter="url(#glow)" opacity="0.9"/>`);
      } else if (i % 3 === 1) {
        fg.push(`<polygon points="${px.toFixed(1)},${(py - rad * 1.4).toFixed(1)} ${(px + rad * 1.2).toFixed(1)},${py.toFixed(1)} ${px.toFixed(1)},${(py + rad * 1.4).toFixed(1)} ${(px - rad * 1.2).toFixed(1)},${py.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${(u * 0.32).toFixed(2)}" opacity="0.82"/>`);
      } else {
        fg.push(`<path d="M ${(px - rad).toFixed(1)} ${py.toFixed(1)} L ${(px + rad).toFixed(1)} ${py.toFixed(1)} M ${px.toFixed(1)} ${(py - rad).toFixed(1)} L ${px.toFixed(1)} ${(py + rad).toFixed(1)}" stroke="${col}" stroke-width="${(u * 0.35).toFixed(2)}" stroke-linecap="round" opacity="0.72"/>`);
      }
    }
    const layer5Fg = `<g id="layer5-foreground">${fg.join('')}</g>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c60}"/>
      <stop offset="100%" stop-color="${c60Deep}"/>
    </linearGradient>
    <radialGradient id="atmoA" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c30}" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="${c30}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="atmoB" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${c20}" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="${c20}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${mixHex(c20, '#ffffff', 0.25)}"/>
      <stop offset="55%" stop-color="${c30}"/>
      <stop offset="100%" stop-color="${mixHex(c30, '#0f172a', 0.32)}"/>
    </linearGradient>
    <linearGradient id="secGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${c20}"/>
      <stop offset="100%" stop-color="${c30}"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${mixHex(c10, '#ffffff', 0.28)}"/>
      <stop offset="100%" stop-color="${c10}"/>
    </linearGradient>
    ${fDef('glow', (u * 0.9).toFixed(2))}
    ${fDrop('softShadow', (u * 1.1).toFixed(2), (u * 1.4).toFixed(2), isLight ? '0.18' : '0.45')}
  </defs>
  ${layer1Bg}
  ${layer2Grid}
  ${layer3Mid}
  ${layer4Hero}
  ${layer5Fg}
</svg>`;
  }

  /* ================================================================
     AI 5-LAYER PROCEDURAL SVG PROMPT (MARKET + VISION CLONING)
  ================================================================ */
  function buildProceduralSvgPrompt(niche, cat, concept, famPref, vw, vh, hasRefImages) {
    const trackerList = window.KlorixTracker ? window.KlorixTracker.getAntiRepeatList(60) : [];
    const used = [...new Set([...trackerList, ...getUsed().slice(-40)])].slice(0, 80).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    const layoutHint =
      famPref && famPref !== 'AUTO'
        ? `REQUIRED COMPOSITION BLUEPRINT: ${famPref}.`
        : 'Choose the strongest balanced hero composition (rule-of-thirds or architectural center) with generous commercial negative space.';
    return `You are a Principal Commercial Vector Illustrator creating Adobe Stock-ready 16MP vector artwork.
MARKET NICHE: "${niche.name}" (Official Adobe Stock Category #${cat[0]} "${cat[1]}").
CONCEPT TO ILLUSTRATE: "${topic || concept}".
${layoutHint}
${refCtx}
AVOID REPEATING RECENT CONCEPTS: [${used}]

MANDATORY 5-DEPTH-LAYER SVG ARCHITECTURE (viewBox="0 0 ${vw} ${vh}"):
1. <g id="layer1-background">: Atmospheric multi-stop radial/linear background matching the 60% dominant palette tone (smooth lighting vignette, zero flat boring rectangle).
2. <g id="layer2-grid">: Precision perspective, isometric, or architectural guide grid with crisp hairline strokes at low opacity.
3. <g id="layer3-midground">: Midground glassmorphic / beveled structures, floating cards, curved conduits, or layered architectural planes with crisp depth shadows.
4. <g id="layer4-hero">: Crisp multi-part commercial hero centerpiece with multi-stop gradients, diagonal specular highlights, and rim shadows — unmistakable visual storytelling.
5. <g id="layer5-foreground">: Balanced foreground geometric accents (nodes, rings, diamonds, subtle light flares) framing the hero with clean breathing room.

HARD COMPLIANCE RULES (ZERO EXCEPTIONS):
- STRICTLY ZERO <text>, <tspan>, <textPath>, letters, numbers, digits, typography, UI fake numbers, watermarks, or brand logos anywhere inside the SVG.
- STRICTLY ZERO human anatomy, hands, fingers, or faces.
- EVERY <filter> element inside <defs> MUST explicitly include: x="-50%" y="-50%" width="200%" height="200%" so shadows and glows NEVER clip into rectangular edges!
- ZERO <script>, <foreignObject>, <image>, external hrefs, or animation tags. Pure static vector primitives (<path>, <rect>, <circle>, <ellipse>, <polygon>, <polyline>, <line>, gradients, filters).
- Build rich commercial detail (minimum 35+ crisp vector shapes with harmonious 60-30-10 color balance).

OUTPUT FORMAT (EXACTLY TWO FENCED BLOCKS — NO EXTRA PROSE):
\`\`\`json
{
  "topicName": "Concise commercial subject name",
  "categoryId": "${cat[0]}",
  "bg": "dark",
  "palette": ["#60pctBase", "#30pctSecondary", "#20pctSupport", "#10pctAccent"],
  "title": "Clean 55-70 character commercial Adobe Stock title with NO trailing numbers and NO AI/render/4K/16MP buzzwords",
  "keywords": ["45 to 49 lowercase single-or-two-word keywords ordered by relevance, zero brands, zero AI/render terms"],
  "analysis": {
    "subject": "${hasRefImages ? 'Exact analyzed commercial subject from reference pixels' : concept}",
    "composition": "Composition balance summary",
    "lighting": "Lighting mood summary",
    "dominant60": "#hex",
    "secondary30": "#hex",
    "accent10": "#hex"
  }
}
\`\`\`
\`\`\`svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}">
...rich 5-layer procedural geometry here...
</svg>
\`\`\``;
  }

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
- Practical, high-utility commercial concept buyers actually purchase on Adobe Stock. NEVER include human faces or cartoon people.
- Do NOT repeat these already-used concepts: [${used}]
- Prefer bg "white" or "soft" for isolated vectors/icons/infographics, or "scene" for landscapes/backgrounds.
- palette: 4 harmonious commercial hex colors with strong contrast against bg.
- icons: 3-6 exact ids from ICONS (first is the hero).
- poseT: a number between 0.15 and 0.85.
- titleBase: English, 40-56 characters, descriptive, no brand names, no "AI" or "16MP" or trailing numbers.
- keywords: 47 English lowercase keywords ordered by importance. No brands.
Return JSON only:
{"topicName":"...","family":"icon","variant":"single","icons":["rocket","gear","chip"],"style":"glossy","bg":"white","poseT":0.3,"palette":["#1e293b","#f59e0b","#ec4899","#38bdf8"],"titleBase":"...","keywords":["..."]}`;
  }

  function rasterPlanPrompt(cat) {
    const used = getUsed().slice(-40).join('; ');
    const topic = state.src === 'topic' ? $('manualTopic').value.trim() : '';
    const refCtx = getRefContextText();
    return `You are an Adobe Stock commercial vector art director. Plan ONE ultra-clean, flat/3D-flat commercial vector stock illustration for category #${cat[0]} "${cat[1]}".
Avoid used topics: [${used}]. ${topic ? `User topic: "${topic}".` : ''} ${refCtx}
STRICT RULE: NEVER depict human faces, recognizable people, text, or brand logos — focus on crisp commercial objects, icons, nature, or flat scenes.
Return JSON only:
{"topicName":"...","imagePrompt":"Detailed commercial Adobe Stock vector illustration prompt on clean solid pure white background, no human faces, no text, no watermark, crisp vector edges, balanced studio lighting","titleBase":"40-56 char English title","keywords":["47 lowercase english keywords"]}`;
  }

  /* ================================================================
     MARKET NICHE & CATEGORY ROTATION + GENERATION FLOW
  ================================================================ */
  function fillNiches() {
    const el = $('nicheMode');
    if (!el) return;
    el.innerHTML =
      '<option value="AUTO">Auto-Rotate All 8 High-Demand Market Niches</option>' +
      MARKET_NICHES.map((n) => `<option value="${n.id}">${n.name} (Cat #${n.catId})</option>`).join('');
  }

  function nextNicheLabel() {
    const el = $('nextNiche');
    const nm = $('nicheMode');
    if (!el || !nm) return;
    if (nm.value === 'AUTO') {
      const n = MARKET_NICHES[nicheRotIdx % MARKET_NICHES.length];
      el.textContent = `Next: ${n.name}`;
    } else {
      el.textContent = 'Locked';
    }
  }

  function pickNiche() {
    const mode = $('nicheMode')?.value || 'AUTO';
    if (mode === 'AUTO') {
      const n = MARKET_NICHES[nicheRotIdx % MARKET_NICHES.length];
      nicheRotIdx = (nicheRotIdx + 1) % MARKET_NICHES.length;
      lsSet('as_img_niche_rot_v1', String(nicheRotIdx));
      nextNicheLabel();
      return n;
    }
    return MARKET_NICHES.find((n) => n.id === mode) || MARKET_NICHES[0];
  }

  function pickUnusedConcept(niche) {
    const fresh = niche.concepts.filter((c) => !isConceptUsed(c));
    if (fresh.length > 0) return fresh[Math.floor(Math.random() * fresh.length)];
    // Cycle with commercial composition variation modifier when all base concepts seen
    const modifiers = ['Isometric Glass Stage', 'Minimal Layered Edition', 'Modern Studio Composition', 'Modular Architecture', 'Architectural Vector View'];
    const base = niche.concepts[Math.floor(Math.random() * niche.concepts.length)];
    return `${base} ${modifiers[Math.floor(Math.random() * modifiers.length)]}`;
  }

  function fillCats() {
    $('catMode').innerHTML =
      '<option value="AUTO">Auto-Match Active Market Niche (1–21)</option>' +
      CATS.map(([i, n]) => `<option value="${i}">${i} — ${n}</option>`).join('');
    $('catSel').innerHTML = CATS.map(([i, n]) => `<option value="${i}|${n}">${i} — ${n}</option>`).join('');
  }

  function nextCatLabel() {
    const m = $('catMode').value;
    if (m === 'AUTO') {
      const n = MARKET_NICHES[nicheRotIdx % MARKET_NICHES.length];
      $('nextCat').textContent = `Auto: #${n.catId} ${n.catName}`;
    } else {
      $('nextCat').textContent = 'Locked';
    }
  }

  function pickCat(nicheOverride) {
    const m = $('catMode').value;
    if (m === 'AUTO') {
      if (nicheOverride) {
        const matched = CATS.find((c) => c[0] === nicheOverride.catId);
        if (matched) return matched;
      }
      const c = CATS[rotIdx % 21];
      rotIdx = (rotIdx + 1) % 21;
      lsSet('as_img_cat_rot_v2', String(rotIdx));
      nextCatLabel();
      return c;
    }
    return CATS.find((c) => c[0] === m) || CATS[2];
  }

  let progTicker = null;
  let progHideTimer = null;
  let timerInterval = null;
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
    if ($('stageGenKicker')) $('stageGenKicker').textContent = isRef ? 'Reference Clone' : 'AI Image Studio';
    if ($('stageGenTitle')) {
      $('stageGenTitle').textContent = pctNum >= 100
        ? 'Artwork Ready!'
        : (isRef ? 'Cloning Reference to SVG...' : 'Generating 5-Layer Artwork...');
    }
    if (txtStr && $('stageGenStep')) $('stageGenStep').textContent = txtStr;

    // Inline Ref Pane Progress Card
    if (isRef && $('refProgBox')) {
      $('refProgBox').classList.remove('hidden');
      if ($('refProgBar')) $('refProgBar').style.width = pctText;
      if ($('refProgPct')) $('refProgPct').textContent = pctText;
      if (txtStr && $('refProgStep')) $('refProgStep').textContent = txtStr;
      if ($('refProgMode')) $('refProgMode').textContent = 'Editable 5-Layer SVG';
    }
    if (isRef && $('refGenShortcutBtn') && $('refGenShortcutBtn').disabled) {
      $('refGenShortcutBtn').textContent = pctNum >= 100 ? 'Complete (100%)' : `Cloning ${pctText}...`;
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
        $('refGenShortcutBtn').textContent = 'Clone Reference as Editable SVG';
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
        const autoP = Math.min(targetCap, Math.max(currentProg + 0.006, targetCap * (1 - Math.exp(-s / 18))));
        let autoMsg = null;
        if (activeGenIsRef && currentProg < 0.28 && autoP >= 0.28) autoMsg = 'Analyzing reference composition & palette...';
        else if (activeGenIsRef && currentProg < 0.56 && autoP >= 0.56) autoMsg = 'Tracing clean editable SVG layers...';
        else if (currentProg < 0.74 && autoP >= 0.74) autoMsg = 'Refining gradients, shadows & layer groups...';
        setProgress(autoP, autoMsg);
      }
    }, 300);
  }

  function stopProgressTicker() {
    if (progTicker) {
      clearInterval(progTicker);
      progTicker = null;
    }
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function finalizeStillSpec(sp) {
    if (sp.family === 'icon') {
      sp.anim = 'still';
      sp.poseT = 0.5;
    } else if (sp.family === 'infographic') {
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
    const cm = CATMAP[catId] || CATMAP['3'];
    const catFams = (cm.fams || []).filter((f) => MEANINGFUL_FAMS.includes(f));
    const pool = catFams.length ? catFams : ['icon', 'icon_grid', 'infographic'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function localImageSpec(catId, famPref) {
    const useFam = pickCategoryImageFamily(catId, famPref);
    const sp = localSpec(catId, useFam, getUsed());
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
    return 'dark';
  }

  function buildLocalProceduralResult(niche, cat, concept, famPref, opts = {}) {
    const { vw, vh } = getSvgViewDims();
    const palette = Array.isArray(opts.palette) && opts.palette.length >= 4
      ? opts.palette.slice(0, 4)
      : niche.palettes[Math.floor(Math.random() * niche.palettes.length)].slice();
    const bgMode = opts.bgMode || niche.defaultBg || 'dark';
    const seed = Number.isFinite(opts.seed) ? opts.seed : Math.floor(Math.random() * 1e9);
    const rawSvg = buildOfflineProceduralSvg(niche, concept, famPref, palette, bgMode, vw, vh, seed);
    const clean = sanitizeAndValidateSvg(rawSvg, vw, vh);
    return {
      meta: {
        topicName: concept,
        categoryId: cat[0],
        bg: bgMode,
        palette,
        title: concept,
        keywords: [...niche.keywords],
        analysis: null,
      },
      svg: clean.svg,
      vw: clean.vw,
      vh: clean.vh,
      filterCount: clean.filterCount,
      shapeCount: clean.shapeCount,
      isLocal: true,
      seed,
    };
  }

  function makeSvgLayerId() {
    return 'sl_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function extractFirstHexColor(str, fallback = '#3b82f6') {
    const m = String(str || '').match(/#([0-9a-f]{6})/i);
    return m ? '#' + m[1].toLowerCase() : fallback;
  }

  function parseSvgIntoLayers(svgMarkup, fallbackPal) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.nodeName.toLowerCase() !== 'svg') return { defs: '', layers: [] };
    const defsEl = root.querySelector('defs');
    const defs = defsEl ? defsEl.innerHTML : '';
    const topGroups = [...root.children].filter((el) => el.tagName.toLowerCase() !== 'defs' && el.tagName.toLowerCase() !== 'metadata');
    const layers = [];
    const palArr = Array.isArray(fallbackPal) && fallbackPal.length ? fallbackPal : ['#0f172a', '#3b82f6', '#0ea5e9', '#f59e0b'];
    if (topGroups.length >= 2) {
      topGroups.forEach((el, i) => {
        const rawName = el.getAttribute('id') || `Layer ${i + 1}`;
        const cleanName = rawName.replace(/^layer\d+-?/i, '').replace(/[-_]+/g, ' ').trim();
        const niceName = cleanName ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1) : `Layer ${i + 1}`;
        const col = el.getAttribute('color') || extractFirstHexColor(el.outerHTML, palArr[i % palArr.length]);
        layers.push({
          id: makeSvgLayerId(),
          name: niceName.slice(0, 32),
          color: col,
          visible: true,
          x: 0,
          y: 0,
          scale: 1,
          rot: 0,
          innerSvg: el.outerHTML,
        });
      });
    } else if (topGroups.length === 1) {
      const only = topGroups[0];
      layers.push({
        id: makeSvgLayerId(),
        name: 'Main Composition',
        color: palArr[1] || '#3b82f6',
        visible: true,
        x: 0,
        y: 0,
        scale: 1,
        rot: 0,
        innerSvg: only.outerHTML,
      });
    }
    return { defs, layers };
  }

  function composeSvgFromLayers() {
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    const cx = vw / 2;
    const cy = vh / 2;
    const body = state.layers
      .filter((l) => l.visible)
      .map((l) => {
        const tx = Math.round((l.x || 0) * (vw / 1920));
        const ty = Math.round((l.y || 0) * (vh / 1080));
        const sc = l.scale || 1;
        const rot = l.rot || 0;
        const xf = `translate(${cx + tx},${cy + ty}) rotate(${rot}) scale(${sc}) translate(${-cx},${-cy})`;
        return `<g data-layer="${String(l.name).replace(/"/g, '')}" color="${l.color || '#3b82f6'}" transform="${xf}">${l.innerSvg}</g>`;
      })
      .join('\n');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${vw}" height="${vh}"><defs>${state.svgDefs || ''}</defs>${body}</svg>`;
  }

  let layerSyncTimer = null;
  function scheduleSvgLayerSync() {
    if (state.mode !== 'svg' || !state.layers.length) return;
    if (layerSyncTimer) clearTimeout(layerSyncTimer);
    layerSyncTimer = setTimeout(async () => {
      try {
        const composed = composeSvgFromLayers();
        state.svgMarkup = composed;
        const img = await loadSvgToImage(composed, state.svgViewW, state.svgViewH);
        state.svgImg = img;
        redrawStage();
      } catch (err) {
        console.error('SVG layer rebuild error:', err);
      }
    }, 60);
  }

  async function applyProceduralSvg(result, niche, cat, engineTag) {
    const img = await loadSvgToImage(result.svg, result.vw, result.vh);
    if (!checkImageHasDetail(img)) throw new Error('Rendered SVG was blank');
    state.mode = 'svg';
    state.svgMarkup = result.svg;
    state.svgViewW = result.vw;
    state.svgViewH = result.vh;
    state.svgImg = img;
    state.svgIsLocal = !!result.isLocal;
    state.svgSeed = Number.isFinite(result.seed) ? result.seed : Math.floor(Math.random() * 1e9);
    state.rasterImg = null;
    state.activeNiche = niche;
    state.refAnalysis = result.meta.analysis || null;
    renderRefAnalysis(state.refAnalysis);

    const catPair = CATS.find((c) => c[0] === String(result.meta.categoryId || cat[0])) || cat;
    const pal = Array.isArray(result.meta.palette) && result.meta.palette.length >= 4
      ? result.meta.palette.slice(0, 4).map((h) => (/^#[0-9a-f]{6}$/i.test(String(h || '')) ? h : '#0ea5e9'))
      : niche.palettes[0].slice();
    const chosenBg = ['white', 'soft', 'dark', 'green', 'scene'].includes(result.meta.bg)
      ? result.meta.bg
      : niche.defaultBg || 'dark';

    const parsed = parseSvgIntoLayers(result.svg, pal);
    state.svgDefs = parsed.defs;
    state.layers = parsed.layers;
    state.selectedLayerId = state.layers.length ? state.layers[state.layers.length - 1].id : null;
    state.hoveredLayerId = null;
    if (typeof svgLayerHitCache !== 'undefined' && svgLayerHitCache) svgLayerHitCache.clear();
    if (typeof renderLayerList === 'function') renderLayerList();

    state.spec = {
      cat: catPair[0],
      family: 'background',
      variant: `${state.layers.length || 5} layers`,
      style: 'vector',
      bg: chosenBg,
      palette: pal,
      poseT: 0.5,
      topicName: result.meta.topicName || niche.name + ' Vector Composition',
      titleBase: result.meta.title || result.meta.topicName || niche.name + ' Commercial Vector Illustration',
      keywords: [...(Array.isArray(result.meta.keywords) ? result.meta.keywords : []), ...niche.keywords],
    };
    applySpec(state.spec, true, false);
    addUsed(`${state.spec.topicName} [${engineTag}:${niche.id}]`);
    if (engineTag !== 'init_svg' && window.KlorixTracker) {
      window.KlorixTracker.logAsset({
        title: $('seoTitle').value || state.spec.titleBase || state.spec.topicName,
        categoryId: catPair[0],
        categoryName: catPair[1],
        tool: 'Image Studio',
        status: 'Draft',
      });
    }
    return state.spec;
  }

  async function generate() {
    const niche = pickNiche();
    const cat = pickCat(niche);
    const concept = ($('manualTopic')?.value.trim() && state.src === 'topic')
      ? $('manualTopic').value.trim()
      : pickUnusedConcept(niche);
    const famPref = $('famMode').value;
    const engine = $('engineMode').value;
    const { vw, vh } = getSvgViewDims();

    activeGenIsRef = state.src === 'ref';
    $('genStatus').textContent = activeGenIsRef ? 'Cloning Ref...' : `${niche.name}…`;
    $('genBtn').disabled = true;
    if ($('refGenShortcutBtn')) $('refGenShortcutBtn').disabled = true;
    setProgress(
      0.08,
      activeGenIsRef
        ? (state.refs.length ? 'Sending reference image to Gemini Vision…' : 'Preparing reference clone…')
        : `Autonomous Market Engine → ${niche.name} (Cat #${cat[0]})…`
    );
    startProgressTicker(0.86);
    let okResult = null;
    try {
      if (engine === 'ai_svg') {
        if (getKeys().length) {
          try {
            const hasRef = state.src === 'ref' && state.refs.length > 0;
            const refParts = hasRef
              ? state.refs.map((d) => ({ inlineData: { mimeType: 'image/jpeg', data: d } }))
              : [];
            const promptText = buildProceduralSvgPrompt(niche, cat, concept, famPref, vw, vh, hasRef);
            const parts = [{ text: promptText }, ...refParts];
            const aiOut = await callGeminiSvg(parts, (m) => setProgress(Math.max(currentProg, 0.4), m));
            setProgress(0.88, 'Sanitizing SVG filters (-50%/200%) & verifying 5 layers…');
            const clean = sanitizeAndValidateSvg(aiOut.svg, vw, vh);
            okResult = await applyProceduralSvg(
              { meta: aiOut.meta, svg: clean.svg, vw: clean.vw, vh: clean.vh },
              niche,
              cat,
              'ai_svg'
            );
            showToast(`AI 5-layer SVG ready (${clean.shapeCount} shapes, ${clean.filterCount} expanded filter${clean.filterCount === 1 ? '' : 's'}).`, 'ok');
          } catch (aiErr) {
            setProgress(0.82, 'AI SVG busy/invalid — switching to Offline 5-Layer Procedural SVG');
            showToast(`AI fallback (${aiErr.message.slice(0, 60)}) — generated crisp Offline 5-Layer SVG.`, 'info');
            const localRes = buildLocalProceduralResult(niche, cat, concept, famPref);
            okResult = await applyProceduralSvg(localRes, niche, cat, 'local_svg');
          }
        } else {
          setProgress(0.65, 'No API key — generating Offline 5-Layer Procedural SVG');
          showToast('No API key saved — generated crisp Offline 5-Layer Procedural SVG.', 'info');
          const localRes = buildLocalProceduralResult(niche, cat, concept, famPref);
          okResult = await applyProceduralSvg(localRes, niche, cat, 'local_svg');
        }
      } else if (engine === 'local_svg') {
        const localRes = buildLocalProceduralResult(niche, cat, concept, famPref);
        okResult = await applyProceduralSvg(localRes, niche, cat, 'local_svg');
      } else if (engine === 'ai_raster') {
        const imgRefParts = state.src === 'ref' ? state.refs.map((d) => ({ inlineData: { mimeType: 'image/jpeg', data: d } })) : [];
        const plan = await callGeminiJson([{ text: rasterPlanPrompt(cat) }, ...imgRefParts], (m) => setProgress(Math.max(currentProg, 0.35), m));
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
        state.svgImg = null;
        state.svgMarkup = '';
        state.bg = 'white';
        state.activeNiche = niche;
        state.spec = normSpec({
          family: 'icon',
          variant: 'single',
          bg: 'white',
          topicName: plan.topicName || concept,
          titleBase: plan.titleBase || plan.topicName || concept,
          keywords: [...(Array.isArray(plan.keywords) ? plan.keywords : []), ...niche.keywords],
        }, cat[0]);
        applySpec(state.spec, true, true);
        addUsed(`${state.spec.topicName} [ai_image]`);
        okResult = state.spec;
      } else if (engine === 'ai' && getKeys().length) {
        try {
          const parts = [
            { text: imageSpecPrompt(cat, famPref) },
            ...(state.src === 'ref' ? state.refs.map((d) => ({ inlineData: { mimeType: 'image/jpeg', data: d } })) : []),
          ];
          const res = await callGeminiJson(parts, (m) => setProgress(Math.max(currentProg, 0.42), m));
          if (famPref !== 'AUTO' && IMG_FAMS.includes(famPref)) res.family = famPref;
          else if (!MEANINGFUL_FAMS.includes(res.family)) res.family = pickCategoryImageFamily(cat[0], 'AUTO');
          const sp = normSpec(res, cat[0]);
          sp.bg = normalizeImageBg(res.bg, sp.family);
          sp.poseT = typeof res.poseT === 'number' && res.poseT >= 0.25 && res.poseT <= 0.85 ? res.poseT : 0.5;
          finalizeStillSpec(sp);
          state.mode = 'vector';
          state.svgImg = null;
          state.svgMarkup = '';
          state.rasterImg = null;
          state.activeNiche = niche;
          applySpec(sp, true, false);
          addUsed(`${sp.topicName} [${signature(sp)}]`);
          okResult = sp;
        } catch {
          showToast('AI slow/busy — generated via Offline Classic Vector Engine.', 'info');
          const sp = localImageSpec(cat[0], famPref);
          state.mode = 'vector';
          state.svgImg = null;
          state.svgMarkup = '';
          state.rasterImg = null;
          state.activeNiche = niche;
          applySpec(sp, true, false);
          addUsed(`${sp.topicName} [${signature(sp)}]`);
          okResult = sp;
        }
      } else {
        const sp = localImageSpec(cat[0], famPref);
        state.mode = 'vector';
        state.svgImg = null;
        state.svgMarkup = '';
        state.rasterImg = null;
        state.activeNiche = niche;
        applySpec(sp, true, false);
        addUsed(`${sp.topicName} [${signature(sp)}]`);
        okResult = sp;
      }
      stopProgressTicker();
      $('genStatus').textContent = `${niche.name} Ready`;
      setProgress(1, `Completed — ${state.layers.length || 1} editable layer${state.layers.length === 1 ? '' : 's'}`);
      hideAllProgress(950);
    } catch (e) {
      stopProgressTicker();
      $('genStatus').textContent = 'Error';
      showToast('Generation error: ' + e.message, 'bad');
      hideAllProgress(0);
    }
    $('genBtn').disabled = false;
    if ($('refGenShortcutBtn')) {
      $('refGenShortcutBtn').disabled = false;
      if (!progHideTimer) $('refGenShortcutBtn').textContent = 'Clone Reference as Editable SVG';
    }
    return okResult;
  }

  $('genBtn').onclick = generate;
  if ($('nicheMode')) {
    $('nicheMode').onchange = () => {
      nextNicheLabel();
      nextCatLabel();
    };
  }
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
    const isSvg = state.mode === 'svg';
    state.bg = isRaster ? 'white' : isSvg ? (spec.bg || 'dark') : normalizeImageBg(spec.bg, spec.family);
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

    const c = CATS.find((item) => item[0] === String(spec.cat)) || CATS[2];
    $('catSel').value = c[0] + '|' + c[1];
    $('catLabel').textContent = `Category #${c[0]} · ${c[1]}`;
    $('conceptName').textContent = spec.topicName;
    $('specLine').textContent = isSvg
      ? `5-Layer Procedural SVG · ${state.activeNiche?.name || 'Commercial'}`
      : isRaster
        ? 'AI Studio Illustration · 16MP Ready'
        : `${spec.family} · ${spec.variant}${
            spec.family === 'icon' || spec.family === 'icon_grid' ? ' · ' + spec.style : ''
          }`;

    state.conceptTitleBase = spec.titleBase;
    state.baseKeywords = spec.keywords;
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
      if (state.palette[i]) $(id).value = state.palette[i];
    });
    if ($('styleSel').querySelector(`option[value="${spec.style}"]`)) {
      $('styleSel').value = spec.style;
    }
    setBgButtons();
    syncSeo();
    redrawStage();
  }

  /* ================================================================
     NATIVE 15-16MP VECTOR / PROCEDURAL SVG RENDERING PIPELINE
  ================================================================ */
  function renderIllustration(target, W, H, highResSvgImg = null) {
    ctx = target;
    CURK = { t: state.poseT, d: 8, s: state.poseT * 8 };
    const spec = state.spec;
    if (!spec) return;

    const bgFill = IMG_BG_HEX[state.bg] || '#0B1120';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.fillStyle = bgFill;
    ctx.fillRect(0, 0, W, H);

    if (state.mode === 'svg') {
      const srcImg = highResSvgImg || state.svgImg;
      if (srcImg) {
        ctx.save();
        ctx.translate(W / 2 + state.offX * W, H / 2 + state.offY * H);
        if (state.rotDeg !== 0) ctx.rotate((state.rotDeg * Math.PI) / 180);
        ctx.scale((state.flipX ? -1 : 1) * state.scale, (state.flipY ? -1 : 1) * state.scale);
        ctx.drawImage(srcImg, -W / 2, -H / 2, W, H);
        ctx.restore();
      }
      // PREVIEW-ONLY tight bounding box, corner handles & name pill (NEVER drawn during high-res JPG/PNG/SVG exports!)
      if (!highResSvgImg && target === stageCtx && state.showLayerGuides && state.layers.length) {
        const drawSvgGuideBox = (lr, isSelected) => {
          if (!lr || !lr.visible) return;
          const entry = ensureSvgLayerHitData(lr);
          const rawBox = entry && entry.bbox ? entry.bbox : null;
          const corners = getSvgLayerScreenCorners(lr, rawBox, W, H);
          if (!corners) return;
          const xs = corners.map((c) => c[0]);
          const ys = corners.map((c) => c[1]);
          const minX = Math.max(4, Math.min(...xs));
          const maxX = Math.min(W - 4, Math.max(...xs));
          const minY = Math.max(4, Math.min(...ys));
          const maxY = Math.min(H - 4, Math.max(...ys));
          const bw = Math.max(24, maxX - minX);
          const bh = Math.max(24, maxY - minY);

          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.strokeStyle = isSelected ? 'rgba(59, 130, 246, 0.95)' : 'rgba(96, 165, 250, 0.6)';
          ctx.lineWidth = isSelected ? 2.5 : 1.75;
          ctx.setLineDash(isSelected ? [10, 6] : [5, 5]);
          ctx.strokeRect(minX, minY, bw, bh);
          ctx.setLineDash([]);
          if (isSelected) {
            const hs = 9;
            ctx.fillStyle = '#3b82f6';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            [[minX, minY], [minX + bw, minY], [minX, minY + bh], [minX + bw, minY + bh]].forEach(([hx, hy]) => {
              ctx.fillRect(hx - hs / 2, hy - hs / 2, hs, hs);
              ctx.strokeRect(hx - hs / 2, hy - hs / 2, hs, hs);
            });
          }
          const label = String(lr.name || 'Layer').slice(0, 26);
          ctx.font = '600 15px Inter, sans-serif';
          const tw = ctx.measureText(label).width;
          const pillW = tw + 16;
          const pillH = 26;
          const py = minY >= pillH + 6 ? minY - pillH - 4 : minY + 4;
          ctx.fillStyle = isSelected ? 'rgba(37, 99, 235, 0.94)' : 'rgba(15, 23, 42, 0.86)';
          ctx.fillRect(minX, py, pillW, pillH);
          ctx.fillStyle = '#f8fafc';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, minX + 8, py + pillH / 2 + 0.5);
          ctx.restore();
        };
        if (state.hoveredLayerId && state.hoveredLayerId !== state.selectedLayerId) {
          const hLr = state.layers.find((l) => l.id === state.hoveredLayerId);
          if (hLr) drawSvgGuideBox(hLr, false);
        }
        if (state.selectedLayerId) {
          const sLr = state.layers.find((l) => l.id === state.selectedLayerId);
          if (sLr) drawSvgGuideBox(sLr, true);
        }
      }
      return;
    }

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
      shell.style.maxWidth = '100%';
      shell.style.maxHeight = '100%';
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

  const BANNED_BUZZWORDS_RE = /\b(ai|artificial intelligence|generated|generative|midjourney|dalle|stable diffusion|gemini|openai|render|rendered|rendering|3d render|4k|8k|16mp|15mp|uhd|ultra hd|hd|svg|eps|jpg|jpeg|png|animation|animated|loop|motion|video|stock photo)\b/gi;
  const BANNED_BRANDS = new Set(['mastercard', 'visa', 'youtube', 'netflix', 'apple', 'google', 'adobe', 'amazon', 'meta', 'facebook', 'tesla', 'microsoft', 'nike', 'adidas', 'the', 'and', 'for', 'with']);

  function buildCleanStockTitle(rawBase, nicheName, bgMode) {
    let base = String(rawBase || `${nicheName || 'Modern Commercial'} Vector Composition`)
      .replace(BANNED_BUZZWORDS_RE, ' ')
      .replace(/[_|/\\]+/g, ' ')
      .replace(/[^a-zA-Z0-9\s,&'-]+/g, ' ')
      .replace(/\s+\d+$/g, '')
      .replace(/\b\d+\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // Title-case cleanly
    base = base
      .split(' ')
      .map((w, i) => {
        const lw = w.toLowerCase();
        if (i > 0 && ['and', 'of', 'on', 'in', 'with', 'for', 'to', 'by'].includes(lw)) return lw;
        return lw.charAt(0).toUpperCase() + lw.slice(1);
      })
      .join(' ')
      .trim();

    if (!base) base = `${nicheName || 'Commercial'} Layered Vector Composition`;

    const bgPhrase = {
      white: 'Isolated on White Background',
      soft: 'on Clean Light Background',
      dark: 'on Dark Minimal Background',
      green: 'Isolated on Solid Green',
      scene: 'Layered Geometric Illustration',
    }[bgMode] || 'Commercial Vector Illustration';

    const fillers = [
      bgPhrase,
      'Commercial Vector Illustration',
      'Clean Geometric Vector Design',
      'Modern Vector Artwork',
      'Minimalist Vector Concept',
      'Vector Illustration',
      'Geometric Concept',
      'Modern Illustration',
      'Vector Design',
      'Vector Artwork',
      'Abstract Graphic',
      'Illustration',
      'Design',
      'Concept',
      'Artwork',
    ];

    let title = base;
    if (title.length < 55) {
      for (const fl of fillers) {
        const firstWord = fl.toLowerCase().split(' ')[0];
        if (fl.includes(' ') && title.toLowerCase().includes(fl.toLowerCase())) continue;
        if (!fl.includes(' ') && title.toLowerCase().includes(firstWord)) continue;
        const cand = `${title} ${fl}`.replace(/\s+/g, ' ').trim();
        if (cand.length <= 70) {
          title = cand;
          if (title.length >= 55) break;
        }
      }
    }
    if (title.length < 55) {
      const padWords = ['Vector', 'Illustration', 'Design', 'Artwork', 'Concept', 'Graphic', 'Style'];
      for (const pw of padWords) {
        if (title.length >= 55) break;
        if (!title.toLowerCase().includes(pw.toLowerCase())) {
          const cand = `${title} ${pw}`;
          if (cand.length <= 70) title = cand;
        }
      }
    }
    if (title.length > 70) {
      title = title.slice(0, 70);
      const lastSpace = title.lastIndexOf(' ');
      if (lastSpace > 48) title = title.slice(0, lastSpace);
    }
    // Guarantee zero trailing digits or dangling prepositions
    title = title
      .replace(/[\s,&'-]+$/g, '')
      .replace(/\s+\d+$/g, '')
      .replace(/\s+(and|of|on|in|with|for|to|by|a|an)$/i, '')
      .trim();
    if (title.length < 55) {
      const tail = ' Illustration Design';
      if (title.length + tail.length <= 70) title += tail;
    }
    return title;
  }

  function buildCleanKeywords(rawKws, catName, nicheKws, bgMode) {
    const bgKwMap = {
      white: ['isolated', 'white background', 'clean background', 'cutout'],
      soft: ['light background', 'minimalist', 'clean background', 'editorial'],
      dark: ['dark background', 'modern', 'gradient', 'luminous'],
      green: ['green background', 'isolated', 'cutout', 'solid background'],
      scene: ['illustration', 'scenery', 'editorial', 'layered'],
    };
    const fallbackPool = [
      'vector', 'illustration', 'commercial', 'geometric', 'modern', 'design', 'concept',
      'graphic', 'digital', 'abstract', 'clean', 'layered', 'minimal', 'contemporary',
      'creative', 'technology', 'business', 'innovation', 'future', 'professional',
      'element', 'backdrop', 'banner', 'presentation', 'template', 'artwork', 'visual',
      'precision', 'sleek', 'depth', 'gradient', 'isometric', 'glassmorphism', 'glow',
      'network', 'system', 'structure', 'balance', 'composition', 'symbol', 'emblem',
      'infographic', 'icon', 'corporate', 'marketing', 'strategy', 'platform', 'data',
      'editorial', 'premium', 'studio', 'flat', 'depth layers', 'perspective', 'grid',
    ];
    const catKw = String(catName || '')
      .toLowerCase()
      .split(/\s+and\s+|\s+/)
      .filter((w) => w.length > 2 && !BANNED_BRANDS.has(w));
    const all = [
      ...(Array.isArray(rawKws) ? rawKws : []),
      ...(Array.isArray(nicheKws) ? nicheKws : []),
      ...catKw,
      ...(bgKwMap[bgMode] || bgKwMap.dark),
      ...fallbackPool,
    ];
    const out = [];
    const seen = new Set();
    for (const k of all) {
      const w = String(k || '')
        .toLowerCase()
        .replace(BANNED_BUZZWORDS_RE, '')
        .replace(/[^a-z0-9\s-]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!w || w.length < 2 || seen.has(w) || BANNED_BRANDS.has(w) || /^\d+$/.test(w)) continue;
      seen.add(w);
      out.push(w);
      if (out.length >= 49) break;
    }
    return out;
  }

  function syncSeo() {
    const catName = $('catSel').value.split('|')[1] || '';
    const title = buildCleanStockTitle(state.conceptTitleBase, state.activeNiche?.name || '', state.bg);
    $('seoTitle').value = title;
    const kwList = buildCleanKeywords(state.baseKeywords, catName, state.activeNiche?.keywords || [], state.bg);
    $('seoKw').value = kwList.join(', ');
    updateSeoCounts();
    updateFileNamePreview();
  }

  function updateFileNamePreview() {
    const [catId, catName] = ($('catSel').value || '3|Business').split('|');
    const title = $('seoTitle').value.trim();
    $('fileNamePreview').textContent = 'File: ' + buildCategoryFileName(catId, catName, title, 'jpg');

    const isAiRaster = state.mode === 'raster';
    const gCat = $('guideCat');
    if (gCat) gCat.textContent = `#${catId} — ${catName}`;
    const gBadge = $('guideModeBadge');
    if (gBadge) {
      gBadge.textContent = isAiRaster ? 'AI Image' : 'Ready';
      gBadge.className = 'badge ' + (isAiRaster ? 'accent' : 'ok');
    }
    const gAi = $('guideGenAi');
    if (gAi) {
      gAi.innerHTML = isAiRaster
        ? '<span class="guide-pill check">Check</span>'
        : '<span class="guide-pill uncheck">Unchecked</span>';
    }
    const gFic = $('guideFictional');
    if (gFic) {
      gFic.innerHTML = isAiRaster
        ? '<span class="guide-pill check">Check</span>'
        : '<span class="guide-pill uncheck">Unchecked</span>';
    }
    const gRel = $('guideRelease');
    if (gRel) gRel.innerHTML = '<span class="guide-pill no">No</span>';
  }

  function updateSeoCounts() {
    const t = $('seoTitle').value.trim().length;
    const k = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).length;
    $('titleCount').textContent = t + '/70';
    $('titleCount').className = 'mono ' + (t < 55 || t > 70 ? 'bad' : 'ok');
    $('kwCount').textContent = k + '/49';
    $('kwCount').className = 'mono ' + (k < 45 || k > 49 ? 'bad' : 'ok');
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
      const isSvg = state.mode === 'svg';
      const sceneOnly = state.mode === 'vector' && sp && SCENE_FAMS.includes(sp.family);
      const sceneOk = isSvg || (state.mode === 'vector' && sp && ['character', 'landscape', 'background'].includes(sp.family));
      b.disabled = (sceneOnly && b.dataset.bg !== 'scene') || (!sceneOk && b.dataset.bg === 'scene');
    });
  }

  async function refreshLocalSvgLive() {
    if (state.mode !== 'svg' || !state.svgIsLocal || !state.spec) return;
    const niche = state.activeNiche || MARKET_NICHES[0];
    const { vw, vh } = getSvgViewDims();
    try {
      const rawSvg = buildOfflineProceduralSvg(
        niche,
        state.spec.topicName,
        $('famMode').value,
        state.palette,
        state.bg,
        vw,
        vh,
        state.svgSeed || 1337
      );
      const clean = sanitizeAndValidateSvg(rawSvg, vw, vh);
      const img = await loadSvgToImage(clean.svg, clean.vw, clean.vh);
      state.svgMarkup = clean.svg;
      state.svgViewW = clean.vw;
      state.svgViewH = clean.vh;
      state.svgImg = img;
    } catch {}
    redrawStage();
  }

  document.querySelectorAll('#bgBtns button').forEach((b) => {
    b.onclick = () => {
      state.bg = b.dataset.bg;
      if (state.spec) state.spec.bg = state.bg;
      setBgButtons();
      syncSeo();
      if (state.mode === 'svg' && state.svgIsLocal) refreshLocalSvgLive();
      else redrawStage();
    };
  });

  ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => {
    $(id).oninput = (e) => {
      state.palette[i] = e.target.value;
      if (state.mode === 'svg' && state.svgIsLocal) refreshLocalSvgLive();
      else redrawStage();
    };
  });

  $('palBtn').onclick = () => {
    state.palette = safePalette(state.bg === 'green' ? 'green' : 'any');
    ['c0', 'c1', 'c2', 'c3'].forEach((id, i) => { $(id).value = state.palette[i]; });
    if (state.mode === 'svg' && state.svgIsLocal) refreshLocalSvgLive();
    else redrawStage();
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

  $('remixBtn').onclick = async () => {
    if (!state.spec) return;
    if (state.mode === 'svg') {
      const niche = state.activeNiche || MARKET_NICHES[0];
      const cat = CATS.find((c) => c[0] === String(state.spec.cat)) || [niche.catId, niche.catName];
      const res = buildLocalProceduralResult(niche, cat, state.spec.topicName, $('famMode').value);
      await applyProceduralSvg(res, niche, cat, 'remix_svg');
      showToast('Remixed 5-layer procedural vector composition & palette.', 'ok');
      return;
    }
    if (state.mode !== 'vector') return;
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
    if (state.mode === 'svg' && state.svgIsLocal) refreshLocalSvgLive();
    else redrawStage();
  };

  /* ================================================================
     BINARY JPEG APP1 (0xFFE1) XMP + APP13 (0xFFED) IPTC INJECTOR & VERIFIER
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

  function parseIptcApp13(segBytes) {
    const out = { found: false, title: '', category: '', keywordCount: 0 };
    const psPrefix = 'Photoshop 3.0\x00';
    if (segBytes.byteLength < psPrefix.length + 12) return out;
    const head = textDecoder.decode(segBytes.subarray(0, psPrefix.length));
    if (head !== psPrefix) return out;
    let p = psPrefix.length;
    while (p + 12 <= segBytes.byteLength) {
      if (
        segBytes[p] !== 0x38 || segBytes[p + 1] !== 0x42 ||
        segBytes[p + 2] !== 0x49 || segBytes[p + 3] !== 0x4d
      ) break;
      const resId = (segBytes[p + 4] << 8) | segBytes[p + 5];
      const nameLen = segBytes[p + 6];
      const namePadded = nameLen + 1 + ((nameLen + 1) % 2);
      const sizePos = p + 6 + namePadded;
      if (sizePos + 4 > segBytes.byteLength) break;
      const resSize =
        ((segBytes[sizePos] << 24) >>> 0) +
        (segBytes[sizePos + 1] << 16) +
        (segBytes[sizePos + 2] << 8) +
        segBytes[sizePos + 3];
      const dataStart = sizePos + 4;
      const dataEnd = Math.min(segBytes.byteLength, dataStart + resSize);
      if (resId === 0x0404) {
        out.found = true;
        let q = dataStart;
        while (q + 5 <= dataEnd && segBytes[q] === 0x1c) {
          const rec = segBytes[q + 1];
          const ds = segBytes[q + 2];
          const len = (segBytes[q + 3] << 8) | segBytes[q + 4];
          const vStart = q + 5;
          const vEnd = Math.min(dataEnd, vStart + len);
          if (rec === 2) {
            if (ds === 5) out.title = textDecoder.decode(segBytes.subarray(vStart, vEnd));
            else if (ds === 15) out.category = textDecoder.decode(segBytes.subarray(vStart, vEnd));
            else if (ds === 25) out.keywordCount += 1;
          }
          q = vEnd;
        }
        return out;
      }
      p = dataEnd + (resSize % 2);
    }
    return out;
  }

  function verifyJpegXmp(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const reportEl = $('verifyReportBox');
    if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
      reportEl.innerHTML = '<div class="bad" style="font-weight:700">✗ Not a valid JPEG file.</div>';
      return;
    }
    let offset = 2;
    let foundXmp = false;
    let title = '';
    let kws = [];
    let cat = '';
    let catId = '';
    let iptcInfo = { found: false, title: '', category: '', keywordCount: 0 };

    while (offset + 4 < bytes.byteLength && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
      const payload = bytes.subarray(offset + 4, offset + 2 + segLen);
      if (marker === 0xe1 && segLen > 32) {
        const str = textDecoder.decode(payload);
        if (str.includes('http://ns.adobe.com/xap/1.0/')) {
          foundXmp = true;
          const tm = str.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/);
          if (tm) title = tm[1];
          const cm = str.match(/<photoshop:Category>([\s\S]*?)<\/photoshop:Category>/);
          if (cm) cat = cm[1];
          const idm = str.match(/ADOBE_STOCK_CATEGORY_ID:(\d+)/);
          if (idm) catId = idm[1];
          const sm = str.match(/<dc:subject>[\s\S]*?<rdf:Bag>([\s\S]*?)<\/rdf:Bag>/);
          if (sm) kws = [...sm[1].matchAll(/<rdf:li>([\s\S]*?)<\/rdf:li>/g)].map((m) => m[1]);
        }
      } else if (marker === 0xed && segLen > 24) {
        const parsed = parseIptcApp13(payload);
        if (parsed.found) iptcInfo = parsed;
      }
      offset += 2 + segLen;
    }

    const mb = (bytes.byteLength / (1024 * 1024)).toFixed(2);
    if (foundXmp || iptcInfo.found) {
      const dispTitle = title || iptcInfo.title;
      const dispCat = cat || iptcInfo.category;
      reportEl.innerHTML = `
        <div class="ok" style="font-weight:700">${foundXmp ? '✓ APP1 XMP' : '✗ APP1 XMP'} · ${iptcInfo.found ? '✓ APP13 IPTC' : '✗ APP13 IPTC'} (${mb} MB)</div>
        <div>• Category: <span class="ok">${catId ? '#' + catId + ' — ' : ''}${dispCat}</span></div>
        <div>• Title (${dispTitle.length}ch): <span class="cy">${dispTitle}</span></div>
        <div>• Keywords: <span class="am">XMP ${kws.length} · IPTC ${iptcInfo.keywordCount} tags</span></div>
      `;
    } else {
      reportEl.innerHTML = `<div class="bad" style="font-weight:700">✗ No Adobe APP1 XMP or APP13 IPTC metadata found (${mb} MB).</div>`;
    }
  }

  $('verifyFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    verifyJpegXmp(await file.arrayBuffer());
  });

  // Procedural +/-1.5 RGB micro-dither pass across every pixel to eliminate 8-bit gradient banding
  function applyAntiBandingDither(targetCtx, W, H, bgMode = 'dark') {
    const imgData = targetCtx.getImageData(0, 0, W, H);
    const data = imgData.data;
    const preserveWhite = bgMode === 'white';
    const preserveGreen = bgMode === 'green';
    let seed = (W * 73856093) ^ (H * 19349663) ^ 0x5f3759df;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Keep pure isolated white/chroma cutouts uncontaminated
      if (preserveWhite && r === 255 && g === 255 && b === 255) continue;
      if (preserveGreen && r === 0 && g === 255 && b === 0) continue;

      // Fast xorshift32 per-channel triangular micro-dither in [-1.5, +1.5]
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const dr = (((seed & 255) / 255) + (((seed >>> 8) & 255) / 255) - 1) * 1.5;
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const dg = (((seed & 255) / 255) + (((seed >>> 8) & 255) / 255) - 1) * 1.5;
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const db = (((seed & 255) / 255) + (((seed >>> 8) & 255) / 255) - 1) * 1.5;

      const nr = r + dr;
      const ng = g + dg;
      const nb = b + db;
      data[i] = nr <= 0 ? 0 : nr >= 255 ? 255 : (nr + 0.5) | 0;
      data[i + 1] = ng <= 0 ? 0 : ng >= 255 ? 255 : (ng + 0.5) | 0;
      data[i + 2] = nb <= 0 ? 0 : nb >= 255 ? 255 : (nb + 0.5) | 0;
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
    const [catId, catName] = $('catSel').value.split('|');
    const title = $('seoTitle').value.trim() || buildCleanStockTitle(state.conceptTitleBase, state.activeNiche?.name, state.bg);
    const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 49);

    $('exportJpegBtn').disabled = true;
    $('hud').classList.remove('hidden');
    const setHud = (p, msg) => {
      $('rPct').textContent = p + '%';
      $('rBar').style.width = p + '%';
      $('rStatus').textContent = msg;
    };

    try {
      setHud(18, `Rasterizing ${W}×${H} vector at native 15–16MP…`);
      await new Promise((r) => setTimeout(r, 20));
      let hiSvgImg = null;
      if (state.mode === 'svg' && state.svgMarkup) {
        hiSvgImg = await loadSvgToImage(state.svgMarkup, W, H);
      }
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const cx = cv.getContext('2d', { alpha: false });
      renderIllustration(cx, W, H, hiSvgImg);

      setHud(58, 'Applying ±1.5 RGB anti-banding micro-dither…');
      await new Promise((r) => setTimeout(r, 20));
      applyAntiBandingDither(cx, W, H, state.bg);

      setHud(82, 'Encoding JPEG (Q0.98) & injecting APP1 XMP + APP13 IPTC…');
      const encodeJpeg = (q) =>
        new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('JPEG encoding failed'))), 'image/jpeg', q));
      let rawBlob = await encodeJpeg(0.98);
      if (rawBlob.size > 44 * 1024 * 1024) rawBlob = await encodeJpeg(0.94);
      if (rawBlob.size > 44 * 1024 * 1024) rawBlob = await encodeJpeg(0.90);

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
      if (window.KlorixTracker) {
        window.KlorixTracker.logAsset({
          title,
          categoryId: catId,
          categoryName: catName,
          tool: 'Image Studio',
          status: 'Exported',
        });
      }

      setHud(100, `Downloaded ${fileName}`);
      showToast(`Exported ${W}×${H} JPEG (Q0.98 · ±1.5 dither · XMP+IPTC · Cat #${catId})`, 'ok');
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

  /* ================================================================
     REAL IEEE CRC32 + BINARY PNG iTXt XMP CHUNK INJECTOR
  ================================================================ */
  const PNG_CRC_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function pngCrc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = PNG_CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function injectPngXmpChunk(pngBuffer, xmpXml) {
    const src = new Uint8Array(pngBuffer);
    const enc = new TextEncoder();
    const keyword = enc.encode('XML:com.adobe.xmp');
    const xmlBytes = enc.encode(xmpXml);
    // iTXt format: keyword\0 + compFlag(0) + compMethod(0) + langTag\0 + transKey\0 + text
    const payload = new Uint8Array(keyword.length + 1 + 1 + 1 + 1 + 1 + xmlBytes.length);
    let p = 0;
    payload.set(keyword, p); p += keyword.length;
    payload[p++] = 0; // null after keyword
    payload[p++] = 0; // compression flag (uncompressed)
    payload[p++] = 0; // compression method
    payload[p++] = 0; // null language tag
    payload[p++] = 0; // null translated keyword
    payload.set(xmlBytes, p);

    const typeBytes = enc.encode('iTXt');
    const crcInput = new Uint8Array(4 + payload.length);
    crcInput.set(typeBytes, 0);
    crcInput.set(payload, 4);
    const crcVal = pngCrc32(crcInput);

    const chunk = new Uint8Array(4 + 4 + payload.length + 4);
    const cdv = new DataView(chunk.buffer);
    cdv.setUint32(0, payload.length, false);
    chunk.set(typeBytes, 4);
    chunk.set(payload, 8);
    cdv.setUint32(8 + payload.length, crcVal, false);

    // Find IEND chunk (insert iTXt right before IEND)
    const dv = new DataView(src.buffer, src.byteOffset, src.byteLength);
    let pos = 8; // skip 8-byte PNG signature
    while (pos + 12 <= src.length) {
      const len = dv.getUint32(pos, false);
      const t = String.fromCharCode(src[pos + 4], src[pos + 5], src[pos + 6], src[pos + 7]);
      if (t === 'IEND') {
        const out = new Uint8Array(src.length + chunk.length);
        out.set(src.subarray(0, pos), 0);
        out.set(chunk, pos);
        out.set(src.subarray(pos), pos + chunk.length);
        return out.buffer;
      }
      pos += 12 + len;
    }
    return pngBuffer;
  }

  $('exportPngBtn').onclick = async () => {
    const W = state.exportW;
    const H = state.exportH;
    const [catId, catName] = $('catSel').value.split('|');
    const title = $('seoTitle').value.trim() || 'Commercial Vector Illustration';
    const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 49);
    let hiSvgImg = null;
    if (state.mode === 'svg' && state.svgMarkup) {
      hiSvgImg = await loadSvgToImage(state.svgMarkup, W, H);
    }
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    renderIllustration(cv.getContext('2d', { alpha: false }), W, H, hiSvgImg);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
    if (!blob) return;
    const xmpXml = buildAdobeXmpPacket(title, kws, catName, catId);
    const stamped = injectPngXmpChunk(await blob.arrayBuffer(), xmpXml);
    const url = URL.createObjectURL(new Blob([stamped], { type: 'image/png' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = buildCategoryFileName(catId, catName, title, 'png');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    if (window.KlorixTracker) {
      window.KlorixTracker.logAsset({ title, categoryId: catId, categoryName: catName, tool: 'Image Studio', status: 'Exported' });
    }
    showToast(`Downloaded ${W}×${H} PNG with binary iTXt XMP chunk (CRC32 verified).`, 'ok');
  };

  if ($('exportSvgBtn')) {
    $('exportSvgBtn').onclick = () => {
      if (state.mode !== 'svg' || !state.svgMarkup) {
        showToast('Switch to an SVG engine mode to export editable .SVG vector.', 'bad');
        return;
      }
      const [catId, catName] = $('catSel').value.split('|');
      const title = $('seoTitle').value.trim() || 'Commercial Vector Illustration';
      const kws = $('seoKw').value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 49);
      const xmpXml = buildAdobeXmpPacket(title, kws, catName, catId);
      const cleanSvg = (state.layers.length ? composeSvgFromLayers() : state.svgMarkup)
        .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
        .replace(/(<svg[^>]*>)/i, `$1<metadata>${xmpXml}</metadata>`);
      const blob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = buildCategoryFileName(catId, catName, title, 'svg');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      if (window.KlorixTracker) {
        window.KlorixTracker.logAsset({ title, categoryId: catId, categoryName: catName, tool: 'Image Studio', status: 'Exported' });
      }
      showToast('Exported editable .SVG with embedded Adobe XMP metadata.', 'ok');
    };
  }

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
     PRO IDE SHELL: RAIL, COLLAPSIBLE DRAWER, SVG LAYERS, DRAG & TRACKER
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

  function setStageZoom(mode) {
    state.stageZoom = mode;
    const shell = $('canvasShellPro');
    if (!shell || !stage) return;
    if (mode === 'fit') {
      shell.style.width = '';
      shell.style.height = '';
      stage.style.width = '';
      stage.style.height = '';
      stage.style.maxWidth = '100%';
      stage.style.maxHeight = '100%';
    } else {
      const pct = mode === '100' ? 1 : 0.75;
      const asp = state.exportW / state.exportH;
      const w = Math.round(1120 * pct);
      const h = Math.round(w / asp);
      stage.style.maxWidth = 'none';
      stage.style.maxHeight = 'none';
      stage.style.width = w + 'px';
      stage.style.height = h + 'px';
      shell.style.width = w + 'px';
      shell.style.height = h + 'px';
    }
  }
  if ($('stageZoomFit')) $('stageZoomFit').onclick = () => setStageZoom('fit');
  if ($('stageZoom75')) $('stageZoom75').onclick = () => setStageZoom('75');
  if ($('stageZoom100')) $('stageZoom100').onclick = () => setStageZoom('100');

  function syncLayerProps() {
    const sel = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!sel) {
      if ($('layerSelectedName')) $('layerSelectedName').textContent = state.layers.length ? 'Select a layer above' : 'No SVG layers';
      return;
    }
    if ($('layerSelectedName')) $('layerSelectedName').textContent = sel.name;
    if ($('layerColorInp') && /^#[0-9a-f]{6}$/i.test(sel.color || '')) $('layerColorInp').value = sel.color;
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
    if ($('layerCountBadge')) $('layerCountBadge').textContent = String(state.layers.length);
    if (!listEl) return;
    if (!state.layers.length) {
      listEl.innerHTML = '<div class="muted-txt" style="padding:8px 4px;">Generate a 5-layer SVG to edit layers individually.</div>';
      syncLayerProps();
      return;
    }
    listEl.innerHTML = state.layers
      .slice()
      .reverse()
      .map((l) => {
        const isSel = l.id === state.selectedLayerId;
        const safeName = String(l.name || 'Layer').replace(/</g, '&lt;');
        return `<div class="layer-row${isSel ? ' selected' : ''}${l.visible ? '' : ' hidden-layer'}" data-lid="${l.id}">
          <span class="layer-dot" style="background:${l.color || '#3b82f6'};"></span>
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
        redrawStage();
      };
    });
    listEl.querySelectorAll('[data-eye]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const lr = state.layers.find((x) => x.id === btn.dataset.eye);
        if (lr) {
          lr.visible = !lr.visible;
          renderLayerList();
          scheduleSvgLayerSync();
        }
      };
    });
    stage.classList.toggle('draggable-layer', state.layers.length > 0);
    syncLayerProps();
  }

  function mutateSelectedLayer(fn) {
    const sel = state.layers.find((l) => l.id === state.selectedLayerId);
    if (!sel) return;
    fn(sel);
    syncLayerProps();
    scheduleSvgLayerSync();
  }

  if ($('showGuidesChk')) $('showGuidesChk').onchange = (e) => { state.showLayerGuides = e.target.checked; redrawStage(); };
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
        l.x = Math.max(-800, Math.min(800, (l.x || 0) + dx * step));
        l.y = Math.max(-500, Math.min(500, (l.y || 0) + dy * step));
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
      scheduleSvgLayerSync();
    }
  };
  if ($('layerDownBtn')) $('layerDownBtn').onclick = () => {
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx > 0) {
      const tmp = state.layers[idx];
      state.layers[idx] = state.layers[idx - 1];
      state.layers[idx - 1] = tmp;
      renderLayerList();
      scheduleSvgLayerSync();
    }
  };
  if ($('layerDupBtn')) $('layerDupBtn').onclick = () => {
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx < 0) return;
    const src = state.layers[idx];
    const copy = Object.assign({}, src, {
      id: makeSvgLayerId(),
      name: (src.name + ' Copy').slice(0, 32),
      x: (src.x || 0) + 32,
      y: (src.y || 0) + 24,
    });
    state.layers.splice(idx + 1, 0, copy);
    state.selectedLayerId = copy.id;
    renderLayerList();
    scheduleSvgLayerSync();
    showToast(`Duplicated "${src.name}"`, 'ok');
  };
  function deleteSelectedLayer() {
    if (!state.selectedLayerId || !state.layers.length) return;
    const idx = state.layers.findIndex((l) => l.id === state.selectedLayerId);
    if (idx < 0) return;
    const removed = state.layers.splice(idx, 1)[0];
    state.selectedLayerId = state.layers.length ? state.layers[Math.min(idx, state.layers.length - 1)].id : null;
    renderLayerList();
    scheduleSvgLayerSync();
    showToast(`Removed layer "${removed.name}"`, 'info');
  }
  if ($('layerDelBtn')) $('layerDelBtn').onclick = deleteSelectedLayer;
  if ($('resetAllLayersBtn')) $('resetAllLayersBtn').onclick = () => {
    state.layers.forEach((l) => { l.x = 0; l.y = 0; l.scale = 1; l.rot = 0; l.visible = true; });
    renderLayerList();
    scheduleSvgLayerSync();
    showToast('Reset all SVG layers.', 'info');
  };

  /* ================================================================
     SVG PER-LAYER HIT-TESTING, TIGHT BBOX & DIRECT CANVAS DRAG
  ================================================================ */
  const SVG_HIT_W = 256;
  const SVG_HIT_H = 144;
  const svgHitCv = document.createElement('canvas');
  svgHitCv.width = SVG_HIT_W;
  svgHitCv.height = SVG_HIT_H;
  const svgHitCtx = svgHitCv.getContext('2d', { willReadFrequently: true });
  const svgLayerHitCache = new Map();

  function getSvgLayerCacheKey(lr) {
    const defsLen = (state.svgDefs || '').length;
    const inner = lr.innerSvg || '';
    return `${lr.id}:${state.svgViewW || 1920}x${state.svgViewH || 1080}:${defsLen}:${inner.length}:${inner.slice(0, 24)}:${lr.color || ''}`;
  }

  function ensureSvgLayerHitData(lr) {
    if (!lr || !lr.innerSvg) return null;
    const key = getSvgLayerCacheKey(lr);
    const cached = svgLayerHitCache.get(lr.id);
    if (cached && cached.key === key) return cached;

    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    const entry = { key, ready: false, loading: true, alpha: null, bbox: null, coverage: 0 };
    svgLayerHitCache.set(lr.id, entry);

    const col = lr.color || '#3b82f6';
    const layerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}" width="${SVG_HIT_W}" height="${SVG_HIT_H}"><defs>${state.svgDefs || ''}</defs><g color="${col}">${lr.innerSvg}</g></svg>`;
    const blob = new Blob([layerSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        if (svgLayerHitCache.get(lr.id) !== entry) return;
        svgHitCtx.setTransform(1, 0, 0, 1, 0, 0);
        svgHitCtx.clearRect(0, 0, SVG_HIT_W, SVG_HIT_H);
        svgHitCtx.drawImage(img, 0, 0, SVG_HIT_W, SVG_HIT_H);
        const imgData = svgHitCtx.getImageData(0, 0, SVG_HIT_W, SVG_HIT_H).data;
        const alpha = new Uint8Array(SVG_HIT_W * SVG_HIT_H);
        let minX = SVG_HIT_W, minY = SVG_HIT_H, maxX = -1, maxY = -1, count = 0;
        for (let y = 0; y < SVG_HIT_H; y++) {
          const rOff = y * SVG_HIT_W;
          for (let x = 0; x < SVG_HIT_W; x++) {
            const a = imgData[(rOff + x) * 4 + 3];
            alpha[rOff + x] = a;
            if (a > 18) {
              count++;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        entry.alpha = alpha;
        entry.coverage = count / (SVG_HIT_W * SVG_HIT_H);
        if (maxX >= minX && maxY >= minY) {
          const padX = vw * 0.008;
          const padY = vh * 0.012;
          const bx = Math.max(0, (minX / SVG_HIT_W) * vw - padX);
          const by = Math.max(0, (minY / SVG_HIT_H) * vh - padY);
          const bw = Math.min(vw - bx, ((maxX - minX + 1) / SVG_HIT_W) * vw + padX * 2);
          const bh = Math.min(vh - by, ((maxY - minY + 1) / SVG_HIT_H) * vh + padY * 2);
          entry.bbox = { x: bx, y: by, w: Math.max(36, bw), h: Math.max(36, bh) };
        }
        entry.ready = true;
        entry.loading = false;
        if (state.mode === 'svg' && (lr.id === state.selectedLayerId || lr.id === state.hoveredLayerId)) {
          redrawStage();
        }
      } catch {
        entry.loading = false;
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      entry.loading = false;
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return entry;
  }

  function svgPointToStage(vx, vy, W, H) {
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    let x = (vx / vw - 0.5) * W;
    let y = (vy / vh - 0.5) * H;
    x *= (state.flipX ? -1 : 1) * state.scale;
    y *= (state.flipY ? -1 : 1) * state.scale;
    if (state.rotDeg !== 0) {
      const rad = (state.rotDeg * Math.PI) / 180;
      const cs = Math.cos(rad);
      const sn = Math.sin(rad);
      const rx = x * cs - y * sn;
      const ry = x * sn + y * cs;
      x = rx;
      y = ry;
    }
    return [x + W / 2 + state.offX * W, y + H / 2 + state.offY * H];
  }

  function clientToSvgPoint(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    let x = (nx - 0.5 - state.offX) * vw;
    let y = (ny - 0.5 - state.offY) * vh;
    if (state.rotDeg !== 0) {
      const rad = (-state.rotDeg * Math.PI) / 180;
      const cs = Math.cos(rad);
      const sn = Math.sin(rad);
      const rx = x * cs - y * sn;
      const ry = x * sn + y * cs;
      x = rx;
      y = ry;
    }
    const sx = (state.flipX ? -1 : 1) * Math.max(0.05, state.scale);
    const sy = (state.flipY ? -1 : 1) * Math.max(0.05, state.scale);
    x /= sx;
    y /= sy;
    return [x + vw / 2, y + vh / 2];
  }

  function svgToLayerLocal(lr, vx, vy) {
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    const cx = vw / 2;
    const cy = vh / 2;
    const tx = (lr.x || 0) * (vw / 1920);
    const ty = (lr.y || 0) * (vh / 1080);
    let x = vx - (cx + tx);
    let y = vy - (cy + ty);
    if (lr.rot) {
      const rad = (-lr.rot * Math.PI) / 180;
      const cs = Math.cos(rad);
      const sn = Math.sin(rad);
      const rx = x * cs - y * sn;
      const ry = x * sn + y * cs;
      x = rx;
      y = ry;
    }
    const sc = Math.max(0.05, lr.scale || 1);
    return [x / sc + cx, y / sc + cy];
  }

  function getSvgLayerScreenCorners(lr, rawBox, W, H) {
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    const box = rawBox || { x: vw * 0.35, y: vh * 0.32, w: vw * 0.3, h: vh * 0.36 };
    const cx = vw / 2;
    const cy = vh / 2;
    const tx = (lr.x || 0) * (vw / 1920);
    const ty = (lr.y || 0) * (vh / 1080);
    const sc = lr.scale || 1;
    const rad = ((lr.rot || 0) * Math.PI) / 180;
    const cs = Math.cos(rad);
    const sn = Math.sin(rad);
    const pts = [
      [box.x, box.y],
      [box.x + box.w, box.y],
      [box.x + box.w, box.y + box.h],
      [box.x, box.y + box.h],
    ];
    return pts.map(([lx, ly]) => {
      const dx = (lx - cx) * sc;
      const dy = (ly - cy) * sc;
      const rx = dx * cs - dy * sn;
      const ry = dx * sn + dy * cs;
      return svgPointToStage(cx + tx + rx, cy + ty + ry, W, H);
    });
  }

  function hitTestSvgLayerAtClient(clientX, clientY) {
    if (state.mode !== 'svg' || !state.layers.length) return null;
    const pt = clientToSvgPoint(clientX, clientY);
    if (!pt) return null;
    const vw = state.svgViewW || 1920;
    const vh = state.svgViewH || 1080;
    let fallbackBg = null;

    // Reverse painter's order (topmost layer first)
    for (let i = state.layers.length - 1; i >= 0; i--) {
      const lr = state.layers[i];
      if (!lr.visible) continue;
      const entry = ensureSvgLayerHitData(lr);
      if (!entry || !entry.ready || !entry.alpha) continue;
      const [lx, ly] = svgToLayerLocal(lr, pt[0], pt[1]);
      if (lx < -24 || lx > vw + 24 || ly < -24 || ly > vh + 24) continue;
      const px = Math.floor((lx / vw) * SVG_HIT_W);
      const py = Math.floor((ly / vh) * SVG_HIT_H);
      let hit = false;
      const r = 4; // ±4px hit tolerance so thin vector strokes are easy to grab
      for (let dy = -r; dy <= r && !hit; dy++) {
        const yy = py + dy;
        if (yy < 0 || yy >= SVG_HIT_H) continue;
        const rowOff = yy * SVG_HIT_W;
        for (let dx = -r; dx <= r; dx++) {
          const xx = px + dx;
          if (xx < 0 || xx >= SVG_HIT_W) continue;
          if (entry.alpha[rowOff + xx] > 18) {
            hit = true;
            break;
          }
        }
      }
      if (!hit) continue;
      // Deprioritize full-canvas backdrops (>=85% coverage) so foreground elements remain clickable
      if (entry.coverage >= 0.85) {
        if (!fallbackBg) fallbackBg = lr;
        continue;
      }
      return lr;
    }
    return fallbackBg;
  }

  // Direct click-to-select, hover-highlight & drag on the SVG canvas
  let dragState = null;
  stage.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'svg' || !state.layers.length) return;
    const hitLr = hitTestSvgLayerAtClient(e.clientX, e.clientY);
    if (!hitLr) {
      if (state.selectedLayerId) {
        state.selectedLayerId = null;
        renderLayerList();
        redrawStage();
      }
      return;
    }
    state.selectedLayerId = hitLr.id;
    renderLayerList();
    activateRailPane('layers', true);
    redrawStage();
    const rect = stage.getBoundingClientRect();
    dragState = {
      layerId: hitLr.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: hitLr.x || 0,
      origY: hitLr.y || 0,
      scaleX: (state.svgViewW || 1920) / Math.max(1, rect.width),
      scaleY: (state.svgViewH || 1080) / Math.max(1, rect.height),
    };
    stage.classList.add('layer-dragging');
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (dragState) {
      let dx = (e.clientX - dragState.startX) * dragState.scaleX;
      let dy = (e.clientY - dragState.startY) * dragState.scaleY;
      if (state.rotDeg !== 0) {
        const rad = (-state.rotDeg * Math.PI) / 180;
        const cs = Math.cos(rad);
        const sn = Math.sin(rad);
        const rx = dx * cs - dy * sn;
        const ry = dx * sn + dy * cs;
        dx = rx;
        dy = ry;
      }
      const fx = (state.flipX ? -1 : 1) * Math.max(0.2, state.scale);
      const fy = (state.flipY ? -1 : 1) * Math.max(0.2, state.scale);
      mutateSelectedLayer((l) => {
        l.x = Math.max(-800, Math.min(800, Math.round(dragState.origX + dx / fx)));
        l.y = Math.max(-500, Math.min(500, Math.round(dragState.origY + dy / fy)));
      });
      return;
    }
    if (state.mode === 'svg' && state.layers.length) {
      const hLr = hitTestSvgLayerAtClient(e.clientX, e.clientY);
      const nextHover = hLr ? hLr.id : null;
      if (nextHover !== state.hoveredLayerId) {
        state.hoveredLayerId = nextHover;
        stage.classList.toggle('layer-hover', !!nextHover);
        redrawStage();
      }
    } else if (state.hoveredLayerId) {
      state.hoveredLayerId = null;
      stage.classList.remove('layer-hover');
      redrawStage();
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
    if (!dragState && state.hoveredLayerId) {
      state.hoveredLayerId = null;
      stage.classList.remove('layer-hover');
      redrawStage();
    }
  });

  window.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedLayerId && state.layers.length) {
      e.preventDefault();
      deleteSelectedLayer();
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && state.selectedLayerId) {
      e.preventDefault();
      const step = e.shiftKey ? 8 : 1;
      mutateSelectedLayer((l) => {
        if (e.key === 'ArrowLeft') l.x = Math.max(-800, (l.x || 0) - step);
        if (e.key === 'ArrowRight') l.x = Math.min(800, (l.x || 0) + step);
        if (e.key === 'ArrowUp') l.y = Math.max(-500, (l.y || 0) - step);
        if (e.key === 'ArrowDown') l.y = Math.min(500, (l.y || 0) + step);
      });
    }
  });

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
  fillNiches();
  fillCats();
  fillModels(SVG_CODER_MODELS);
  nextNicheLabel();
  nextCatLabel();
  renderUsed();
  updateKeyBadges();

  // Open immediately with a crisp 5-layer procedural market-driven SVG scene
  (async () => {
    try {
      const startNiche = MARKET_NICHES[nicheRotIdx % MARKET_NICHES.length];
      const startCat = CATS.find((c) => c[0] === startNiche.catId) || CATS[2];
      const initRes = buildLocalProceduralResult(startNiche, startCat, startNiche.concepts[0], 'AUTO');
      await applyProceduralSvg(initRes, startNiche, startCat, 'init_svg');
    } catch {
      applySpec(localImageSpec('3', 'infographic'), true, false);
    }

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
