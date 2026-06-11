/* =====================================================================
   FRANCE 1940 — Interface : menu, interactions, panneaux, règles
   ===================================================================== */
'use strict';

var UI = {
  mode: 'idle',         // idle | move | combat | target | advance
  selUnit: null, reach: null,
  target: null, attackers: [],
  scnChoice: 'hannut', sideChoice: 'allies',
  fast: false, panning: false
};
var SAVE_KEY = 'france1940_save_v1';

function $(id) { return document.getElementById(id); }

/* ================= Hooks branchés sur l'interface ================= */
Hooks.log = function (msg, cls) {
  var d = document.createElement('div');
  if (cls) d.className = cls;
  d.textContent = msg;
  var log = $('log');
  log.appendChild(d);
  while (log.children.length > 120) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
};
Hooks.pause = function (ms) {
  return new Promise(function (res) { setTimeout(res, UI.fast ? Math.min(30, ms) : ms); });
};
Hooks.refresh = function () { updateAll(); };
Hooks.unitMoved = function (unit, path) {
  if (!path || path.length < 2) return Promise.resolve();
  var dur = Math.min(UI.fast ? 200 : 850, path.length * (UI.fast ? 50 : 130));
  ANIM_MOVES[unit.id] = { path: path, t0: performance.now(), dur: dur };
  return new Promise(function (res) { setTimeout(res, dur + 30); });
};
Hooks.combatFlash = function (hex, out) {
  FX.push({ q: hex.q, r: hex.r, t0: performance.now(), dur: UI.fast ? 500 : 1100, die: out.die, res: out.res, col: out.col });
  updateAll();
  return new Promise(function (res) { setTimeout(res, UI.fast ? 520 : 1150); });
};
Hooks.event = function (msg) {
  var t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(function () { t.classList.add('hidden'); }, 4200);
  return Promise.resolve();
};

/* ================= Menu ================= */
function buildMenu() {
  var grid = $('scnGrid');
  grid.innerHTML = '';
  var order = ['hannut', 'sedan', 'arras', 'birhakeim', 'campagne'].filter(function (id) { return SCENARIOS[id]; });
  Object.keys(SCENARIOS).forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
  order.forEach(function (id) {
    var s = SCENARIOS[id];
    var card = document.createElement('div');
    card.className = 'scnCard' + (id === UI.scnChoice ? ' sel' : '');
    card.innerHTML = '<h2>' + s.title + '</h2><div class="st">' + s.subtitle + '</div>' +
      '<p>' + s.briefing.split('\n')[0] + '</p>' +
      '<div class="meta"><span>⏱ ' + s.duration + '</span><span>' + s.turns + ' tours</span><span>' +
      s.mapW + '×' + s.mapH + ' hex</span></div>';
    card.onclick = function () {
      UI.scnChoice = id;
      Array.prototype.forEach.call(grid.children, function (c) { c.classList.remove('sel'); });
      card.classList.add('sel');
    };
    grid.appendChild(card);
  });
  document.querySelectorAll('.sideBtn').forEach(function (b) {
    b.onclick = function () {
      UI.sideChoice = b.dataset.side;
      document.querySelectorAll('.sideBtn').forEach(function (x) { x.classList.remove('sel'); });
      b.classList.add('sel');
    };
  });
  try {
    if (localStorage.getItem(SAVE_KEY)) $('btnResume').classList.remove('hidden');
  } catch (e) {}
}

function startGame(scnId, side) {
  newGame(scnId, side);
  UI.fast = (scnId === 'campagne');
  var bs = $('btnSpeed');
  if (bs) bs.textContent = UI.fast ? 'IA : ⏩ rapide' : 'IA : ▶ normale';
  $('menu').classList.add('hidden');
  $('game').classList.remove('hidden');
  $('log').innerHTML = '';
  resizeCanvas(); fitCamera();
  Hooks.log('— ' + G.scn.title + ' — Tour 1 : ' + G.scn.turnLabels[0] + ' —', 'turn');
  showBriefing();
}

