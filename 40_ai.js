/* =====================================================================
   FRANCE 1940 — Intelligence artificielle (attaque & défense)
   ===================================================================== */
'use strict';

/* ---------- Champs de distance (Dijkstra inversé depuis une cible) ---------- */
var AI_fieldCache = {};
function aiClearCache() { AI_fieldCache = {}; }

function dijkstraField(side, tq, tr) {
  var key = side + ':' + tq + ',' + tr + ':' + G.turn + ':' + G.phase;
  if (AI_fieldCache[key]) return AI_fieldCache[key];
  var scn = G.scn, ez = enemyZoc(side);
  var dist = {}; dist[hk(tq, tr)] = 0;
  var frontier = [{ k: hk(tq, tr), c: 0 }];
  while (frontier.length) {
    frontier.sort(function (a, b) { return a.c - b.c; });
    var cur = frontier.shift();
    if (cur.c > dist[cur.k]) continue;
    var p = parseHk(cur.k);
    var nbs = HEX.neighbors(p[0], p[1]);
    for (var i = 0; i < nbs.length; i++) {
      var nq = nbs[i][0], nr = nbs[i][1], nk = hk(nq, nr);
      if (!inMap(scn, nq, nr)) continue;
      var t = terrainAt(scn, nq, nr);
      if (t.cost < 0) continue;
      var c = t.cost + (isRiverBetween(p[0], p[1], nq, nr) ? 2 : 0) + (ez[nk] ? 1.5 : 0);
      var occ = unitsAt(nq, nr);
      if (occ.length && occ[0].side !== side) c += 8; // traverser l'ennemi = combattre
      var ncost = cur.c + c;
      if (ncost < (dist[nk] !== undefined ? dist[nk] : Infinity) && ncost < 90) {
        dist[nk] = ncost;
        frontier.push({ k: nk, c: ncost });
      }
    }
  }
  AI_fieldCache[key] = dist;
  return dist;
}

/* ---------- Aides ---------- */
function nearestEnemyDist(u) {
  var best = 99;
  sideUnits(otherSide(u.side)).forEach(function (e) {
    var d = HEX.dist(u.q, u.r, e.q, e.r);
    if (d < best) best = d;
  });
  return best;
}
function aiWaypoint(u) {
  var hints = G.scn.aiHints || {};
  var h = hints[u.name];
  if (h && HEX.dist(u.q, u.r, h[0], h[1]) > 2) return h;
  return null;
}
function edgeHexes(side) {
  var dir = G.scn.homeEdge[side], scn = G.scn, out = [];
  for (var q = 0; q < scn.mapW; q++) for (var r = 0; r < scn.mapH; r++) {
    if (!inMap(scn, q, r)) continue;
    if ((dir === 'north' && r === 0) || (dir === 'south' && r === scn.mapH - 1) ||
        (dir === 'west' && q === 0) || (dir === 'east' && q === scn.mapW - 1)) out.push(hk(q, r));
  }
  return out;
}

/* Encerclement : zone atteignable sans traverser l'ennemi ni sa ZdC nue */
function floodRegion(u) {
  var ez = enemyZoc(u.side), seen = {}, queue = [hk(u.q, u.r)];
  seen[queue[0]] = true;
  var guard = 0;
  while (queue.length && guard++ < 400) {
    var k = queue.shift(), p = parseHk(k);
    HEX.neighbors(p[0], p[1]).forEach(function (n) {
      var nk = hk(n[0], n[1]);
      if (seen[nk] || !inMap(G.scn, n[0], n[1])) return;
      if (terrainAt(G.scn, n[0], n[1]).cost < 0) return;
      var occ = unitsAt(n[0], n[1]);
      if (occ.length && occ[0].side !== u.side) return;
      if (ez[nk] && !occ.length) return;
      seen[nk] = true; queue.push(nk);
    });
  }
  return seen;
}
function isCutOff(u) {
  var region = floodRegion(u);
  var edges = edgeHexes(u.side);
  for (var i = 0; i < edges.length; i++) if (region[edges[i]]) return null;
  return region;
}

/* ---------- Choix de cible (attaquant) ---------- */
function attackerTargets(side) {
  var out = [];
  G.scn.objectives.forEach(function (o, i) {
    if (G.owner[i] !== side) out.push({ q: o.q, r: o.r, value: o.vp + (o.avp || 0) });
  });
  var ex = G.scn.exits;
  if (ex && ex.side === side && exitsLeft() > 0 && G.turn >= (ex.afterTurn || 1) - 1) {
    ex.hexes.forEach(function (h) { out.push({ q: h[0], r: h[1], value: ex.vp * 0.9, exit: true }); });
  }
  return out;
}

