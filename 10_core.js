/* =====================================================================
   FRANCE 1940 — wargame hexagonal classique
   Module noyau : hexagones, terrain, CRT, utilitaires
   ===================================================================== */
'use strict';

/* ---------- Aléatoire (seedable pour les tests) ---------- */
var RNG = {
  seed: (Date.now() % 2147483647) || 42,
  setSeed: function (s) { this.seed = (s % 2147483647) || 42; },
  next: function () { // Park-Miller
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  },
  d6: function () { return 1 + Math.floor(this.next() * 6); },
  pick: function (arr) { return arr[Math.floor(this.next() * arr.length)]; }
};

/* ---------- Hooks UI (surchargés par l'interface ; inertes en headless) ---------- */
var Hooks = {
  log: function (msg, cls) { if (typeof HEADLESS !== 'undefined' && HEADLESS && Hooks.verbose) console.log('[LOG] ' + msg); },
  pause: function (ms) { return Promise.resolve(); },
  refresh: function () {},
  combatFlash: function (hex, result) { return Promise.resolve(); },
  unitMoved: function (unit, path) { return Promise.resolve(); },
  event: function (msg) { return Promise.resolve(); },
  verbose: false
};

/* ---------- Hexagones : flat-top, offset "odd-q" (colonnes impaires décalées vers le bas) ---------- */
var HEX = {
  dirsEven: [[1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [0, 1]],
  dirsOdd:  [[1, 1], [1, 0], [0, -1], [-1, 0], [-1, 1], [0, 1]],

  neighbors: function (q, r) {
    var dirs = (q % 2 === 0) ? this.dirsEven : this.dirsOdd;
    var out = [];
    for (var i = 0; i < 6; i++) out.push([q + dirs[i][0], r + dirs[i][1]]);
    return out;
  },

  toCube: function (q, r) {
    var x = q;
    var z = r - (q - (q & 1)) / 2;
    var y = -x - z;
    return [x, y, z];
  },

  dist: function (q1, r1, q2, r2) {
    var a = this.toCube(q1, r1), b = this.toCube(q2, r2);
    return Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  },

  adjacent: function (q1, r1, q2, r2) {
    return this.dist(q1, r1, q2, r2) === 1;
  },

  /* centre pixel (avant transformation caméra) */
  center: function (q, r, size) {
    var x = size * 1.5 * q + size;
    var y = size * Math.SQRT3 * (r + 0.5 * (q & 1)) + size;
    return [x, y];
  },

  corners: function (cx, cy, size) {
    var pts = [];
    for (var i = 0; i < 6; i++) {
      var a = Math.PI / 180 * (60 * i);
      pts.push([cx + size * Math.cos(a), cy + size * Math.sin(a)]);
    }
    return pts;
  }
};
Math.SQRT3 = Math.sqrt(3);

function hk(q, r) { return q + ',' + r; }
function parseHk(k) { var p = k.split(','); return [parseInt(p[0], 10), parseInt(p[1], 10)]; }

/* clé canonique d'un côté d'hexagone (paire de deux hexs adjacents) */
function sideKey(q1, r1, q2, r2) {
  var a = hk(q1, r1), b = hk(q2, r2);
  return (a < b) ? a + '|' + b : b + '|' + a;
}

/* ---------- Terrain ---------- */
var TERRAIN = {
  '.': { name: 'Plaine',         cost: 1, defMult: 1, color: '#dfd6b4' },
  'f': { name: 'Forêt',          cost: 2, defMult: 2, color: '#c2c9a0' },
  'h': { name: 'Collines',       cost: 2, defMult: 2, color: '#d4c49a' },
  'c': { name: 'Ville',          cost: 1, defMult: 2, color: '#d8c8ae' },
  'C': { name: 'Grande ville',   cost: 1, defMult: 3, color: '#d2bfa4' },
  'F': { name: 'Fortifications', cost: 1, defMult: 3, color: '#cfc6ab' },
  'm': { name: 'Marais',         cost: 3, defMult: 1, color: '#c5cdb4' },
  'M': { name: 'Champ de mines', cost: 3, defMult: 1, color: '#e2cfa8' },
  'd': { name: 'Désert',         cost: 1, defMult: 1, color: '#e8d9ae' },
  '~': { name: 'Mer',            cost: -1, defMult: 1, color: '#9fb6c4' },
  'x': { name: 'Hors carte',     cost: -1, defMult: 1, color: '#b9b09a' }
};
function terrainAt(scn, q, r) {
  if (q < 0 || r < 0 || q >= scn.mapW || r >= scn.mapH) return TERRAIN['x'];
  var ch = scn.terrain[r].charAt(q) || 'x';
  return TERRAIN[ch] || TERRAIN['.'];
}
function terrainCh(scn, q, r) {
  if (q < 0 || r < 0 || q >= scn.mapW || r >= scn.mapH) return 'x';
  return scn.terrain[r].charAt(q) || 'x';
}
function inMap(scn, q, r) {
  return q >= 0 && r >= 0 && q < scn.mapW && r < scn.mapH && terrainCh(scn, q, r) !== 'x' && terrainCh(scn, q, r) !== '~';
}

/* ---------- Aides à la construction des rivières ----------
   riverH : rivière ~horizontale entre la rangée rN et rN+1, colonnes q0..q1
   riverV : rivière ~verticale entre la colonne qW et qW+1, rangées r0..r1   */
function riverH(rN, q0, q1) {
  var out = [];
  for (var q = q0; q <= q1; q++) {
    out.push([q, rN, q, rN + 1]);
    if (q % 2 === 1) { // colonne impaire (décalée bas) : côtés diagonaux
      if (q - 1 >= q0) out.push([q, rN, q - 1, rN + 1]);
      if (q + 1 <= q1) out.push([q, rN, q + 1, rN + 1]);
    }
  }
  return out;
}
function riverV(qW, r0, r1) {
  var out = [];
  for (var r = r0; r <= r1; r++) {
    out.push([qW, r, qW + 1, r]);
    if (qW % 2 === 0) {
      if (r - 1 >= r0 - 1) out.push([qW, r, qW + 1, r - 1]);
    } else {
      if (r + 1 <= r1 + 1) out.push([qW, r, qW + 1, r + 1]);
    }
  }
  return out;
}

/* ---------- Table de Résolution des Combats (CRT) ----------
   Colonnes par rapport de force ; dé 1-6.
   AE = attaquant : unité la plus forte éliminée, le reste recule
   AR = attaquants reculent de 2 hex
   EX = échange (défenseur éliminé, l'attaquant perd autant de points de défense)
   DR = défenseur recule de 2 hex (éliminé si impossible)
   DE = défenseur éliminé                                              */
var CRT_COLS = ['1-3', '1-2', '1-1', '3-2', '2-1', '3-1', '4-1', '5-1', '6-1'];
var CRT = {
  '1-3': ['AE', 'AE', 'AR', 'AR', 'AR', 'EX'],
  '1-2': ['AE', 'AR', 'AR', 'AR', 'EX', 'DR'],
  '1-1': ['AR', 'AR', 'EX', 'EX', 'DR', 'DR'],
  '3-2': ['AR', 'EX', 'DR', 'DR', 'DR', 'DE'],
  '2-1': ['AR', 'EX', 'DR', 'DR', 'DR', 'DE'],
  '3-1': ['EX', 'DR', 'DR', 'DE', 'DE', 'DE'],
  '4-1': ['DR', 'DR', 'DE', 'DE', 'DE', 'DE'],
  '5-1': ['DR', 'DE', 'DE', 'DE', 'DE', 'DE'],
  '6-1': ['DE', 'DE', 'DE', 'DE', 'DE', 'DE']
};
function oddsColumn(ratio) {
  if (ratio >= 6) return '6-1';
  if (ratio >= 5) return '5-1';
  if (ratio >= 4) return '4-1';
  if (ratio >= 3) return '3-1';
  if (ratio >= 2) return '2-1';
  if (ratio >= 1.5) return '3-2';
  if (ratio >= 1) return '1-1';
  if (ratio >= 0.5) return '1-2';
  if (ratio >= 1 / 3) return '1-3';
  return null; // pire que 1-3 : AE automatique
}
var CRT_LABEL = {
  AE: 'Attaque repoussée — pertes !',
  AR: 'Attaquants repoussés',
  EX: 'Échange — pertes mutuelles',
  DR: 'Défenseur recule',
  DE: 'Défenseur éliminé !'
};

/* ---------- Camps et nations ---------- */
var SIDES = { german: 'Allemands', allies: 'Alliés' };
function otherSide(s) { return s === 'german' ? 'allies' : 'german'; }
var NATION = {
  DE: { side: 'german', color: '#5e6357', text: '#f3f1e4', name: 'Allemagne' },
  SS: { side: 'german', color: '#37372f', text: '#e8e4d4', name: 'Waffen-SS' },
  FR: { side: 'allies', color: '#7e95b8', text: '#10141c', name: 'France' },
  UK: { side: 'allies', color: '#b39a6a', text: '#1c160a', name: 'Royaume-Uni' },
  BE: { side: 'allies', color: '#c0a94e', text: '#171204', name: 'Belgique' },
  IT: { side: 'german', color: '#9aa06e', text: '#1c1c10', name: 'Italie' }
};
var TYPE_NAME = {
  inf: 'Infanterie', arm: 'Blindés', mot: 'Inf. motorisée',
  rec: 'Reconnaissance', art: 'Artillerie/AC', sta: 'Troupes de forteresse', cav: 'Cavalerie'
};

/* ---------- Fabrique d'unités ----------
   spec: [nation, type, nom, taille, atk, def, mov, q, r]              */
var UNIT_SEQ = 1;
function U(nation, type, name, size, atk, def, mov, q, r) {
  return {
    id: 'u' + (UNIT_SEQ++),
    nation: nation, side: NATION[nation].side, type: type,
    name: name, size: size,
    atk: atk, def: def, mov: mov,
    q: q, r: r,
    moved: false, attacked: false, dead: false, exited: false, evacuated: false,
    prevQ: null, prevR: null
  };
}

/* ---------- Divers ---------- */
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