function showBriefing() {
  var s = G.scn;
  var html = '<h2>' + s.title + '</h2><div style="font-style:italic;color:#5a5040">' + s.subtitle + '</div>';
  s.briefing.split('\n').forEach(function (p) { if (p.trim()) html += '<p>' + p + '</p>'; });
  html += '<p><b>Vous jouez : ' + SIDES[G.humanSide] + '.</b> ' +
    (G.scn.firstSide === G.humanSide ? 'Vous jouez en premier.' : 'L\'adversaire joue en premier.') + '</p>';
  html += '<div class="mbtns"><button class="primary" onclick="closeModal();afterBriefing()">Aux armes !</button></div>';
  openModal(html);
}
function afterBriefing() {
  if (G.side === G.humanSide) humanPhaseStart();
  else { UI.mode = 'idle'; updateAll(); aiLoop(); }
}

/* ================= Boucle IA ================= */
var aiRunning = false;
async function aiLoop() {
  if (aiRunning) return;
  aiRunning = true;
  UI.mode = 'idle';
  while (G && !G.over && G.side !== G.humanSide) {
    await aiRunCurrentPhase();
    updateAll();
  }
  aiRunning = false;
  if (!G) return;
  if (G.over) { showVictory(); return; }
  humanPhaseStart();
}

function humanPhaseStart() {
  UI.selUnit = null; UI.reach = null; UI.target = null; UI.attackers = [];
  UI.mode = (G.phase === 'move') ? 'move' : 'combat';
  updateAll();
}

/* ================= Fin de phase ================= */
function endPhaseClick() {
  if (G.over) return;
  if (G.side !== G.humanSide) return;
  if (G.pendingAdvance) finishAdvance();
  endPhase();
  if (G.over) { showVictory(); return; }
  if (G.side === G.humanSide) humanPhaseStart();
  else { UI.mode = 'idle'; updateAll(); aiLoop(); }
}

/* ================= Clics sur la carte ================= */
function enumerateHumanTargets() {
  if (!G || G.side !== G.humanSide || G.phase !== 'combat') return [];
  var out = [];
  var seen = {};
  sideUnits(otherSide(G.humanSide)).forEach(function (e) {
    var k = hk(e.q, e.r);
    if (seen[k] || G.attackedHexes[k]) return;
    seen[k] = true;
    if (eligibleAttackersFor(e.q, e.r, G.humanSide).length) out.push([e.q, e.r]);
  });
  return out;
}

function onHexClick(q, r) {
  if (!G || G.over || G.side !== G.humanSide) return;
  var us = unitsAt(q, r);
  var mine = us.length && us[0].side === G.humanSide ? us : [];

  if (UI.mode === 'advance') {
    var pa = G.pendingAdvance;
    if (!pa) { UI.mode = 'combat'; updateAll(); return; }
    /* sélectionner une unité éligible, ou avancer l'unité sélectionnée */
    if (UI.selUnit && advanceTargets(UI.selUnit).some(function (t) { return t[0] === q && t[1] === r; })) {
      doAdvance(UI.selUnit, q, r);
      updateAll(); return;
    }
    if (mine.length && pa.eligible.indexOf(mine[0].id) >= 0) {
      UI.selUnit = mine[0]; updateAll(); return;
    }
    return;
  }

  if (UI.mode === 'move') {
    if (UI.selUnit && UI.reach && UI.reach.dests[hk(q, r)] !== undefined) {
      var u = UI.selUnit;
      var path = pathFromPrev(UI.reach.prev, hk(q, r));
      moveUnit(u, q, r);
      Hooks.unitMoved(u, path);
      UI.selUnit = u; UI.reach = null; /* garder la carte d'unité (sortie possible) */
      updateAll(); return;
    }
    if (mine.length) {
      var pick = mine[0];
      if (UI.selUnit && mine.length > 1 && UI.selUnit.id === mine[0].id) pick = mine[1];
      UI.selUnit = pick;
      UI.reach = (!pick.moved && pick.mov > 0) ? reachable(pick) : null;
      updateAll(); return;
    }
    UI.selUnit = null; UI.reach = null; updateAll(); return;
  }

  if (UI.mode === 'combat' || UI.mode === 'target') {
    var tgts = enumerateHumanTargets();
    var isTarget = tgts.some(function (t) { return t[0] === q && t[1] === r; });
    if (isTarget) {
      UI.target = [q, r];
      UI.attackers = eligibleAttackersFor(q, r, G.humanSide).map(function (u) { return u.id; });
      UI.mode = 'target';
      updateAll(); return;
    }
    if (UI.mode === 'target' && mine.length) {
      /* basculer un attaquant */
      var elig = eligibleAttackersFor(UI.target[0], UI.target[1], G.humanSide).map(function (u) { return u.id; });
      for (var i = 0; i < mine.length; i++) {
        var id = mine[i].id;
        if (elig.indexOf(id) >= 0) {
          var ix = UI.attackers.indexOf(id);
          if (ix >= 0) UI.attackers.splice(ix, 1); else UI.attackers.push(id);
          updateAll(); return;
        }
      }
    }
    if (mine.length) { UI.selUnit = mine[0]; updateAll(); return; }
    /* clic ailleurs : annule la cible */
    UI.target = null; UI.attackers = []; UI.mode = 'combat';
    UI.selUnit = null;
    updateAll();
  }
}