function pickTarget(u, targets, assigned) {
  var wp = aiWaypoint(u);
  if (wp) return { q: wp[0], r: wp[1], value: 5 };
  var best = null, bestScore = -1e9;
  targets.forEach(function (t) {
    var d = HEX.dist(u.q, u.r, t.q, t.r);
    var k = t.exit ? 'EXIT' : hk(t.q, t.r);
    var pen = t.exit ? 4 : 1.4; // limite le nombre d'unités qui foncent vers les sorties
    var score = t.value * 8 / (d + 3) - (assigned[k] || 0) * pen;
    if (score > bestScore) { bestScore = score; best = t; }
  });
  if (best) {
    var bk = best.exit ? 'EXIT' : hk(best.q, best.r);
    assigned[bk] = (assigned[bk] || 0) + 1;
  }
  return best;
}

/* ---------- Mouvement IA ---------- */
async function aiMovePhase(side) {
  aiClearCache();
  var atkRole = (G.scn.aiAttacker === side);
  var evacTargets = {};

  /* sorties de carte */
  if (G.scn.exits && G.scn.exits.side === side) {
    var exiters = sideUnits(side).filter(isExitHex);
    for (var i = 0; i < exiters.length; i++) { exitUnit(exiters[i]); await Hooks.pause(120); Hooks.refresh(); }
  }
  /* évacuations (Dunkerque, percées) */
  if (G.scn.evac && G.scn.evac.side === side && G.turn >= G.scn.evac.afterTurn - 1) {
    var us0 = sideUnits(side);
    for (var e = 0; e < us0.length; e++) {
      var u0 = us0[e];
      if (isEvacHex(u0)) { evacuateUnit(u0); Hooks.refresh(); await Hooks.pause(120); continue; }
      var region = isCutOff(u0);
      if (!region) continue;
      var bestPort = null, bd = 99;
      G.scn.evac.ports.forEach(function (p) {
        if (!region[hk(p[0], p[1])]) return;
        var d = HEX.dist(u0.q, u0.r, p[0], p[1]);
        if (d < bd) { bd = d; bestPort = p; }
      });
      if (bestPort) {
        if (bd === 0 && G.turn >= G.scn.evac.afterTurn) { evacuateUnit(u0); Hooks.refresh(); await Hooks.pause(150); }
        else evacTargets[u0.id] = { q: bestPort[0], r: bestPort[1], value: 6 };
      }
    }
  }

  var units = sideUnits(side).filter(function (u) { return u.mov > 0 && !u.moved; });
  units.sort(function (a, b) { return nearestEnemyDist(a) - nearestEnemyDist(b); });

  var targets = attackerTargets(side);
  var assigned = {};
  var garrison = atkRole ? null : planGarrisons(side);

  for (var n = 0; n < units.length; n++) {
    var u = units[n];
    if (u.dead || u.moved) continue;
    var wp = aiWaypoint(u);
    var tgt = evacTargets[u.id] ||
      (wp ? { q: wp[0], r: wp[1], value: 5 } : null) ||
      (atkRole ? pickTarget(u, targets, assigned) : (garrison[u.id] || null));
    if (!tgt) continue;
    var dest = atkRole ? bestAttackerDest(u, tgt) : bestDefenderDest(u, tgt);
    if (dest && (dest.q !== u.q || dest.r !== u.r)) {
      var rch = reachable(u);
      var path = pathFromPrev(rch.prev, hk(dest.q, dest.r));
      moveUnit(u, dest.q, dest.r);
      await Hooks.unitMoved(u, path);
    } else {
      u.moved = true;
    }
    /* sortie immédiate si l'unité atteint un hex de sortie */
    if (G.scn.exits && G.scn.exits.side === side && isExitHex(u)) { exitUnit(u); Hooks.refresh(); }
    if (evacTargets[u.id] && isEvacHex(u)) { evacuateUnit(u); Hooks.refresh(); }
  }
}

function bestAttackerDest(u, tgt) {
  var field = dijkstraField(u.side, tgt.q, tgt.r);
  var rch = reachable(u);
  var curF = field[hk(u.q, u.r)];
  if (curF === undefined) curF = 999;
  var best = null, bestScore = -1e9;
  /* rester sur place est une option */
  var stayAdj = eligibleEnemyAdjacency(u.q, u.r, u.side);
  if (stayAdj > 0) { best = { q: u.q, r: u.r }; bestScore = -curF * 10 + 4 + terrainAt(G.scn, u.q, u.r).defMult; }
  for (var k in rch.dests) {
    var p = parseHk(k);
    var f = field[k]; if (f === undefined) continue;
    var adj = eligibleEnemyAdjacency(p[0], p[1], u.side);
    var score = -f * 10 + adj * 3 + terrainAt(G.scn, p[0], p[1]).defMult;
    if (score > bestScore) { bestScore = score; best = { q: p[0], r: p[1] }; }
  }
  return best;
}
function eligibleEnemyAdjacency(q, r, side) {
  var n = 0;
  HEX.neighbors(q, r).forEach(function (h) {
    var occ = unitsAt(h[0], h[1]);
    if (occ.length && occ[0].side !== side) n++;
  });
  return n;
}

