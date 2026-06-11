/* =====================================================================
   FRANCE 1940 — Moteur de jeu : état, mouvement, ZdC, combat, tours
   ===================================================================== */
'use strict';

var STACK_LIMIT = 2;
var G = null; // état de la partie en cours

/* ================= Création de partie ================= */
function newGame(scnId, humanSide) {
  var scn = SCENARIOS[scnId];
  UNIT_SEQ = 1;
  G = {
    scnId: scnId,
    scn: scn,
    humanSide: humanSide || null, // null = simulation IA vs IA
    turn: 1,
    phase: 'move',
    side: scn.firstSide,
    units: [],
    owner: {},
    vp: { gKill: 0, aKill: 0, gExit: 0, aEvac: 0 },
    attackedHexes: {},
    pendingAdvance: null,
    reinfDone: {},
    over: false,
    result: null,
    undoBuf: null,
    riverSet: {}
  };
  scn.rivers.forEach(function (p) { G.riverSet[sideKey(p[0], p[1], p[2], p[3])] = true; });
  scn.units.forEach(function (s) { G.units.push(U(s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7], s[8])); });
  scn.objectives.forEach(function (o, i) { G.owner[i] = o.owner; });
  startSidePhase();
  return G;
}

function isRiverBetween(q1, r1, q2, r2) {
  return !!G.riverSet[sideKey(q1, r1, q2, r2)];
}

/* ================= Unités / piles ================= */
function aliveUnits() { return G.units.filter(function (u) { return !u.dead && !u.exited && !u.evacuated; }); }
function unitsAt(q, r) { return aliveUnits().filter(function (u) { return u.q === q && u.r === r; }); }
function sideUnits(side) { return aliveUnits().filter(function (u) { return u.side === side; }); }
function stackSpace(q, r, side) {
  var us = unitsAt(q, r);
  if (us.length && us[0].side !== side) return 0;
  return STACK_LIMIT - us.length;
}

/* ================= Zones de contrôle ================= */
function zocSet(side) {
  var s = {};
  sideUnits(side).forEach(function (u) {
    HEX.neighbors(u.q, u.r).forEach(function (n) {
      if (inMap(G.scn, n[0], n[1])) s[hk(n[0], n[1])] = true;
    });
  });
  return s;
}
function enemyZoc(side) { return zocSet(otherSide(side)); }

/* ================= Mouvement ================= */
/* Retourne { dests: {hexKey:cost}, prev: {hexKey:fromKey} } */
function reachable(unit) {
  var scn = G.scn, limit = unit.mov;
  var ez = enemyZoc(unit.side);
  var startK = hk(unit.q, unit.r);
  var best = {}; best[startK] = 0;
  var prev = {};
  var frontier = [{ k: startK, c: 0 }];
  while (frontier.length) {
    frontier.sort(function (a, b) { return a.c - b.c; });
    var cur = frontier.shift();
    if (cur.c > best[cur.k]) continue;
    if (ez[cur.k] && cur.k !== startK) continue; // entré en ZdC ennemie : arrêt
    var ch = parseHk(cur.k), cq = ch[0], cr = ch[1];
    var nbs = HEX.neighbors(cq, cr);
    for (var i = 0; i < nbs.length; i++) {
      var nq = nbs[i][0], nr = nbs[i][1], nk = hk(nq, nr);
      if (!inMap(scn, nq, nr)) continue;
      var t = terrainAt(scn, nq, nr);
      if (t.cost < 0) continue;
      var occ = unitsAt(nq, nr);
      if (occ.length && occ[0].side !== unit.side) continue;        // hex ennemi
      if (ez[cur.k] && ez[nk]) continue;                            // ZdC → ZdC interdit
      var cost = t.cost + (isRiverBetween(cq, cr, nq, nr) ? 2 : 0) + (ez[cur.k] ? 1 : 0);
      var nc = cur.c + cost;
      if (nc > limit) continue;
      if (nc < (best[nk] !== undefined ? best[nk] : Infinity)) {
        best[nk] = nc; prev[nk] = cur.k;
        frontier.push({ k: nk, c: nc });
      }
    }
  }
  /* mouvement minimum : toujours pouvoir bouger d'1 hex légal */
  if (limit > 0) {
    var nbs2 = HEX.neighbors(unit.q, unit.r);
    for (var j = 0; j < nbs2.length; j++) {
      var mq = nbs2[j][0], mr = nbs2[j][1], mk = hk(mq, mr);
      if (best[mk] !== undefined) continue;
      if (!inMap(scn, mq, mr)) continue;
      if (terrainAt(scn, mq, mr).cost < 0) continue;
      var o2 = unitsAt(mq, mr);
      if (o2.length && o2[0].side !== unit.side) continue;
      if (ez[startK] && ez[mk]) continue;
      best[mk] = limit; prev[mk] = startK;
    }
  }
  var dests = {};
  for (var k in best) {
    if (k === startK) continue;
    var p = parseHk(k);
    if (stackSpace(p[0], p[1], unit.side) > 0) dests[k] = best[k];
  }
  return { dests: dests, prev: prev };
}

