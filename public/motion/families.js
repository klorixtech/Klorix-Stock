'use strict';
/* ================================================================
   KLORIX STOCK MOTION ENGINE — MODULE 3: 8 COMMERCIAL FAMILIES & CATALOG
================================================================ */
function sparkle(x, y, r, col) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? r * 0.3 : r;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
}

function iconMotion(an, base, off) {
  let reveal = 1;
  const s = CURK.s;
  switch (an) {
    case 'pop': {
      const k = clamp(s / 0.7);
      const sc = base * (0.82 + 0.18 * easeOutBack(k)) * (1 + 0.02 * Math.sin(ph(0.5, off)));
      ctx.scale(sc, sc);
      break;
    }
    case 'float':
      ctx.translate(0, Math.sin(ph(0.4, off)) * 22);
      ctx.rotate(Math.sin(ph(0.4, off + 0.25)) * 0.05);
      ctx.scale(base, base);
      break;
    case 'bounce': {
      const p = fr(0.8, off);
      const h = Math.sin(Math.PI * p);
      const g = Math.max(0, 1 - h * 5);
      ctx.translate(0, -h * 110 + 190 * base);
      ctx.scale(base * (1 + 0.1 * g), base * (1 - 0.1 * g));
      ctx.translate(0, -190);
      break;
    }
    case 'flip': {
      const c = Math.cos(ph(0.2, off));
      ctx.scale(base * (Math.abs(c) < 0.06 ? 0.06 * Math.sign(c || 1) : c), base);
      break;
    }
    case 'pulse': {
      const sc = base * (1 + 0.05 * Math.pow(Math.max(0, Math.sin(ph(1, off))), 3));
      ctx.scale(sc, sc);
      break;
    }
    case 'orbit': {
      const sc = base * (1 + 0.02 * Math.sin(ph(0.5, off)));
      ctx.scale(sc, sc);
      break;
    }
    case 'wiggle':
      ctx.rotate(Math.sin(ph(2.2, off)) * 0.08 * Math.max(0, Math.sin(ph(0.25, off))));
      ctx.scale(base, base);
      break;
    case 'line_draw':
      reveal = clamp(0.08 + s / (CURK.d * 0.45));
      ctx.translate(0, Math.sin(ph(0.4, off)) * 10);
      ctx.scale(base, base);
      break;
    default:
      ctx.scale(base, base);
  }
  return reveal;
}

function iconBack(an, base, off) {
  if (an === 'still') {
    if (PAL.bg === 'white') {
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.beginPath();
      ctx.arc(0, -10 * base, 330 * base, 0, TAU);
      ctx.fillStyle = PAL.c || PAL.a;
      ctx.fill();
      ctx.globalAlpha = 0.11;
      ctx.beginPath();
      ctx.ellipse(0, 295 * base, 235 * base, 28 * base, 0, 0, TAU);
      ctx.fillStyle = PAL.d;
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  if (an === 'pulse') {
    for (let k = 0; k < 3; k++) {
      const q = fr(0.5, k / 3 + off);
      ctx.beginPath();
      ctx.arc(0, 0, (230 + q * 230) * base, 0, TAU);
      ctx.lineWidth = Math.max(0.5, 18 * (1 - q));
      ctx.strokeStyle = PAL.c;
      ctx.stroke();
    }
  }
  if (an === 'orbit') {
    for (let k = 0; k < 8; k++) {
      const a = ph(0.15, off) + (k * TAU) / 8;
      const x = Math.cos(a) * 330 * base;
      const y = Math.sin(a) * 150 * base;
      if (y < 0) {
        ctx.beginPath();
        ctx.arc(x, y - 20 * base, (12 + (k % 2) * 6) * base, 0, TAU);
        ctx.fillStyle = k % 2 ? PAL.b : PAL.c;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
      }
    }
  }
}

function iconFront(an, base, off) {
  if (an === 'orbit') {
    for (let k = 0; k < 8; k++) {
      const a = ph(0.15, off) + (k * TAU) / 8;
      const x = Math.cos(a) * 330 * base;
      const y = Math.sin(a) * 150 * base;
      if (y >= 0) {
        ctx.beginPath();
        ctx.arc(x, y - 20 * base, (12 + (k % 2) * 6) * base, 0, TAU);
        ctx.fillStyle = k % 2 ? PAL.b : PAL.c;
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
      }
    }
  }
  if (an === 'pop' && CURK.s < 1.3) {
    const q = clamp((CURK.s - 0.15) / 1.1);
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8 + 0.3;
      const r = (240 + q * 120) * base;
      sparkle(Math.cos(a) * r, Math.sin(a) * r, 26 * (1 - q) * base + 1, k % 2 ? PAL.b : PAL.c);
    }
  }
  if (an === 'float' || an === 'wiggle') {
    for (let k = 0; k < 4; k++) {
      const q = fr(0.3, k / 4 + off);
      const a = k * 1.6 + 0.5;
      const r = 280 * base;
      const s = Math.sin(q * Math.PI);
      if (s > 0.05) sparkle(Math.cos(a) * r, Math.sin(a) * r * 0.8, 22 * s * base, k % 2 ? PAL.b : PAL.c);
    }
  }
}

function badgeBack() {
  ctx.beginPath();
  ctx.arc(0, 0, 262, 0, TAU);
  ctx.fillStyle = PAL.l;
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = PAL.a;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 276, 0, TAU);
  ctx.lineWidth = 8;
  ctx.strokeStyle = PAL.d;
  ctx.stroke();
}

const FAM = {};

FAM.icon = (spec) => {
  const names = spec.icons.slice(0, spec.variant === 'trio' ? 3 : 1);
  const n = names.length;
  const badge = spec.variant === 'badge' || spec.style === 'badge';
  const style = spec.style === 'badge' ? 'flat' : spec.style;
  names.forEach((nm, i) => {
    const base = n > 1 ? 0.9 : 1.45;
    const off = i * 0.21;
    ctx.save();
    ctx.translate(960 + (i - (n - 1) / 2) * 580, 540);
    iconBack(spec.anim, base, off);
    ctx.save();
    const rv = iconMotion(spec.anim, base, off);
    if (badge) {
      badgeBack();
      ctx.scale(0.72, 0.72);
    }
    drawIcon(nm, PAL, style, rv);
    ctx.restore();
    iconFront(spec.anim, base, off);
    ctx.restore();
  });
};

FAM.icon_grid = (spec) => {
  const cfg = { grid6: [3, 2], grid8: [4, 2], row4: [4, 1], row3: [3, 1] }[spec.variant] || [3, 2];
  const [cols, rows] = cfg;
  const N = cols * rows;
  const cell = rows === 1 ? 380 : 330;
  const size = rows === 1 ? 300 : 270;
  const names = [];
  for (let i = 0; i < N; i++) names.push(spec.icons[i % spec.icons.length]);
  const hi = Math.floor(fr(1 / (CURK.d / N)) * N) % N;
  names.forEach((nm, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const x = 960 + (c - (cols - 1) / 2) * cell;
    const y = 540 + (r - (rows - 1) / 2) * cell;
    const k = clamp((CURK.s - i * 0.1) / 0.5);
    const pop = 0.85 + 0.15 * easeOutBack(k);
    ctx.save();
    ctx.translate(x, y + Math.sin(ph(0.3, i * 0.11)) * 8);
    ctx.scale(pop, pop);
    const act = i === hi;
    const sc = act ? 1.06 : 1;
    ctx.scale(sc, sc);
    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.24);
    ctx.fillStyle = PAL.l;
    ctx.fill();
    ctx.lineWidth = act ? 14 : 9;
    ctx.strokeStyle = act ? PAL.c : PAL.d;
    ctx.stroke();
    const ic = (size / 420) * 0.82;
    ctx.scale(ic, ic);
    drawIcon(nm, PAL, spec.style === 'badge' ? 'flat' : spec.style, 1);
    ctx.restore();
  });
};

/* --- CHARACTERS --- */
const TYPE_TITLE = {
  young_man: 'Businessman',
  man: 'Young Man',
  old_man: 'Elderly Man',
  woman: 'Young Woman',
  woman_hijab: 'Woman in Hijab',
  boy: 'Boy',
  girl: 'Girl',
  doctor: 'Doctor',
};

const ACT_INFO = {
  walk_cycle: ['Walking Cycle Loop', ['walking', 'walk cycle', 'loop', 'walk', 'pedestrian', 'motion', 'stride']],
  run_cycle: ['Running Cycle Loop', ['running', 'run cycle', 'jogging', 'loop', 'fitness', 'sprint', 'motion']],
  walk_across: ['Walking Through the Scene', ['walking', 'street', 'city life', 'daily life', 'commute', 'pedestrian', 'outdoor']],
  presenter: ['Talking and Presenting', ['presenting', 'talking', 'explaining', 'presentation', 'speaker', 'gesture', 'communication']],
  wave: ['Waving Hello', ['waving', 'hello', 'greeting', 'welcome', 'friendly', 'hi', 'gesture']],
  phone: ['Using Smartphone', ['smartphone', 'phone', 'mobile', 'social media', 'texting', 'online', 'app']],
  think: ['Thinking With Idea Bubble', ['thinking', 'idea', 'thought bubble', 'pondering', 'decision', 'question', 'planning']],
  celebrate: ['Jumping and Celebrating Success', ['celebration', 'success', 'happy', 'jumping', 'winner', 'joy', 'achievement']],
  typing: ['Working on Laptop at Desk', ['working', 'laptop', 'office', 'desk', 'typing', 'remote work', 'freelancer']],
  handshake: ['Business Handshake Deal', ['handshake', 'agreement', 'deal', 'partnership', 'business', 'cooperation', 'teamwork']],
  conversation: ['Two People Talking', ['conversation', 'talking', 'discussion', 'dialogue', 'communication', 'meeting', 'chat']],
  teacher_board: ['Presenting at Whiteboard', ['whiteboard', 'teacher', 'lesson', 'training', 'education', 'explaining', 'presentation']],
};

