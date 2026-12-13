'use strict';
/* ================================================================
   KLORIX STOCK MOTION ENGINE — MODULE 1: PRIMITIVES, CHARACTERS & SCENES
================================================================ */
window.KMS = window.KMS || {};

const $ = (id) => document.getElementById(id);
const LW = 1920;
const LH = 1080;
const TAU = Math.PI * 2;

let ctx = null;
let CURK = { t: 0, d: 8, s: 0 };
let PAL = {};

function ph(hz, off = 0) {
  const n = Math.max(1, Math.round(hz * CURK.d));
  return TAU * (n * CURK.t + off);
}
function fr(hz, off = 0) {
  const n = Math.max(1, Math.round(hz * CURK.d));
  const v = n * CURK.t + off;
  return v - Math.floor(v);
}
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const easeOutBack = (x) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
function lsGet(k, d) {
  try {
    const v = localStorage.getItem(k);
    return v === null ? d : v;
  } catch {
    return d;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch {
    // ignore storage errors
  }
}

/* =====================================================================
   DRAWING PRIMITIVES
===================================================================== */
const CC = {};
function hx(h) {
  if (CC[h]) return CC[h];
  let s = String(h || '#000000').replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  return (CC[h] = [
    parseInt(s.slice(0, 2), 16) || 0,
    parseInt(s.slice(2, 4), 16) || 0,
    parseInt(s.slice(4, 6), 16) || 0,
  ]);
}
function sh(h, f = 1, a = 1) {
  const c = hx(h);
  return `rgba(${Math.min(255, (c[0] * f) | 0)},${Math.min(255, (c[1] * f) | 0)},${Math.min(255, (c[2] * f) | 0)},${a})`;
}
function mixc(h1, h2, k) {
  const a = hx(h1);
  const b = hx(h2);
  return `rgb(${(a[0] + (b[0] - a[0]) * k) | 0},${(a[1] + (b[1] - a[1]) * k) | 0},${(a[2] + (b[2] - a[2]) * k) | 0})`;
}
const rad = (d) => (d * Math.PI) / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const ramp = (t, a, b) => (b > a ? smooth((t - a) / (b - a)) : t >= a ? 1 : 0);
const lerp = (a, b, k) => a + (b - a) * k;
function B() { ctx.beginPath(); }
function F(s) { ctx.fillStyle = s; ctx.fill(); }
function E(x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), 0, 0, TAU);
}
function RR(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function Ln(pts, w, s) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = s;
  ctx.stroke();
}
function M(x, y) { ctx.moveTo(x, y); }
function Lt(x, y) { ctx.lineTo(x, y); }
function Bz(a, b, c, d, e, f) { ctx.bezierCurveTo(a, b, c, d, e, f); }
function grad(x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}
const EMOJI = "'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
function emoji(e, x, y, size, alpha = 1) {
  if (!e) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${EMOJI}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e, x, y);
  ctx.restore();
}
function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* =====================================================================
   CHARACTERS (2D FLAT VECTOR RIGGING ENGINE)