function pathFromPrev(prev, destK) {
  var path = [destK], k = destK;
  var guard = 0;
  while (prev[k] && guard++ < 500) { k = prev[k]; path.unshift(k); }
  return path.map(parseHk);
}

function moveUnit(unit, q, r) {
  G.undoBuf = { unitId: unit.id, q: unit.q, r: unit.r, moved: unit.moved };
  unit.prevQ = unit.q; unit.prevR = unit.r;
  unit.q = q; unit.r = r;
  unit.moved = true;
  updateOwnership();
}

function undoMove() {
  if (!G.undoBuf) return false;
  var u = G.units.find(function (x) { return x.id === G.undoBuf.unitId; });
  if (!u || u.dead) return false;
  u.q = G.undoBuf.q; u.r = G.undoBuf.r; u.moved = G.undoBuf.moved;
  G.undoBuf = null;
  updateOwnership();
  return true;
}

/* ================= Objectifs / possession ================= */
function updateOwnership() {
  G.scn.objectives.forEach(function (o, i) {
    var us = unitsAt(o.q, o.r);
    if (us.length) G.owner[i] = us[0].side;
  });
}

/* ================= Sorties de carte / évacuation ================= */
function exitsLeft() {
  var ex = G.scn.exits;
  if (!ex) return 0;
  return (ex.max || 99) - (G.vp.exitN || 0);
}
function isExitHex(unit) {
  var ex = G.scn.exits;
  if (!ex || ex.side !== unit.side || exitsLeft() <= 0) return false;
  if (ex.afterTurn && G.turn < ex.afterTurn) return false;
  return ex.hexes.some(function (h) { return h[0] === unit.q && h[1] === unit.r; });
}
function exitUnit(unit) {
  if (!isExitHex(unit)) return false;
  unit.exited = true;
  G.vp.exitN = (G.vp.exitN || 0) + 1;
  if (unit.side === 'german') G.vp.gExit += G.scn.exits.vp; else G.vp.aEvac += G.scn.exits.vp;
  Hooks.log(unit.name + ' sort de la carte (+' + G.scn.exits.vp + ' PV)', 'good');
  return true;
}
function isEvacHex(unit) {
  var ev = G.scn.evac;
  if (!ev || ev.side !== unit.side || G.turn < ev.afterTurn) return false;
  return ev.ports.some(function (h) { return h[0] === unit.q && h[1] === unit.r; });
}
function evacuateUnit(unit) {
  if (!isEvacHex(unit)) return false;
  unit.evacuated = true;
  G.vp.aEvac += G.scn.evac.vp;
  Hooks.log(unit.name + ' — ' + (G.scn.evac.label || 'évacuation par mer') +
    ' (+' + G.scn.evac.vp + ' PV alliés)', 'good');
  return true;
}