/* ---------- Défense : garnisons & ligne ---------- */
function planGarrisons(side) {
  var plan = {};
  var enemy = sideUnits(otherSide(side));
  var objs = G.scn.objectives.map(function (o, i) {
    var threat = 0;
    enemy.forEach(function (e) {
      var d = HEX.dist(e.q, e.r, o.q, o.r);
      if (d <= 7) threat += e.atk / (d + 1);
    });
    return { o: o, i: i, threat: threat };
  }).filter(function (x) {
    var mine = G.owner[x.i] === side;
    var worth = (x.o.vp || 0) + (x.o.avp || 0);
    return (mine && x.threat > 0.5) || (!mine && worth > 0); // défendre OU reprendre
  });
  objs.sort(function (a, b) { return b.threat - a.threat; });

  var units = sideUnits(side).filter(function (u) { return u.mov >= 0; });
  var taken = {};
  objs.forEach(function (x) {
    var need = x.threat > 6 ? 2 : 1;
    var got = 0;
    units.slice().sort(function (a, b) {
      return (b.def * 4 - HEX.dist(b.q, b.r, x.o.q, x.o.r)) - (a.def * 4 - HEX.dist(a.q, a.r, x.o.q, x.o.r));
    }).forEach(function (u) {
      if (got >= need || taken[u.id]) return;
      if (HEX.dist(u.q, u.r, x.o.q, x.o.r) > 9) return;
      taken[u.id] = true; got++;
      plan[u.id] = { q: x.o.q, r: x.o.r, value: x.o.vp };
    });
  });
  /* les autres : vers l'objectif menacé le plus proche, sinon tenir */
  units.forEach(function (u) {
    if (plan[u.id]) return;
    var best = null, bd = 99;
    objs.forEach(function (x) {
      var d = HEX.dist(u.q, u.r, x.o.q, x.o.r);
      if (d < bd) { bd = d; best = x; }
    });
    if (best) plan[u.id] = { q: best.o.q, r: best.o.r, value: best.o.vp };
  });
  return plan;
}

function bestDefenderDest(u, tgt) {
  var ez = enemyZoc(u.side);
  var inZ = ez[hk(u.q, u.r)];
  var onObj = G.scn.objectives.some(function (o) { return o.q === u.q && o.r === u.r; });
  /* repli si écrasé et pas sur un objectif */
  if (inZ && !onObj) {
    var adjAtk = 0;
    HEX.neighbors(u.q, u.r).forEach(function (h) {
      unitsAt(h[0], h[1]).forEach(function (e) { if (e.side !== u.side) adjAtk += e.atk; });
    });
    var myDef = 0;
    unitsAt(u.q, u.r).forEach(function (f) { myDef += f.def; });
    myDef *= terrainAt(G.scn, u.q, u.r).defMult;
    if (adjAtk >= 2.3 * myDef) {
      var rch0 = reachable(u);
      var hd = G.scn.homeDir[u.side];
      var best0 = null, bs0 = -1e9;
      for (var k0 in rch0.dests) {
        var p0 = parseHk(k0);
        if (ez[k0]) continue;
        var dHome = (p0[0] - u.q) * hd[0] + (p0[1] - u.r) * hd[1];
        var dEn = nearestEnemyDistAt(p0[0], p0[1], u.side);
        var sc0 = dEn * 6 + dHome * 2 + terrainAt(G.scn, p0[0], p0[1]).defMult * 3
                  - HEX.dist(p0[0], p0[1], tgt.q, tgt.r);
        if (sc0 > bs0) { bs0 = sc0; best0 = { q: p0[0], r: p0[1] }; }
      }
      if (best0) return best0;
    }
    return null; // tenir la position
  }
  if (u.q === tgt.q && u.r === tgt.r) return null;
  var rch = reachable(u);
  var best = null, bestScore = -1e9;
  var curD = HEX.dist(u.q, u.r, tgt.q, tgt.r);
  var curScore = -curD * 10 + terrainAt(G.scn, u.q, u.r).defMult * 4 - (ez[hk(u.q, u.r)] ? 3 : 0);
  best = null; bestScore = curScore;
  for (var k in rch.dests) {
    var p = parseHk(k);
    var d = HEX.dist(p[0], p[1], tgt.q, tgt.r);
    /* tolérer la ZdC quand on est au contact de l'objectif (contre-attaque) */
    var score = -d * 10 + terrainAt(G.scn, p[0], p[1]).defMult * 4 - (ez[k] && d > 1 ? 6 : 0);
    if (score > bestScore) { bestScore = score; best = { q: p[0], r: p[1] }; }
  }
  return best;
}
function nearestEnemyDistAt(q, r, side) {
  var best = 99;
  sideUnits(otherSide(side)).forEach(function (e) {
    var d = HEX.dist(q, r, e.q, e.r);
    if (d < best) best = d;
  });
  return best;
}