===================================================================== */
const LOOKS = {
  young_man: { skin: '#e2a982', hair: '#1e1716', style: 'short', shirt: '#4a8ae8', pants: '#24324f', shoe: '#4a2f1d', top: 'shirt', tie: '#1c2a55' },
  man: { skin: '#c98c62', hair: '#201814', style: 'short', shirt: '#3aa676', pants: '#3b3b46', shoe: '#222222', top: 'tshirt' },
  old_man: { skin: '#d49a72', hair: '#e9e8e4', style: 'bald', shirt: '#efe4cb', pants: '#f3f1ea', shoe: '#6a4a2d', top: 'panjabi', beard: 1, glasses: 1 },
  woman: { skin: '#e4ad88', hair: '#2b1d18', style: 'long', shirt: '#d9527a', pants: '#f1d7df', shoe: '#5a2b2b', top: 'kameez', dupatta: '#f6c94e' },
  woman_hijab: { skin: '#e6b18d', hair: '#2a1c18', style: 'hijab', hijab: '#2a9d8f', shirt: '#25475a', pants: '#25475a', shoe: '#222222', top: 'kameez' },
  boy: { skin: '#dca57c', hair: '#1a1412', style: 'short', shirt: '#f2a541', pants: '#2d3d5c', shoe: '#333333', top: 'tshirt', scale: 0.74 },
  girl: { skin: '#e6b08a', hair: '#2b1d18', style: 'long', shirt: '#9b5de5', pants: '#f1d7df', shoe: '#5a2b2b', top: 'kameez', scale: 0.74 },
  doctor: { skin: '#d9a07a', hair: '#1e1716', style: 'short', shirt: '#7fb3d5', pants: '#2e3a4f', shoe: '#222222', top: 'shirt', coat: 1, glasses: 1 },
};
function makeLook(c) {
  const lk = Object.assign({}, LOOKS[c.type] || LOOKS.young_man);
  if (c.shirt) {
    if (lk.style === 'hijab') lk.hijab = c.shirt;
    else lk.shirt = c.shirt;
  }
  lk.iris = '#3a2312';
  lk.name = c.name || '';
  return lk;
}
function P(o) {
  return Object.assign(
    {
      legs: [[0, 0], [0, 0]],
      arms: [[-6, 14], [6, 16]],
      lean: 0,
      tilt: 0,
      hipH: 340,
      look: [0.3, 0],
      brow: 0,
      btilt: 0,
      wide: 0,
      open: 0,
      smile: 0.25,
      happy: 0,
      blink: 0,
      sweat: 0,
      tear: 0,
    },
    o || {}
  );
}
function gait(phVal, run) {
  const A = run ? 38 : 24;
  const K = run ? 75 : 40;
  const legs = [];
  for (let i = 0; i < 2; i++) {
    const p = phVal + i * Math.PI;
    legs.push([A * Math.sin(p), -K * (0.5 - 0.5 * Math.cos(p + 0.6)) - 4]);
  }
  const arms = [
    [-A * 0.9 * Math.sin(phVal), run ? 70 : 22],
    [-A * 0.9 * Math.sin(phVal + Math.PI), run ? 70 : 22],
  ];
  return { legs, arms, bob: Math.abs(Math.cos(phVal)) * (run ? 12 : 6) };
}
function blinkAt(t, seed) {
  const per = 3 + seed * 0.7;
  const p = (t + seed * 1.37) % per;
  return p < 0.16 ? Math.sin((Math.PI * p) / 0.16) : 0;
}
const UL = 122;
const FL = 112;
const TH = 162;
const SHN = 165;
function armPts(shP, a, e) {
  const el = [shP[0] + UL * Math.sin(rad(a)), shP[1] + UL * Math.cos(rad(a))];
  const wr = [el[0] + FL * Math.sin(rad(a + e)), el[1] + FL * Math.cos(rad(a + e))];
  return [el, wr];
}
function rotp(p, ang) {
  const c = Math.cos(rad(ang));
  const s = Math.sin(rad(ang));
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}
function handWorld(x, ground, s, f, p, which = 1) {
  const shP = which === 0 ? [-48, -236] : [48, -236];
  const [, wr] = armPts(shP, p.arms[which][0], p.arms[which][1]);
  const [lx, ly] = rotp(wr, p.lean);
  return [x + f * s * lx, ground - p.hipH * s + s * ly];
}
function drawLeg(lk, hip, a, k, dk) {
  const kn = [hip[0] + TH * Math.sin(rad(a)), hip[1] + TH * Math.cos(rad(a))];
  const b = a + k;
  const an = [kn[0] + SHN * Math.sin(rad(b)), kn[1] + SHN * Math.cos(rad(b))];
  Ln([hip, kn, an], 46, sh(lk.pants, dk));
  const d = [Math.sin(rad(b)), Math.cos(rad(b))];
  const f = [d[1], -d[0]];
  ctx.save();
  ctx.translate(an[0] + f[0] * 16 + d[0] * 8, an[1] + f[1] * 16 + d[1] * 8);
  ctx.rotate(Math.atan2(f[1], f[0]));
  RR(-30, -14, 62, 26, 13);
  F(sh(lk.shoe, dk));
  RR(-30, 6, 62, 7, 3);
  F(sh(lk.shoe, dk * 0.6));
  ctx.restore();
}
function drawArm(lk, shp, a, e, dk) {
  const [el, wr] = armPts(shp, a, e);
  const col = lk.coat ? '#f4f7fa' : lk.shirt;
  const sc = sh(col, dk);
  if (lk.top === 'tshirt') {
    const mid = [shp[0] + (el[0] - shp[0]) * 0.55, shp[1] + (el[1] - shp[1]) * 0.55];
    Ln([mid, el, wr], 28, sh(lk.skin, dk));
    Ln([shp, mid], 38, sc);
  } else {
    Ln([shp, el, wr], 34, sc);
    const cu = [el[0] + (wr[0] - el[0]) * 0.86, el[1] + (wr[1] - el[1]) * 0.86];
    Ln([cu, wr], 34, sh(col, dk * 0.86));
  }
  E(wr[0], wr[1], 19, 19);
  F(sh(lk.skin, dk));
}
function facePath() {
  B();
  M(-70, -10);
  Bz(-72, -70, -30, -94, 8, -94);
  Bz(50, -94, 76, -62, 73, -10);
  Bz(73, 30, 62, 62, 36, 82);
  Bz(18, 93, -10, 92, -30, 80);
  Bz(-58, 62, -70, 30, -70, -10);
  ctx.closePath();
}
function drawHead(lk, p, t) {
  const sk = lk.skin;
  const hc = lk.hair;
  const st = lk.style;
  if (st === 'long') {
    B();
    M(-74, -20);
    Bz(-96, 60, -86, 150, -60, 190);
    Lt(30, 120);
    Bz(70, 60, 80, 0, 70, -20);
    ctx.closePath();
    F(sh(hc));
  }
  if (st === 'hijab') {
    E(0, -6, 92, 108);
    F(sh(lk.hijab));
    B();
    M(-88, 10);
    Bz(-110, 120, -100, 180, -90, 210);
    Lt(96, 210);
    Bz(104, 160, 100, 100, 86, 10);
    ctx.closePath();
    F(sh(lk.hijab));
    B();
    M(-88, 10);
    Bz(-110, 120, -100, 180, -90, 210);
    Lt(-40, 210);
    Bz(-60, 120, -70, 60, -60, 10);
    ctx.closePath();
    F(sh(lk.hijab, 0.85));
  } else {
    E(-66, 8, 14, 21);
    F(sh(sk, 0.95));
    E(-66, 8, 6, 11);
    F(sh(sk, 0.8));
  }
  facePath();
  F(sh(sk));
  ctx.save();
  facePath();
  ctx.clip();
  E(-78, 10, 34, 110);
  F(sh(sk, 0.82, 0.55));
  ctx.restore();
  if (st === 'short' || st === 'long') {
    B();
    M(-71, 16);
    Bz(-88, -52, -52, -114, 10, -110);
    Bz(62, -108, 88, -70, 74, -26);
    Bz(62, -50, 44, -58, 24, -50);
    Bz(10, -64, -10, -62, -28, -50);
    Bz(-46, -40, -54, -18, -56, 16);
    ctx.closePath();
    F(sh(hc));
    B();
    M(-20, -98);
    Bz(10, -106, 40, -100, 56, -84);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,.14)';
    ctx.stroke();
  }
  if (st === 'bald') {
    B();
    M(-72, 24);
    Bz(-82, -20, -72, -62, -44, -74);
    Bz(-54, -40, -56, -6, -52, 28);
    ctx.closePath();
    F(sh(hc));
    B();
    M(52, -56);
    Bz(66, -50, 74, -36, 74, -18);
    Bz(66, -30, 58, -40, 50, -44);
    ctx.closePath();
    F(sh(hc));
    E(10, -74, 30, 9);
    F(sh(sk, 1.15, 0.45));
  }
  if (st === 'hijab') {
    B();
    M(-72, 4);
    Bz(-72, -76, -26, -104, 10, -102);
    Bz(56, -102, 80, -64, 74, -4);
    Bz(60, -48, 34, -60, 6, -60);
    Bz(-30, -60, -58, -42, -72, 4);
    ctx.closePath();
    F(sh(lk.hijab));
    B();
    M(-72, 4);
    Bz(-80, 60, -40, 100, 6, 104);
    Bz(50, 104, 80, 70, 76, 0);
    Bz(80, 60, 50, 120, 6, 122);
    Bz(-50, 122, -86, 70, -72, 4);
    ctx.closePath();
    F(sh(lk.hijab));
  }
  if (lk.faceless) return;
  const bc = st === 'bald' ? '#dcdad4' : st === 'hijab' ? '#2a1c18' : sh(hc, 0.85);
  const by = -32 - p.brow * 9;
  const bt = p.btilt * 7;
  Ln([[-30, by + 3], [-6, by - bt]], 6.5, bc);
  Ln([[22, by - bt], [50, by + 3]], 7, bc);
  const bl = Math.max(0, p.blink);
  for (const [ex, ey, rx0, ry0] of [[-16, -4, 10, 13], [35, -4, 12, 14.5]]) {
    const sc = 1 + 0.22 * p.wide;
    const rx = rx0 * sc;
    const ry = ry0 * sc;
    if (p.happy > 0.5) {
      B();
      M(ex - rx, ey + 3);
      Bz(ex - rx * 0.5, ey - ry, ex + rx * 0.5, ey - ry, ex + rx, ey + 3);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#2a1a14';
      ctx.stroke();
      continue;
    }
    const ryb = ry * (1 - bl);
    if (ryb < 2.5) {
      Ln([[ex - rx, ey], [ex + rx, ey]], 4, '#2a1a14');
      continue;
    }
    E(ex, ey, rx, ryb);
    F('#fff');
    ctx.save();
    E(ex, ey, rx, ryb);
    ctx.clip();
    const ix = ex + p.look[0] * rx * 0.45;
    const iy = ey + p.look[1] * ry * 0.4;
    E(ix, iy, rx * 0.72, rx * 0.72);
    F(lk.iris);
    E(ix, iy, rx * 0.38, rx * 0.38);
    F('#0d0806');
    E(ix - rx * 0.25, iy - rx * 0.3, rx * 0.2, rx * 0.2);
    F('#fff');
    ctx.restore();
    B();
    ctx.ellipse(ex, ey, rx, ryb, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1e120d';
    ctx.stroke();
  }
  B();
  M(44, 0);
  Bz(52, 14, 58, 24, 47, 29);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.strokeStyle = sh(sk, 0.72);
  ctx.stroke();
  E(54, 20, 7, 6);
  F(sh(sk, 1.08, 0.5));
  E(52, 30, 11, 6);
  F('rgba(232,120,106,.22)');
  E(-36, 30, 9, 6);
  F('rgba(232,120,106,.16)');
  if (lk.beard) {
    B();
    M(-60, 26);
    Bz(-52, 92, -12, 118, 18, 114);
    Bz(52, 110, 74, 74, 72, 18);
    Bz(64, 54, 52, 66, 32, 70);
    Bz(12, 74, -24, 66, -60, 26);
    ctx.closePath();
    F(sh(hc));
  }
  const mx = 30;
  const my = 52;
  const op = p.open;
  const sm = p.smile;
  if (op > 0.06) {
    const w = 15 + op * 3 + Math.max(sm, 0) * 4;
    const h = 4 + op * 17;
    const mp = () => {
      B();
      M(mx - w, my - 2);
      Bz(mx - w * 0.6, my - 4 - sm * 3, mx + w * 0.6, my - 4 - sm * 3, mx + w, my - 2);
      Bz(mx + w * 0.7, my + h * 1.1 + sm * 2, mx - w * 0.7, my + h * 1.1 + sm * 2, mx - w, my - 2);
      ctx.closePath();
    };
    mp();
    F('#5c1c1c');
    ctx.save();
    mp();
    ctx.clip();
    E(mx, my + h * 0.9, w * 0.6, h * 0.45);
    F('#e07a7a');
    if (sm > 0.3) {
      RR(mx - w, my - 6, 2 * w, 7, 2);
      F('#fff');
    }
    ctx.restore();
  } else {
    B();
    M(mx - 15, my - sm * 2);
    Bz(mx - 6, my + sm * 12, mx + 8, my + sm * 12, mx + 16, my - sm * 3);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#7a2e2a';
    ctx.stroke();
  }
  if (lk.beard) {
    B();
    M(mx - 22, my - 6);
    Bz(mx - 10, my - 18, mx + 6, my - 16, mx + 4, my - 10);
    Bz(mx + 10, my - 18, mx + 26, my - 18, mx + 30, my - 4);
    Bz(mx + 14, my - 8, mx + 4, my - 4, mx + 4, my - 4);
    Bz(mx - 4, my - 6, mx - 14, my - 8, mx - 22, my - 6);
    ctx.closePath();
    F(sh(hc));
  }
  if (lk.glasses) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3b2a1c';
    E(-16, -4, 19, 17);
    ctx.stroke();
    E(35, -4, 21, 18);
    ctx.stroke();
    Ln([[3, -6], [14, -6]], 4, '#3b2a1c');
    Ln([[-35, -6], [-64, -2]], 4, '#3b2a1c');
  }
  if (p.sweat > 0.05) {
    for (const [sx, sy, sz] of [[-60, -40, 1], [70, -60, 0.8]]) {
      const dy = (t * 40 + sx + 200) % 30;
      ctx.save();
      ctx.translate(sx, sy + dy);
      ctx.scale(sz, sz);
      B();
      M(0, -14);
      Bz(8, -2, 9, 4, 0, 8);
      Bz(-9, 4, -8, -2, 0, -14);
      ctx.closePath();
      F(`rgba(143,211,244,${p.sweat})`);
      ctx.restore();
    }
  }
  if (p.tear > 0.05) {
    const dy = (t * 60) % 50;
    E(40, 12 + dy, 5, 8);
    F(`rgba(120,200,250,${p.tear})`);
    E(-14, 12 + ((dy + 25) % 50), 4, 7);
    F(`rgba(120,200,250,${p.tear * 0.8})`);
  }
}
function drawTorso(lk) {
  const c = lk.shirt;
  if (lk.top === 'panjabi' || lk.top === 'kameez') {
    B();
    M(-58, -246);
    Bz(-70, -150, -64, 0, -74, 150);
    Lt(74, 150);
    Bz(64, 0, 70, -150, 58, -246);
    ctx.closePath();
    F(sh(c));
    B();
    M(-58, -246);
    Bz(-70, -150, -64, 0, -74, 150);
    Lt(-40, 150);
    Bz(-40, 0, -40, -150, -30, -246);
    ctx.closePath();
    F(sh(c, 0.9));
    if (lk.top === 'panjabi') {
      Ln([[8, -258], [8, -170]], 4, sh(c, 0.78));
      for (const yy of [-225, -200, -178]) {
        E(8, yy, 3.5, 3.5);
        F('#b08d57');
      }
    } else if (lk.dupatta) {
      B();
      M(-62, -240);
      Bz(0, -150, 40, -150, 70, -246);
      Lt(76, -200);
      Bz(40, -110, -20, -110, -66, -180);
      ctx.closePath();
      F(sh(lk.dupatta));
    }
    return;
  }
  B();
  M(-46, 14);
  Bz(-50, -80, -52, -170, -60, -228);
  Bz(-58, -250, -40, -256, -20, -258);
  Lt(20, -258);
  Bz(40, -256, 58, -250, 60, -228);
  Bz(52, -170, 50, -80, 46, 14);
  ctx.closePath();
  F(sh(c));
  B();
  M(-46, 14);
  Bz(-50, -80, -52, -170, -60, -228);
  Lt(-36, -228);
  Bz(-30, -150, -30, -60, -28, 14);
  ctx.closePath();
  F(sh(c, 0.88));
  if (lk.top === 'shirt') {
    Ln([[6, -250], [6, 10]], 3, sh(c, 0.8));
    for (const xx of [-1, 1]) {
      B();
      M(6, -246);
      Lt(6 + xx * 30, -262);
      Lt(6 + xx * 24, -228);
      ctx.closePath();
      F(sh(c, 1.12));
    }
    if (lk.tie) {
      B();
      M(0, -244);
      Lt(12, -244);
      Lt(16, -60);
      Lt(6, -44);
      Lt(-4, -60);
      ctx.closePath();
      F(sh(lk.tie));
      for (const yy of [-200, -160, -120, -80]) Ln([[-2, yy], [14, yy - 10]], 3, '#3e5aa8');
      RR(-1, -250, 14, 14, 4);
      F(sh(lk.tie, 0.8));
    }
    RR(-48, -4, 96, 18, 5);
    F('#2b1d14');
    RR(0, -2, 16, 14, 3);
    F('#c8a24a');
  } else {
    B();
    M(-22, -256);
    Bz(-6, -236, 20, -236, 34, -256);
    ctx.lineWidth = 5;
    ctx.strokeStyle = sh(c, 0.8);
    ctx.stroke();
  }
  if (lk.coat) {
    for (const sd of [-1, 1]) {
      B();
      M(sd * 14, -258);
      Lt(sd * 62, -246);
      Bz(sd * 58, -150, sd * 60, 0, sd * 70, 130);
      Lt(sd * 22, 130);
      Lt(sd * 20, -140);
      ctx.closePath();
      F(sd < 0 ? '#e3e8ee' : '#f4f7fa');
    }
    B();
    M(-30, -200);
    Bz(-40, -120, 30, -120, 22, -180);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#444';
    ctx.stroke();
    E(22, -176, 8, 8);
    F('#888');
  }
}
function drawPerson(lk, p, x, ground, s, f, t, opts = {}) {
  s *= lk.scale || 1;
  if (opts.shadow !== false) {
    E(x, ground, 95 * s, 16 * s);
    F('rgba(0,0,0,.16)');
  }
  ctx.save();
  ctx.translate(x, ground - p.hipH * s);
  ctx.scale(s * f, s);
  ctx.save();
  ctx.rotate(rad(p.lean));
  if (opts.bag) {
    RR(-96, -70, 72, 84, 12);
    F('#7a4a2b');
    RR(-96, -70, 72, 34, 12);
    F('#5f3820');
  }
  drawArm(lk, [-48, -236], p.arms[0][0], p.arms[0][1], 0.82);
  ctx.restore();
  drawLeg(lk, [-16, 0], p.legs[0][0], p.legs[0][1], 0.82);
  drawLeg(lk, [16, 0], p.legs[1][0], p.legs[1][1], 1);
  ctx.save();
  ctx.rotate(rad(p.lean));
  RR(-16, -290, 36, 50, 10);
  F(sh(lk.skin, 0.86));
  drawTorso(lk);
  ctx.save();
  ctx.translate(2, -268);
  ctx.rotate(rad(p.tilt));
  ctx.translate(6, -88);
  drawHead(lk, p, t);
  ctx.restore();
  drawArm(lk, [48, -236], p.arms[1][0], p.arms[1][1], 1);
  ctx.restore();
  ctx.restore();
  if (opts.hold) {
    const [hx_, hy_] = handWorld(x, ground, s, f, p, 1);
    emoji(opts.hold, hx_ + f * 10 * s, hy_ - 30 * s, 90 * s);
  }
  if (opts.phone) {
    const [hx_, hy_] = handWorld(x, ground, s, f, p, 1);
    RR(hx_ - 14 * s * 1.4, hy_ - 55 * s, 28 * s * 1.4, 48 * s * 1.4, 6);
    F('#222');
    RR(hx_ - 10 * s * 1.4, hy_ - 50 * s, 20 * s * 1.4, 38 * s * 1.4, 3);
    F('#6fd3ff');
  }
}