/* ================= Combat ================= */
function defendersAt(q, r) { return unitsAt(q, r); }

function eligibleAttackersFor(q, r, side) {
  return sideUnits(side).filter(function (u) {
    return !u.attacked && u.atk > 0 && HEX.adjacent(u.q, u.r, q, r);
  });
}

function defenseMultiplier(q, r, defSide) {
  var mult = terrainAt(G.scn, q, r).defMult;
  var sp = G.scn.special || {};
  if (sp.surprise && sp.surprise.side === defSide && G.turn <= sp.surprise.turn) mult *= 0.5;
  return mult;
}

function combatPreview(attackers, q, r) {
  var defs = defendersAt(q, r);
  if (!defs.length) return null;
  var defSide = defs[0].side;
  var atkPts = 0;
  attackers.forEach(function (u) {
    var a = u.atk;
    var river = isRiverBetween(u.q, u.r, q, r);
    if (river) a *= 0.5;
    else if (u.type === 'arm' && terrainCh(G.scn, q, r) === '.') a *= 2;
    atkPts += a;
  });
  var defPts = 0;
  defs.forEach(function (u) { defPts += u.def; });
  defPts *= defenseMultiplier(q, r, defSide);
  if (defPts <= 0) defPts = 0.5;
  var ratio = atkPts / defPts;
  return { atkPts: atkPts, defPts: defPts, ratio: ratio, col: oddsColumn(ratio), defenders: defs };
}

function killUnit(u, awardVP) {
  u.dead = true;
  if (awardVP !== false) {
    if (u.side === 'allies') G.vp.gKill += u.def; else G.vp.aKill += u.def;
  }
}

/* Retraite d'une unité de `steps` hexs en s'éloignant de (tq,tr). true si réussie */
function retreatUnit(unit, tq, tr, steps) {
  if (unit.mov === 0) { killUnit(unit); return false; } // troupes statiques
  var ez = enemyZoc(unit.side);
  var hd = G.scn.homeDir[unit.side];
  for (var s = 0; s < steps; s++) {
    var curDist = HEX.dist(unit.q, unit.r, tq, tr);
    var cands = [];
    HEX.neighbors(unit.q, unit.r).forEach(function (n) {
      var nq = n[0], nr = n[1], nk = hk(nq, nr);
      if (!inMap(G.scn, nq, nr)) return;
      if (terrainAt(G.scn, nq, nr).cost < 0) return;
      var occ = unitsAt(nq, nr);
      if (occ.length && occ[0].side !== unit.side) return;
      if (ez[nk] && !occ.length) return;                     // ZdC ennemie sans ami = interdit
      var d = HEX.dist(nq, nr, tq, tr);
      if (d < curDist) return;                               // ne pas se rapprocher
      var last = (s === steps - 1);
      if (last && stackSpace(nq, nr, unit.side) <= 0) return; // l'hex final doit avoir de la place
      var homeScore = (nq - unit.q) * hd[0] + (nr - unit.r) * hd[1];
      cands.push({ q: nq, r: nr, score: d * 10 + homeScore * 3 + terrainAt(G.scn, nq, nr).defMult });
    });
    if (!cands.length) { killUnit(unit); return false; }     // retraite impossible : éliminée
    cands.sort(function (a, b) { return b.score - a.score; });
    unit.q = cands[0].q; unit.r = cands[0].r;
  }
  /* si l'hex final est surchargé (2 retraitants au même endroit), pousser d'un hex */
  if (unitsAt(unit.q, unit.r).length > STACK_LIMIT) {
    var ok = retreatUnit(unit, tq, tr, 1);
    if (!ok) return false;
  }
  updateOwnership();
  return true;
}

