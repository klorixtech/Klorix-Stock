'use strict';
/* ================================================================
   KLORIX STOCK MOTION ENGINE — MODULE 2: 21 CATEGORIES & VECTOR ICON LIBRARY
================================================================ */
const CATS = [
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

const ALL_ACTS = [
  'walk_cycle',
  'run_cycle',
  'walk_across',
  'presenter',
  'wave',
  'phone',
  'think',
  'celebrate',
  'typing',
  'handshake',
  'conversation',
  'teacher_board',
];

const CATMAP = {
  '1': { icons: ['paw', 'fish', 'bird', 'butterfly'], fam: { icon: 5, icon_grid: 2, character: 1 }, acts: ['walk_across', 'wave'], scenes: ['park', 'village'] },
  '2': { icons: ['house', 'building', 'key'], fam: { icon: 3, icon_grid: 1, landscape: 2, character: 1 }, land: ['city_night', 'snow_village'], acts: ['walk_across'], scenes: ['street'] },
  '3': { icons: ['briefcase', 'trophy', 'megaphone', 'coins', 'piggy_bank', 'calendar', 'mail', 'chat', 'rocket'], fam: { icon: 3, icon_grid: 2, character: 3, infographic: 3 }, acts: ['presenter', 'typing', 'handshake', 'conversation', 'teacher_board', 'celebrate'], scenes: ['office', 'boss_room'] },
  '4': { icons: ['coffee', 'cocktail'], fam: { icon: 6, icon_grid: 1 } },
  '5': { icons: ['wind_turbine', 'solar_panel', 'water_drop', 'globe', 'plant_pot', 'tree', 'sun'], fam: { icon: 4, icon_grid: 2, landscape: 2, infographic: 1 }, land: ['mountains', 'ocean', 'rain_forest'] },
  '6': { icons: ['heart', 'smiley', 'chat', 'music_note'], fam: { icon: 3, character: 3 }, acts: ['think', 'celebrate', 'phone', 'wave'], scenes: ['home', 'park'] },
  '7': { icons: ['pizza', 'burger', 'ice_cream', 'coffee'], fam: { icon: 5, icon_grid: 2 } },
  '8': { icons: ['toggle', 'check_badge', 'play_button', 'cursor_click', 'smartphone', 'mail'], fam: { loader: 4, transition: 3, icon: 2, infographic: 2, background: 1 } },
  '9': { icons: ['game_controller', 'headphones', 'camera', 'music_note'], fam: { icon: 4, icon_grid: 2, character: 1 }, acts: ['phone', 'celebrate'], scenes: ['home', 'park'] },
  '10': { icons: ['gear', 'robot', 'chip', 'magnet', 'truck'], fam: { icon: 4, icon_grid: 1, infographic: 2 } },
  '11': { icons: ['sun', 'umbrella', 'compass'], fam: { landscape: 6, icon: 1 }, land: ['mountains', 'ocean', 'rain_forest', 'snow_village', 'desert', 'city_night'] },
  '12': { icons: ['shopping_bag', 'gift', 'coffee', 'headphones', 'smartphone'], fam: { icon: 3, icon_grid: 2, character: 2 }, acts: ['phone', 'walk_cycle', 'wave', 'walk_across'], scenes: ['street', 'park', 'home'] },
  '13': { icons: ['chat', 'heart', 'smiley'], fam: { character: 8, icon_grid: 1 }, acts: ALL_ACTS, scenes: ['office', 'street', 'park', 'home', 'classroom', 'hospital', 'village'] },
  '14': { icons: ['flower', 'plant_pot', 'tree', 'butterfly'], fam: { icon: 5, landscape: 2 }, land: ['mountains', 'rain_forest'] },
  '15': { icons: ['lantern', 'crescent_star', 'firework', 'gift'], fam: { icon: 5, icon_grid: 1 } },
  '16': { icons: ['atom', 'flask', 'dna', 'microscope', 'magnet', 'thermometer'], fam: { icon: 4, icon_grid: 2, infographic: 1, character: 1 }, acts: ['teacher_board', 'presenter'], scenes: ['classroom', 'hospital'] },
  '17': { icons: ['heart', 'globe', 'megaphone', 'chat', 'house'], fam: { icon: 3, infographic: 2, character: 2 }, acts: ['conversation', 'handshake', 'presenter'], scenes: ['street', 'park', 'office'] },
  '18': { icons: ['medal', 'dumbbell', 'basketball', 'trophy'], fam: { icon: 4, icon_grid: 1, character: 2 }, acts: ['run_cycle', 'celebrate', 'walk_cycle'], scenes: ['park'] },
  '19': { icons: ['laptop', 'smartphone', 'cloud_upload', 'chip', 'drone', 'robot'], fam: { icon: 3, icon_grid: 2, character: 2, loader: 2, infographic: 1 }, acts: ['typing', 'phone', 'presenter'], scenes: ['office', 'home'] },
  '20': { icons: ['car', 'truck', 'airplane', 'rocket'], fam: { icon: 5, icon_grid: 1, landscape: 1 }, land: ['city_night', 'desert'] },
  '21': { icons: ['suitcase', 'airplane', 'hot_air_balloon', 'compass', 'umbrella'], fam: { icon: 4, icon_grid: 1, landscape: 2, character: 1 }, land: ['ocean', 'desert', 'mountains'], acts: ['walk_across'], scenes: ['street', 'park', 'village'] },
};

/* ================================================================
   PATH2D BUILDERS & ICON LIBRARY (box -200..200)
================================================================ */
const pc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
const pe = (x, y, rx, ry, r = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, r, 0, TAU); return p; };
const pr = (x, y, w, h, r = 0) => { const p = new Path2D(); if (p.roundRect) p.roundRect(x, y, w, h, r); else p.rect(x, y, w, h); return p; };
const pp = (pts) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); p.closePath(); return p; };
const pl = (pts) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]); return p; };
const ps = (s) => new Path2D(s);
function rotP(p, deg, cx = 0, cy = 0) { const q = new Path2D(); q.addPath(p, new DOMMatrix().translate(cx, cy).rotate(deg).translate(-cx, -cy)); return q; }
function starP(cx, cy, ro, ri, n = 5, rot = -90) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pp(pts);
}
function gearP(cx, cy, r1, r2, n) {
  const p = new Path2D();
  const st = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * st;
    const pts = [[a, r2], [a + st * 0.18, r1], [a + st * 0.48, r1], [a + st * 0.66, r2]];
    pts.forEach(([aa, r], k) => {
      const x = cx + Math.cos(aa) * r;
      const y = cy + Math.sin(aa) * r;
      if (i === 0 && k === 0) p.moveTo(x, y);
      else p.lineTo(x, y);
    });
  }
  p.closePath();
  return p;
}
function noteP(x, y, s = 1) {
  const p = new Path2D();
  p.ellipse(x - 34 * s, y + 62 * s, 28 * s, 21 * s, -0.35, 0, TAU);
  p.ellipse(x + 52 * s, y + 42 * s, 28 * s, 21 * s, -0.35, 0, TAU);
  p.rect(x - 12 * s, y - 66 * s, 12 * s, 128 * s);
  p.rect(x + 74 * s, y - 86 * s, 12 * s, 128 * s);
  p.moveTo(x - 12 * s, y - 66 * s);
  p.lineTo(x + 86 * s, y - 86 * s);
  p.lineTo(x + 86 * s, y - 56 * s);
  p.lineTo(x - 12 * s, y - 36 * s);
  p.closePath();
  return p;
}
const F_ = (p, c, o = {}) => Object.assign({ p, c }, o);
const S_ = (p, c, w, o = {}) => Object.assign({ p, c, st: 1, w }, o);