/* =====================================================================
   CHARACTER SCENE BACKGROUNDS (world 1080x1920, ground y = 1260)
===================================================================== */
function sky(top, bot) {
  ctx.fillStyle = grad(0, -600, 0, 1100, [[0, top], [1, bot]]);
  ctx.fillRect(-700, -700, 2500, 1900);
}
function clouds(t) {
  for (const [cx, cy, s] of [[180, 300, 1], [820, 220, 0.8], [1300, 340, 1.1], [-200, 260, 0.9]]) {
    const ox = (t * 6) % 400;
    for (const [dx, dy, r] of [[0, 0, 50], [50, -20, 60], [110, 0, 48]]) {
      E(cx + dx * s + ox, cy + dy * s, r * s, r * s * 0.7);
      F('rgba(255,255,255,.85)');
    }
  }
}
function floor(y, top, bot, lines) {
  ctx.fillStyle = grad(0, y, 0, 1920, [[0, top], [1, bot]]);
  ctx.fillRect(-700, y, 2500, 1400);
  if (lines) {
    for (let i = -6; i < 20; i++) Ln([[i * 130, y], [i * 170 - 260, 1960]], 2, lines);
  }
}
function windowBox(x, y, w, h) {
  RR(x - 14, y - 14, w + 28, h + 28, 10);
  F('#fffaf0');
  ctx.fillStyle = grad(0, y, 0, y + h, [[0, '#7cc6f2'], [1, '#d9f1ff']]);
  ctx.fillRect(x, y, w, h);
  E(x + w * 0.75, y + h * 0.22, 32, 32);
  F('#ffd56b');
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(x + w / 2 - 4, y, 8, h);
  ctx.fillRect(x, y + h / 2 - 4, w, 8);
}
function plant(x, y, s = 1) {
  RR(x - 45 * s, y - 90 * s, 90 * s, 90 * s, 12);
  F('#d9783f');
  for (const a of [-50, -25, 0, 25, 50]) {
    ctx.save();
    ctx.translate(x, y - 85 * s);
    ctx.rotate(rad(a));
    E(0, -60 * s, 18 * s, 60 * s);
    F('#3f9b5a');
    ctx.restore();
  }
}
function tree(x, y, s = 1) {
  RR(x - 12 * s, y - 150 * s, 24 * s, 150 * s, 8);
  F('#6b4a2d');
  for (const [dx, dy, r] of [[0, -200, 80], [-55, -150, 62], [55, -150, 62], [0, -140, 60]]) {
    E(x + dx * s, y + dy * s, r * s, r * s);
    F('#4caf6a');
  }
  E(x - 25 * s, y - 230 * s, 32 * s, 28 * s);
  F('rgba(140,220,160,.6)');
}
function clockFace(x, y, r, hh, mm, ss) {
  E(x, y, r, r);
  F('#2c3e50');
  E(x, y, r * 0.88, r * 0.88);
  F('#fff');
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const L = i % 3 === 0 ? 0.14 : 0.07;
    Ln(
      [
        [x + Math.sin(a) * r * 0.78, y - Math.cos(a) * r * 0.78],
        [x + Math.sin(a) * r * (0.78 - L), y - Math.cos(a) * r * (0.78 - L)],
      ],
      i % 3 === 0 ? 6 : 3,
      '#2c3e50'
    );
  }
  const ha = (((hh % 12) + mm / 60) * Math.PI) / 6;
  const ma = (mm * Math.PI) / 30;
  const sa = (ss * Math.PI) / 30;
  Ln([[x, y], [x + Math.sin(ha) * r * 0.45, y - Math.cos(ha) * r * 0.45]], 10, '#2c3e50');
  Ln([[x, y], [x + Math.sin(ma) * r * 0.66, y - Math.cos(ma) * r * 0.66]], 7, '#2c3e50');
  Ln([[x, y], [x + Math.sin(sa) * r * 0.7, y - Math.cos(sa) * r * 0.7]], 3, '#e74c3c');
  E(x, y, 8, 8);
  F('#e74c3c');
}