const SHIRTS_SAFE = ['#4a8ae8', '#e76f51', '#f4a261', '#9b5de5', '#264653', '#e63946', '#3d405b', '#d9527a', '#f2a541', '#6d597a'];

function speakAmt(off) {
  const a = Math.sin(ph(3.1, off));
  const b = Math.sin(ph(5.2, off + 0.3));
  const g = Math.sin(ph(0.35, off));
  return g > -0.2 ? clamp(0.35 + 0.35 * a + 0.25 * b) : 0;
}

function stockPose(act, off = 0, talking = false) {
  const p = P({ smile: 0.5 });
  switch (act) {
    case 'walk': { const g = gait(ph(0.9, off)); p.legs = g.legs; p.arms = g.arms; p.hipH = 340 + g.bob; p.lean = 4; break; }
    case 'run': { const g = gait(ph(1.4, off), true); p.legs = g.legs; p.arms = g.arms; p.hipH = 340 + g.bob; p.lean = 12; p.open = 0.3; p.brow = 0.3; break; }
    case 'talk': { const g = Math.sin(ph(0.6, off)); p.arms = [[-6, 18], [30 + 16 * g, 60 + 24 * g]]; p.smile = 0.6; break; }
    case 'wave': p.arms = [[-6, 14], [160, -20 + 35 * Math.sin(ph(1.4, off))]]; p.smile = 0.9; p.open = 0.25; break;
    case 'phone': p.arms = [[-6, 14], [40, 112]]; p.look = [0.7, 0.9]; p.tilt = 10; p.smile = Math.sin(ph(0.2, off)) > 0.2 ? 0.9 : 0.35; break;
    case 'think': p.arms = [[-10, 60], [35, 138]]; p.look = [0.6, -0.9]; p.tilt = -6; p.brow = 0.4; p.btilt = -0.3; p.smile = 0; break;
    case 'celebrate': {
      const j = Math.abs(Math.sin(ph(0.8, off)));
      p.hipH = 340 + 70 * j;
      p.arms = [[-150, 10], [150, -10]];
      p.legs = [[-10, -40 * j], [10, -40 * j]];
      p.happy = 1;
      p.smile = 1;
      p.open = 0.4;
      p.brow = 0.5;
      break;
    }
    case 'type': {
      const tt = Math.sin(ph(3, off));
      p.hipH = 330;
      p.legs = [[88, -88], [84, -82]];
      p.arms = [[58, 52 + 6 * tt], [64, 46 - 6 * tt]];
      p.look = [0.8, 0.5];
      p.tilt = 6;
      p.smile = 0.35;
      break;
    }
    case 'point': p.arms = [[-6, 14], [100, -15 + 4 * Math.sin(ph(0.5, off))]]; p.smile = 0.6; break;
    case 'handshake': p.arms = [[-6, 14], [86 + 4 * Math.sin(ph(2.5, off)), 2]]; p.lean = 5; p.smile = 0.95; break;
  }
  if (talking) p.open = Math.max(p.open * 0.3, speakAmt(off) * 0.85);
  p.blink = blinkAt(CURK.s, 1 + off * 4);
  return p;
}

function confetti(n = 60) {
  const cols = [PAL.a, PAL.b, PAL.c, PAL.e];
  for (let i = 0; i < n; i++) {
    const x = hash(i) * 1920 + Math.sin(ph(0.3, hash(i + 3))) * 30;
    const y = ((hash(i + 5) + fr(0.25)) % 1) * 1240 - 80;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ph(0.6, hash(i)));
    ctx.scale(1, Math.abs(Math.sin(ph(0.8, hash(i + 2)))) + 0.2);
    ctx.fillStyle = cols[i % 4];
    ctx.fillRect(-10, -6, 20, 12);
    ctx.restore();
  }
}

function thoughtBubble(x, y, icon) {
  const b = 1 + 0.03 * Math.sin(ph(0.6));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(b, b);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = PAL.d;
  ctx.lineWidth = 8;
  for (const [cx, cy, r] of [[-150, 150, 18], [-118, 112, 26]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  for (const [cx, cy, r] of [[-60, 0, 70], [0, -40, 80], [70, -10, 72], [40, 50, 66], [-30, 55, 64]]) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, TAU);
  }
  ctx.stroke();
  ctx.fill();
  ctx.scale(0.36, 0.36);
  drawIcon(icon, PAL, 'flat', 1);
  ctx.restore();
}

function whiteboard(x, y, icons) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5b6573';
  ctx.fillRect(-12, 250, 24, 220);
  ctx.fillRect(-160, 460, 320, 16);
  ctx.beginPath();
  ctx.roundRect(-260, -150, 520, 400, 18);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#5b6573';
  ctx.stroke();
  const vals = [0.45, 0.75, 0.6, 0.9];
  vals.forEach((v, i) => {
    const g = clamp((CURK.s - 0.3 - i * 0.25) / 0.6) * v;
    const h = 200 * g;
    ctx.fillStyle = [PAL.a, PAL.b, PAL.c, PAL.e][i];
    ctx.fillRect(-200 + i * 70, 190 - h, 48, h);
  });
  ctx.fillStyle = PAL.m;
  ctx.beginPath();
  ctx.roundRect(60, -100, 160, 18, 9);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(60, -60, 120, 18, 9);
  ctx.fill();
  ctx.save();
  ctx.translate(140, 90);
  ctx.scale(0.3, 0.3);
  drawIcon(icons[0] || 'chat', PAL, 'flat', 1);
  ctx.restore();
  ctx.restore();
}

FAM.character = (spec) => {
  const ch = spec.character;
  const v = spec.variant;
  const scene = spec.bg === 'scene' ? ch.scene || 'office' : null;
  const lk = makeLook({ type: ch.type, shirt: ch.shirt });
  const lk2 = makeLook({ type: ch.type2 || 'woman_hijab', shirt: ch.shirt2 });
  ctx.save();
  ctx.translate(960, 540);
  ctx.translate(-540, -920);
  if (scene) (BG[scene] || BG.office)(CURK.s);
  const G = 1260;
  const s = 0.72;
  const sh_ = { shadow: !!scene };
  const deskChair = (x) => {
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath();
    ctx.roundRect(x - 130, 880, 220, 300, 40);
    ctx.fill();
  };
  switch (v) {
    case 'walk_cycle': drawPerson(lk, stockPose('walk'), 540, G, s, 1, CURK.s, sh_); break;
    case 'run_cycle': drawPerson(lk, stockPose('run'), 540, G, s, 1, CURK.s, sh_); break;
    case 'walk_across': { const x = -300 + 1900 * CURK.t; drawPerson(lk, stockPose('walk'), x, G, s, 1, CURK.s, sh_); break; }
    case 'presenter': drawPerson(lk, stockPose('talk', 0, true), 540, G, s, 1, CURK.s, sh_); break;
    case 'wave': drawPerson(lk, stockPose('wave'), 540, G, s, 1, CURK.s, sh_); break;
    case 'phone': drawPerson(lk, stockPose('phone'), 540, G, s, 1, CURK.s, Object.assign({ phone: true }, sh_)); break;
    case 'think': drawPerson(lk, stockPose('think'), 440, G, s, 1, CURK.s, sh_); thoughtBubble(760, 520, spec.icons[0] || 'chat'); break;
    case 'celebrate': drawPerson(lk, stockPose('celebrate'), 540, G, s, 1, CURK.s, sh_); break;
    case 'typing': {
      deskChair(480);
      drawPerson(lk, stockPose('type'), 480, G, s, 1, CURK.s, { shadow: false });
      ctx.fillStyle = '#6e4127';
      ctx.beginPath();
      ctx.roundRect(300, 1010, 560, 250, 10);
      ctx.fill();
      ctx.fillStyle = '#8a5634';
      ctx.beginPath();
      ctx.roundRect(280, 990, 600, 34, 8);
      ctx.fill();
      ctx.save();
      ctx.translate(690, 990);
      ctx.fillStyle = '#2b3440';
      ctx.beginPath();
      ctx.moveTo(-70, 0);
      ctx.lineTo(-40, -150);
      ctx.lineTo(70, -150);
      ctx.lineTo(60, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(10, -75, 14, 0, TAU);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(820, 960);
      ctx.scale(0.16, 0.16);
      drawIcon('coffee', PAL, 'flat', 1);
      ctx.restore();
      break;
    }
    case 'handshake':
      drawPerson(lk, stockPose('handshake', 0, true), 335, G, s, 1, CURK.s, sh_);
      drawPerson(lk2, stockPose('handshake', 0.5, true), 745, G, s, -1, CURK.s, sh_);
      break;
    case 'conversation': {
      const a = Math.sin(ph(0.2)) > 0;
      drawPerson(lk, stockPose('talk', 0, a), 320, G, s, 1, CURK.s, sh_);
      drawPerson(lk2, stockPose('talk', 0.5, !a), 760, G, s, -1, CURK.s, sh_);
      break;
    }
    case 'teacher_board':
      whiteboard(780, 620, spec.icons);
      drawPerson(lk, stockPose('point', 0, true), 300, G, s, 1, CURK.s, sh_);
      break;
    default:
      drawPerson(lk, stockPose('talk', 0, true), 540, G, s, 1, CURK.s, sh_);
  }
  ctx.restore();
  if (v === 'celebrate') confetti(70);
};

/* --- INFOGRAPHICS (NO TEXT) --- */
function pill(x, y, w, h, col) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = col;
  ctx.fill();
}
function circleIcon(x, y, r, icon, ring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TAU);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = ring || PAL.d;
  ctx.stroke();
  ctx.scale(r / 300, r / 300);
  drawIcon(icon, PAL, 'flat', 1);
  ctx.restore();
}

