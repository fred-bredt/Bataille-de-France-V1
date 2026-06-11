/* =====================================================================
   FRANCE 1940 — Rendu canvas : carte papier, rivières, pions OTAN
   ===================================================================== */
'use strict';

var HEXSIZE = 34;
var CAM = { x: 0, y: 0, scale: 1 };
var canvas = null, ctx = null;
var ANIM_MOVES = {};   // unitId -> {path:[[q,r]..], t0, dur}
var FX = [];           // effets de combat {q,r,t0,dur,die,res,col}
var HOVER = null;      // [q,r] sous la souris

function initCanvas() {
  canvas = document.getElementById('map');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', function () { resizeCanvas(); });
  requestAnimationFrame(frame);
}
function resizeCanvas() {
  if (!canvas) return;
  var r = canvas.parentElement.getBoundingClientRect();
  canvas.width = Math.max(200, r.width) * devicePixelRatio;
  canvas.height = Math.max(200, r.height) * devicePixelRatio;
}
function mapPixelSize() {
  var s = HEXSIZE;
  return [s * (1.5 * (G.scn.mapW - 1) + 2) + s, s * Math.SQRT3 * (G.scn.mapH + 0.6) + s];
}
function fitCamera() {
  var mp = mapPixelSize();
  var cw = canvas.width / devicePixelRatio, ch = canvas.height / devicePixelRatio;
  CAM.scale = clamp(Math.min((cw - 30) / mp[0], (ch - 30) / mp[1]), 0.3, 1.8);
  CAM.x = (cw - mp[0] * CAM.scale) / 2;
  CAM.y = (ch - mp[1] * CAM.scale) / 2;
}
function worldToScreen(x, y) { return [x * CAM.scale + CAM.x, y * CAM.scale + CAM.y]; }
function screenToWorld(x, y) { return [(x - CAM.x) / CAM.scale, (y - CAM.y) / CAM.scale]; }
function pixelToHex(sx, sy) {
  var w = screenToWorld(sx, sy);
  var best = null, bd = 1e9;
  for (var q = 0; q < G.scn.mapW; q++) for (var r = 0; r < G.scn.mapH; r++) {
    var c = HEX.center(q, r, HEXSIZE);
    var d = (c[0] - w[0]) * (c[0] - w[0]) + (c[1] - w[1]) * (c[1] - w[1]);
    if (d < bd) { bd = d; best = [q, r]; }
  }
  if (best && bd <= HEXSIZE * HEXSIZE) return best;
  return null;
}
function centerOn(q, r) {
  var c = HEX.center(q, r, HEXSIZE);
  var cw = canvas.width / devicePixelRatio, ch = canvas.height / devicePixelRatio;
  CAM.x = cw / 2 - c[0] * CAM.scale;
  CAM.y = ch / 2 - c[1] * CAM.scale;
}

/* ---------- boucle ---------- */
function frame(ts) {
  if (G && !document.getElementById('game').classList.contains('hidden')) draw(ts);
  requestAnimationFrame(frame);
}

function unitDrawPos(u, ts) {
  var a = ANIM_MOVES[u.id];
  if (!a) return HEX.center(u.q, u.r, HEXSIZE);
  var t = clamp((ts - a.t0) / a.dur, 0, 1);
  if (t >= 1) { delete ANIM_MOVES[u.id]; return HEX.center(u.q, u.r, HEXSIZE); }
  var seg = t * (a.path.length - 1);
  var i = Math.min(Math.floor(seg), a.path.length - 2);
  var f = seg - i;
  var c1 = HEX.center(a.path[i][0], a.path[i][1], HEXSIZE);
  var c2 = HEX.center(a.path[i + 1][0], a.path[i + 1][1], HEXSIZE);
  return [c1[0] + (c2[0] - c1[0]) * f, c1[1] + (c2[1] - c1[1]) * f];
}