/* ---------- Combat IA ---------- */
function enumerateAttacks(side, atkRole) {
  var out = [];
  var stacks = {};
  sideUnits(otherSide(side)).forEach(function (e) { stacks[hk(e.q, e.r)] = true; });
  var desperate = (G.scn.turns - G.turn) <= 1;
  for (var k in stacks) {
    if (G.attackedHexes[k]) continue;
    var p = parseHk(k);
    var atts = eligibleAttackersFor(p[0], p[1], side);
    if (!atts.length) continue;
    var prev = combatPreview(atts, p[0], p[1]);
    if (!prev || !prev.col) continue;
    var objVal = 0;
    G.scn.objectives.forEach(function (o, i) {
      if (o.q === p[0] && o.r === p[1]) objVal += o.vp + (o.avp || 0);
      if (G.owner[i] !== side && o.q === p[0] && o.r === p[1]) objVal += 2;
    });
    var minR = atkRole
      ? (desperate ? 1.0 : (objVal > 0 ? 1.5 : 2.0))
      : (objVal > 0 ? 1.5 : 3.0);
    if (prev.ratio >= minR) {
      out.push({
        ids: atts.map(function (u) { return u.id; }),
        q: p[0], r: p[1],
        score: prev.ratio * 10 + objVal * 6 + prev.defPts
      });
    }
  }
  return out;
}

async function aiCombatPhase(side) {
  var atkRole = (G.scn.aiAttacker === side);
  var guard = 0;
  while (guard++ < 80) {
    var cands = enumerateAttacks(side, atkRole);
    if (!cands.length) break;
    cands.sort(function (a, b) { return b.score - a.score; });
    var c = cands[0];
    var out = executeCombat(c.ids, c.q, c.r);
    if (!out) break;
    Hooks.log(combatLogLine(out), out.res === 'DE' || out.res === 'DR' ?
      (side === G.humanSide ? 'good' : 'bad') : 'info');
    await Hooks.combatFlash({ q: c.q, r: c.r }, out);
    if (G.pendingAdvance) { aiAdvance(side); Hooks.refresh(); }
  }
}

function combatLogLine(out) {
  var s = 'Combat en ' + out.q + ',' + out.r + ' — ' + out.col + ', dé ' + out.die + ' : ' + CRT_LABEL[out.res];
  if (out.deadDef.length) s += ' | Pertes déf. : ' + out.deadDef.join(', ');
  if (out.deadAtk.length) s += ' | Pertes att. : ' + out.deadAtk.join(', ');
  return s;
}

function aiAdvance(side) {
  var pa = G.pendingAdvance;
  if (!pa) return;
  var elig = pa.eligible.map(function (id) { return G.units.find(function (u) { return u.id === id; }); })
    .filter(function (u) { return u && !u.dead; });
  elig.sort(function (a, b) { return (b.type === 'arm' ? 100 : 0) + b.atk - ((a.type === 'arm' ? 100 : 0) + a.atk); });
  var entered = 0;
  for (var i = 0; i < elig.length && entered < STACK_LIMIT; i++) {
    var u = elig[i];
    if (doAdvance(u, pa.q, pa.r)) {
      entered++;
      if (u.type === 'arm') {
        /* exploitation : un hex de plus vers l'objectif le plus proche */
        var tgts = attackerTargets(side);
        var bt = null, bd = 99;
        tgts.forEach(function (t) {
          var d = HEX.dist(u.q, u.r, t.q, t.r);
          if (d < bd) { bd = d; bt = t; }
        });
        if (bt) {
          var opts = advanceTargets(u);
          var bo = null, bod = bd;
          opts.forEach(function (o) {
            var d = HEX.dist(o[0], o[1], bt.q, bt.r);
            if (d < bod) { bod = d; bo = o; }
          });
          if (bo) doAdvance(u, bo[0], bo[1]);
        }
      }
    }
  }
  finishAdvance();
}

/* ---------- Pilotes ---------- */
async function aiRunCurrentPhase() {
  var side = G.side;
  if (G.phase === 'move') await aiMovePhase(side);
  else await aiCombatPhase(side);
  endPhase();
}