const ICON = {
  rocket: { t: 'Rocket Launch', k: ['rocket', 'launch', 'startup', 'spaceship', 'space', 'boost', 'innovation', 'mission', 'success'], b: () => [
    F_(ps('M-26 108 Q0 215 26 108 Z'), 'c', { tag: 'flick', piv: [0, 108] }),
    F_(pp([[-48, 10], [-108, 95], [-108, 122], [-46, 90]]), 'a'),
    F_(pp([[48, 10], [108, 95], [108, 122], [46, 90]]), 'a'),
    F_(ps('M0 -178 C62 -112 74 -10 50 94 L-50 94 C-74 -10 -62 -112 0 -178 Z'), 'l'),
    F_(ps('M0 -178 C26 -152 40 -130 47 -102 L-47 -102 C-40 -130 -26 -152 0 -178 Z'), 'a'),
    F_(pc(0, -36, 34), 'b'), F_(pc(0, -36, 18), 'e'), F_(pr(-30, 94, 60, 22, 6), 'm'), F_(pr(-7, 20, 14, 62, 7), 'a'),
  ] },
  gear: { t: 'Gears Mechanism', k: ['gear', 'cog', 'mechanism', 'settings', 'engineering', 'machine', 'process', 'industry', 'workflow'], b: () => [
    F_(gearP(-45, 40, 150, 118, 11), 'a', { tag: 'spin', piv: [-45, 40] }), F_(pc(-45, 40, 62), 'l'), F_(pc(-45, 40, 28), 'b'),
    F_(gearP(118, -112, 84, 64, 8), 'b', { tag: 'spinr', piv: [118, -112] }), F_(pc(118, -112, 30), 'l'),
  ] },
  cloud_upload: { t: 'Cloud Upload', k: ['cloud', 'upload', 'cloud storage', 'data', 'sync', 'backup', 'server', 'transfer', 'online'], b: () => [
    F_(ps('M-130 80 C-200 80 -200 -15 -135 -22 C-130 -100 -40 -125 5 -68 C40 -122 145 -100 138 -15 C200 -10 200 80 135 80 Z'), 'l'),
    F_(pp([[0, -60], [58, 4], [22, 4], [22, 62], [-22, 62], [-22, 4], [-58, 4]]), 'c', { tag: 'float' }),
  ] },
  laptop: { t: 'Laptop Computer', k: ['laptop', 'computer', 'work', 'online', 'technology', 'notebook', 'screen', 'office', 'remote work'], b: () => [
    F_(pr(-155, -125, 310, 200, 18), 'a'), F_(pr(-132, -102, 264, 154, 8), 'l'),
    F_(pr(-110, -80, 120, 20, 10), 'b', { tag: 'blink' }), F_(pr(-110, -46, 190, 14, 7), 'm'), F_(pr(-110, -20, 150, 14, 7), 'm'),
    F_(pc(80, 10, 22), 'c', { tag: 'beat', piv: [80, 10] }), F_(pp([[-190, 78], [190, 78], [168, 108], [-168, 108]]), 'm'), F_(pr(-32, 78, 64, 10, 5), 'd'),
  ] },
  smartphone: { t: 'Smartphone App', k: ['smartphone', 'mobile', 'phone', 'app', 'notification', 'device', 'screen', 'social media', 'message'], b: () => [
    F_(pr(-92, -175, 184, 350, 32), 'a'), F_(pr(-74, -145, 148, 280, 14), 'l'),
    F_(pr(-58, -125, 116, 66, 12), 'b'), F_(pr(-58, -48, 116, 18, 9), 'm'), F_(pr(-58, -18, 82, 18, 9), 'm'), F_(pr(-58, 14, 116, 52, 10), 'e'),
    F_(pr(-24, -162, 48, 8, 4), 'd'), F_(pc(78, -150, 30), 'c', { tag: 'beat', piv: [78, -150] }),
  ] },
  chip: { t: 'Microchip Processor', k: ['microchip', 'processor', 'cpu', 'chip', 'circuit', 'ai', 'hardware', 'semiconductor', 'computing'], b: () => {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const x = -75 + i * 50;
      out.push(S_(pl([[x, -118], [x, -165]]), 'm', 16), S_(pl([[x, 118], [x, 165]]), 'm', 16), S_(pl([[-118, x], [-165, x]]), 'm', 16), S_(pl([[118, x], [165, x]]), 'm', 16));
    }
    return out.concat([F_(pr(-118, -118, 236, 236, 28), 'a'), F_(pr(-62, -62, 124, 124, 16), 'b', { tag: 'blink' }), F_(pc(-86, -86, 10), 'l'), F_(pr(-30, -30, 60, 60, 8), 'c')]);
  } },
  drone: { t: 'Delivery Drone', k: ['drone', 'quadcopter', 'delivery', 'aerial', 'flying', 'technology', 'camera drone', 'robotics', 'uav'], b: () => {
    const pts = [[-145, -75], [145, -75], [-115, 55], [115, 55]];
    const o = [];
    pts.forEach(([x, y]) => o.push(S_(pl([[0, 0], [x, y]]), 'd', 16)));
    o.push(F_(pr(-75, -40, 150, 85, 32), 'a'), F_(pc(0, 62, 26), 'd'), F_(pc(0, 62, 12), 'c'));
    pts.forEach(([x, y]) => { o.push(F_(pc(x, y, 14), 'd'), F_(pe(x, y - 16, 72, 12), 'm', { tag: 'spinx', piv: [x, y - 16] })); });
    return o;
  } },
  briefcase: { t: 'Business Briefcase', k: ['briefcase', 'business', 'job', 'career', 'work', 'office', 'corporate', 'employment', 'professional'], b: () => [
    S_(ps('M-52 -72 L-52 -110 Q-52 -128 -34 -128 L34 -128 Q52 -128 52 -110 L52 -72'), 'd', 18),
    F_(pr(-168, -78, 336, 220, 26), 'a'), F_(pr(-168, -6, 336, 16, 0), 'b'), F_(pr(-30, -26, 60, 48, 10), 'l'),
  ] },
  trophy: { t: 'Winner Trophy', k: ['trophy', 'winner', 'award', 'champion', 'success', 'achievement', 'prize', 'victory', 'competition'], b: () => [
    S_(ps('M-96 -126 C-175 -126 -165 -18 -84 -12'), 'b', 18), S_(ps('M96 -126 C175 -126 165 -18 84 -12'), 'b', 18),
    F_(ps('M-104 -158 L104 -158 L94 -44 C84 20 44 52 0 56 C-44 52 -84 20 -94 -44 Z'), 'b'),
    F_(pr(-20, 56, 40, 52, 4), 'b'), F_(pr(-86, 106, 172, 46, 12), 'a'), F_(starP(0, -60, 40, 17), 'l', { tag: 'twinkle', piv: [0, -60] }),
  ] },
  megaphone: { t: 'Megaphone Announcement', k: ['megaphone', 'announcement', 'marketing', 'promotion', 'loudspeaker', 'news', 'attention', 'broadcast', 'advertising'], b: () => [
    F_(pr(-96, 36, 40, 92, 12), 'm'), F_(pp([[-115, -48], [85, -128], [85, 128], [-115, 48]]), 'a'), F_(pe(85, 0, 30, 128), 'b'), F_(pr(-158, -52, 48, 104, 12), 'c'),
    S_(ps('M140 -62 Q178 0 140 62'), 'c', 14, { tag: 'wave', ph: 0 }), S_(ps('M172 -100 Q228 0 172 100'), 'c', 14, { tag: 'wave', ph: 0.33 }),
  ] },
  coins: { t: 'Gold Coins Money', k: ['coins', 'money', 'finance', 'savings', 'cash', 'investment', 'currency', 'wealth', 'payment'], b: () => {
    const o = [];
    for (let i = 0; i < 4; i++) {
      const y = 100 - i * 34;
      o.push(F_(pe(-60, y + 14, 95, 28), 'b'), F_(pe(-60, y, 95, 28), 'b'));
    }
    o.push(F_(pc(98, -30, 92), 'b', { tag: 'spinx', piv: [98, -30] }), F_(pc(98, -30, 66), 'c', { tag: 'spinx', piv: [98, -30] }), F_(starP(98, -30, 36, 15), 'l', { tag: 'spinx', piv: [98, -30] }));
    return o;
  } },
  piggy_bank: { t: 'Piggy Bank Savings', k: ['piggy bank', 'savings', 'money', 'budget', 'finance', 'save', 'deposit', 'banking', 'economy'], b: () => [
    F_(pc(0, -168, 36), 'b', { tag: 'drop' }), F_(pr(-95, 78, 38, 62, 10), 'a'), F_(pr(42, 78, 38, 62, 10), 'a'),
    F_(pp([[25, -92], [62, -148], [92, -78]]), 'a'), F_(pe(0, 10, 158, 115), 'a'), F_(pe(152, 14, 34, 42), 'a'),
    F_(pc(142, 8, 6), 'd'), F_(pc(160, 22, 6), 'd'), F_(pc(78, -28, 12), 'd'), F_(pr(-42, -100, 84, 15, 7), 'd'),
    S_(ps('M-158 10 C-195 -10 -180 -50 -160 -30'), 'a', 10),
  ] },
  calendar: { t: 'Calendar Schedule', k: ['calendar', 'schedule', 'date', 'planner', 'event', 'appointment', 'deadline', 'month', 'agenda'], b: () => {
    const o = [F_(pr(-158, -130, 316, 285, 26), 'l'), F_(pr(-158, -130, 316, 82, 26), 'a'), F_(pr(-158, -74, 316, 26, 0), 'a'), F_(pr(-96, -165, 26, 64, 13), 'm'), F_(pr(70, -165, 26, 64, 13), 'm')];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = -125 + c * 65;
        const y = -28 + r * 58;
        o.push(F_(pr(x, y, 52, 42, 10), r === 1 && c === 2 ? 'c' : 'm', r === 1 && c === 2 ? { tag: 'beat', piv: [x + 26, y + 21] } : {}));
      }
    }
    return o;
  } },
  mail: { t: 'Email Message', k: ['email', 'mail', 'message', 'inbox', 'newsletter', 'envelope', 'communication', 'contact', 'notification'], b: () => [
    F_(pr(-165, -110, 330, 220, 22), 'l'), F_(pp([[-162, -104], [162, -104], [0, 24]]), 'a'),
    S_(pl([[-160, 104], [-40, 4]]), 'm', 8), S_(pl([[160, 104], [40, 4]]), 'm', 8),
    F_(pc(150, -112, 42), 'c', { tag: 'beat', piv: [150, -112] }),
  ] },
  chat: { t: 'Chat Messages', k: ['chat', 'message', 'conversation', 'speech bubble', 'communication', 'social', 'talk', 'support', 'messenger'], b: () => [
    F_(pp([[-130, 10], [-150, 72], [-86, 10]]), 'a'), F_(pr(-178, -148, 252, 162, 42), 'a'),
    F_(pc(-118, -67, 15), 'l', { tag: 'blink', ph: 0 }), F_(pc(-52, -67, 15), 'l', { tag: 'blink', ph: 0.2 }), F_(pc(14, -67, 15), 'l', { tag: 'blink', ph: 0.4 }),
    F_(pp([[118, 130], [150, 178], [150, 128]]), 'b'), F_(pr(-40, 24, 218, 128, 38), 'b'), F_(pr(-12, 62, 150, 16, 8), 'l'), F_(pr(-12, 94, 100, 16, 8), 'l'),
  ] },
  gift: { t: 'Gift Box', k: ['gift', 'present', 'surprise', 'birthday', 'holiday', 'celebration', 'box', 'reward', 'bonus'], b: () => [
    F_(pr(-142, -28, 284, 182, 16), 'a'), F_(pr(-22, -28, 44, 182, 0), 'b'),
    F_(pr(-164, -86, 328, 62, 14), 'a', { tag: 'hop' }), F_(pr(-22, -86, 44, 62, 0), 'b', { tag: 'hop' }),
    F_(pe(-52, -116, 54, 30, -0.45), 'b', { tag: 'hop' }), F_(pe(52, -116, 54, 30, 0.45), 'b', { tag: 'hop' }), F_(pc(0, -104, 20), 'c', { tag: 'hop' }),
  ] },
  atom: { t: 'Atom Science', k: ['atom', 'science', 'physics', 'molecule', 'nuclear', 'energy', 'research', 'chemistry', 'electron'], custom: 'atom' },
  flask: { t: 'Chemistry Flask', k: ['flask', 'chemistry', 'laboratory', 'experiment', 'science', 'research', 'liquid', 'reaction', 'test'], b: () => [
    F_(ps('M-42 -160 L42 -160 L42 -60 L142 128 C152 150 138 172 112 172 L-112 172 C-138 172 -152 150 -142 128 L-42 -60 Z'), 'l'),
    F_(ps('M-96 58 L96 58 L142 128 C152 150 138 172 112 172 L-112 172 C-138 172 -152 150 -142 128 Z'), 'b'),
    F_(pc(-30, 118, 15), 'l', { tag: 'rise', ph: 0 }), F_(pc(32, 138, 11), 'l', { tag: 'rise', ph: 0.45 }), F_(pc(4, 96, 9), 'l', { tag: 'rise', ph: 0.75 }), F_(pr(-58, -178, 116, 24, 10), 'm'),
  ] },
  dna: { t: 'DNA Helix', k: ['dna', 'genetics', 'helix', 'biology', 'science', 'gene', 'medical research', 'biotechnology', 'chromosome'], custom: 'dna' },
  microscope: { t: 'Laboratory Microscope', k: ['microscope', 'laboratory', 'science', 'research', 'biology', 'lab', 'analysis', 'medical', 'education'], b: () => [
    F_(pr(-150, 140, 300, 34, 12), 'a'), S_(ps('M70 140 C160 80 150 -70 60 -118'), 'a', 36), F_(pr(-95, 48, 180, 22, 8), 'm'),
    F_(rotP(pr(-38, -200, 72, 190, 18), -24, 0, -100), 'l'), F_(rotP(pr(-30, -232, 56, 40, 8), -24, 0, -100), 'd'), F_(pr(-18, 0, 36, 44, 6), 'd'), F_(pc(60, -30, 22), 'b'),
  ] },
  magnet: { t: 'Magnet Attraction', k: ['magnet', 'magnetic', 'attraction', 'physics', 'force', 'pull', 'marketing', 'lead generation', 'science'], b: () => [
    F_(ps('M-128 -118 L-52 -118 L-52 24 A52 52 0 0 0 52 24 L52 -118 L128 -118 L128 24 A128 128 0 0 1 -128 24 Z'), 'c'),
    F_(pr(-128, -156, 76, 42, 4), 'm'), F_(pr(52, -156, 76, 42, 4), 'm'),
    S_(pl([[-90, -185], [-90, -215]]), 'b', 10, { tag: 'blink', ph: 0 }), S_(pl([[90, -185], [90, -215]]), 'b', 10, { tag: 'blink', ph: 0.5 }), S_(pl([[0, -175], [0, -210]]), 'b', 10, { tag: 'blink', ph: 0.25 }),
  ] },
  wind_turbine: { t: 'Wind Turbine', k: ['wind turbine', 'renewable energy', 'clean energy', 'wind power', 'sustainability', 'green energy', 'electricity', 'eco', 'power'], b: () => {
    const blade = ps('M0 -80 C16 -122 11 -205 0 -238 C-11 -205 -16 -122 0 -80 Z');
    return [F_(pp([[-14, -80], [14, -80], [32, 186], [-32, 186]]), 'l'), F_(pr(-110, 178, 220, 22, 11), 'm'),
      F_(blade, 'b', { tag: 'spin', piv: [0, -80] }), F_(rotP(blade, 120, 0, -80), 'b', { tag: 'spin', piv: [0, -80] }), F_(rotP(blade, 240, 0, -80), 'b', { tag: 'spin', piv: [0, -80] }), F_(pc(0, -80, 22), 'a')];
  } },
  solar_panel: { t: 'Solar Panel Energy', k: ['solar panel', 'solar energy', 'renewable', 'sun power', 'clean energy', 'photovoltaic', 'electricity', 'sustainability', 'eco'], b: () => [
    F_(pc(118, -150, 46), 'b', { tag: 'twinkle', piv: [118, -150] }), F_(pr(-12, 80, 24, 95, 6), 'm'), F_(pr(-80, 168, 160, 22, 8), 'm'),
    F_(pp([[-180, -10], [110, -92], [178, 40], [-112, 122]]), 'a'),
    S_(pl([[-145, 30], [145, -52]]), 'l', 6), S_(pl([[-110, 80], [160, -5]]), 'l', 6), S_(pl([[-90, -36], [-30, 104]]), 'l', 6), S_(pl([[10, -64], [66, 72]]), 'l', 6),
  ] },
  water_drop: { t: 'Water Drop', k: ['water drop', 'water', 'droplet', 'hydration', 'liquid', 'clean water', 'aqua', 'fresh', 'nature'], b: () => [
    S_(pe(0, 182, 150, 24), 'b', 8, { tag: 'ripple', piv: [0, 182] }),
    F_(ps('M0 -172 C72 -72 122 0 122 52 A122 122 0 0 1 -122 52 C-122 0 -72 -72 0 -172 Z'), 'a', { tag: 'beat', piv: [0, 50] }),
    F_(pe(-52, 42, 18, 42, -0.3), 'l', { tag: 'beat', piv: [0, 50] }),
  ] },
  globe: { t: 'Rotating Globe', k: ['globe', 'earth', 'world', 'planet', 'global', 'international', 'geography', 'network', 'travel'], custom: 'globe' },
  tree: { t: 'Green Tree', k: ['tree', 'nature', 'forest', 'ecology', 'growth', 'environment', 'plant', 'outdoor', 'park'], b: () => [
    F_(pr(-24, 40, 48, 145, 12), 'w'), F_(pc(-82, 2, 76), 'b', { tag: 'sway', piv: [0, 185] }), F_(pc(82, 2, 76), 'b', { tag: 'sway', piv: [0, 185] }),
    F_(pc(0, -70, 112), 'b', { tag: 'sway', piv: [0, 185] }), F_(pc(-30, -110, 26), 'l', { tag: 'sway', piv: [0, 185] }),
  ] },
  plant_pot: { t: 'Growing Plant', k: ['plant', 'sprout', 'growth', 'seedling', 'pot', 'gardening', 'nature', 'grow', 'houseplant'], b: () => [
    S_(ps('M0 40 C0 -20 -6 -60 0 -120'), 'b', 12, { tag: 'sway', piv: [0, 40] }), F_(pe(-55, -62, 60, 26, -0.5), 'b', { tag: 'sway', piv: [0, 40] }),
    F_(pe(52, -100, 60, 26, 0.5), 'b', { tag: 'sway', piv: [0, 40] }), F_(pp([[-92, 40], [92, 40], [72, 182], [-72, 182]]), 'a'), F_(pr(-104, 18, 208, 38, 10), 'a'),
  ] },
  sun: { t: 'Shining Sun', k: ['sun', 'sunshine', 'summer', 'weather', 'sunny', 'hot', 'daylight', 'solar', 'bright'], b: () => {
    const r = new Path2D();
    for (let i = 0; i < 12; i++) r.addPath(pr(-14, -200, 28, 62, 14), new DOMMatrix().rotate(i * 30));
    return [F_(r, 'b', { tag: 'spin', sp: 0.3, piv: [0, 0] }), F_(pc(0, 0, 108), 'b'), F_(pc(0, 0, 80), 'c'), F_(pe(-32, -32, 22, 14, -0.7), 'l')];
  } },
  coffee: { t: 'Hot Coffee Cup', k: ['coffee', 'cup', 'hot drink', 'espresso', 'cafe', 'morning', 'steam', 'beverage', 'break'], b: () => [
    S_(ps('M-42 -60 C-62 -92 -22 -112 -42 -150'), 'm', 10, { tag: 'steam', ph: 0 }),
    S_(ps('M0 -60 C-20 -92 20 -112 0 -150'), 'm', 10, { tag: 'steam', ph: 0.33 }),
    S_(ps('M42 -60 C22 -92 62 -112 42 -150'), 'm', 10, { tag: 'steam', ph: 0.66 }),
    F_(pe(0, 150, 165, 26), 'm'), S_(ps('M112 0 C188 0 188 92 104 96'), 'l', 22),
    F_(ps('M-122 -30 L122 -30 L102 120 C96 146 76 152 56 152 L-56 152 C-76 152 -96 146 -102 120 Z'), 'l'),
    F_(pr(-110, 18, 220, 40, 0), 'a'), F_(pe(0, -30, 122, 18), 'w'),
  ] },
  pizza: { t: 'Pizza Slice', k: ['pizza', 'fast food', 'slice', 'italian', 'cheese', 'delivery', 'restaurant', 'snack', 'meal'], b: () => [
    F_(pp([[0, 175], [-125, -110], [125, -110]]), 'b'), F_(ps('M-138 -112 Q0 -182 138 -112 L126 -92 Q0 -152 -126 -92 Z'), 'w'),
    F_(pc(-40, -50, 24), 'c'), F_(pc(38, -30, 22), 'c'), F_(pc(-8, 40, 20), 'c'), F_(pc(10, -80, 16), 'c'),
  ] },
  burger: { t: 'Burger Fast Food', k: ['burger', 'hamburger', 'fast food', 'meal', 'restaurant', 'snack', 'cheeseburger', 'food delivery', 'lunch'], b: () => [
    F_(pr(-150, 66, 300, 62, 30), 'b'), F_(pr(-162, 14, 324, 54, 26), 'w'),
    F_(pp([[-160, 6], [160, 6], [120, 40], [80, 10], [40, 44], [0, 10], [-40, 44], [-80, 10], [-120, 40]]), 'c'),
    F_(ps('M-168 0 Q-140 -30 -110 0 Q-80 -30 -50 0 Q-20 -30 10 0 Q40 -30 70 0 Q100 -30 130 0 Q150 -25 168 0 Z'), 'a'),
    F_(ps('M-158 -12 C-158 -150 158 -150 158 -12 Z'), 'b', { tag: 'hop' }),
    F_(pe(-60, -70, 9, 5, 0.4), 'l', { tag: 'hop' }), F_(pe(20, -92, 9, 5, -0.3), 'l', { tag: 'hop' }), F_(pe(70, -60, 9, 5, 0.3), 'l', { tag: 'hop' }),
  ] },
  ice_cream: { t: 'Ice Cream Cone', k: ['ice cream', 'dessert', 'cone', 'sweet', 'summer', 'gelato', 'treat', 'snack', 'cold'], b: () => [
    F_(pp([[-82, 0], [82, 0], [0, 192]]), 'b'), S_(pl([[-50, 20], [30, 120]]), 'w', 5), S_(pl([[50, 20], [-30, 120]]), 'w', 5),
    F_(pc(0, -40, 88), 'c'), F_(pc(-28, -118, 62), 'a'), F_(pc(22, -180, 22), 'c', { tag: 'beat', piv: [22, -180] }),
  ] },
  cocktail: { t: 'Cocktail Drink', k: ['cocktail', 'drink', 'beverage', 'bar', 'party', 'summer', 'refreshment', 'glass', 'juice'], b: () => [
    S_(pl([[40, -60], [112, -205]]), 'a', 12), F_(pp([[-150, -130], [150, -130], [0, 42]]), 'l'), F_(pp([[-118, -104], [118, -104], [0, 18]]), 'c'),
    F_(pr(-10, 34, 20, 128, 6), 'l'), F_(pe(0, 165, 92, 18), 'l'), F_(pc(132, -130, 42), 'b', { tag: 'spin', piv: [132, -130] }), F_(pc(132, -130, 26), 'l'),
  ] },
  paw: { t: 'Pet Paw Print', k: ['paw', 'pet', 'dog', 'cat', 'animal', 'pet care', 'veterinary', 'footprint', 'pet shop'], b: () => [
    F_(pe(0, 60, 88, 72), 'a'), F_(pe(-112, -30, 36, 46, -0.4), 'a'), F_(pe(-48, -102, 36, 48, -0.15), 'a'), F_(pe(48, -102, 36, 48, 0.15), 'a'), F_(pe(112, -30, 36, 46, 0.4), 'a'),
  ] },
  fish: { t: 'Swimming Fish', k: ['fish', 'aquarium', 'ocean', 'sea life', 'swimming', 'marine', 'underwater', 'pet', 'tropical'], b: () => [
    F_(pp([[92, 0], [186, -78], [186, 78]]), 'b', { tag: 'swing', piv: [92, 0] }), F_(pp([[-20, -72], [40, -128], [64, -70]]), 'b'), F_(pe(0, 0, 132, 86), 'a'),
    F_(pc(-72, -16, 19), 'l'), F_(pc(-76, -16, 9), 'd'), S_(ps('M-28 -48 Q-4 0 -28 48'), 'd', 6),
    F_(pc(-170, -60, 12), 'l', { tag: 'rise', ph: 0 }), F_(pc(-150, -100, 8), 'l', { tag: 'rise', ph: 0.5 }),
  ] },
  bird: { t: 'Flying Bird', k: ['bird', 'flying', 'wings', 'nature', 'freedom', 'wildlife', 'sky', 'animal', 'tweet'], b: () => [
    F_(pp([[-100, 10], [-185, -38], [-172, 46]]), 'b'), F_(pe(0, 24, 112, 80), 'a'), F_(pc(92, -48, 56), 'a'),
    F_(pp([[142, -56], [194, -40], [142, -28]]), 'c'), F_(pc(108, -60, 10), 'd'), F_(pe(-10, -10, 92, 42, -0.5), 'b', { tag: 'flapy', piv: [20, 10] }),
  ] },
  butterfly: { t: 'Butterfly', k: ['butterfly', 'insect', 'spring', 'nature', 'wings', 'garden', 'flower', 'colorful', 'wildlife'], b: () => [
    F_(pe(-92, -62, 88, 98, -0.3), 'a', { tag: 'flap', piv: [0, 0] }), F_(pe(-70, 80, 62, 70, 0.4), 'b', { tag: 'flap', piv: [0, 0] }),
    F_(pe(92, -62, 88, 98, 0.3), 'a', { tag: 'flap', piv: [0, 0] }), F_(pe(70, 80, 62, 70, -0.4), 'b', { tag: 'flap', piv: [0, 0] }),
    F_(pc(-90, -70, 22), 'l', { tag: 'flap', piv: [0, 0] }), F_(pc(90, -70, 22), 'l', { tag: 'flap', piv: [0, 0] }),
    F_(pe(0, 8, 20, 118), 'd'), S_(ps('M-6 -108 Q-30 -170 -64 -178'), 'd', 6), S_(ps('M6 -108 Q30 -170 64 -178'), 'd', 6),
  ] },
  house: { t: 'Home House', k: ['house', 'home', 'real estate', 'property', 'building', 'residential', 'mortgage', 'family', 'housing'], b: () => [
    F_(pr(72, -152, 46, 92, 6), 'a'), F_(pp([[-188, -18], [0, -178], [188, -18]]), 'a'), F_(pr(-148, -30, 296, 205, 12), 'l'),
    F_(pr(-36, 64, 72, 111, 10), 'b'), F_(pr(56, 10, 72, 62, 8), 'e', { tag: 'blink' }), F_(pr(-128, 10, 72, 62, 8), 'e', { tag: 'blink', ph: 0.5 }),
  ] },
  building: { t: 'Office Building', k: ['building', 'office', 'skyscraper', 'architecture', 'city', 'corporate', 'real estate', 'urban', 'tower'], b: () => {
    const o = [F_(pr(-125, -185, 250, 370, 14), 'l'), F_(pr(-140, -200, 280, 26, 8), 'a'), F_(pr(-34, 108, 68, 77, 6), 'a')];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) o.push(F_(pr(-92 + c * 66, -150 + r * 62, 48, 40, 6), 'e', { tag: 'blink', ph: (r * 3 + c) * 0.13 }));
    }
    return o;
  } },
  key: { t: 'House Key', k: ['key', 'security', 'access', 'unlock', 'property', 'real estate', 'new home', 'door', 'lock'], b: () => [
    S_(pc(-95, 0, 58), 'b', 32, { tag: 'swing', piv: [-150, 0] }), F_(pr(-42, -16, 224, 32, 10), 'b', { tag: 'swing', piv: [-150, 0] }),
    F_(pr(118, 16, 24, 48, 4), 'b', { tag: 'swing', piv: [-150, 0] }), F_(pr(158, 16, 24, 32, 4), 'b', { tag: 'swing', piv: [-150, 0] }),
  ] },
  heart: { t: 'Beating Heart', k: ['heart', 'love', 'care', 'health', 'romance', 'valentine', 'like', 'kindness', 'charity'], b: () => [
    F_(ps('M0 162 C-62 112 -192 40 -192 -60 C-192 -142 -100 -176 -40 -132 C-20 -116 -8 -100 0 -86 C8 -100 20 -116 40 -132 C100 -176 192 -142 192 -60 C192 40 62 112 0 162 Z'), 'c', { tag: 'beat', piv: [0, 0] }),
    F_(pe(-100, -82, 30, 18, -0.6), 'l', { tag: 'beat', piv: [0, 0] }),
  ] },
  smiley: { t: 'Happy Smile Face', k: ['smile', 'happy', 'emoji', 'emotion', 'joy', 'positive', 'mood', 'feedback', 'satisfaction'], b: () => [
    F_(pc(0, 0, 172), 'b'), F_(pe(-58, -42, 20, 30), 'd', { tag: 'blinky', piv: [-58, -42] }), F_(pe(58, -42, 20, 30), 'd', { tag: 'blinky', piv: [58, -42] }),
    S_(ps('M-92 40 Q0 132 92 40'), 'd', 18), F_(pe(-105, 40, 22, 14), 'c'), F_(pe(105, 40, 22, 14), 'c'),
  ] },
  toggle: { t: 'Toggle Switch', k: ['toggle', 'switch', 'on off', 'button', 'ui', 'interface', 'control', 'setting', 'app'], custom: 'toggle' },
  check_badge: { t: 'Verified Check Badge', k: ['check mark', 'verified', 'approved', 'success', 'badge', 'done', 'confirmation', 'tick', 'quality'], b: () => [
    F_(starP(0, 0, 182, 155, 16), 'a', { tag: 'spin', sp: 0.15, piv: [0, 0] }), F_(pc(0, 0, 122), 'l'), S_(pl([[-62, 0], [-16, 48], [70, -52]]), 'a', 32, { tag: 'drawon' }),
  ] },
  play_button: { t: 'Video Play Button', k: ['play button', 'video', 'media', 'player', 'streaming', 'watch', 'start', 'multimedia', 'online video'], b: () => [
    F_(pr(-178, -124, 356, 248, 56), 'a'), F_(pp([[-42, -64], [74, 0], [-42, 64]]), 'l', { tag: 'beat', piv: [0, 0] }),
  ] },
  cursor_click: { t: 'Mouse Cursor Click', k: ['cursor', 'click', 'mouse pointer', 'button click', 'interface', 'web', 'select', 'online', 'computer'], b: () => [
    S_(pc(-62, -62, 46), 'c', 10, { tag: 'ripple', piv: [-62, -62] }),
    F_(pp([[-62, -62], [96, 44], [28, 58], [64, 136], [32, 150], [-4, 72], [-56, 120]]), 'l', { tag: 'press', piv: [-62, -62] }),
  ] },
  game_controller: { t: 'Game Controller', k: ['game controller', 'gaming', 'gamepad', 'video game', 'esports', 'console', 'play', 'entertainment', 'joystick'], b: () => [
    F_(ps('M-172 -42 C-172 -104 -122 -112 -62 -102 L62 -102 C122 -112 172 -104 172 -42 L192 80 C202 142 142 162 112 112 L82 62 L-82 62 L-112 112 C-142 162 -202 142 -192 80 Z'), 'a', { tag: 'shake' }),
    F_(pp([[-122, -48], [-98, -48], [-98, -72], [-74, -72], [-74, -48], [-50, -48], [-50, -24], [-74, -24], [-74, 0], [-98, 0], [-98, -24], [-122, -24]]), 'l', { tag: 'shake' }),
    F_(pc(84, -60, 17), 'b', { tag: 'blink', ph: 0 }), F_(pc(118, -28, 17), 'c', { tag: 'blink', ph: 0.5 }), F_(pc(50, -28, 17), 'c', { tag: 'blink', ph: 0.25 }), F_(pc(84, 4, 17), 'b', { tag: 'blink', ph: 0.75 }),
  ] },
  headphones: { t: 'Headphones Music', k: ['headphones', 'music', 'audio', 'sound', 'listening', 'podcast', 'song', 'earphones', 'entertainment'], b: () => [
    S_(ps('M-142 40 C-142 -172 142 -172 142 40'), 'a', 30), F_(pr(-176, 6, 66, 136, 28), 'b', { tag: 'beat', piv: [-143, 74] }),
    F_(pr(110, 6, 66, 136, 28), 'b', { tag: 'beat', piv: [143, 74] }), F_(noteP(0, -20, 0.55), 'c', { tag: 'rise', ph: 0 }),
  ] },
  camera: { t: 'Photo Camera', k: ['camera', 'photography', 'photo', 'lens', 'snapshot', 'photographer', 'picture', 'shutter', 'travel'], b: () => [
    F_(pr(-72, -132, 144, 54, 12), 'a'), F_(pr(-176, -92, 352, 228, 30), 'a'), F_(pc(0, 22, 98), 'd'), F_(pc(0, 22, 68), 'b'),
    F_(pc(0, 22, 32), 'e', { tag: 'beat', piv: [0, 22] }), F_(pr(104, -70, 46, 28, 6), 'l', { tag: 'flash' }), F_(pe(-26, 0, 15, 8, -0.6), 'l'),
  ] },
  music_note: { t: 'Music Notes', k: ['music note', 'melody', 'song', 'sound', 'audio', 'musical', 'rhythm', 'concert', 'tune'], b: () => [
    F_(noteP(-10, 0, 1.25), 'a', { tag: 'bounce2', ph: 0 }), F_(noteP(130, -120, 0.5), 'c', { tag: 'rise', ph: 0.2 }), F_(noteP(-150, -110, 0.4), 'b', { tag: 'rise', ph: 0.6 }),
  ] },
  lantern: { t: 'Festival Lantern', k: ['lantern', 'festival', 'celebration', 'ramadan', 'eid', 'culture', 'tradition', 'light', 'holiday'], b: () => [
    S_(pl([[0, -205], [0, -162]]), 'm', 8, { tag: 'swing', piv: [0, -205] }), F_(pr(-62, -168, 124, 30, 8), 'a', { tag: 'swing', piv: [0, -205] }),
    F_(ps('M-92 -138 L92 -138 C124 -40 124 40 92 138 L-92 138 C-124 40 -124 -40 -92 -138 Z'), 'b', { tag: 'swing', piv: [0, -205] }),
    F_(pe(0, 0, 56, 86), 'c', { tag: 'swing', piv: [0, -205] }), S_(ps('M-40 -138 C-58 -40 -58 40 -40 138'), 'a', 8, { tag: 'swing', piv: [0, -205] }),
    S_(ps('M40 -138 C58 -40 58 40 40 138'), 'a', 8, { tag: 'swing', piv: [0, -205] }), F_(pr(-62, 136, 124, 28, 8), 'a', { tag: 'swing', piv: [0, -205] }),
    S_(pl([[0, 164], [0, 200]]), 'c', 10, { tag: 'swing', piv: [0, -205] }),
  ] },
  crescent_star: { t: 'Crescent Moon Star', k: ['crescent moon', 'star', 'ramadan', 'eid', 'islamic', 'night', 'culture', 'religion', 'holiday'], b: () => [
    F_(ps('M40 -160 A165 165 0 1 0 40 160 A132 132 0 1 1 40 -160 Z'), 'b', { tag: 'sway', piv: [0, 0] }),
    F_(starP(92, -30, 62, 26), 'c', { tag: 'twinkle', piv: [92, -30] }), F_(starP(150, -140, 22, 9), 'l', { tag: 'twinkle', piv: [150, -140], ph: 0.5 }),
  ] },
  firework: { t: 'Fireworks Celebration', k: ['fireworks', 'celebration', 'new year', 'festival', 'party', 'holiday', 'sparkle', 'event', 'burst'], custom: 'firework' },
  medal: { t: 'Gold Medal Award', k: ['medal', 'award', 'winner', 'first place', 'champion', 'sports', 'achievement', 'prize', 'gold'], b: () => [
    F_(pp([[-78, -205], [-14, -205], [40, -40], [-24, -40]]), 'a', { tag: 'swing', piv: [0, -205] }),
    F_(pp([[78, -205], [14, -205], [-40, -40], [24, -40]]), 'c', { tag: 'swing', piv: [0, -205] }),
    F_(pc(0, 60, 104), 'b', { tag: 'swing', piv: [0, -205] }), F_(pc(0, 60, 74), 'b', { tag: 'swing', piv: [0, -205] }), F_(starP(0, 60, 46, 20), 'l', { tag: 'swing', piv: [0, -205] }),
  ] },
  dumbbell: { t: 'Fitness Dumbbell', k: ['dumbbell', 'fitness', 'gym', 'workout', 'exercise', 'strength', 'training', 'sport', 'health'], b: () => [
    F_(pr(-150, -14, 300, 28, 10), 'm', { tag: 'hop' }), F_(pr(-176, -92, 42, 184, 14), 'a', { tag: 'hop' }), F_(pr(-130, -70, 34, 140, 12), 'a', { tag: 'hop' }),
    F_(pr(134, -92, 42, 184, 14), 'a', { tag: 'hop' }), F_(pr(96, -70, 34, 140, 12), 'a', { tag: 'hop' }),
  ] },
  basketball: { t: 'Basketball Ball', k: ['basketball', 'ball', 'sport', 'game', 'team', 'court', 'fitness', 'play', 'competition'], b: () => [
    F_(pc(0, 0, 168), 'c', { tag: 'spin', sp: 0.5, piv: [0, 0] }), S_(pl([[-168, 0], [168, 0]]), 'd', 10, { tag: 'spin', sp: 0.5, piv: [0, 0] }),
    S_(pl([[0, -168], [0, 168]]), 'd', 10, { tag: 'spin', sp: 0.5, piv: [0, 0] }), S_(ps('M-118 -120 C-60 -42 -60 42 -118 120'), 'd', 10, { tag: 'spin', sp: 0.5, piv: [0, 0] }),
    S_(ps('M118 -120 C60 -42 60 42 118 120'), 'd', 10, { tag: 'spin', sp: 0.5, piv: [0, 0] }),
  ] },
  shopping_bag: { t: 'Shopping Bag', k: ['shopping bag', 'shopping', 'sale', 'retail', 'store', 'purchase', 'fashion', 'ecommerce', 'boutique'], b: () => [
    S_(ps('M-62 -80 C-62 -172 62 -172 62 -80'), 'd', 16, { tag: 'hop' }), F_(pp([[-142, -92], [142, -92], [162, 172], [-162, 172]]), 'a', { tag: 'hop' }),
    F_(pr(-142, -92, 284, 30, 0), 'b', { tag: 'hop' }), F_(starP(0, 48, 52, 22), 'l', { tag: 'hop' }),
  ] },
  suitcase: { t: 'Travel Suitcase', k: ['suitcase', 'travel', 'luggage', 'vacation', 'trip', 'tourism', 'journey', 'holiday', 'baggage'], b: () => [
    S_(ps('M-50 -125 L-50 -165 L50 -165 L50 -125'), 'd', 16), F_(pr(-132, -128, 264, 290, 32), 'a'),
    F_(pr(-72, -128, 30, 290, 0), 'b'), F_(pr(42, -128, 30, 290, 0), 'b'), F_(pc(-82, 178, 20), 'd'), F_(pc(82, 178, 20), 'd'), F_(pc(0, 20, 34), 'c', { tag: 'beat', piv: [0, 20] }),
  ] },
  airplane: { t: 'Airplane Flight', k: ['airplane', 'flight', 'travel', 'aviation', 'plane', 'airline', 'trip', 'tourism', 'flying'], b: () => [
    F_(pp([[50, 0], [-50, -178], [-108, -178], [-38, 0]]), 'a'), F_(pp([[50, 0], [-50, 178], [-108, 178], [-38, 0]]), 'a'),
    F_(pp([[-150, 0], [-196, -82], [-222, -82], [-188, 0]]), 'a'), F_(pp([[-150, 0], [-196, 82], [-222, 82], [-188, 0]]), 'a'),
    F_(ps('M-200 0 C-200 -26 -170 -36 -120 -36 L150 -36 C192 -36 206 -10 206 0 C206 10 192 36 150 36 L-120 36 C-170 36 -200 26 -200 0 Z'), 'l'), F_(pe(158, 0, 30, 17), 'b'),
  ] },
  hot_air_balloon: { t: 'Hot Air Balloon', k: ['hot air balloon', 'travel', 'adventure', 'sky', 'flight', 'tourism', 'freedom', 'balloon', 'vacation'], b: () => [
    S_(pl([[-34, 100], [-30, 142]]), 'd', 5), S_(pl([[34, 100], [30, 142]]), 'd', 5), F_(pr(-42, 140, 84, 58, 10), 'w'),
    F_(ps('M0 -194 C112 -194 152 -102 132 -20 C116 40 62 80 30 102 L-30 102 C-62 80 -116 40 -132 -20 C-152 -102 -112 -194 0 -194 Z'), 'a'),
    F_(ps('M0 -194 C42 -194 57 -102 47 -20 C42 40 26 80 15 102 L-15 102 C-26 80 -42 40 -47 -20 C-57 -102 -42 -194 0 -194 Z'), 'b'),
  ] },
  car: { t: 'Modern Car', k: ['car', 'automobile', 'vehicle', 'driving', 'transport', 'road', 'auto', 'sedan', 'travel'], b: () => [
    F_(ps('M-192 42 L-192 -8 C-192 -30 -172 -40 -150 -42 L-92 -50 L-42 -110 C-32 -120 -22 -124 -6 -124 L80 -124 C96 -124 106 -120 116 -106 L162 -50 C187 -45 202 -30 202 -8 L202 42 Z'), 'a', { tag: 'hop' }),
    F_(pp([[-72, -52], [-30, -104], [30, -104], [30, -52]]), 'l', { tag: 'hop' }), F_(pp([[48, -52], [48, -104], [84, -104], [122, -52]]), 'l', { tag: 'hop' }),
    F_(pe(196, -14, 8, 14), 'c', { tag: 'hop' }), F_(pc(-110, 46, 46), 'd'), F_(pc(-110, 46, 20), 'm', { tag: 'spin', piv: [-110, 46] }),
    F_(pc(122, 46, 46), 'd'), F_(pc(122, 46, 20), 'm', { tag: 'spin', piv: [122, 46] }),
  ] },
  truck: { t: 'Delivery Truck', k: ['delivery truck', 'truck', 'shipping', 'logistics', 'cargo', 'transport', 'freight', 'delivery', 'parcel'], b: () => [
    F_(pr(-205, -125, 255, 195, 14), 'l'), F_(starP(-78, -28, 40, 18), 'c'),
    F_(ps('M60 70 L60 -82 L142 -82 C162 -82 172 -72 182 -52 L212 0 L212 70 Z'), 'a'), F_(pp([[82, -62], [146, -62], [172, -12], [82, -12]]), 'e'),
    F_(pc(-130, 78, 36), 'd'), F_(pc(-130, 78, 15), 'm', { tag: 'spin', piv: [-130, 78] }), F_(pc(140, 78, 36), 'd'), F_(pc(140, 78, 15), 'm', { tag: 'spin', piv: [140, 78] }),
  ] },
  compass: { t: 'Navigation Compass', k: ['compass', 'navigation', 'direction', 'travel', 'adventure', 'explore', 'orientation', 'journey', 'map'], b: () => [
    F_(pc(0, 0, 172), 'a'), F_(pc(0, 0, 140), 'l'),
    S_(pl([[0, -128], [0, -108]]), 'm', 8), S_(pl([[0, 128], [0, 108]]), 'm', 8), S_(pl([[-128, 0], [-108, 0]]), 'm', 8), S_(pl([[128, 0], [108, 0]]), 'm', 8),
    F_(pp([[0, -118], [26, 0], [-26, 0]]), 'c', { tag: 'swing', piv: [0, 0] }), F_(pp([[0, 118], [26, 0], [-26, 0]]), 'm', { tag: 'swing', piv: [0, 0] }), F_(pc(0, 0, 14), 'd'),
  ] },
  umbrella: { t: 'Beach Umbrella', k: ['beach umbrella', 'summer', 'vacation', 'beach', 'holiday', 'sun', 'travel', 'relax', 'resort'], b: () => [
    S_(pl([[0, -100], [0, 190]]), 'd', 12),
    F_(ps('M-205 0 C-205 -128 205 -128 205 0 Q154 -26 103 0 Q52 -26 0 0 Q-52 -26 -103 0 Q-154 -26 -205 0 Z'), 'a', { tag: 'sway', piv: [0, 190] }),
    F_(ps('M-60 -2 C-60 -90 -20 -118 0 -120 C20 -118 60 -90 60 -2 Q30 -20 0 0 Q-30 -20 -60 -2 Z'), 'b', { tag: 'sway', piv: [0, 190] }),
  ] },
  robot: { t: 'Friendly Robot', k: ['robot', 'artificial intelligence', 'ai', 'robotics', 'automation', 'bot', 'chatbot', 'technology', 'machine'], b: () => [
    S_(pl([[0, -150], [0, -196]]), 'm', 8), F_(pc(0, -202, 17), 'c', { tag: 'blink' }), F_(pr(-176, -70, 34, 84, 12), 'm'), F_(pr(142, -70, 34, 84, 12), 'm'),
    F_(pr(-92, 90, 184, 100, 30), 'a'), F_(pr(-142, -152, 284, 238, 52), 'l'), F_(pr(-112, -112, 224, 112, 40), 'e'),
    F_(pe(-50, -56, 22, 26), 'b', { tag: 'blinky', piv: [-50, -56] }), F_(pe(50, -56, 22, 26), 'b', { tag: 'blinky', piv: [50, -56] }), F_(pr(-50, 30, 100, 16, 8), 'm'),
  ] },
  thermometer: { t: 'Thermometer Temperature', k: ['thermometer', 'temperature', 'fever', 'weather', 'heat', 'health', 'medical', 'climate', 'measure'], b: () => [
    F_(pr(-32, -182, 64, 290, 32), 'l'), F_(pc(0, 122, 62), 'c'), F_(pr(-15, -100, 30, 222, 15), 'c', { tag: 'level', piv: [0, 122] }),
    S_(pl([[40, -140], [66, -140]]), 'm', 8), S_(pl([[40, -90], [66, -90]]), 'm', 8), S_(pl([[40, -40], [66, -40]]), 'm', 8), S_(pl([[40, 10], [66, 10]]), 'm', 8),
  ] },
  flower: { t: 'Blooming Flower', k: ['flower', 'bloom', 'spring', 'blossom', 'garden', 'petals', 'nature', 'floral', 'plant'], b: () => {
    const pet = new Path2D();
    for (let i = 0; i < 8; i++) pet.addPath(pe(0, -92, 44, 82), new DOMMatrix().rotate(i * 45));
    return [F_(pet, 'c', { tag: 'spin', sp: 0.2, piv: [0, 0] }), F_(pc(0, 0, 66), 'b'), F_(pc(-18, -18, 16), 'l')];
  } },
};