FAM.infographic = (spec) => {
  const cols = [PAL.a, PAL.b, PAL.c, PAL.e];
  const R = mulberry32(spec.seed || 1);
  const ic = spec.icons;
  const grow = 0.06 + 0.94 * smooth(CURK.s / (CURK.d * 0.4));
  switch (spec.variant) {
    case 'donut': {
      const vals = [1, 2, 3, 4].map(() => 0.5 + R());
      const tot = vals.reduce((a, b) => a + b, 0);
      let a0 = -Math.PI / 2;
      const act = Math.floor(fr(0.25) * 4);
      vals.forEach((v, i) => {
        const span = (v / tot) * TAU * grow;
        const ex = i === act ? 24 : 0;
        const mid = a0 + span / 2;
        ctx.save();
        ctx.translate(620 + Math.cos(mid) * ex, 540 + Math.sin(mid) * ex);
        ctx.beginPath();
        ctx.arc(0, 0, 300, a0, a0 + span);
        ctx.arc(0, 0, 175, a0 + span, a0, true);
        ctx.closePath();
        ctx.fillStyle = cols[i];
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        ctx.restore();
        a0 += span;
      });
      circleIcon(620, 540, 130, ic[0]);
      vals.forEach((v, i) => {
        const y = 320 + i * 130;
        const w = 420 * clamp((CURK.s - 0.4 - i * 0.2) / 0.8 + 0.1) * (v / 1.5);
        ctx.beginPath();
        ctx.roundRect(1090, y, 70, 70, 16);
        ctx.fillStyle = cols[i];
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        pill(1190, y + 12, Math.max(40, w), 22, i === act ? cols[i] : PAL.m);
        pill(1190, y + 44, 180, 14, PAL.m);
      });
      break;
    }
    case 'rings': {
      [0.92, 0.7, 0.55].forEach((v, i) => {
        const r = 300 - i * 80;
        ctx.beginPath();
        ctx.arc(700, 540, r, 0, TAU);
        ctx.lineWidth = 52;
        ctx.strokeStyle = PAL.m;
        ctx.stroke();
        const g = clamp((CURK.s - i * 0.3) / (CURK.d * 0.45)) * v + 0.04;
        ctx.beginPath();
        ctx.arc(700, 540, r, -Math.PI / 2, -Math.PI / 2 + TAU * g);
        ctx.lineWidth = 40;
        ctx.lineCap = 'round';
        ctx.strokeStyle = cols[i];
        ctx.stroke();
      });
      circleIcon(700, 540, 105, ic[0]);
      for (let i = 0; i < 3; i++) {
        const y = 360 + i * 130;
        circleIcon(1150, y + 35, 48, ic[(i + 1) % ic.length], cols[i]);
        pill(1230, y + 15, 320 * (0.5 + 0.5 * R()), 24, cols[i]);
        pill(1230, y + 50, 200, 14, PAL.m);
      }
      break;
    }
    case 'timeline': {
      const n = 5;
      const x0 = 260;
      const x1 = 1660;
      const y = 540;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x1, y);
      ctx.lineWidth = 22;
      ctx.strokeStyle = PAL.m;
      ctx.stroke();
      const g = clamp(0.05 + CURK.s / (CURK.d * 0.7));
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + (x1 - x0) * g, y);
      ctx.lineWidth = 22;
      ctx.strokeStyle = PAL.a;
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / (n - 1);
        const on = g >= i / (n - 1) - 0.001;
        const k = on ? 1 : 0.82;
        const up = i % 2 === 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(k, k);
        circleIcon(0, 0, 88, ic[i % ic.length], on ? cols[i % 4] : PAL.m);
        ctx.restore();
        const yy = up ? y - 240 : y + 150;
        pill(x - 110, yy, 220, 26, on ? cols[i % 4] : PAL.m);
        pill(x - 80, yy + 44, 160, 16, PAL.m);
        pill(x - 60, yy + 74, 120, 16, PAL.m);
      }
      break;
    }
    case 'flowchart': {
      const pts = [[420, 330], [960, 330], [1500, 330], [1500, 760], [960, 760], [420, 760]];
      const act = Math.floor(fr(1 / CURK.d) * 6);
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[i + 1];
        const on = i <= act;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.strokeStyle = on ? PAL.a : PAL.m;
        ctx.setLineDash([2, 34]);
        ctx.lineWidth = 18;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      pts.forEach(([x, y], i) => {
        const on = i <= act;
        ctx.save();
        ctx.translate(x, y);
        const sc = i === act ? 1.08 : 1;
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.roundRect(-190, -120, 380, 240, 36);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.lineWidth = i === act ? 14 : 9;
        ctx.strokeStyle = on ? cols[i % 4] : PAL.d;
        ctx.stroke();
        ctx.save();
        ctx.translate(-95, 0);
        ctx.scale(0.3, 0.3);
        drawIcon(ic[i % ic.length], PAL, 'flat', 1);
        ctx.restore();
        pill(-20, -40, 170, 24, on ? cols[i % 4] : PAL.m);
        pill(-20, 0, 130, 16, PAL.m);
        pill(-20, 30, 150, 16, PAL.m);
        ctx.restore();
      });
      break;
    }
    case 'hbars': {
      for (let i = 0; i < 5; i++) {
        const y = 200 + i * 150;
        const v = 0.35 + 0.6 * R();
        const w = 1100 * v * clamp(0.05 + (CURK.s - i * 0.15) / (CURK.d * 0.35));
        circleIcon(330, y + 40, 62, ic[i % ic.length], cols[i % 4]);
        pill(430, y + 15, 1100, 50, '#e2e8f0');
        pill(430, y + 15, Math.max(50, w), 50, cols[i % 4]);
        ctx.beginPath();
        ctx.arc(430 + Math.max(50, w) - 25, y + 40, 30 * (1 + 0.1 * Math.sin(ph(1, i * 0.2))), 0, TAU);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = cols[i % 4];
        ctx.stroke();
      }
      break;
    }
    default: {
      const vals = [1, 2, 3, 4, 5].map(() => 0.5 + R());
      const tot = vals.reduce((a, b) => a + b, 0);
      let a0 = -Math.PI / 2;
      const ex = (0.5 + 0.5 * Math.sin(ph(0.25))) * 40;
      vals.forEach((v, i) => {
        const span = (v / tot) * TAU;
        const mid = a0 + span / 2;
        ctx.save();
        ctx.translate(960 + Math.cos(mid) * ex, 540 + Math.sin(mid) * ex);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 330, a0, a0 + span);
        ctx.closePath();
        ctx.fillStyle = [PAL.a, PAL.b, PAL.c, PAL.e, PAL.m][i];
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        ctx.translate(Math.cos(mid) * 210, Math.sin(mid) * 210);
        ctx.scale(0.18, 0.18);
        drawIcon(ic[i % ic.length], PAL, 'flat', 1);
        ctx.restore();
        a0 += span;
      });
    }
  }
};