/* Résolution complète d'un combat. Retourne un objet résultat. */
function executeCombat(attackerIds, q, r) {
  var attackers = attackerIds.map(function (id) { return G.units.find(function (u) { return u.id === id; }); })
    .filter(function (u) { return u && !u.dead; });
  var prev = combatPreview(attackers, q, r);
  if (!prev) return null;
  var defs = prev.defenders;
  var defSide = defs[0].side;
  var col = prev.col;
  var die = RNG.d6();
  var res = col ? CRT[col][die - 1] : 'AE';
  var out = {
    q: q, r: r, col: col || '<1-3', die: die, res: res,
    atkPts: prev.atkPts, defPts: prev.defPts,
    attackerIds: attackers.map(function (u) { return u.id; }),
    deadAtk: [], deadDef: [], advance: null
  };
  attackers.forEach(function (u) { u.attacked = true; u.moved = true; });
  G.attackedHexes[hk(q, r)] = true;

  var defPrinted = 0;
  defs.forEach(function (u) { defPrinted += u.def; });

  function attackersRetreat(list) {
    list.forEach(function (u) {
      if (u.dead) return;
      if (!retreatUnit(u, q, r, 2)) out.deadAtk.push(u.name + ' (anéanti en retraite)');
    });
  }

  if (res === 'AE') {
    var strongest = attackers.slice().sort(function (a, b) { return b.atk - a.atk; })[0];
    killUnit(strongest); out.deadAtk.push(strongest.name);
    attackersRetreat(attackers.filter(function (u) { return u !== strongest; }));
  } else if (res === 'AR') {
    attackersRetreat(attackers);
  } else if (res === 'EX') {
    defs.forEach(function (u) { killUnit(u); out.deadDef.push(u.name); });
    /* l'attaquant perd au moins autant de points de défense imprimés */
    var pool = attackers.slice().sort(function (a, b) {
      var ka = (a.type === 'arm' ? 100 : 0) + a.def, kb = (b.type === 'arm' ? 100 : 0) + b.def;
      return ka - kb;
    });
    var need = defPrinted, lost = 0;
    for (var i = 0; i < pool.length && lost < need; i++) {
      killUnit(pool[i]); out.deadAtk.push(pool[i].name); lost += pool[i].def;
    }
    out.advance = makeAdvance(attackers, q, r);
  } else if (res === 'DR') {
    defs.slice().forEach(function (u) {
      var ok = retreatUnit(u, q, r, 2);
      if (!ok) out.deadDef.push(u.name + ' (encerclé, détruit)');
    });
    if (!unitsAt(q, r).length) out.advance = makeAdvance(attackers, q, r);
  } else if (res === 'DE') {
    defs.forEach(function (u) { killUnit(u); out.deadDef.push(u.name); });
    out.advance = makeAdvance(attackers, q, r);
  }
  updateOwnership();
  G.pendingAdvance = out.advance;
  return out;
}

function makeAdvance(attackers, q, r) {
  var elig = attackers.filter(function (u) { return !u.dead; }).map(function (u) { return u.id; });
  if (!elig.length) return null;
  return { q: q, r: r, eligible: elig, entered: [], extraDone: {} };
}