const ICON_NAMES = Object.keys(ICON);

/* --- ICON RENDERING & MICRO-ANIMATIONS --- */
function colOf(c, pal) {
  return c && c[0] === '#' ? c : pal[c] || c;
}
function tagXf(pt) {
  const tg = pt.tag;
  if (!tg) return {};
  const [px, py] = pt.piv || [0, 0];
  const o = pt.ph || 0;
  const around = (fn) => {
    ctx.translate(px, py);
    fn();
    ctx.translate(-px, -py);
  };
  switch (tg) {
    case 'spin': around(() => ctx.rotate(ph(pt.sp || 0.35, 0))); break;
    case 'spinr': around(() => ctx.rotate(-ph((pt.sp || 0.35) * 1.4, 0))); break;
    case 'swing': around(() => ctx.rotate(Math.sin(ph(0.45, o)) * 0.16)); break;
    case 'sway': around(() => ctx.rotate(Math.sin(ph(0.35, o)) * 0.06)); break;
    case 'beat': { const s = 1 + 0.08 * Math.pow(Math.max(0, Math.sin(ph(1, o))), 3); around(() => ctx.scale(s, s)); break; }
    case 'flick': { const s = 0.82 + 0.25 * Math.abs(Math.sin(ph(6, o))); around(() => ctx.scale(1, s)); break; }
    case 'float': ctx.translate(0, Math.sin(ph(0.8, o)) * 10); break;
    case 'hop': ctx.translate(0, -Math.abs(Math.sin(ph(0.7, o))) * 16); break;
    case 'shake': ctx.rotate(Math.sin(ph(3, o)) * 0.03 * Math.max(0, Math.sin(ph(0.4, o)))); break;
    case 'blink': return { dim: Math.sin(ph(0.9, o)) < -0.3 };
    case 'flash': return { dim: fr(0.5, o) < 0.9 };
    case 'blinky': { const q = fr(0.3, o); if (q > 0.94) around(() => ctx.scale(1, 0.12)); break; }
    case 'drop': {
      const q = fr(0.6, o);
      ctx.translate(0, q * 95);
      const s = q > 0.75 ? 1 - (q - 0.75) / 0.25 : 1;
      around(() => ctx.scale(Math.max(0.01, s), Math.max(0.01, s)));
      if (q > 0.98) return { skip: true };
      break;
    }
    case 'rise': {
      const q = fr(0.5, o);
      ctx.translate(Math.sin(q * TAU) * 8, -q * 120);
      const s = q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1;
      around(() => ctx.scale(Math.max(0.01, s), Math.max(0.01, s)));
      if (q > 0.98) return { skip: true };
      break;
    }
    case 'steam': { const q = fr(0.5, o); ctx.translate(0, -q * 40); return { lw: q > 0.6 ? 1 - (q - 0.6) / 0.4 : 1 }; }
    case 'spinx': around(() => ctx.scale(Math.max(0.06, Math.abs(Math.cos(ph(0.3, o)))), 1)); break;
    case 'flap': around(() => ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(ph(1.6, o))), 1)); break;
    case 'flapy': around(() => ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(ph(1.6, o))))); break;
    case 'wave': { const q = fr(1, o); if (q > 0.6) return { skip: true }; break; }
    case 'twinkle': { const s = 0.8 + 0.3 * Math.abs(Math.sin(ph(0.8, o))); around(() => ctx.scale(s, s)); break; }
    case 'ripple': { const q = fr(0.6, o); const s = 0.6 + q * 0.7; around(() => ctx.scale(s, s)); return { lw: Math.max(0.05, 1 - q) }; }
    case 'press': { const q = fr(0.6, o); const s = q < 0.15 ? 0.9 : 1; around(() => ctx.scale(s, s)); break; }
    case 'level': { const s = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(ph(0.25, o))); around(() => ctx.scale(1, s)); break; }
    case 'bounce2': ctx.translate(0, -Math.abs(Math.sin(ph(0.8, o))) * 24); break;
    case 'drawon': { const q = fr(0.35, o); return { dash: Math.min(1, 0.05 + q * 2.2) }; }
  }
  return {};
}
function setDash(rv) {
  if (rv < 1) ctx.setLineDash([2600 * rv, 2600]);
  else ctx.setLineDash([]);
}
function drawIcon(name, pal, style, reveal = 1) {
  const def = ICON[name] || ICON.rocket;
  if (def.custom) {
    CUSTOM[def.custom](pal, style, reveal);
    return;
  }
  if (!def.parts) def.parts = def.b();
  const line = style === 'line' || style === 'neon';
  const neon = style === 'neon';
  for (const pt of def.parts) {
    ctx.save();
    const r = tagXf(pt);
    if (r.skip) {
      ctx.restore();
      continue;
    }
    const dash = r.dash !== undefined ? r.dash : reveal;
    let col = colOf(pt.c, pal);
    if (r.dim) col = sh(col, 0.55);
    const lwk = r.lw !== undefined ? r.lw : 1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (neon) {
      ctx.shadowColor = col;
      ctx.shadowBlur = 28;
    }
    if (line) {
      ctx.lineWidth = (pt.st ? Math.max(8, pt.w * 0.7) : 10) * lwk;
      ctx.strokeStyle = col;
      setDash(dash);
      ctx.stroke(pt.p);
    } else if (pt.st) {
      ctx.lineWidth = (pt.w + 14) * lwk;
      ctx.strokeStyle = pal.d;
      setDash(dash);
      ctx.stroke(pt.p);
      ctx.lineWidth = pt.w * lwk;
      ctx.strokeStyle = col;
      ctx.stroke(pt.p);
    } else {
      const fa = clamp((reveal - 0.45) / 0.4);
      if (fa > 0) {
        ctx.save();
        ctx.globalAlpha *= fa;
        if (style === 'glossy') {
          const g = ctx.createLinearGradient(-180, -200, 160, 200);
          g.addColorStop(0, sh(colOf(pt.c, pal), r.dim ? 0.7 : 1.28));
          g.addColorStop(0.55, col);
          g.addColorStop(1, sh(colOf(pt.c, pal), r.dim ? 0.4 : 0.74));
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = col;
        }
        ctx.fill(pt.p);
        ctx.restore();
      }
      ctx.lineWidth = style === 'glossy' ? 9 : 11;
      ctx.strokeStyle = pal.d;
      setDash(reveal);
      ctx.stroke(pt.p);
    }
    ctx.restore();
  }
  if (style === 'glossy' && reveal >= 1) {
    const main = def.parts.find((p) => !p.st && !p.tag) || def.parts[0];
    ctx.save();
    ctx.clip(main.p);
    const x = -420 + fr(0.25) * 900;
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath();
    ctx.moveTo(x, -220);
    ctx.lineTo(x + 90, -220);
    ctx.lineTo(x - 60, 220);
    ctx.lineTo(x - 150, 220);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.setLineDash([]);
}

const CUSTOM = {
  atom(pal, style) {
    const line = style === 'line' || style === 'neon';
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 178, 64, 0, 0, TAU);
      if (!line) {
        ctx.lineWidth = 24;
        ctx.strokeStyle = pal.d;
        ctx.stroke();
      }
      ctx.lineWidth = 12;
      ctx.strokeStyle = pal.a;
      ctx.stroke();
      ctx.restore();
    }
    for (let k = 0; k < 3; k++) {
      const a = ph(0.5, k / 3);
      const x = Math.cos(a) * 178;
      const y = Math.sin(a) * 64;
      ctx.save();
      ctx.rotate((k * Math.PI) / 3);
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, TAU);
      ctx.fillStyle = pal.b;
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = pal.d;
      ctx.stroke();
      ctx.restore();
    }
    const s = 1 + 0.06 * Math.sin(ph(1));
    ctx.beginPath();
    ctx.arc(0, 0, 40 * s, 0, TAU);
    ctx.fillStyle = pal.c;
    if (!line) ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = line ? pal.c : pal.d;
    ctx.stroke();
  },
  dna(pal, style) {
    const line = style === 'line' || style === 'neon';
    const off = ph(0.4);
    ctx.save();
    ctx.rotate(-0.35);
    ctx.lineCap = 'round';
    for (let x = -190; x <= 190; x += 30) {
      const y1 = Math.sin(x / 52 + off) * 88;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, -y1);
      ctx.lineWidth = line ? 6 : 10;
      ctx.strokeStyle = pal.m;
      ctx.stroke();
    }
    for (const [sg, c] of [[1, pal.a], [-1, pal.b]]) {
      ctx.beginPath();
      for (let x = -200; x <= 200; x += 6) {
        const y = sg * Math.sin(x / 52 + off) * 88;
        if (x === -200) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (!line) {
        ctx.lineWidth = 34;
        ctx.strokeStyle = pal.d;
        ctx.stroke();
      }
      ctx.lineWidth = line ? 12 : 22;
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    ctx.restore();
  },
  globe(pal, style) {
    const line = style === 'line' || style === 'neon';
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 172, 0, TAU);
    if (!line) {
      ctx.fillStyle = pal.a;
      ctx.fill();
    }
    ctx.clip();
    const sh_ = fr(0.12) * 520;
    for (let k = -1; k < 2; k++) {
      const ox = k * 520 + sh_ - 260;
      ctx.fillStyle = pal.b;
      for (const [x, y, rx, ry] of [[-60, -70, 90, 55], [80, 20, 70, 90], [-120, 90, 60, 40], [150, -110, 55, 35], [-10, 140, 40, 25]]) {
        ctx.beginPath();
        ctx.ellipse(ox + x, y, rx, ry, 0.3, 0, TAU);
        if (line) {
          ctx.lineWidth = 8;
          ctx.strokeStyle = pal.b;
          ctx.stroke();
        } else {
          ctx.fill();
        }
      }
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,.4)';
    for (const rx of [60, 120]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, 172, 0, 0, TAU);
      ctx.stroke();
    }
    for (const y of [-90, 0, 90]) {
      ctx.beginPath();
      ctx.moveTo(-180, y);
      ctx.lineTo(180, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(0, 0, 172, 0, TAU);
    ctx.lineWidth = line ? 10 : 12;
    ctx.strokeStyle = line ? pal.a : pal.d;
    ctx.stroke();
  },
  toggle(pal) {
    const v = Math.sin(ph(0.3));
    const s = smooth((v + 0.4) / 0.8);
    ctx.beginPath();
    ctx.roundRect(-180, -82, 360, 164, 82);
    ctx.fillStyle = mixc(pal.m, pal.a, s);
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = pal.d;
    ctx.stroke();
    const x = lerp(-98, 98, s);
    ctx.beginPath();
    ctx.arc(x, 0, 62, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.lineWidth = 12;
    if (s > 0.5) {
      ctx.strokeStyle = pal.a;
      ctx.beginPath();
      ctx.moveTo(x - 24, 2);
      ctx.lineTo(x - 6, 20);
      ctx.lineTo(x + 26, -16);
      ctx.stroke();
    } else {
      ctx.strokeStyle = pal.m;
      ctx.beginPath();
      ctx.moveTo(x - 18, -18);
      ctx.lineTo(x + 18, 18);
      ctx.moveTo(x + 18, -18);
      ctx.lineTo(x - 18, 18);
      ctx.stroke();
    }
  },
  firework(pal) {
    const cols = [pal.a, pal.b, pal.c, pal.e];
    for (let k = 0; k < 3; k++) {
      const q = fr(0.45, k / 3);
      const cx = [-80, 90, 0][k];
      const cy = [-60, -20, 70][k];
      const R = 40 + q * 150;
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14 + k;
        const x1 = cx + Math.cos(a) * R * 0.55;
        const y1 = cy + Math.sin(a) * R * 0.55;
        const x2 = cx + Math.cos(a) * R;
        const y2 = cy + Math.sin(a) * R + q * q * 30;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1, 12 * (1 - q));
        ctx.strokeStyle = cols[(i + k) % 4];
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, 16 * (1 - q)), 0, TAU);
      ctx.fillStyle = cols[k];
      ctx.fill();
    }
  },
};