async function attackClick() {
  if (UI.mode !== 'target' || !UI.target || !UI.attackers.length) return;
  var q = UI.target[0], r = UI.target[1];
  var out = executeCombat(UI.attackers, q, r);
  UI.target = null; UI.attackers = [];
  if (!out) { UI.mode = 'combat'; updateAll(); return; }
  Hooks.log(combatLogLine(out), (out.res === 'DE' || out.res === 'DR') ? 'good' : (out.res === 'EX' ? 'event' : 'bad'));
  await Hooks.combatFlash({ q: q, r: r }, out);
  if (G.pendingAdvance) {
    UI.mode = 'advance';
    var first = G.pendingAdvance.eligible[0];
    UI.selUnit = G.units.find(function (u) { return u.id === first; }) || null;
  } else {
    UI.mode = 'combat'; UI.selUnit = null;
  }
  updateAll();
}

/* ================= Panneaux ================= */
function updateAll() {
  if (!G) return;
  var s = scores();
  $('tbTitle').textContent = G.scn.title;
  $('tbTurn').textContent = 'Tour ' + G.turn + '/' + G.scn.turns + ' — ' + (G.scn.turnLabels[G.turn - 1] || '');
  $('tbPhase').textContent = SIDES[G.side] + ' · ' + (G.phase === 'move' ? 'Mouvement' : 'Combat');
  $('tbVp').textContent = '⚙ ' + s.german + ' PV — ' + s.allies + ' PV ⚜';
  $('btnUndo').disabled = !(G.undoBuf && G.side === G.humanSide && G.phase === 'move');
  $('btnSave').disabled = (G.side !== G.humanSide);
  $('btnEndPhase').disabled = (G.side !== G.humanSide);
  $('btnFinishAdv').classList.toggle('hidden', UI.mode !== 'advance');

  /* statut */
  var st = '';
  if (G.over) st = '<span class="big">Partie terminée.</span>';
  else if (G.side !== G.humanSide) st = '<span class="big">L\'adversaire joue…</span><br>L\'IA déplace ses unités et résout ses attaques.';
  else if (UI.mode === 'advance') st = '<span class="big">Avancée après combat</span><br>Cliquez sur l\'hex conquis (vert) avec vos unités victorieuses — les blindés peuvent pousser d\'un hex de plus. Puis « Terminer l\'avancée ».';
  else if (G.phase === 'move') st = '<span class="big">Phase de mouvement — ' + SIDES[G.humanSide] + '</span><br>Cliquez sur une unité puis sur sa destination. Entrer dans une zone de contrôle ennemie (hexs adjacents) stoppe le mouvement.';
  else st = '<span class="big">Phase de combat — ' + SIDES[G.humanSide] + '</span><br>Cliquez sur un hex ennemi bordé de rouge pour préparer une attaque (facultatif), puis « Fin de phase ».';
  $('status').innerHTML = st;

  updateUnitCard();
  updateCombatPanel();
  updateObjList();
}