/* ---------- dessin principal ---------- */
function draw(ts) {
  ts = ts || 0;
  var dpr = devicePixelRatio;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#211e18';
  ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);
  ctx.translate(CAM.x, CAM.y);
  ctx.scale(CAM.scale, CAM.scale);

  var scn = G.scn, s = HEXSIZE;
  /* fond papier */
  var mp = mapPixelSize();
  ctx.fillStyle = '#ece4c9';
  ctx.fillRect(-s * 0.4, -s * 0.4, mp[0] + s * 0.8, mp[1] + s * 0.8);
  ctx.strokeStyle = '#4d4434'; ctx.lineWidth = 3;
  ctx.strokeRect(-s * 0.4, -s * 0.4, mp[0] + s * 0.8, mp[1] + s * 0.8);

  /* hexagones */
  for (var q = 0; q < scn.mapW; q++) for (var r = 0; r < scn.mapH; r++) {
    var ch = terrainCh(scn, q, r);
    if (ch === 'x') continue;
    var t = TERRAIN[ch];
    var c = HEX.center(q, r, s);
    hexPath(c[0], c[1], s);
    ctx.fillStyle = t.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,68,44,.35)'; ctx.lineWidth = 1;
    ctx.stroke();
    drawTerrainDecor(ch, c[0], c[1], s, q, r);
  }
  /* sorties de carte */
  drawExitMarkers();
  /* rivières */
  ctx.lineCap = 'round';
  scn.rivers.forEach(function (p) { drawRiverSide(p[0], p[1], p[2], p[3], s); });
  /* objectifs */
  scn.objectives.forEach(function (o, i) {
    var c = HEX.center(o.q, o.r, s);
    drawStar(c[0], c[1] - s * 0.52, s * 0.2, G.owner[i] === 'german' ? '#3c3c34' : '#b08d2f');
  });
  /* étiquettes */
  ctx.textAlign = 'center';
  ctx.fillStyle = '#4a4232';
  scn.objectives.forEach(function (o) {
    ctx.font = 'bold ' + (s * 0.30) + 'px Georgia';
    ctx.fillText(o.name, HEX.center(o.q, o.r, s)[0], HEX.center(o.q, o.r, s)[1] + s * 0.82);
  });
  (scn.labels || []).forEach(function (l) {
    ctx.font = 'italic ' + (s * 0.28) + 'px Georgia';
    var c = HEX.center(l.q, l.r, s);
    ctx.fillText(l.t, c[0], c[1] + s * 0.5);
  });

  /* surbrillances UI */
  drawHighlights(ts);

  /* unités */
  var stacks = {};
  aliveUnits().forEach(function (u) {
    var k = hk(u.q, u.r);
    (stacks[k] = stacks[k] || []).push(u);
  });
  for (var k in stacks) {
    var us = stacks[k];
    for (var i = 0; i < us.length; i++) {
      var u = us[i];
      var pos = unitDrawPos(u, ts);
      var off = (us.length > 1) ? (i === 0 ? -3.5 : 3.5) : 0;
      var isSel = UI.selUnit && UI.selUnit.id === u.id;
      drawCounter(pos[0] + off, pos[1] + off, u, isSel, ts);
    }
  }

  /* effets de combat */
  drawFx(ts);

  /* survol */
  if (HOVER) {
    var hc = HEX.center(HOVER[0], HOVER[1], s);
    hexPath(hc[0], hc[1], s);
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

function hexPath(cx, cy, s) {
  var pts = HEX.corners(cx, cy, s);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < 6; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function drawTerrainDecor(ch, cx, cy, s, q, r) {
  ctx.save();
  if (ch === 'f') {
    ctx.fillStyle = '#5d7345';
    var pts = [[-0.3, -0.15], [0.18, -0.32], [0.05, 0.22], [-0.12, 0.33], [0.33, 0.1]];
    for (var i = 0; i < 5; i++) {
      var rr = s * (0.10 + ((q * 7 + r * 13 + i) % 3) * 0.018);
      ctx.beginPath();
      ctx.arc(cx + pts[i][0] * s, cy + pts[i][1] * s, rr, 0, 7);
      ctx.fill();
    }
  } else if (ch === 'h') {
    ctx.strokeStyle = '#9c7a4a'; ctx.lineWidth = s * 0.07;
    [[-0.25, 0.05, 0.3], [0.15, -0.18, 0.26], [0.0, 0.3, 0.22]].forEach(function (a) {
      ctx.beginPath();
      ctx.arc(cx + a[0] * s, cy + a[1] * s + a[2] * s, a[2] * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    });
  } else if (ch === 'c' || ch === 'C') {
    ctx.fillStyle = ch === 'C' ? '#6e3a30' : '#7d5747';
    var n = ch === 'C' ? 7 : 4;
    var bp = [[-0.3, -0.12], [0.05, -0.3], [0.25, -0.05], [-0.1, 0.12], [0.18, 0.22], [-0.32, 0.22], [0.0, -0.08]];
    for (var b = 0; b < n; b++) ctx.fillRect(cx + bp[b][0] * s - s * 0.09, cy + bp[b][1] * s - s * 0.09, s * 0.2, s * 0.18);
  } else if (ch === 'F') {
    ctx.strokeStyle = '#5a5a52'; ctx.fillStyle = '#8a8a7c'; ctx.lineWidth = 1;
    for (var f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(cx + f * s * 0.34 - s * 0.13, cy + s * 0.15);
      ctx.lineTo(cx + f * s * 0.34, cy - s * 0.18);
      ctx.lineTo(cx + f * s * 0.34 + s * 0.13, cy + s * 0.15);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (ch === 'M') {
    ctx.strokeStyle = '#8c3a23'; ctx.fillStyle = '#8c3a23'; ctx.lineWidth = 1;
    var mpts = [[-0.28, -0.18], [0.1, -0.28], [0.3, 0.05], [-0.05, 0.12], [-0.3, 0.26], [0.18, 0.3]];
    for (var mm = 0; mm < 6; mm++) {
      ctx.beginPath();
      ctx.arc(cx + mpts[mm][0] * s, cy + mpts[mm][1] * s, s * 0.05, 0, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + mpts[mm][0] * s - s * 0.09, cy + mpts[mm][1] * s);
      ctx.lineTo(cx + mpts[mm][0] * s + s * 0.09, cy + mpts[mm][1] * s);
      ctx.stroke();
    }
  } else if (ch === 'm') {
    ctx.strokeStyle = '#7e8e6a'; ctx.lineWidth = s * 0.05;
    for (var mi = -1; mi <= 1; mi++) {
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy + mi * s * 0.22);
      ctx.lineTo(cx + s * 0.3, cy + mi * s * 0.22);
      ctx.stroke();
    }
  } else if (ch === '~') {
    ctx.strokeStyle = '#7795ab'; ctx.lineWidth = s * 0.05;
    for (var wi = -1; wi <= 1; wi++) {
      ctx.beginPath();
      ctx.arc(cx + wi * s * 0.1, cy + wi * s * 0.25 + s * 0.15, s * 0.18, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawRiverSide(q1, r1, q2, r2, s) {
  var c1 = HEX.corners(HEX.center(q1, r1, s)[0], HEX.center(q1, r1, s)[1], s);
  var c2pts = HEX.corners(HEX.center(q2, r2, s)[0], HEX.center(q2, r2, s)[1], s);
  var shared = [];
  for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) {
    var dx = c1[i][0] - c2pts[j][0], dy = c1[i][1] - c2pts[j][1];
    if (dx * dx + dy * dy < 1.5) { shared.push(c1[i]); break; }
  }
  if (shared.length >= 2) {
    ctx.strokeStyle = '#4a7fb5'; ctx.lineWidth = s * 0.16;
    ctx.beginPath();
    ctx.moveTo(shared[0][0], shared[0][1]);
    ctx.lineTo(shared[1][0], shared[1][1]);
    ctx.stroke();
  }
}

function drawExitMarkers() {
  var ex = G.scn.exits;
  if (!ex) return;
  var s = HEXSIZE;
  ex.hexes.forEach(function (h) {
    var c = HEX.center(h[0], h[1], s);
    hexPath(c[0], c[1], s);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = ex.side === 'german' ? 'rgba(94,99,87,.18)' : 'rgba(126,149,184,.2)';
    ctx.fillRect(c[0] - s, c[1] - s, 2 * s, 2 * s);
    ctx.restore();
    ctx.fillStyle = 'rgba(60,52,36,.65)';
    ctx.font = 'bold ' + s * 0.5 + 'px Georgia';
    ctx.textAlign = 'center';
    ctx.fillText('⇠', c[0], c[1] + s * 0.18);
  });
}

function drawStar(cx, cy, rad, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#3a3122'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5;
    var rr = (i % 2 === 0) ? rad : rad * 0.45;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](cx + rr * Math.cos(a), cy + rr * Math.sin(a));
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/* ---------- pions ---------- */
function drawCounter(cx, cy, u, selected, ts) {
  var s = HEXSIZE;
  var w = s * 1.18, h = s * 1.18;
  var nat = NATION[u.nation];
  ctx.save();
  /* ombre */
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  roundRect(cx - w / 2 + 2, cy - h / 2 + 2.5, w, h, 3); ctx.fill();
  /* corps */
  ctx.fillStyle = nat.color;
  roundRect(cx - w / 2, cy - h / 2, w, h, 3); ctx.fill();
  ctx.lineWidth = selected ? 2.6 : 1.2;
  ctx.strokeStyle = selected ? '#ffd84d' : 'rgba(0,0,0,.55)';
  ctx.stroke();
  /* nom */
  ctx.fillStyle = nat.text;
  ctx.textAlign = 'center';
  ctx.font = '600 ' + (s * 0.20) + 'px Georgia';
  var nm = u.name.length > 13 ? u.name.slice(0, 12) + '…' : u.name;
  ctx.fillText(nm, cx, cy - h * 0.30);
  /* boîte symbole OTAN */
  var bw = w * 0.52, bh = h * 0.30;
  var bx = cx - bw / 2, by = cy - bh / 2 - h * 0.02;
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#1c1913'; ctx.lineWidth = 1;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.beginPath();
  if (u.type === 'inf' || u.type === 'mot') {
    ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by + bh);
    ctx.moveTo(bx + bw, by); ctx.lineTo(bx, by + bh);
  }
  if (u.type === 'arm' || u.type === 'mot') {
    ctx.moveTo(bx + bw * 0.78, by + bh / 2);
    ctx.ellipse(bx + bw / 2, by + bh / 2, bw * 0.28, bh * 0.30, 0, 0, 7);
  }
  if (u.type === 'cav' || u.type === 'rec') {
    ctx.moveTo(bx, by + bh); ctx.lineTo(bx + bw, by);
  }
  ctx.stroke();
  if (u.type === 'rec') {
    ctx.font = 'bold ' + bh * 0.55 + 'px Georgia';
    ctx.fillStyle = '#1c1913';
    ctx.fillText('R', bx + bw * 0.16, by + bh * 0.8);
  }
  if (u.type === 'art') {
    ctx.fillStyle = '#1c1913';
    ctx.beginPath(); ctx.arc(bx + bw / 2, by + bh / 2, bh * 0.22, 0, 7); ctx.fill();
  }
  if (u.type === 'sta') {
    ctx.fillStyle = '#1c1913';
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.3, by + bh * 0.8); ctx.lineTo(bx + bw * 0.5, by + bh * 0.2);
    ctx.lineTo(bx + bw * 0.7, by + bh * 0.8); ctx.closePath(); ctx.fill();
  }
  /* taille */
  ctx.fillStyle = nat.text;
  ctx.font = (s * 0.17) + 'px Georgia';
  ctx.fillText(u.size, cx, by - s * 0.045);
  /* valeurs */
  ctx.font = 'bold ' + (s * 0.26) + 'px Georgia';
  ctx.fillText(u.atk + '-' + u.def + '-' + u.mov, cx, cy + h * 0.40);
  /* déjà jouée */
  if ((u.moved || u.attacked) && G.side === u.side && !ANIM_MOVES[u.id]) {
    ctx.fillStyle = 'rgba(40,36,28,.32)';
    roundRect(cx - w / 2, cy - h / 2, w, h, 3); ctx.fill();
  }
  ctx.restore();
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------- surbrillances ---------- */
function drawHighlights(ts) {
  var s = HEXSIZE;
  var pulse = 0.55 + 0.45 * Math.sin(ts / 280);
  if (UI.mode === 'move' && UI.reach) {
    for (var k in UI.reach.dests) {
      var p = parseHk(k);
      var c = HEX.center(p[0], p[1], s);
      hexPath(c[0], c[1], s - 1.5);
      ctx.fillStyle = 'rgba(255,252,230,.34)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(176,141,47,.8)'; ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }
  if (UI.mode === 'combat' || UI.mode === 'target') {
    enumerateHumanTargets().forEach(function (hx) {
      var c = HEX.center(hx[0], hx[1], s);
      hexPath(c[0], c[1], s - 2);
      ctx.strokeStyle = 'rgba(170,40,28,' + (0.45 + 0.4 * pulse) + ')';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    });
  }
  if (UI.mode === 'target' && UI.target) {
    var tc = HEX.center(UI.target[0], UI.target[1], s);
    hexPath(tc[0], tc[1], s - 2);
    ctx.strokeStyle = '#c01f10'; ctx.lineWidth = 3.4;
    ctx.stroke();
    /* attaquants sélectionnés */
    UI.attackers.forEach(function (id) {
      var u = G.units.find(function (x) { return x.id === id; });
      if (!u) return;
      var c = HEX.center(u.q, u.r, s);
      hexPath(c[0], c[1], s - 2.5);
      ctx.strokeStyle = 'rgba(200,60,30,.9)'; ctx.lineWidth = 2.4;
      ctx.stroke();
    });
  }
  if (UI.mode === 'advance' && G.pendingAdvance && UI.selUnit) {
    advanceTargets(UI.selUnit).forEach(function (t) {
      var c = HEX.center(t[0], t[1], s);
      hexPath(c[0], c[1], s - 2);
      ctx.strokeStyle = 'rgba(46,107,48,' + (0.5 + 0.4 * pulse) + ')';
      ctx.lineWidth = 3;
      ctx.stroke();
    });
  }
}

/* ---------- effets ---------- */
function drawFx(ts) {
  var s = HEXSIZE;
  FX = FX.filter(function (f) { return ts - f.t0 < f.dur; });
  FX.forEach(function (f) {
    var t = (ts - f.t0) / f.dur;
    var c = HEX.center(f.q, f.r, s);
    if (t < 0.5) {
      var rr = s * (0.3 + t * 1.6);
      ctx.beginPath(); ctx.arc(c[0], c[1], rr, 0, 7);
      ctx.strokeStyle = 'rgba(180,40,20,' + (1 - t * 2) * 0.9 + ')';
      ctx.lineWidth = 3.5; ctx.stroke();
    }
    /* dé + résultat */
    var ty = c[1] - s * (0.9 + t * 0.7);
    ctx.save();
    ctx.globalAlpha = t < 0.85 ? 1 : (1 - t) / 0.15;
    var bw2 = s * 1.7;
    ctx.fillStyle = '#fdf8e3';
    ctx.strokeStyle = '#3a3122'; ctx.lineWidth = 1.5;
    roundRect(c[0] - bw2 / 2, ty - s * 0.42, bw2, s * 0.62, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = (f.res === 'DE' || f.res === 'DR') ? '#2e6b30' :
      (f.res === 'EX' ? '#7a4a00' : '#8c2f23');
    ctx.font = 'bold ' + s * 0.34 + 'px Georgia';
    ctx.textAlign = 'center';
    var dieTxt = (t < 0.3) ? '⚀⚁⚂⚃⚄⚅'.charAt(Math.floor(ts / 60) % 6) : '⚀⚁⚂⚃⚄⚅'.charAt(f.die - 1);
    ctx.fillText(dieTxt + ' ' + f.col + ' → ' + (t < 0.3 ? '…' : f.res), c[0], ty);
    ctx.restore();
  });
}