/* Avancée après combat : 1er bond = hex conquis ; blindés : +1 hex au-delà */
function advanceTargets(unit) {
  var pa = G.pendingAdvance;
  if (!pa) return [];
  var out = [];
  var inHex = (unit.q === pa.q && unit.r === pa.r);
  if (!inHex && pa.eligible.indexOf(unit.id) >= 0 && pa.entered.indexOf(unit.id) < 0) {
    if (stackSpace(pa.q, pa.r, unit.side) > 0) out.push([pa.q, pa.r]);
  } else if (inHex && unit.type === 'arm' && pa.entered.indexOf(unit.id) >= 0 && !pa.extraDone[unit.id]) {
    HEX.neighbors(pa.q, pa.r).forEach(function (n) {
      if (!inMap(G.scn, n[0], n[1])) return;
      if (terrainAt(G.scn, n[0], n[1]).cost < 0) return;
      var occ = unitsAt(n[0], n[1]);
      if (occ.length && occ[0].side !== unit.side) return;
      if (stackSpace(n[0], n[1], unit.side) <= 0) return;
      out.push(n);
    });
  }
  return out;
}
function doAdvance(unit, q, r) {
  var pa = G.pendingAdvance;
  if (!pa) return false;
  var ok = advanceTargets(unit).some(function (t) { return t[0] === q && t[1] === r; });
  if (!ok) return false;
  var firstBound = (q === pa.q && r === pa.r);
  unit.q = q; unit.r = r;
  if (firstBound) pa.entered.push(unit.id);
  else pa.extraDone[unit.id] = true;
  updateOwnership();
  return true;
}
function finishAdvance() { G.pendingAdvance = null; }

/* ================= Renforts & événements ================= */
function placeReinforcements(side) {
  var scn = G.scn;
  (scn.reinforcements || []).forEach(function (grp, gi) {
    if (grp.side !== side || grp.turn > G.turn || G.reinfDone[gi]) return;
    var placedAll = true;
    grp.units.forEach(function (spec, si) {
      var key = gi + '_' + si;
      if (G.reinfDone[key]) return;
      var spot = null;
      for (var e = 0; e < grp.entry.length; e++) {
        var h = grp.entry[e];
        if (!inMap(scn, h[0], h[1])) continue;
        var occ = unitsAt(h[0], h[1]);
        if (occ.length && occ[0].side !== side) continue;
        if (stackSpace(h[0], h[1], side) <= 0) continue;
        spot = h; break;
      }
      if (spot) {
        var u = U(spec[0], spec[1], spec[2], spec[3], spec[4], spec[5], spec[6], spot[0], spot[1]);
        G.units.push(u);
        G.reinfDone[key] = true;
        Hooks.log('Renfort : ' + u.name + ' entre en jeu', 'info');
      } else placedAll = false;
    });
    if (placedAll) G.reinfDone[gi] = true;
  });
  updateOwnership();
}

function processTurnEvents() {
  (G.scn.events || []).forEach(function (ev, i) {
    if (ev.turn !== G.turn || G.reinfDone['ev' + i]) return;
    G.reinfDone['ev' + i] = true;
    if (ev.type === 'removeNation') {
      sideUnits('allies').concat(sideUnits('german')).forEach(function (u) {
        if (u.nation === ev.nation) { u.dead = true; }
      });
    }
    Hooks.log('ÉVÉNEMENT — ' + ev.msg, 'event');
    Hooks.event(ev.msg);
  });
}

/* ================= Phases & tours ================= */
function startSidePhase() {
  sideUnits(G.side).forEach(function (u) { u.moved = false; u.attacked = false; u.prevQ = null; });
  G.undoBuf = null;
  placeReinforcements(G.side);
}

function endPhase() {
  if (G.over) return;
  G.pendingAdvance = null;
  G.undoBuf = null;
  if (G.phase === 'move') {
    G.phase = 'combat';
    G.attackedHexes = {};
  } else {
    var first = G.scn.firstSide;
    if (G.side === first) {
      G.side = otherSide(first);
      G.phase = 'move';
      startSidePhase();
    } else {
      endTurn();
    }
  }
  Hooks.refresh();
}

function endTurn() {
  updateOwnership();
  var sd = checkSuddenDeath();
  if (sd) { endGame(sd); return; }
  if (G.turn >= G.scn.turns) { endGame(null); return; }
  G.turn++;
  G.side = G.scn.firstSide;
  G.phase = 'move';
  processTurnEvents();
  startSidePhase();
  Hooks.log('— Tour ' + G.turn + ' : ' + (G.scn.turnLabels[G.turn - 1] || '') + ' —', 'turn');
}