function updateUnitCard() {
  var b = $('ucBody');
  var u = UI.selUnit;
  if (!u || u.dead) { b.innerHTML = '<span style="color:#777">(aucune sélection)</span>'; return; }
  var t = terrainAt(G.scn, u.q, u.r);
  var html = '<div class="ucname">' + u.name + ' <span style="font-weight:normal;font-size:11px">(' + u.size + ')</span></div>' +
    '<div class="ucrow"><span>' + NATION[u.nation].name + '</span><span>' + TYPE_NAME[u.type] + '</span></div>' +
    '<div class="ucrow"><span class="vals">' + u.atk + ' - ' + u.def + ' - ' + u.mov + '</span>' +
    '<span style="align-self:center">att • déf • mouv</span></div>' +
    '<div class="ucrow"><span>Terrain : ' + t.name + (t.defMult > 1 ? ' (déf ×' + t.defMult + ')' : '') + '</span></div>';
  if (u.side === G.humanSide && G.side === G.humanSide) {
    if (u.moved && G.phase === 'move') html += '<div class="ucrow">⛔ a déjà bougé</div>';
    if (G.phase === 'move' && isExitHex(u)) html += '<button class="small primary" style="margin-top:6px" onclick="uiExit()">⇠ Sortir de la carte (+' + G.scn.exits.vp + ' PV)</button>';
    if (G.phase === 'move' && isEvacHex(u)) html += '<button class="small primary" style="margin-top:6px" onclick="uiEvac()">⚓ ' + (G.scn.evac.label || 'Évacuer par mer') + ' (+' + G.scn.evac.vp + ' PV)</button>';
  }
  b.innerHTML = html;
}
function uiExit() { if (UI.selUnit) { exitUnit(UI.selUnit); UI.selUnit = null; UI.reach = null; updateAll(); } }
function uiEvac() { if (UI.selUnit) { evacuateUnit(UI.selUnit); UI.selUnit = null; UI.reach = null; updateAll(); } }