/* --- LOADERS & UI ELEMENTS --- */
const NUMFONT = "800 {S}px 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif";
function numText(s, x, y, size, col) {
  ctx.font = NUMFONT.replace('{S}', size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.12;
  ctx.strokeStyle = PAL.d;
  ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = col;
  ctx.fillText(s, x, y);
}
function checkMark(x, y, s, col, prog) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([400 * prog, 400]);
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(-20, 52);
  ctx.lineTo(78, -56);
  ctx.lineWidth = 58;
  ctx.strokeStyle = PAL.d;
  ctx.stroke();
  ctx.lineWidth = 36;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.restore();
  ctx.setLineDash([]);
}
function crossMark(x, y, s, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  for (const [w, c] of [[58, PAL.d], [36, col]]) {
    ctx.beginPath();
    ctx.moveTo(-60, -60);
    ctx.lineTo(60, 60);
    ctx.moveTo(60, -60);
    ctx.lineTo(-60, 60);
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  ctx.restore();
}

FAM.loader = (spec) => {
  const D = CURK.d;
  const s = CURK.s;
  switch (spec.variant) {
    case 'ring_percent': {
      const p = smooth(clamp(s / (D * 0.72)));
      const done = clamp((s - D * 0.74) / 0.5);
      ctx.beginPath();
      ctx.arc(960, 540, 250, 0, TAU);
      ctx.lineWidth = 70;
      ctx.strokeStyle = PAL.d;
      ctx.stroke();
      ctx.lineWidth = 52;
      ctx.strokeStyle = PAL.m;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(960, 540, 250, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.002, p));
      ctx.lineCap = 'round';
      ctx.lineWidth = 52;
      ctx.strokeStyle = done > 0 ? PAL.b : PAL.a;
      ctx.stroke();
      if (done <= 0) {
        numText(Math.round(p * 100) + '%', 960, 548, 150, '#ffffff');
      } else {
        const sc = 0.6 + 0.4 * easeOutBack(Math.min(1, done));
        ctx.save();
        ctx.translate(960, 540);
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.arc(0, 0, 180, 0, TAU);
        ctx.fillStyle = PAL.b;
        ctx.fill();
        ctx.lineWidth = 12;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        ctx.restore();
        checkMark(960, 545, 1.3 * sc, '#fff', clamp(done * 1.6));
      }
      break;
    }
    case 'bar_stripes': {
      const p = smooth(clamp(s / (D * 0.8)));
      ctx.beginPath();
      ctx.roundRect(360, 500, 1200, 90, 45);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = PAL.d;
      ctx.stroke();
      const w = Math.max(90, 1180 * p);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(370, 510, w, 70, 35);
      ctx.clip();
      ctx.fillStyle = PAL.a;
      ctx.fillRect(360, 500, 1200, 90);
      ctx.fillStyle = PAL.b;
      const o = fr(1) * 80;
      for (let x = 200; x < 1700; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x + o, 510);
        ctx.lineTo(x + o + 40, 510);
        ctx.lineTo(x + o, 580);
        ctx.lineTo(x + o - 40, 580);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      numText(Math.round(p * 100) + '%', 370 + w, 410, 96, '#ffffff');
      break;
    }
    case 'dots_spinner': {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n - Math.PI / 2;
        const q = fr(0.8, -i / n);
        const r = 14 + 30 * Math.pow(1 - q, 2);
        ctx.beginPath();
        ctx.arc(960 + Math.cos(a) * 220, 540 + Math.sin(a) * 220, r, 0, TAU);
        ctx.fillStyle = [PAL.a, PAL.b, PAL.c][i % 3];
        ctx.fill();
        ctx.lineWidth = 7;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
      }
      break;
    }
    case 'bouncing_dots': {
      for (let i = 0; i < 4; i++) {
        const h = Math.max(0, Math.sin(ph(0.8, -i * 0.12)));
        const y = 600 - h * 200;
        const sq = h < 0.12 ? 1 - (0.12 - h) * 2 : 1;
        ctx.save();
        ctx.translate(660 + i * 200, y);
        ctx.scale(2 - sq, sq);
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, TAU);
        ctx.fillStyle = [PAL.a, PAL.b, PAL.c, PAL.e][i];
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'hourglass': {
      const q = fr(0.25);
      const flip = q > 0.85 ? smooth((q - 0.85) / 0.15) : 0;
      const sand = Math.min(1, q / 0.85);
      ctx.save();
      ctx.translate(960, 540);
      ctx.rotate(flip * Math.PI);
      ctx.fillStyle = PAL.a;
      ctx.strokeStyle = PAL.d;
      ctx.lineWidth = 10;
      for (const y of [-290, 250]) {
        ctx.beginPath();
        ctx.roundRect(-190, y, 380, 40, 14);
        ctx.fill();
        ctx.stroke();
      }
      const glass = () => {
        ctx.beginPath();
        ctx.moveTo(-150, -250);
        ctx.lineTo(150, -250);
        ctx.bezierCurveTo(150, -90, 30, -40, 26, 0);
        ctx.bezierCurveTo(30, 40, 150, 90, 150, 250);
        ctx.lineTo(-150, 250);
        ctx.bezierCurveTo(-150, 90, -30, 40, -26, 0);
        ctx.bezierCurveTo(-30, -40, -150, -90, -150, -250);
        ctx.closePath();
      };
      glass();
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.save();
      glass();
      ctx.clip();
      ctx.fillStyle = PAL.b;
      const top = (1 - sand) * 200;
      ctx.fillRect(-160, -20 - top, 320, top);
      const bot = sand * 200;
      ctx.fillRect(-160, 250 - bot, 320, bot);
      if (sand < 1) ctx.fillRect(-6, -20, 12, 270 - bot);
      ctx.restore();
      glass();
      ctx.lineWidth = 12;
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'tick_cross': {
      const red = '#ef4444';
      const grn = PAL.bg === 'green' ? '#22d3ee' : '#22c55e';
      const q = fr(0.25);
      const left = q < 0.5;
      const k = easeOutBack(clamp(((q % 0.5) / 0.5) * 4));
      const shake = left ? Math.sin(q * 80) * 14 * Math.max(0, 1 - (q % 0.5) * 6) : 0;
      for (const [x, col, isX] of [[620, red, true], [1300, grn, false]]) {
        const act = isX === left;
        const sc = act ? 0.85 + 0.25 * k : 0.85;
        ctx.save();
        ctx.translate(x + (isX ? shake : 0), 540 - (act && !isX ? Math.sin(Math.min(1, (q % 0.5) * 4) * Math.PI) * 40 : 0));
        ctx.scale(sc, sc);
        ctx.beginPath();
        ctx.arc(0, 0, 210, 0, TAU);
        ctx.fillStyle = act ? col : sh(col, 0.55);
        ctx.fill();
        ctx.lineWidth = 14;
        ctx.strokeStyle = PAL.d;
        ctx.stroke();
        if (isX) crossMark(0, 0, 1.3, '#fff');
        else checkMark(0, 6, 1.5, '#fff', 1);
        ctx.restore();
      }
      break;
    }
    case 'countdown': {
      const N = Math.min(10, Math.max(3, Math.floor(D) - 1));
      const idx = Math.min(N, Math.floor(s));
      const loc = s - Math.floor(s);
      ctx.beginPath();
      ctx.arc(960, 540, 260, 0, TAU);
      ctx.fillStyle = PAL.a;
      ctx.fill();
      ctx.lineWidth = 14;
      ctx.strokeStyle = PAL.d;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(960, 540);
      ctx.arc(960, 540, 232, -Math.PI / 2, -Math.PI / 2 + TAU * loc);
      ctx.closePath();
      ctx.fillStyle = sh(PAL.a, 1.25);
      ctx.fill();
      if (idx < N) {
        const sc = 1 + 0.15 * (1 - Math.min(1, loc * 4));
        ctx.save();
        ctx.translate(960, 550);
        ctx.scale(sc, sc);
        numText(String(N - idx), 0, 0, 260, '#fff');
        ctx.restore();
      } else {
        checkMark(960, 550, 1.6, '#fff', clamp(loc * 2));
      }
      break;
    }
    default:
      ctx.save();
      ctx.translate(960, 540);
      ctx.scale(1.6, 1.6);
      CUSTOM.toggle(PAL, 'flat');
      ctx.restore();
  }
};

/* --- TRANSITIONS --- */
FAM.transition = (spec) => {
  const t = CURK.t;
  const cols = [PAL.a, PAL.b, PAL.c];
  const cover = (k) => smooth((t - 0.1 - k * 0.06) / 0.32);
  const reveal = (k) => smooth((t - 0.52 - k * 0.06) / 0.32);
  switch (spec.variant) {
    case 'circle_wipe':
      for (let k = 0; k < 3; k++) {
        const r1 = cover(k) * 1200;
        const r0 = reveal(2 - k) * 1200;
        if (r1 <= 0) continue;
        ctx.beginPath();
        ctx.arc(960, 540, r1, 0, TAU);
        if (r0 > 0) ctx.arc(960, 540, r0, 0, TAU, true);
        ctx.fillStyle = cols[k];
        ctx.fill('evenodd');
      }
      break;
    case 'liquid':
      for (let k = 0; k < 3; k++) {
        const c = cover(k);
        const r = reveal(2 - k);
        const top = 1180 - c * 1400;
        const bot = 1180 - r * 1400;
        ctx.beginPath();
        ctx.moveTo(0, Math.max(top, -200));
        for (let x = 0; x <= 1920; x += 40) ctx.lineTo(x, top + Math.sin(x / 160 + ph(0.5, k * 0.2)) * 40);
        ctx.lineTo(1920, Math.max(bot, -300));
        for (let x = 1920; x >= 0; x -= 40) ctx.lineTo(x, (r > 0 ? bot : 1300) + Math.sin(x / 160 + ph(0.5, k * 0.2 + 0.5)) * 40);
        ctx.closePath();
        ctx.fillStyle = cols[k];
        ctx.fill();
      }
      break;
    case 'stripes':
      for (let i = 0; i < 8; i++) {
        const k = (i / 8) * 0.6;
        const c = smooth((t - 0.1 - k * 0.3) / 0.25);
        const r = smooth((t - 0.55 - k * 0.3) / 0.25);
        const y0 = -1100 + c * 1100 + r * 1100;
        ctx.fillStyle = cols[i % 3];
        ctx.fillRect(i * 240, y0, 242, 1090);
      }
      break;
    case 'burst': {
      ctx.save();
      ctx.translate(960, 540);
      ctx.rotate(t * 2);
      for (let k = 0; k < 3; k++) {
        const R = (cover(k) - reveal(2 - k) > 0 ? cover(k) : 0) * 1500;
        if (R <= 0) continue;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          const rr = i % 2 ? R * 0.6 : R;
          const a = (i * TAU) / 16;
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        if (reveal(2 - k) > 0) {
          const h = reveal(2 - k) * 1500;
          for (let i = 15; i >= 0; i--) {
            const rr = i % 2 ? h * 0.6 : h;
            const a = (i * TAU) / 16;
            if (i === 15) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
        }
        ctx.fillStyle = cols[k];
        ctx.fill('evenodd');
      }
      ctx.restore();
      break;
    }
    default:
      for (let i = 0; i < 5; i++) {
        const c = smooth((t - 0.1 - i * 0.04) / 0.3);
        const r = smooth((t - 0.55 - i * 0.04) / 0.3);
        const x = -900 + c * 1300 + r * 1500;
        ctx.save();
        ctx.translate(x + i * 260, 540);
        ctx.transform(1, 0, -0.45, 1, 0, 0);
        ctx.fillStyle = cols[i % 3];
        ctx.fillRect(-200, -600, 560, 1200);
        ctx.restore();
      }
  }
};

/* --- LANDSCAPES (SEAMLESS FULL SCENES) --- */
function wrapX(x, w) { return ((x % w) + w) % w; }
function cloud(x, y, s, col) {
  ctx.fillStyle = col;
  for (const [dx, dy, r] of [[0, 0, 50], [50, -22, 62], [110, 0, 48], [55, 12, 55]]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
    ctx.fill();
  }
}
function mountains(y, amp, col, seed, n = 6) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, 1080);
  for (let i = 0; i <= n * 2; i++) {
    const x = (i * 1920) / (n * 2);
    const h = i % 2 ? amp * (0.6 + 0.4 * hash(seed + i)) : amp * 0.15 * hash(seed + i * 3);
    ctx.lineTo(x, y - h);
  }
  ctx.lineTo(1920, 1080);
  ctx.closePath();
  ctx.fill();
}