/* ================= Score & victoire ================= */
function scores() {
  var g = G.vp.gKill + G.vp.gExit, a = G.vp.aKill + G.vp.aEvac;
  G.scn.objectives.forEach(function (o, i) {
    if (G.owner[i] === 'german') g += o.vp;
    else if (o.avp) a += o.avp;
  });
  return { german: g, allies: a, net: g - a + (G.scn.victory.bias || 0) };
}

function checkSuddenDeath() {
  var sd = G.scn.victory.sudden;
  if (!sd) return null;
  return sd(G) || null;
}

function evalVictoryLevel() {
  var net = scores().net;
  var th = G.scn.victory.thresholds; // [[minNet, level], ...] trié décroissant
  for (var i = 0; i < th.length; i++) if (net >= th[i][0]) return th[i][1];
  return -2;
}

function endGame(forcedLevel) {
  G.over = true;
  var level = (forcedLevel !== null && forcedLevel !== undefined) ? forcedLevel : evalVictoryLevel();
  var s = scores();
  G.result = { level: level, text: G.scn.victoryTexts[String(level)], scores: s };
  Hooks.log('FIN DE LA PARTIE — ' + G.result.text.title, 'event');
}

/* ================= Validation (tests) ================= */
function validateScenario(scn) {
  var errs = [];
  if (scn.terrain.length !== scn.mapH) errs.push('terrain: ' + scn.terrain.length + ' rangées au lieu de ' + scn.mapH);
  scn.terrain.forEach(function (row, i) {
    if (row.length !== scn.mapW) errs.push('rangée ' + i + ': ' + row.length + ' colonnes au lieu de ' + scn.mapW);
    for (var c = 0; c < row.length; c++) if (!TERRAIN[row.charAt(c)]) errs.push('terrain inconnu "' + row.charAt(c) + '" en ' + c + ',' + i);
  });
  scn.rivers.forEach(function (p) {
    if (!HEX.adjacent(p[0], p[1], p[2], p[3])) errs.push('rivière non adjacente: ' + p.join(','));
  });
  var occ = {};
  scn.units.forEach(function (s) {
    var k = s[7] + ',' + s[8];
    if (!inMap(scn, s[7], s[8])) errs.push('unité ' + s[2] + ' hors carte en ' + k);
    occ[k] = (occ[k] || 0) + 1;
    if (occ[k] > STACK_LIMIT) errs.push('surempilement en ' + k);
    if (!NATION[s[0]]) errs.push('nation inconnue ' + s[0]);
  });
  scn.objectives.forEach(function (o) {
    if (!inMap(scn, o.q, o.r)) errs.push('objectif ' + o.name + ' hors carte');
  });
  (scn.reinforcements || []).forEach(function (g) {
    g.entry.forEach(function (h) { if (!inMap(scn, h[0], h[1])) errs.push('hex d\'entrée hors carte: ' + h.join(',')); });
  });
  return errs;
}

/* ================= Sauvegarde ================= */
function saveState() {
  return JSON.stringify({
    scnId: G.scnId, humanSide: G.humanSide, turn: G.turn, phase: G.phase, side: G.side,
    units: G.units, owner: G.owner, vp: G.vp, reinfDone: G.reinfDone,
    attackedHexes: G.attackedHexes, over: G.over, seed: RNG.seed
  });
}
function loadState(json) {
  var d = JSON.parse(json);
  newGame(d.scnId, d.humanSide);
  G.turn = d.turn; G.phase = d.phase; G.side = d.side;
  G.units = d.units; G.owner = d.owner; G.vp = d.vp;
  G.reinfDone = d.reinfDone; G.attackedHexes = d.attackedHexes; G.over = d.over;
  RNG.setSeed(d.seed);
  var maxSeq = 1;
  G.units.forEach(function (u) { var n = parseInt(u.id.slice(1), 10); if (n >= maxSeq) maxSeq = n + 1; });
  UNIT_SEQ = maxSeq;
  updateOwnership();
}