function updateCombatPanel() {
  var p = $('combatpanel');
  if (UI.mode !== 'target' || !UI.target) { p.classList.add('hidden'); return; }
  p.classList.remove('hidden');
  var q = UI.target[0], r = UI.target[1];
  var defs = defendersAt(q, r);
  if (!defs.length) { p.classList.add('hidden'); return; }
  var atts = UI.attackers.map(function (id) { return G.units.find(function (u) { return u.id === id; }); })
    .filter(Boolean);
  var prev = atts.length ? combatPreview(atts, q, r) : null;
  var elig = eligibleAttackersFor(q, r, G.humanSide);
  var html = '<h3>Attaque sur ' + defs.map(function (d) { return d.name; }).join(' + ') + '</h3>';
  html += '<div class="atkrow">Attaquants (cliquer pour retirer/ajouter) :</div><div>';
  elig.forEach(function (u) {
    var on = UI.attackers.indexOf(u.id) >= 0;
    html += '<span class="chip' + (on ? '' : ' off') + '" onclick="toggleAttacker(\'' + u.id + '\')">' +
      u.name + ' (' + u.atk + ')</span>';
  });
  html += '</div>';
  if (prev && prev.col) {
    html += '<div style="margin-top:6px">Force : ' + fmtNum(prev.atkPts) + ' contre ' + fmtNum(prev.defPts) +
      ' → <span class="odds">' + prev.col + '</span></div>';
    html += '<div class="crtline">CRT : ' + CRT[prev.col].map(function (x, i) { return (i + 1) + '→' + x; }).join('  ') + '</div>';
    var notes = [];
    atts.forEach(function (u) {
      if (isRiverBetween(u.q, u.r, q, r)) notes.push(u.name + ' ÷2 (rivière)');
      else if (u.type === 'arm' && terrainCh(G.scn, q, r) === '.') notes.push(u.name + ' ×2 (blindés en plaine)');
    });
    var dm = defenseMultiplier(q, r, defs[0].side);
    if (dm !== 1) notes.push('défense ×' + dm + (dm < 1 ? ' (surprise !)' : ' (terrain)'));
    if (notes.length) html += '<div class="crtline">' + notes.join(' · ') + '</div>';
  } else {
    html += '<div style="margin-top:6px" class="odds">Rapport inférieur à 1-3 : attaque suicidaire (AE automatique)</div>';
  }
  html += '<div class="mbtns" style="margin-top:8px;display:flex;gap:8px">' +
    '<button class="primary" onclick="attackClick()"' + (UI.attackers.length ? '' : ' disabled') + '>⚔ Attaquer !</button>' +
    '<button onclick="cancelTarget()">Annuler</button></div>';
  p.innerHTML = html;
}
function fmtNum(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
function toggleAttacker(id) {
  var ix = UI.attackers.indexOf(id);
  if (ix >= 0) UI.attackers.splice(ix, 1); else UI.attackers.push(id);
  updateAll();
}
function cancelTarget() { UI.target = null; UI.attackers = []; UI.mode = 'combat'; updateAll(); }

function updateObjList() {
  var d = $('objlist');
  var html = '';
  G.scn.objectives.forEach(function (o, i) {
    var own = G.owner[i];
    var col = own === 'german' ? NATION.DE.color : NATION.FR.color;
    html += '<div class="obj" onclick="centerOn(' + o.q + ',' + o.r + ')">' +
      '<span class="dot" style="background:' + col + '"></span>' +
      '<span>' + o.name + '</span><span style="margin-left:auto;color:#5a5040">' +
      (o.vp ? o.vp + ' PV' : '') + (o.avp ? ' / ' + o.avp + ' PV all.' : '') + '</span></div>';
  });
  var ex = G.scn.exits;
  if (ex) html += '<div class="obj"><span class="dot" style="background:#888"></span><span>Sorties ' +
    SIDES[ex.side] + ' : ' + (G.vp.exitN || 0) + '/' + (ex.max || '∞') +
    (ex.afterTurn ? ' (dès T' + ex.afterTurn + ')' : '') + '</span></div>';
  d.innerHTML = html;
}

/* ================= Modales ================= */
function openModal(html) { $('modalBox').innerHTML = html; $('modal').classList.remove('hidden'); }
function closeModal() { $('modal').classList.add('hidden'); }

function showVictory() {
  UI.mode = 'idle';
  var res = G.result;
  var s = res.scores;
  var levelNames = { '2': '⚙⚙ ', '1': '⚙ ', '0': '— ', '-1': '⚜ ', '-2': '⚜⚜ ' };
  var html = '<h2>' + (levelNames[String(res.level)] || '') + res.text.title + '</h2>' +
    '<p>' + res.text.body + '</p>' +
    '<div class="vicScore">Points de victoire — Allemands : <b>' + s.german + '</b> · Alliés : <b>' + s.allies +
    '</b> · Net : <b>' + s.net + '</b><br><span style="font-size:12px;color:#5a5040">' +
    'Kills All. : ' + G.vp.gKill + ' · Kills Alliés : ' + G.vp.aKill +
    ' · Sorties : ' + G.vp.gExit + ' · Évacuations : ' + G.vp.aEvac + '</span></div>' +
    '<div class="mbtns"><button onclick="closeModal()">Examiner la carte</button>' +
    '<button onclick="backToMenu()">Menu</button>' +
    '<button class="primary" onclick="closeModal();startGame(G.scnId, G.humanSide)">Rejouer</button></div>';
  openModal(html);
}

function backToMenu() {
  closeModal();
  G = null;
  $('game').classList.add('hidden');
  $('menu').classList.remove('hidden');
  buildMenu();
}

function showRules() {
  var terrRows = '';
  ['.', 'f', 'h', 'c', 'C', 'F', 'm', 'M'].forEach(function (ch) {
    var t = TERRAIN[ch];
    terrRows += '<tr><td>' + t.name + '</td><td>' + t.cost + ' PM</td><td>' +
      (t.defMult > 1 ? '×' + t.defMult : '—') + '</td></tr>';
  });
  var crtHead = '<tr><th>Dé</th>';
  CRT_COLS.forEach(function (c) { crtHead += '<th>' + c + '</th>'; });
  crtHead += '</tr>';
  var crtRows = '';
  for (var d = 1; d <= 6; d++) {
    crtRows += '<tr><td><b>' + d + '</b></td>';
    CRT_COLS.forEach(function (c) {
      var r = CRT[c][d - 1];
      crtRows += '<td class="res-' + r + '">' + r + '</td>';
    });
    crtRows += '</tr>';
  }
  openModal(
    '<h2>Règles du jeu</h2>' +
    '<h3>Séquence de jeu</h3>' +
    '<p>Chaque tour : le 1er camp <b>bouge</b> puis <b>combat</b>, ensuite le 2e camp bouge puis combat. Les combats sont toujours <i>facultatifs</i>.</p>' +
    '<h3>Mouvement & zones de contrôle (ZdC)</h3>' +
    '<p>Chaque unité dépense des points de mouvement (PM) selon le terrain. Les 6 hexs autour d\'une unité forment sa ZdC : <b>y entrer stoppe le mouvement</b> ; en sortir coûte +1 PM ; il est interdit de passer directement de ZdC en ZdC. Traverser une <b>rivière</b> coûte +2 PM. Une unité peut toujours bouger d\'au moins 1 hex légal. Empilement : <b>2 unités max</b> par hex.</p>' +
    '<h3>Combat</h3>' +
    '<p>Phase de combat : choisissez un hex ennemi adjacent à vos unités. Tous les attaquants adjacents peuvent participer ; chaque unité n\'attaque qu\'une fois, chaque hex n\'est attaqué qu\'une fois. On compare la somme des forces d\'attaque à la défense (modifiée par le terrain), arrondie au rapport inférieur, puis on lance 1d6 sur la CRT.</p>' +
    '<p><b>Modificateurs :</b> blindés ×2 en attaque contre un hex de plaine · attaque à travers une rivière ÷2 · défense multipliée par le terrain (voir table).</p>' +
    '<table>' + crtHead + crtRows + '</table>' +
    '<p><b>AE</b> : l\'attaquant le plus fort est éliminé, les autres reculent de 2 hexs. <b>AR</b> : les attaquants reculent de 2 hexs. <b>EX</b> : échange — défenseurs éliminés, l\'attaquant perd au moins autant de points de défense. <b>DR</b> : les défenseurs reculent de 2 hexs (détruits si la retraite est impossible : encerclement !). <b>DE</b> : défenseurs éliminés.</p>' +
    '<p><b>Avancée après combat</b> : si l\'hex est vidé, les attaquants peuvent y entrer ; les blindés peuvent avancer d\'1 hex supplémentaire (percée !), en ignorant les ZdC.</p>' +
    '<h3>Terrain</h3>' +
    '<table><tr><th>Terrain</th><th>Coût</th><th>Défense</th></tr>' + terrRows + '</table>' +
    '<p>Les troupes statiques (triangle) ne peuvent pas retraiter : elles tiennent ou meurent.</p>' +
    '<h3>Victoire</h3>' +
    '<p>Points de victoire (PV) : objectifs tenus (étoiles), unités ennemies détruites (= leur valeur de défense), sorties de carte et évacuations selon le scénario. Le niveau de victoire est annoncé à la fin.</p>' +
    '<h3>Conseils</h3>' +
    '<p>Concentrez ! Une attaque à 3-1 est sûre, à 1-1 c\'est un coup de dés. Utilisez les ZdC pour geler la ligne ennemie, percez en un point, et exploitez avec les blindés. Défenseur : tenez villes et forêts, gardez une réserve, et méfiez-vous de l\'encerclement — une retraite coupée est mortelle.</p>' +
    '<div class="mbtns"><button class="primary" onclick="closeModal()">Fermer</button></div>'
  );
}

/* ================= Sauvegarde ================= */
function saveGame() {
  if (!G || G.side !== G.humanSide) return;
  if (G.pendingAdvance) finishAdvance();
  try {
    localStorage.setItem(SAVE_KEY, saveState());
    Hooks.event('Partie sauvegardée.');
  } catch (e) { Hooks.event('Sauvegarde impossible : ' + e.message); }
}
function loadGame() {
  try {
    var d = localStorage.getItem(SAVE_KEY);
    if (!d) { Hooks.event('Aucune sauvegarde.'); return; }
    loadState(d);
    $('menu').classList.add('hidden');
    $('game').classList.remove('hidden');
    $('log').innerHTML = '';
    resizeCanvas(); fitCamera();
    Hooks.log('Partie chargée — Tour ' + G.turn + ', ' + SIDES[G.side] + '.', 'turn');
    if (G.over) { showVictory(); return; }
    if (G.side === G.humanSide) humanPhaseStart();
    else { UI.mode = 'idle'; updateAll(); aiLoop(); }
  } catch (e) { Hooks.event('Chargement impossible : ' + e.message); }
}

/* ================= Entrées souris ================= */
function wireInput() {
  var mw = $('mapwrap');
  var downPos = null, moved = false;
  mw.addEventListener('mousedown', function (e) {
    downPos = [e.clientX, e.clientY, CAM.x, CAM.y];
    moved = false;
  });
  window.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    HOVER = (G && !$('game').classList.contains('hidden'))
      ? pixelToHex(e.clientX - rect.left, e.clientY - rect.top) : null;
    if (downPos) {
      var dx = e.clientX - downPos[0], dy = e.clientY - downPos[1];
      if (Math.abs(dx) + Math.abs(dy) > 7) moved = true;
      if (moved) { CAM.x = downPos[2] + dx; CAM.y = downPos[3] + dy; }
    }
  });
  window.addEventListener('mouseup', function (e) {
    if (!downPos) return;
    var wasPan = moved;
    downPos = null;
    if (wasPan || !G) return;
    var rect = canvas.getBoundingClientRect();
    var h = pixelToHex(e.clientX - rect.left, e.clientY - rect.top);
    if (h) onHexClick(h[0], h[1]);
  });
  mw.addEventListener('wheel', function (e) {
    e.preventDefault();
    var rect = canvas.getBoundingClientRect();
    var mx = e.clientX - rect.left, my = e.clientY - rect.top;
    var w = screenToWorld(mx, my);
    CAM.scale = clamp(CAM.scale * (e.deltaY < 0 ? 1.12 : 0.89), 0.3, 2.4);
    CAM.x = mx - w[0] * CAM.scale;
    CAM.y = my - w[1] * CAM.scale;
  }, { passive: false });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (UI.mode === 'target') cancelTarget();
      else { UI.selUnit = null; UI.reach = null; updateAll(); }
    }
  });
  $('zin').onclick = function () { CAM.scale = clamp(CAM.scale * 1.18, 0.3, 2.4); };
  $('zout').onclick = function () { CAM.scale = clamp(CAM.scale / 1.18, 0.3, 2.4); };
  $('zfit').onclick = fitCamera;
  $('btnEndPhase').onclick = endPhaseClick;
  $('btnFinishAdv').onclick = function () { finishAdvance(); UI.mode = 'combat'; UI.selUnit = null; updateAll(); };
  $('btnUndo').onclick = function () { if (undoMove()) { UI.selUnit = null; UI.reach = null; updateAll(); } };
  $('btnSpeed').onclick = function () {
    UI.fast = !UI.fast;
    $('btnSpeed').textContent = UI.fast ? 'IA : ⏩ rapide' : 'IA : ▶ normale';
  };
  $('btnRules').onclick = showRules;
  $('btnSave').onclick = saveGame;
  $('btnLoad').onclick = loadGame;
  $('btnMenu').onclick = function () {
    openModal('<h2>Retour au menu ?</h2><p>La partie en cours sera perdue (pensez à sauvegarder).</p>' +
      '<div class="mbtns"><button onclick="closeModal()">Continuer la partie</button>' +
      '<button class="primary" onclick="backToMenu()">Quitter</button></div>');
  };
  $('btnStart').onclick = function () { startGame(UI.scnChoice, UI.sideChoice); };
  $('btnResume').onclick = loadGame;
}

/* ================= Démarrage ================= */
function boot() {
  buildMenu();
  initCanvas();
  wireInput();
}