const LAND = {
  mountains() {
    const day = 0.5 - 0.5 * Math.cos(ph(1 / CURK.d));
    const a = ph(1 / CURK.d) - Math.PI / 2;
    const top = mixc('#0b1d3a', '#4aa8f0', day);
    const bot = mixc('#30254f', '#d7f0ff', day);
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    if (day < 0.6) {
      for (let i = 0; i < 80; i++) {
        ctx.fillStyle = `rgba(255,255,255,${(0.6 - day) * 1.6 * (0.5 + 0.5 * Math.sin(ph(0.5, hash(i))))})`;
        ctx.fillRect(hash(i) * 1920, hash(i + 9) * 600, 3, 3);
      }
    }
    const sx = 960 + Math.cos(a) * 800;
    const sy = 820 + Math.sin(a) * 700;
    ctx.beginPath();
    ctx.arc(sx, sy, 70, 0, TAU);
    ctx.fillStyle = '#ffd56b';
    ctx.fill();
    const mx = 960 - Math.cos(a) * 800;
    const my = 820 - Math.sin(a) * 700;
    ctx.beginPath();
    ctx.arc(mx, my, 54, 0, TAU);
    ctx.fillStyle = '#eef2ff';
    ctx.fill();
    for (let i = 0; i < 4; i++) cloud(wrapX(hash(i) * 1920 + fr(0.05) * 1920, 2300) - 200, 150 + i * 60, 0.9 + hash(i + 2) * 0.6, `rgba(255,255,255,${0.35 + 0.5 * day})`);
    mountains(560, 300, mixc('#3b4a7a', PAL.a, 0.35 * day + 0.1), 3, 5);
    mountains(700, 260, mixc('#26335a', PAL.b, 0.3 * day + 0.1), 7, 7);
    mountains(840, 200, mixc('#1a2340', PAL.c, 0.25 * day + 0.1), 11, 9);
    ctx.fillStyle = mixc('#121a30', '#2f6b3f', day);
    ctx.fillRect(0, 940, 1920, 140);
    for (let i = 0; i < 14; i++) {
      const x = hash(i + 30) * 1920;
      const h = 80 + hash(i + 40) * 80;
      ctx.fillStyle = mixc('#0d1426', '#1f4d2c', day);
      ctx.beginPath();
      ctx.moveTo(x, 960 - h);
      ctx.lineTo(x + 36, 960);
      ctx.lineTo(x - 36, 960);
      ctx.closePath();
      ctx.fill();
    }
  },
  ocean() {
    const g = ctx.createLinearGradient(0, 0, 0, 640);
    g.addColorStop(0, '#5fb3ec');
    g.addColorStop(1, '#fde8c2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 640);
    ctx.beginPath();
    ctx.arc(1380, 470, 90, 0, TAU);
    ctx.fillStyle = '#ffcf6b';
    ctx.fill();
    for (let i = 0; i < 4; i++) cloud(wrapX(hash(i) * 1920 + fr(0.06) * 1920, 2300) - 200, 120 + i * 55, 1 + hash(i) * 0.5, 'rgba(255,255,255,.9)');
    const layers = [['#3aa0d8', 620, 18], ['#2b86c2', 700, 24], ['#1f6fa6', 800, 30], ['#175a88', 920, 36]];
    layers.forEach(([c, y, a], k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, 1080);
      for (let x = 0; x <= 1920; x += 24) ctx.lineTo(x, y + Math.sin(x / (140 + k * 30) + ph(0.25 * (k + 1))) * a);
      ctx.lineTo(1920, 1080);
      ctx.closePath();
      ctx.fill();
      if (k === 1) {
        const bx = wrapX(200 + fr(0.06) * 1920, 2200) - 140;
        const by = y + Math.sin(bx / 170 + ph(0.5)) * 24;
        ctx.save();
        ctx.translate(bx, by - 10);
        ctx.rotate(Math.sin(ph(0.5)) * 0.06);
        ctx.fillStyle = '#8a5634';
        ctx.beginPath();
        ctx.moveTo(-80, 0);
        ctx.lineTo(80, 0);
        ctx.lineTo(60, 30);
        ctx.lineTo(-60, 30);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(0, -150);
        ctx.lineTo(70, -10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PAL.c;
        ctx.beginPath();
        ctx.moveTo(-6, -10);
        ctx.lineTo(-6, -120);
        ctx.lineTo(-60, -10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
    for (let i = 0; i < 3; i++) {
      const x = wrapX(hash(i + 5) * 1920 + fr(0.1) * 1920, 2100) - 90;
      const y = 200 + i * 50 + Math.sin(ph(1, i * 0.3)) * 10;
      const w = Math.sin(ph(2, i * 0.3)) * 10;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + w);
      ctx.quadraticCurveTo(x - 10, y - 8, x, y);
      ctx.quadraticCurveTo(x + 10, y - 8, x + 22, y + w);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#2b3440';
      ctx.stroke();
    }
  },
  rain_forest() {
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, '#3d4f63');
    g.addColorStop(1, '#7f93a6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    const flash = fr(1 / CURK.d) > 0.48 && fr(1 / CURK.d) < 0.5;
    if (flash) {
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.fillRect(0, 0, 1920, 1080);
    }
    for (let i = 0; i < 5; i++) cloud(wrapX(hash(i) * 1920 + fr(0.04) * 1920, 2300) - 200, 90 + i * 30, 1.5, 'rgba(70,85,105,.9)');
    for (let row = 0; row < 3; row++) {
      const y = 650 + row * 140;
      const col = ['#2f5d4a', '#25503f', '#1b3d30'][row];
      for (let i = 0; i < 12; i++) {
        const x = i * 180 + ((row * 60) % 180) - 40 + Math.sin(ph(0.3, i * 0.1)) * 3;
        ctx.fillStyle = '#3e2c22';
        ctx.fillRect(x - 10, y, 20, 200);
        ctx.fillStyle = col;
        for (const [dy, r] of [[-40, 90], [-120, 70], [-190, 48]]) {
          ctx.beginPath();
          ctx.moveTo(x - r, y + dy + 40);
          ctx.lineTo(x, y + dy - r);
          ctx.lineTo(x + r, y + dy + 40);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(200,220,240,.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 220; i++) {
      const x = hash(i) * 2000;
      const y = wrapX(hash(i + 3) * 1200 + fr(1.5, hash(i)) * 1200, 1200) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 10, y + 40);
      ctx.stroke();
    }
  },
  snow_village() {
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, '#0f1d3d');
    g.addColorStop(1, '#3b5b8c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.beginPath();
    ctx.arc(1500, 220, 70, 0, TAU);
    ctx.fillStyle = '#eef2ff';
    ctx.fill();
    mountains(700, 260, '#2c4a75', 5, 6);
    ctx.fillStyle = '#e8f0fa';
    ctx.beginPath();
    ctx.moveTo(0, 1080);
    ctx.lineTo(0, 840);
    ctx.quadraticCurveTo(600, 780, 1100, 860);
    ctx.quadraticCurveTo(1500, 920, 1920, 830);
    ctx.lineTo(1920, 1080);
    ctx.closePath();
    ctx.fill();
    [[300, 820, 1], [700, 840, 1.2], [1200, 860, 1], [1600, 830, 0.9]].forEach(([x, y, s], i) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = [PAL.a, PAL.b, PAL.c, PAL.e][i];
      ctx.fillRect(-110, -140, 220, 150);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(-140, -130);
      ctx.lineTo(0, -250);
      ctx.lineTo(140, -130);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd56b';
      ctx.fillRect(-70, -100, 50, 45);
      ctx.fillRect(25, -100, 50, 45);
      ctx.fillStyle = '#5b4030';
      ctx.fillRect(-20, -60, 40, 70);
      ctx.fillStyle = '#7a5a48';
      ctx.fillRect(60, -240, 30, 70);
      for (let k = 0; k < 4; k++) {
        const q = fr(0.3, k / 4 + i * 0.1);
        ctx.fillStyle = `rgba(220,230,240,${0.6 * (1 - q)})`;
        ctx.beginPath();
        ctx.arc(75 + Math.sin(q * 6) * 14, -250 - q * 160, 14 + q * 24, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    });
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 180; i++) {
      const x = wrapX(hash(i) * 1920 + Math.sin(ph(0.3, hash(i + 1))) * 40, 1920);
      const y = wrapX(hash(i + 2) * 1150 + fr(0.3, hash(i + 4)) * 1150, 1150) - 40;
      ctx.beginPath();
      ctx.arc(x, y, 2 + hash(i + 6) * 4, 0, TAU);
      ctx.fill();
    }
  },
  desert() {
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, '#f6a35f');
    g.addColorStop(0.6, '#fcd9a6');
    g.addColorStop(1, '#fcd9a6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.beginPath();
    ctx.arc(960, 560, 200, 0, TAU);
    ctx.fillStyle = 'rgba(255,236,170,.9)';
    ctx.fill();
    for (let i = 0; i < 3; i++) cloud(wrapX(hash(i) * 1920 + fr(0.05) * 1920, 2300) - 200, 160 + i * 60, 1.2, 'rgba(255,240,225,.8)');
    [[700, '#e9a861', 120], [820, '#d98f4e', 100], [930, '#c97b3c', 80]].forEach(([y, c, a], k) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, 1080);
      for (let x = 0; x <= 1920; x += 30) ctx.lineTo(x, y + Math.sin(x / (300 - k * 50) + k * 2) * a * 0.4);
      ctx.lineTo(1920, 1080);
      ctx.closePath();
      ctx.fill();
    });
    for (const [x, y, s] of [[380, 860, 1], [1500, 900, 1.2]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = '#3f8f4a';
      ctx.beginPath();
      ctx.roundRect(-22, -220, 44, 240, 22);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-80, -150, 30, 90, 15);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-80, -80, 60, 26, 13);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(50, -190, 30, 90, 15);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(20, -120, 60, 26, 13);
      ctx.fill();
      ctx.restore();
    }
    const tx = wrapX(fr(0.12) * 2300, 2300) - 200;
    const ty = 960 - Math.abs(Math.sin(ph(1.2))) * 40;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ph(0.8));
    ctx.strokeStyle = '#8a5634';
    ctx.lineWidth = 5;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.arc(0, 0, 30 + k * 3, k, k + 4);
      ctx.stroke();
    }
    ctx.restore();
  },
  city_night() {
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, '#0b1230');
    g.addColorStop(1, '#2a2f6b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(ph(0.5, hash(i)))})`;
      ctx.fillRect(hash(i) * 1920, hash(i + 9) * 500, 3, 3);
    }
    ctx.beginPath();
    ctx.arc(1550, 200, 80, 0, TAU);
    ctx.fillStyle = '#fdf6d8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1585, 180, 80, 0, TAU);
    ctx.fillStyle = '#0f1838';
    ctx.fill();
    for (let layer = 0; layer < 2; layer++) {
      let x = -40;
      let i = 0;
      while (x < 1960) {
        const w = 110 + hash(i + layer * 50) * 120;
        const h = (layer ? 260 : 380) + hash(i + 7 + layer * 30) * (layer ? 260 : 300);
        const base = layer ? 900 : 860;
        ctx.fillStyle = layer ? '#1a2150' : '#262d63';
        ctx.fillRect(x, base - h, w, h);
        for (let wy = base - h + 24; wy < base - 20; wy += 42) {
          for (let wx = x + 16; wx < x + w - 26; wx += 34) {
            const on = Math.sin(ph(0.15, hash(wx * 7 + wy))) + hash(wx + wy) > 0.6;
            ctx.fillStyle = on ? '#ffd56b' : 'rgba(255,255,255,.08)';
            ctx.fillRect(wx, wy, 16, 22);
          }
        }
        x += w + 8;
        i++;
      }
    }
    ctx.fillStyle = '#14182e';
    ctx.fillRect(0, 900, 1920, 180);
    ctx.fillStyle = '#ffd56b';
    for (let x = 0; x < 1920; x += 160) ctx.fillRect(x + wrapX(-fr(0.5) * 160, 160), 985, 80, 8);
    for (let k = 0; k < 4; k++) {
      const dir = k % 2 ? 1 : -1;
      const x = wrapX(hash(k) * 2300 + dir * fr(0.15, k * 0.1) * 2300, 2300) - 200;
      const y = k % 2 ? 950 : 1030;
      ctx.fillStyle = [PAL.a, PAL.b, PAL.c, PAL.e][k];
      ctx.beginPath();
      ctx.roundRect(x - 80, y - 40, 160, 46, 14);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x - 45, y - 70, 90, 40, 12);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(x - 45, y + 8, 16, 0, TAU);
      ctx.arc(x + 45, y + 8, 16, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff7b0';
      ctx.fillRect(dir > 0 ? x + 70 : x - 80, y - 28, 12, 10);
    }
  },
};