const BG = {
  bedroom(t) {
    ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#f6e7cf'], [1, '#ecd3b0']]);
    ctx.fillRect(-700, -700, 2500, 1960);
    for (let i = -6; i < 16; i++) {
      ctx.fillStyle = 'rgba(227,201,162,.5)';
      ctx.fillRect(i * 120, 0, 2, 1060);
    }
    ctx.fillStyle = '#e0c49c';
    ctx.fillRect(-700, 1060, 2500, 200);
    floor(1260, '#b9814f', '#8c5a33', 'rgba(122,75,42,.35)');
    windowBox(80, 560, 280, 330);
    for (const x0 of [40, 330]) {
      B();
      M(x0, 540);
      Lt(x0 + 70, 540);
      Bz(x0 + 55, 700, x0 + 65, 860, x0 + 45, 950);
      Lt(x0, 950);
      ctx.closePath();
      F('#d96c4f');
    }
    RR(-80, 1010, 380, 220, 18);
    F('#6b4a2d');
    RR(-80, 1090, 440, 130, 20);
    F('#f2f2f2');
    RR(-80, 1120, 440, 110, 20);
    F('#5d7fc4');
    RR(-40, 1060, 150, 60, 26);
    F('#fff');
    clockFace(540, 420, 100, 8, (t * 2) % 60, Math.floor(t) % 60);
    RR(830, 620, 230, 640, 6);
    F('#5a3a22');
    ctx.fillStyle = '#8a5a35';
    ctx.fillRect(845, 635, 200, 625);
    E(1020, 960, 11, 11);
    F('#e8c25a');
    plant(745, 1260);
  },
  street(t) {
    sky('#5fb3ec', '#d7efff');
    clouds(t);
    for (let i = 0; i < 14; i++) {
      const bx = -500 + i * 170;
      const bw = 120 + hash(i) * 100;
      const bh = 260 + hash(i + 9) * 300;
      const cols = ['#9fb4c9', '#b7c6d6', '#8ea5bd', '#c4cfdb', '#a8b9cc'];
      const c = cols[i % 5];
      ctx.fillStyle = c;
      ctx.fillRect(bx, 1000 - bh, bw, bh);
      ctx.fillStyle = sh(c, 0.88);
      ctx.fillRect(bx + bw - 18, 1000 - bh, 18, bh);
      ctx.fillStyle = 'rgba(234,244,255,.75)';
      for (let wy = 1000 - bh + 30; wy < 960; wy += 52) {
        for (let wx = bx + 18; wx < bx + bw - 40; wx += 40) ctx.fillRect(wx, wy, 22, 30);
      }
    }
    for (const tx of [-150, 250, 1100, 1500]) tree(tx, 1010, 0.9);
    ctx.fillStyle = grad(0, 1000, 0, 1300, [[0, '#d9cbb5'], [1, '#c9b89e']]);
    ctx.fillRect(-700, 1000, 2500, 300);
    ctx.fillStyle = '#9b9b9b';
    ctx.fillRect(-700, 1300, 2500, 26);
    ctx.fillStyle = grad(0, 1326, 0, 1920, [[0, '#5a5f66'], [1, '#43474d']]);
    ctx.fillRect(-700, 1326, 2500, 700);
    ctx.fillStyle = 'rgba(241,241,241,.8)';
    for (let i = -6; i < 20; i++) ctx.fillRect(i * 200, 1640, 110, 14);
    RR(1010, 560, 16, 450, 6);
    F('#3b4048');
    RR(930, 538, 60, 18, 8);
    F('#3b4048');
    B();
    M(1018, 570);
    Bz(1018, 520, 980, 520, 960, 540);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#3b4048';
    ctx.stroke();
  },
  office(t) {
    ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#dfe9ef'], [1, '#c9d8e1']]);
    ctx.fillRect(-700, -700, 2500, 1960);
    ctx.fillStyle = '#3f6f84';
    ctx.fillRect(-700, 890, 2500, 370);
    ctx.fillStyle = '#2f566a';
    ctx.fillRect(-700, 890, 2500, 12);
    floor(1260, '#d8d2c6', '#b9b1a2', 'rgba(165,156,140,.6)');
    RR(60, 560, 260, 700, 6);
    F('#2d3e48');
    ctx.fillStyle = '#7a5236';
    ctx.fillRect(76, 576, 228, 684);
    E(280, 930, 12, 12);
    F('#e8c25a');
    RR(560, 560, 440, 110, 14);
    F('#1f3b4d');
    RR(590, 590, 60, 50, 10);
    F('#ffd54a');
    RR(670, 600, 300, 12, 6);
    F('rgba(255,255,255,.7)');
    RR(670, 622, 200, 10, 5);
    F('rgba(255,255,255,.4)');
    clockFace(780, 330, 80, 9, (t * 2) % 60, Math.floor(t) % 60);
    plant(440, 1260, 0.9);
  },
  boss_room() {
    ctx.fillStyle = grad(0, 0, 0, 1280, [[0, '#2f4858'], [1, '#3e5c6e']]);
    ctx.fillRect(-700, -700, 2500, 1980);
    ctx.fillStyle = 'rgba(41,64,80,.6)';
    for (let i = -6; i < 16; i++) ctx.fillRect(i * 110, 0, 3, 1280);
    floor(1260, '#6b4a35', '#4b3122');
    RR(80, 420, 240, 380, 8);
    F('#1e2f3a');
    ctx.fillStyle = grad(0, 435, 0, 785, [[0, '#8ec9ef'], [1, '#e2f4ff']]);
    ctx.fillRect(95, 435, 210, 350);
    RR(740, 380, 260, 420, 8);
    F('#5a3b26');
    const cols = ['#e76f51', '#2a9d8f', '#e9c46a', '#264653', '#f4a261', '#8ab17d'];
    for (let r = 0; r < 3; r++) {
      ctx.fillStyle = '#3e2817';
      ctx.fillRect(755, 515 + r * 135, 230, 10);
      for (let b = 0; b < 7; b++) {
        ctx.fillStyle = cols[(b + r) % 6];
        ctx.fillRect(760 + b * 32, 430 + r * 135 + (b % 3) * 8, 26, 85 - (b % 3) * 8);
      }
    }
    RR(480, 470, 200, 150, 6);
    F('#d4af37');
    RR(492, 482, 176, 126, 4);
    F('#a8d5ba');
  },
  classroom(t) {
    ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#fdf1d6'], [1, '#f3e0b8']]);
    ctx.fillRect(-700, -700, 2500, 1960);
    RR(120, 380, 840, 420, 14);
    F('#6b4a2d');
    RR(140, 400, 800, 380, 8);
    F('#2f5d4a');
    RR(220, 470, 240, 30, 15);
    F('rgba(255,255,255,.8)');
    RR(500, 470, 160, 30, 15);
    F('rgba(255,255,255,.6)');
    Ln([[220, 640], [560, 640]], 6, 'rgba(255,255,255,.6)');
    Ln([[220, 700], [440, 700]], 6, 'rgba(255,255,255,.5)');
    floor(1260, '#c79a6b', '#9c6f45', 'rgba(110,70,40,.3)');
    clockFace(980, 300, 60, 10, (t * 2) % 60, Math.floor(t) % 60);
  },
  park(t) {
    sky('#6cc0f0', '#e0f4ff');
    clouds(t);
    for (let i = 0; i < 8; i++) {
      E(-300 + i * 260, 1020, 220, 120);
      F(i % 2 ? '#7cc47f' : '#6ab86d');
    }
    tree(-60, 1080, 1.1);
    tree(960, 1060, 1.2);
    tree(1300, 1070, 1);
    ctx.fillStyle = grad(0, 1000, 0, 1920, [[0, '#84c96e'], [1, '#4f9a49']]);
    ctx.fillRect(-700, 1040, 2500, 900);
    ctx.fillStyle = '#d9c59a';
    B();
    M(300, 1920);
    Bz(420, 1500, 560, 1300, 640, 1050);
    Lt(720, 1050);
    Bz(700, 1300, 760, 1500, 820, 1920);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 20; i++) {
      E(hash(i) * 1400 - 200, 1150 + hash(i + 3) * 700, 6, 6);
      F(['#ff6b6b', '#ffd54a', '#fff'][i % 3]);
    }
  },
  village() {
    sky('#f7c873', '#fde8c2');
    E(820, 520, 90, 90);
    F('rgba(255,170,60,.9)');
    for (let i = 0; i < 6; i++) {
      E(-200 + i * 300, 980, 260, 90);
      F('#8bbf6a');
    }
    ctx.fillStyle = '#7fb2d9';
    ctx.fillRect(-700, 1000, 2500, 70);
    ctx.fillStyle = grad(0, 1070, 0, 1920, [[0, '#9ccc65'], [1, '#689f38']]);
    ctx.fillRect(-700, 1070, 2500, 900);
    RR(60, 830, 300, 240, 6);
    F('#c8955a');
    B();
    M(30, 850);
    Lt(210, 700);
    Lt(390, 850);
    ctx.closePath();
    F('#8d6e3f');
    RR(170, 930, 80, 140, 4);
    F('#5d4025');
    for (const px of [520, 1000]) {
      Ln([[px, 1080], [px + 20, 720]], 16, '#8a6a3d');
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.translate(px + 20, 720);
        ctx.rotate(rad(k * 60 + 10));
        E(0, -60, 16, 70);
        F('#3f8f4a');
        ctx.restore();
      }
    }
  },
  home() {
    ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#e8eef3'], [1, '#d5e0e8']]);
    ctx.fillRect(-700, -700, 2500, 1960);
    floor(1260, '#c9a27a', '#9d7650', 'rgba(120,80,50,.3)');
    windowBox(640, 520, 300, 330);
    RR(620, 500, 340, 16, 8);
    F('#6b4a2d');
    RR(60, 560, 220, 160, 8);
    F('#e9c46a');
    RR(72, 572, 196, 136, 4);
    F('#8ab17d');
    RR(-40, 1000, 520, 200, 30);
    F('#3d5a80');
    RR(-40, 950, 520, 90, 30);
    F('#4f6d94');
    RR(-40, 1180, 30, 80, 6);
    F('#2c3e55');
    RR(450, 1180, 30, 80, 6);
    F('#2c3e55');
    RR(820, 1150, 180, 110, 10);
    F('#8d6748');
    plant(910, 1150, 0.7);
  },
  hospital() {
    ctx.fillStyle = grad(0, 0, 0, 1260, [[0, '#f2f7fa'], [1, '#dde9ef']]);
    ctx.fillRect(-700, -700, 2500, 1960);
    ctx.fillStyle = '#bfe3e0';
    ctx.fillRect(-700, 900, 2500, 360);
    floor(1260, '#e7eef2', '#c3d1d8', 'rgba(150,170,180,.4)');
    RR(470, 400, 140, 140, 20);
    F('#e63946');
    ctx.fillStyle = '#fff';
    ctx.fillRect(522, 425, 36, 90);
    ctx.fillRect(495, 452, 90, 36);
    RR(700, 950, 360, 150, 16);
    F('#fff');
    RR(700, 1100, 360, 30, 8);
    F('#9fb3c8');
    RR(720, 900, 110, 70, 20);
    F('#f4f7fa');
    RR(1040, 1100, 16, 160, 4);
    F('#9fb3c8');
    Ln([[140, 1260], [140, 820]], 8, '#9fb3c8');
    RR(110, 800, 60, 80, 12);
    F('rgba(140,200,240,.8)');
  },
  studio() {
    ctx.fillStyle = grad(0, 0, 0, 1920, [[0, '#121a2b'], [1, '#1e2b45']]);
    ctx.fillRect(-700, -700, 2500, 3300);
  },
};