FAM.landscape = (spec) => {
  (LAND[spec.variant] || LAND.mountains)();
};

/* --- MOTION BACKGROUNDS --- */
const BGV = {
  bokeh() {
    const g = ctx.createLinearGradient(0, 0, 1920, 1080);
    g.addColorStop(0, sh(PAL.a, 0.6));
    g.addColorStop(1, sh(PAL.b, 0.5));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    for (let i = 0; i < 40; i++) {
      const r = 30 + hash(i) * 110;
      const x = wrapX(hash(i + 1) * 1920 + Math.sin(ph(0.1, hash(i + 2))) * 120, 1920);
      const y = wrapX(hash(i + 3) * 1080 - fr(0.1, hash(i + 4)) * 1280, 1280) - 100;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, sh([PAL.c, PAL.e, PAL.l][i % 3], 1, 0.35));
      gg.addColorStop(1, sh([PAL.c, PAL.e, PAL.l][i % 3], 1, 0));
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  },
  geo_float() {
    ctx.fillStyle = PAL.l;
    ctx.fillRect(0, 0, 1920, 1080);
    const cols = [PAL.a, PAL.b, PAL.c, PAL.e];
    for (let i = 0; i < 26; i++) {
      const x = hash(i) * 1920 + Math.sin(ph(0.12, hash(i + 1))) * 60;
      const y = wrapX(hash(i + 2) * 1300 - fr(0.12, hash(i + 3)) * 1300, 1300) - 110;
      const r = 26 + hash(i + 4) * 44;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ph(0.1, hash(i + 5)));
      ctx.lineWidth = 12;
      ctx.strokeStyle = cols[i % 4];
      ctx.fillStyle = cols[(i + 1) % 4];
      const k = i % 4;
      ctx.beginPath();
      if (k === 0) { ctx.arc(0, 0, r, 0, TAU); ctx.fill(); }
      else if (k === 1) { ctx.moveTo(0, -r); ctx.lineTo(r, r); ctx.lineTo(-r, r); ctx.closePath(); ctx.stroke(); }
      else if (k === 2) { ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(0, -r); ctx.lineTo(0, r); ctx.stroke(); }
      else { ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }
  },
  waves() {
    const g = ctx.createLinearGradient(0, 0, 0, 1080);
    g.addColorStop(0, sh(PAL.a, 0.5));
    g.addColorStop(1, sh(PAL.a, 0.9));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1920, 1080);
    for (let k = 0; k < 5; k++) {
      ctx.fillStyle = sh([PAL.b, PAL.c, PAL.e, PAL.a, PAL.b][k], 1, 0.35 + k * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, 1080);
      for (let x = 0; x <= 1920; x += 20) ctx.lineTo(x, 520 + k * 90 + Math.sin(x / (220 + k * 40) + ph(0.15 * (k + 1))) * 60);
      ctx.lineTo(1920, 1080);
      ctx.closePath();
      ctx.fill();
    }
  },
  network() {
    ctx.fillStyle = sh(PAL.a, 0.3);
    ctx.fillRect(0, 0, 1920, 1080);
    const pts = [];
    for (let i = 0; i < 46; i++) {
      pts.push([
        wrapX(hash(i) * 1920 + Math.sin(ph(0.1, hash(i + 1))) * 90, 1920),
        wrapX(hash(i + 2) * 1080 + Math.cos(ph(0.1, hash(i + 3))) * 70, 1080),
      ]);
    }
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < 260) {
          ctx.strokeStyle = sh(PAL.c, 1, (1 - d / 260) * 0.6);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(...pts[i]);
          ctx.lineTo(...pts[j]);
          ctx.stroke();
        }
      }
    }
    pts.forEach(([x, y], i) => {
      ctx.fillStyle = i % 3 ? PAL.b : PAL.l;
      ctx.beginPath();
      ctx.arc(x, y, 4 + hash(i) * 5, 0, TAU);
      ctx.fill();
    });
  },
  confetti() {
    ctx.fillStyle = sh(PAL.a, 0.35);
    ctx.fillRect(0, 0, 1920, 1080);
    confetti(140);
  },
};

FAM.background = (spec) => {
  (BGV[spec.variant] || BGV.bokeh)();
};

/* --- AI FREEFORM CODE (EXPERIMENTAL) --- */
const Easing = {
  clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  easeOutBack: (x) => 0.75 + 0.25 * Math.max(0, easeOutBack(x)),
  easeInBack: (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 0.75 + 0.25 * Math.max(0, c3 * x * x * x - c1 * x * x);
  },
  easeInOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
};

let customDrawFunction = null;
let customDrawMode = 'topleft'; // 'topleft' (standard WxH) or 'center' (origin 0,0)
FAM.ai_code = () => {
  if (!customDrawFunction) {
    ctx.save();
    ctx.translate(960, 540);
    ctx.scale(1.2, 1.2);
    drawIcon('robot', PAL, 'flat', 1);
    ctx.restore();
    return;
  }
  ctx.save();
  if (customDrawMode === 'center') {
    ctx.translate(960, 540);
  }
  try {
    customDrawFunction(
      ctx,
      1920,
      1080,
      Math.max(0.035, Math.min(0.965, CURK.t)),
      CURK.d,
      { primary: PAL.a, secondary: PAL.b, accent: PAL.c },
      Easing
    );
  } catch (e) {
    console.error('Freeform draw error:', e);
  }
  ctx.restore();
};

/* ================================================================
   CATALOG, PALETTES, NORMALIZATION & LOCAL SPEC ENGINE
================================================================ */
const VARIANTS = {
  icon: ['single', 'badge', 'trio'],
  icon_grid: ['grid6', 'grid8', 'row4', 'row3'],
  character: ALL_ACTS,
  infographic: ['donut', 'rings', 'timeline', 'flowchart', 'hbars', 'pie'],
  loader: ['ring_percent', 'bar_stripes', 'dots_spinner', 'bouncing_dots', 'hourglass', 'tick_cross', 'countdown', 'toggle'],
  transition: ['circle_wipe', 'liquid', 'stripes', 'burst', 'panels'],
  landscape: Object.keys(LAND),
  background: Object.keys(BGV),
  ai_code: ['custom'],
};

const STYLES = ['flat', 'glossy', 'line', 'neon', 'badge'];
const ANIMS = ['pop', 'float', 'bounce', 'flip', 'pulse', 'orbit', 'wiggle', 'line_draw'];
const SCENES_OK = ['office', 'street', 'park', 'home', 'hospital', 'classroom', 'village', 'boss_room', 'bedroom'];
const CHAR_TYPES = Object.keys(TYPE_TITLE);
const ANIM_WORD = {
  pop: 'Pop Up',
  float: 'Floating',
  bounce: 'Bouncing',
  flip: 'Flipping',
  pulse: 'Pulsing',
  orbit: 'Orbiting',
  wiggle: 'Wiggle',
  line_draw: 'Line Drawing',
};

const VAR_INFO = {
  infographic: {
    donut: ['Animated Donut Chart Infographic', ['donut chart', 'pie chart', 'statistics', 'data', 'report', 'analytics', 'percentage']],
    rings: ['Progress Rings Infographic', ['progress ring', 'circular chart', 'kpi', 'dashboard', 'goals', 'statistics', 'data']],
    timeline: ['Timeline Steps Infographic', ['timeline', 'steps', 'process', 'roadmap', 'milestone', 'history', 'stages']],
    flowchart: ['Process Flowchart Infographic', ['flowchart', 'process', 'workflow', 'steps', 'diagram', 'strategy', 'planning']],
    hbars: ['Horizontal Bar Chart Infographic', ['bar chart', 'comparison', 'statistics', 'ranking', 'data', 'report', 'analytics']],
    pie: ['Exploding Pie Chart Infographic', ['pie chart', 'segments', 'market share', 'statistics', 'data', 'report', 'business']],
  },
  loader: {
    ring_percent: ['Circular Loading 0 to 100 Percent Complete', ['loading', 'progress', 'percent', 'download', 'complete', 'success', 'loading screen']],
    bar_stripes: ['Striped Progress Bar Loading', ['progress bar', 'loading bar', 'download', 'upload', 'percent', 'installing', 'waiting']],
    dots_spinner: ['Loading Spinner Dots Loop', ['spinner', 'loading', 'buffering', 'waiting', 'preloader', 'processing', 'loop']],
    bouncing_dots: ['Bouncing Dots Loader Loop', ['loading dots', 'bouncing', 'preloader', 'waiting', 'typing', 'buffering', 'loop']],
    hourglass: ['Hourglass Sand Timer Loop', ['hourglass', 'sand timer', 'waiting', 'time', 'deadline', 'countdown', 'patience']],
    tick_cross: ['Red Cross and Green Tick Marks', ['check mark', 'cross mark', 'right and wrong', 'yes no', 'correct', 'incorrect', 'approve reject']],
    countdown: ['Countdown Timer With Success Check', ['countdown', 'timer', 'seconds', 'start', 'launch', 'numbers', 'count down']],
    toggle: ['Toggle Switch On and Off', ['toggle', 'switch', 'on off', 'button', 'settings', 'control', 'interface']],
  },
  transition: {
    circle_wipe: ['Circle Wipe Transition', ['transition', 'circle wipe', 'shape transition', 'reveal', 'intro', 'scene change', 'overlay']],
    liquid: ['Liquid Wave Transition', ['liquid transition', 'wave wipe', 'fluid', 'reveal', 'scene change', 'overlay', 'intro']],
    stripes: ['Vertical Stripes Transition', ['stripes transition', 'wipe', 'slide', 'reveal', 'scene change', 'overlay', 'intro']],
    burst: ['Starburst Shape Transition', ['burst transition', 'starburst', 'shape wipe', 'reveal', 'pop', 'overlay', 'intro']],
    panels: ['Diagonal Panels Slide Transition', ['panel transition', 'diagonal wipe', 'slide', 'reveal', 'scene change', 'overlay', 'intro']],
  },
  landscape: {
    mountains: ['Mountain Landscape Day to Night Cycle', ['mountains', 'day to night', 'sunrise', 'sunset', 'landscape', 'nature', 'time lapse']],
    ocean: ['Ocean Waves With Sailing Boat', ['ocean', 'sea', 'waves', 'sailboat', 'beach', 'summer', 'seascape']],
    rain_forest: ['Rainy Forest Storm Weather', ['rain', 'forest', 'storm', 'weather', 'rainy day', 'trees', 'monsoon']],
    snow_village: ['Snowy Winter Village Night', ['snow', 'winter', 'village', 'christmas', 'snowfall', 'cozy', 'night']],
    desert: ['Desert Sunset With Cactus', ['desert', 'sunset', 'cactus', 'dunes', 'hot', 'sand', 'dry']],
    city_night: ['City Skyline at Night Traffic', ['city', 'skyline', 'night', 'traffic', 'urban', 'downtown', 'buildings']],
  },
  background: {
    bokeh: ['Soft Bokeh Lights Background Loop', ['bokeh', 'lights', 'glow', 'background', 'festive', 'blur', 'abstract']],
    geo_float: ['Floating Geometric Shapes Background', ['geometric', 'shapes', 'memphis', 'background', 'pattern', 'playful', 'modern']],
    waves: ['Layered Waves Gradient Background', ['waves', 'gradient', 'background', 'smooth', 'layers', 'calm', 'modern']],
    network: ['Connected Network Nodes Background', ['network', 'connection', 'nodes', 'technology', 'data', 'internet', 'digital']],
    confetti: ['Falling Confetti Celebration Background', ['confetti', 'celebration', 'party', 'festive', 'background', 'birthday', 'event']],
  },
};

function buildMeta(spec) {
  const nUse = spec.family === 'icon' ? (spec.variant === 'trio' ? 3 : 1) : spec.family === 'icon_grid' ? 4 : 3;
  const ic = spec.icons.slice(0, nUse).map((n) => ICON[n] || ICON.rocket);
  let title = '';
  let kw = [];
  const fam = spec.family;
  if (fam === 'icon') {
    title =
      spec.variant === 'trio'
        ? `${ic.slice(0, 3).map((i) => i.t.split(' ')[0]).join(' ')} Icons ${ANIM_WORD[spec.anim]} Animation`
        : `${ic[0].t} Icon ${ANIM_WORD[spec.anim]} Animation`;
    kw = [...ic.flatMap((i) => i.k), 'icon', 'animated icon', 'symbol', 'sign', spec.style + ' icon', ANIM_WORD[spec.anim].toLowerCase(), 'motion graphics', '2d animation', 'vector', 'cartoon', 'simple', 'design element'];
  } else if (fam === 'icon_grid') {
    const c = (CATS.find((item) => item[0] === spec.cat) || ['', 'Icons'])[1];
    title = `${c} Animated Icon Set Collection`;
    kw = [...ic.flatMap((i) => i.k.slice(0, 4)), 'icon set', 'icons', 'collection', 'pack', 'animated icons', 'set of icons', 'ui', 'web icons', 'symbols', 'motion graphics', 'flat design'];
  } else if (fam === 'character') {
    const ch = spec.character;
    const a = ACT_INFO[spec.variant] || ACT_INFO.presenter;
    title = `${TYPE_TITLE[ch.type] || 'Person'} ${a[0]} Flat Character`;
    kw = [...a[1], (TYPE_TITLE[ch.type] || 'person').toLowerCase(), 'character', 'cartoon character', 'flat character', '2d animation', 'people', 'person', 'lifestyle', 'illustration', 'animated character', 'motion graphics', ch.scene && spec.bg === 'scene' ? ch.scene : 'isolated'];
  } else if (fam === 'ai_code') {
    title = spec.titleBase || 'Animated Vector Graphic';
    kw = spec.keywords || [];
  } else {
    const v = (VAR_INFO[fam] || {})[spec.variant] || ['Animated Graphic', []];
    title = v[0];
    kw = [...v[1], ...ic.flatMap((i) => i.k.slice(0, 3)), 'animation', 'motion graphics', '2d', 'flat design', 'vector', 'seamless loop', 'loop', 'modern', 'clean'];
  }
  const PAD = {
    icon: ['animated', 'pictogram', 'emblem', 'sticker', 'cartoon', 'clip art', 'ui element', 'app icon', 'web icon', 'presentation', 'social media', 'overlay', 'element', 'graphic', 'design', 'colorful', 'modern', 'minimal', 'cute', 'business', 'concept', 'illustration', 'loop', 'isolated'],
    icon_grid: ['icon pack', 'ui kit', 'web design', 'app', 'infographic elements', 'graphic resources', 'animated', 'overlay', 'presentation', 'colorful', 'modern', 'minimal', 'cartoon', 'concept', 'business', 'illustration'],
    character: ['animation', '2d', 'cartoon', 'vector', 'explainer video', 'human', 'adult', 'casual', 'everyday', 'lifestyle', 'modern', 'simple', 'colorful', 'friendly', 'concept', 'motion design', 'people animation', 'occupation', 'social', 'illustration', 'isolated', 'loop'],
    infographic: ['infographic', 'chart', 'graph', 'business', 'presentation', 'report', 'analysis', 'growth', 'finance', 'statistics', 'data visualization', 'corporate', 'dashboard', 'element', 'overlay', 'concept', 'marketing'],
    loader: ['ui', 'interface', 'app', 'website', 'button', 'progress', 'status', 'overlay', 'element', 'graphic resources', 'digital', 'screen', 'technology', 'animated', 'modern', 'minimal'],
    transition: ['transition', 'wipe', 'reveal', 'video editing', 'intro', 'outro', 'opener', 'overlay', 'graphic resources', 'alpha', 'fast', 'dynamic', 'modern', 'colorful', 'shape'],
    landscape: ['landscape', 'scenery', 'nature', 'outdoor', 'background', 'environment', 'flat landscape', 'cartoon', 'vector', 'animation', 'loop', 'seamless', 'travel', 'sky', 'weather', 'panorama'],
    background: ['background', 'backdrop', 'wallpaper', 'abstract background', 'pattern', 'animated background', 'loop', 'seamless', 'motion', 'design', 'modern', 'colorful', 'presentation', 'screen'],
  }[fam] || [];
  kw = kw.concat(PAD);
  return { title, kw: [...new Set(kw.map((s) => s.toLowerCase()))] };
}

const BG_HEX = { green: '#00FF00', blue: '#0047FF', black: '#000000', white: '#FFFFFF', scene: '#000000' };
const PAL_SAFE = {
  green: [
    ['#1e293b', '#f59e0b', '#ec4899', '#38bdf8'],
    ['#312e81', '#f97316', '#38bdf8', '#facc15'],
    ['#0f172a', '#eab308', '#a855f7', '#fb7185'],
    ['#1e1b4b', '#fb7185', '#facc15', '#60a5fa'],
    ['#3f1d38', '#f43f5e', '#fbbf24', '#818cf8'],
    ['#7c2d12', '#fb923c', '#fde047', '#c084fc'],
    ['#2563eb', '#f59e0b', '#ef4444', '#ffffff'],
  ],
  blue: [
    ['#1e293b', '#10b981', '#f59e0b', '#fb7185'],
    ['#064e3b', '#facc15', '#fb7185', '#34d399'],
    ['#7c2d12', '#22c55e', '#eab308', '#f97316'],
    ['#3f1d38', '#f43f5e', '#facc15', '#4ade80'],
    ['#78350f', '#84cc16', '#f59e0b', '#ef4444'],
  ],
  any: [
    ['#2563eb', '#f59e0b', '#ef4444', '#10b981'],
    ['#7c3aed', '#f472b6', '#facc15', '#22d3ee'],
    ['#0ea5e9', '#f97316', '#84cc16', '#e11d48'],
    ['#14b8a6', '#f59e0b', '#6366f1', '#f43f5e'],
    ['#ef4444', '#f59e0b', '#10b981', '#3b82f6'],
    ['#1d4ed8', '#22c55e', '#eab308', '#ec4899'],
  ],
};
const SCENE_FAMS = ['landscape', 'background'];

function clashes(hex, bg) {
  const c = hx(hex);
  const [r, g, b] = c;
  if (bg === 'green') return g > 150 && g > r * 1.35 && g > b * 1.35;
  if (bg === 'blue') return b > 150 && b > r * 1.35 && b > g * 1.25;
  return false;
}
function safePalette(bg, R = Math.random) {
  const pool = PAL_SAFE[bg] || PAL_SAFE.any;
  return pool[Math.floor(R() * pool.length)].slice();
}
function fixPalette(pal, bg) {
  if ((bg === 'green' || bg === 'blue') && pal.some((c) => clashes(c, bg))) return safePalette(bg);
  return pal;
}

function normSpec(s, catId) {
  s = Object.assign({}, s || {});
  if (!VARIANTS[s.family] || s.family === 'character') s.family = 'icon';
  if (!VARIANTS[s.family].includes(s.variant)) s.variant = VARIANTS[s.family][0];
  s.icons = (Array.isArray(s.icons) ? s.icons : []).filter((n) => ICON[n]);
  const cm = CATMAP[catId] || CATMAP['19'];
  while (s.icons.length < 6) s.icons.push((cm.icons || ICON_NAMES)[s.icons.length % (cm.icons || ICON_NAMES).length]);
  if (!STYLES.includes(s.style)) s.style = 'flat';
  if (!ANIMS.includes(s.anim)) s.anim = 'pop';
  if (!['green', 'blue', 'black', 'white', 'scene'].includes(s.bg)) s.bg = 'green';
  if (SCENE_FAMS.includes(s.family)) s.bg = 'scene';
  if (s.bg === 'scene' && !SCENE_FAMS.includes(s.family)) s.bg = 'green';
  if ((s.bg === 'green' || s.bg === 'blue') && s.style === 'neon') s.style = 'line';
  s.character = Object.assign({ type: 'young_man', scene: 'office' }, s.character || {});
  if (!CHAR_TYPES.includes(s.character.type)) s.character.type = 'young_man';
  if (!SCENES_OK.includes(s.character.scene)) s.character.scene = 'office';
  if (s.variant === 'typing' && s.bg === 'scene') s.character.scene = ['office', 'home', 'boss_room'].includes(s.character.scene) ? s.character.scene : 'office';
  if ((s.variant === 'walk_cycle' || s.variant === 'run_cycle') && s.bg === 'scene') s.variant = 'walk_across';
  if (s.variant === 'walk_across' && s.bg !== 'scene') s.variant = 'walk_cycle';
  for (const k of ['shirt', 'shirt2']) {
    if (!/^#[0-9a-f]{6}$/i.test(s.character[k] || '') || clashes(s.character[k], s.bg)) {
      s.character[k] = SHIRTS_SAFE[Math.floor(Math.random() * SHIRTS_SAFE.length)];
    }
  }
  if (!s.character.type2) s.character.type2 = ['woman_hijab', 'woman', 'man', 'old_man'][Math.floor(Math.random() * 4)];
  if (s.family === 'loader' && s.variant === 'tick_cross' && s.bg === 'green') s.bg = 'blue';
  let pal = (Array.isArray(s.palette) ? s.palette : []).filter((c) => /^#[0-9a-f]{6}$/i.test(c));
  if (pal.length < 4) pal = safePalette(s.bg === 'scene' ? 'any' : s.bg);
  s.palette = fixPalette(pal.slice(0, 4), s.bg);
  s.seed = s.seed || Math.floor(Math.random() * 1e9);
  s.cat = catId;
  const m = buildMeta(s);
  s.titleBase = s.titleBase && s.family !== 'icon_grid' ? s.titleBase : m.title;
  s.keywords = [...new Set([...(Array.isArray(s.keywords) ? s.keywords : []).map((k) => String(k).toLowerCase().trim()).filter(Boolean), ...m.kw])];
  s.topicName = s.topicName || m.title;
  return s;
}

function weightedPick(obj, R) {
  const e = Object.entries(obj);
  const tot = e.reduce((a, [, w]) => a + w, 0);
  let r = R() * tot;
  for (const [k, w] of e) {
    if ((r -= w) <= 0) return k;
  }
  return e[0][0];
}

function signature(s) {
  return [
    s.family,
    s.variant,
    s.family === 'character'
      ? s.character.type + '/' + (s.bg === 'scene' ? s.character.scene : 'key')
      : s.icons.slice(0, s.family === 'icon' ? (s.variant === 'trio' ? 3 : 1) : 2).join('+'),
    s.family === 'icon' ? s.anim : '',
  ].join(':');
}

function localSpec(catId, famPref, usedList) {
  const R = mulberry32(Math.floor(Math.random() * 1e9));
  const cm = CATMAP[catId] || CATMAP['19'];
  const used = new Set(usedList || []);
  let best = null;
  for (let tries = 0; tries < 40; tries++) {
    const fam = famPref && famPref !== 'AUTO' && famPref !== 'ai_code' ? famPref : weightedPick(cm.fam, R);
    const pickA = (a) => a[Math.floor(R() * a.length)];
    const s = { family: fam };
    const icons = (cm.icons || ICON_NAMES).slice().sort(() => R() - 0.5);
    s.icons = icons;
    if (fam === 'icon') {
      s.variant = R() < 0.6 ? 'single' : R() < 0.6 ? 'badge' : 'trio';
      s.style = pickA(['flat', 'flat', 'glossy', 'glossy', 'line', 'badge']);
      s.anim = pickA(ANIMS);
    } else if (fam === 'icon_grid') {
      s.variant = pickA(VARIANTS.icon_grid);
      s.style = pickA(['flat', 'glossy', 'line']);
    } else if (fam === 'character') {
      const acts = cm.acts || ALL_ACTS;
      s.variant = pickA(acts);
      const scenes = cm.scenes || SCENES_OK;
      const useScene = R() < 0.55;
      s.bg = useScene ? 'scene' : 'green';
      let type = pickA(CHAR_TYPES.filter((t) => (t !== 'boy' && t !== 'girl') || R() < 0.3));
      const sc = pickA(scenes);
      if (sc === 'hospital') type = 'doctor';
      s.character = { type, scene: sc, type2: pickA(['woman_hijab', 'woman', 'man', 'old_man', 'young_man']) };
    } else if (fam === 'landscape') {
      s.variant = pickA(cm.land || VARIANTS.landscape);
    } else {
      s.variant = pickA(VARIANTS[fam]);
    }
    if (!s.bg) {
      const r = R();
      s.bg = r < 0.55 ? 'green' : r < 0.8 ? 'blue' : r < 0.9 ? 'black' : 'white';
    }
    if (fam === 'icon' && s.style === 'neon' && (s.bg === 'green' || s.bg === 'blue')) s.style = 'line';
    s.palette = safePalette(SCENE_FAMS.includes(fam) ? 'any' : s.bg === 'scene' ? 'any' : s.bg, R);
    const n = normSpec(s, catId);
    best = n;
    if (!used.has(signature(n))) break;
  }
  return best;
}
