/* =====================================================================
   FRANCE 1940 — Scénarios : cartes, ordres de bataille, victoire
   Codes terrain : . plaine | f forêt | h collines | c ville | C grande ville
                   F fortifications | m marais | ~ mer | x hors carte
   Unités : [nation, type, nom, taille, ATT, DEF, MOUV, q, r]
   ===================================================================== */
'use strict';

var SCENARIOS = {};

/* =====================================================================
   1. HANNUT — 12-14 mai 1940 (~2 h)
   La plus grande bataille de chars de la campagne : le corps de
   cavalerie Prioux (2e et 3e DLM) retarde le XVI. Panzerkorps de
   Hoepner dans la trouée de Gembloux.
   ===================================================================== */
SCENARIOS.hannut = {
  id: 'hannut', title: 'HANNUT', subtitle: 'La bataille des chars — 12–14 mai 1940',
  duration: '~2 heures', turns: 8, firstSide: 'german', aiAttacker: 'german',
  mapW: 18, mapH: 12, hexKm: 3,
  turnLabels: ['12 mai — matin', '12 mai — après-midi', '12 mai — soir', '13 mai — matin',
    '13 mai — après-midi', '13 mai — soir', '14 mai — matin', '14 mai — après-midi'],
  terrain: [
    '..ff..............',
    '...f..............',
    '.......c..........',
    '....c.............',
    '..........c.......',
    '.......c...c......',
    '..........c.......',
    '...c..............',
    '.......c...c......',
    '.C................',
    '..................',
    '..ff.........f....'
  ],
  rivers: [].concat(riverV(6, 0, 9), riverH(9, 10, 17)),
  objectives: [
    { q: 11, r: 5, name: 'Hannut', vp: 2, owner: 'allies' },
    { q: 10, r: 4, name: 'Crehen', vp: 1, owner: 'allies' },
    { q: 10, r: 6, name: 'Thisnes', vp: 1, owner: 'allies' },
    { q: 7, r: 5, name: 'Jauche', vp: 1, owner: 'allies' },
    { q: 3, r: 7, name: 'Perwez', vp: 2, owner: 'allies' },
    { q: 1, r: 9, name: 'Gembloux', vp: 3, owner: 'allies' }
  ],
  labels: [
    { q: 7, r: 2, t: 'Orp' }, { q: 4, r: 3, t: 'Ramillies' }, { q: 7, r: 8, t: 'Jandrain' },
    { q: 11, r: 8, t: 'Merdorp' }, { q: 6, r: 0, t: 'Petite Gette' }, { q: 14, r: 10, t: 'Méhaigne' }
  ],
  exits: { side: 'german', vp: 3, max: 4, hexes: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 8], [0, 10]] },
  units: [
    ['FR', 'arm', '13e Dragons', 'III', 5, 3, 6, 10, 3],
    ['FR', 'mot', '1er RDP I', 'II', 3, 3, 5, 10, 4],
    ['FR', 'arm', '1er Cuir.', 'III', 5, 3, 6, 10, 6],
    ['FR', 'mot', '11e RDP I', 'II', 3, 3, 5, 10, 5],
    ['FR', 'mot', '11e RDP II', 'II', 3, 3, 5, 11, 8],
    ['FR', 'mot', '1er RDP II', 'II', 3, 3, 5, 7, 5],
    ['FR', 'arm', '29e Dragons', 'III', 4, 3, 6, 8, 4],
    ['FR', 'arm', '2e Cuir.', 'III', 4, 3, 6, 8, 7],
    ['FR', 'rec', '8e Cuir.', 'II', 2, 2, 8, 13, 4],
    ['FR', 'rec', '12e Cuir.', 'II', 2, 2, 8, 13, 7],
    ['DE', 'arm', 'PzRgt 5', 'III', 5, 3, 7, 16, 2],
    ['DE', 'arm', 'PzRgt 6', 'III', 5, 3, 7, 16, 3],
    ['DE', 'mot', 'Schtz.Brig 3', 'X', 4, 3, 5, 17, 2],
    ['DE', 'rec', 'KradSchtz 3', 'II', 3, 2, 7, 15, 1],
    ['DE', 'arm', 'PzRgt 35', 'III', 5, 3, 7, 16, 6],
    ['DE', 'arm', 'PzRgt 36', 'III', 5, 3, 7, 16, 7],
    ['DE', 'mot', 'SchtzRgt 12', 'III', 4, 3, 5, 17, 6],
    ['DE', 'mot', 'SchtzRgt 33', 'III', 4, 3, 5, 17, 7],
    ['DE', 'rec', 'AufklAbt 7', 'II', 2, 2, 8, 15, 8]
  ],
  reinforcements: [
    { turn: 3, side: 'german', entry: [[17, 3], [17, 4], [17, 5]], units: [
      ['DE', 'inf', 'IR 34', 'III', 3, 3, 4], ['DE', 'inf', 'IR 111', 'III', 3, 3, 4]] },
    { turn: 5, side: 'german', entry: [[17, 3], [17, 4], [17, 5]], units: [
      ['DE', 'inf', 'IR 109', 'III', 3, 3, 4]] },
    { turn: 5, side: 'allies', entry: [[0, 7], [0, 8], [0, 9]], units: [
      ['FR', 'inf', '1er RTM', 'III', 3, 4, 4], ['FR', 'inf', '7e RTM', 'III', 3, 4, 4]] }
  ],
  events: [],
  aiHints: {},
  homeEdge: { german: 'east', allies: 'west' },
  homeDir: { german: [1, 0], allies: [-1, 0] },
  victory: { thresholds: [[18, 2], [10, 1], [2, 0], [-7, -1]], bias: 0 },
  victoryTexts: {
    '2': { title: 'Victoire décisive allemande', body: 'Le XVI. Panzerkorps pulvérise le corps de cavalerie et déborde Gembloux avant que la 1re Armée ne soit en place. La route de Bruxelles est ouverte — bien mieux que dans l’histoire.' },
    '1': { title: 'Victoire allemande', body: 'Comme historiquement, Hoepner enfonce la ligne Crehen–Merdorp et atteint la position de Gembloux. Mais les DLM de Prioux ont rempli leur mission de retardement : la 1re Armée française est en place.' },
    '0': { title: 'Résultat indécis', body: 'Les panzers progressent mais paient chaque village au prix fort. Ni Hoepner ni Prioux ne peuvent revendiquer la victoire.' },
    '-1': { title: 'Victoire alliée', body: 'Les Somua et Hotchkiss du corps Prioux brisent l’élan des 3. et 4. Panzerdivisionen. La trouée de Gembloux reste verrouillée — mieux que dans l’histoire.' },
    '-2': { title: 'Victoire alliée décisive', body: 'Le XVI. Panzerkorps est étrillé dans la Hesbaye. Hoepner doit se mettre sur la défensive : un désastre pour le plan allemand au nord.' }
  },
  briefing: 'Belgique, 12 mai 1940. Les 3. et 4. Panzerdivisionen de Hoepner foncent vers la trouée de Gembloux. Face à eux, le corps de cavalerie du général Prioux (2e et 3e DLM) doit tenir 3 jours, le temps que la 1re Armée française s’installe sur la position de Gembloux.\n\nALLEMAND : percez la ligne des villages, prenez Hannut puis Perwez, et sortez des unités par le bord ouest (3 PV chacune).\nALLIÉ : retardez, infligez des pertes, tenez Gembloux. Vos chars valent mieux que les leurs en défense — mais ne vous laissez pas encercler.'
};

/* =====================================================================
   2. SEDAN — 13-17 mai 1940 (~2 h)
   La percée de Guderian sur la Meuse, l’effondrement de la 55e DI,
   les contre-attaques françaises de Bulson et Stonne.
   ===================================================================== */
SCENARIOS.sedan = {
  id: 'sedan', title: 'SEDAN', subtitle: 'La percée sur la Meuse — 13–17 mai 1940',
  duration: '~2 heures', turns: 9, firstSide: 'german', aiAttacker: 'german',
  mapW: 18, mapH: 13, hexKm: 2,
  turnLabels: ['13 mai — après-midi', '13 mai — nuit', '14 mai — matin', '14 mai — soir',
    '15 mai — matin', '15 mai — soir', '16 mai — matin', '16 mai — soir', '17 mai — matin'],
  terrain: [
    'ffffffffffffffffff',
    'ffffff.fff.fffffff',
    'fff.ff.c..ffff.fff',
    '....f...c....f....',
    '.....c...c..c.....',
    '.......F.F.F.F....',
    '.......fhhf.......',
    '......c...........',
    '........c..c......',
    '......c.....c.....',
    '......ffff........',
    '....f.ff..h.......',
    '..................'
  ],
  rivers: [].concat(riverH(4, 0, 17), riverV(3, 5, 12)),
  objectives: [
    { q: 9, r: 4, name: 'Sedan', vp: 1, owner: 'allies' },
    { q: 8, r: 8, name: 'Bulson', vp: 2, owner: 'allies' },
    { q: 6, r: 9, name: 'Chémery', vp: 2, owner: 'allies' },
    { q: 10, r: 11, name: 'Stonne', vp: 3, owner: 'allies' },
    { q: 12, r: 9, name: 'Raucourt', vp: 1, owner: 'allies' }
  ],
  labels: [
    { q: 5, r: 4, t: 'Donchery' }, { q: 7, r: 2, t: 'St-Menges' }, { q: 8, r: 3, t: 'Floing' },
    { q: 12, r: 4, t: 'Bazeilles' }, { q: 8, r: 6, t: 'la Marfée' }, { q: 6, r: 7, t: 'Cheveuges' },
    { q: 11, r: 8, t: 'Maisoncelle' }, { q: 7, r: 10, t: 'Mont-Dieu' },
    { q: 1, r: 4, t: 'la Meuse' }, { q: 3, r: 11, t: 'la Bar' }
  ],
  exits: { side: 'german', vp: 3, max: 4, afterTurn: 4, hexes: [[0, 6], [0, 7], [0, 8], [0, 9], [0, 10], [0, 11], [0, 12]] },
  units: [
    ['FR', 'sta', '147e RIF', 'III', 1, 3, 1, 7, 5],
    ['FR', 'inf', '331e RI', 'III', 1, 2, 3, 9, 5],
    ['FR', 'inf', '295e RI', 'III', 1, 2, 3, 11, 5],
    ['FR', 'inf', '205e RI', 'III', 1, 2, 3, 13, 5],
    ['FR', 'inf', '120e RI', 'III', 1, 2, 3, 12, 6],
    ['FR', 'inf', '246e RI', 'III', 1, 2, 3, 14, 6],
    ['FR', 'art', '55e DI Art.', 'II', 2, 2, 3, 8, 7],
    ['FR', 'cav', '5e DLC', 'X', 2, 2, 6, 8, 2],
    ['FR', 'cav', '3e Spahis', 'X', 2, 2, 6, 11, 2],
    ['DE', 'arm', 'PzRgt 1', 'III', 6, 4, 7, 7, 0],
    ['DE', 'arm', 'PzRgt 2', 'III', 6, 4, 7, 8, 0],
    ['DE', 'mot', 'SchtzRgt 1', 'III', 5, 3, 5, 7, 1],
    ['DE', 'mot', 'Grossdeutschland', 'III', 5, 4, 5, 8, 1],
    ['DE', 'inf', 'Pi.Btl 505', 'II', 4, 3, 4, 9, 1],
    ['DE', 'rec', 'AufklAbt 4', 'II', 3, 2, 7, 6, 1],
    ['DE', 'arm', 'PzRgt 7', 'III', 5, 3, 7, 12, 0],
    ['DE', 'arm', 'PzRgt 8', 'III', 5, 3, 7, 13, 0],
    ['DE', 'mot', 'SchtzRgt 69', 'III', 4, 3, 5, 12, 1],
    ['DE', 'mot', 'SchtzRgt 86', 'III', 4, 3, 5, 13, 1]
  ],
  reinforcements: [
    { turn: 2, side: 'german', entry: [[4, 0], [5, 0], [6, 0]], units: [
      ['DE', 'arm', 'PzRgt 3', 'III', 5, 3, 7], ['DE', 'arm', 'PzRgt 4', 'III', 5, 3, 7],
      ['DE', 'mot', 'SchtzRgt 2', 'III', 4, 3, 5]] },
    { turn: 4, side: 'german', entry: [[8, 0], [9, 0], [10, 0]], units: [
      ['DE', 'mot', 'IR 15 (mot)', 'III', 4, 3, 5], ['DE', 'mot', 'IR 71 (mot)', 'III', 4, 3, 5]] },
    { turn: 2, side: 'allies', entry: [[8, 12], [9, 12], [10, 12]], units: [
      ['FR', 'inf', '213e RI', 'III', 2, 3, 4], ['FR', 'arm', '7e BCC', 'II', 3, 3, 5]] },
    { turn: 3, side: 'allies', entry: [[8, 12], [9, 12], [10, 12]], units: [
      ['FR', 'arm', '4e BCC', 'II', 3, 3, 5], ['FR', 'inf', '51e RI', 'III', 3, 4, 4],
      ['FR', 'inf', '67e RI', 'III', 3, 4, 4]] },
    { turn: 4, side: 'allies', entry: [[9, 12], [10, 12], [11, 12]], units: [
      ['FR', 'arm', '41e BCC (B1bis)', 'II', 5, 5, 4], ['FR', 'arm', '49e BCC (B1bis)', 'II', 5, 5, 4],
      ['FR', 'mot', '5e BCP', 'II', 3, 3, 5]] },
    { turn: 5, side: 'allies', entry: [[0, 8], [0, 9], [0, 10]], units: [
      ['FR', 'inf', '18e RI', 'III', 3, 3, 4], ['FR', 'inf', '91e RI', 'III', 3, 4, 4]] },
    { turn: 6, side: 'allies', entry: [[0, 8], [0, 9], [0, 10]], units: [
      ['FR', 'inf', '34e RI', 'III', 3, 3, 4]] }
  ],
  events: [],
  aiHints: {
    'PzRgt 1': [8, 8], 'PzRgt 2': [6, 9], 'Grossdeutschland': [8, 6], 'SchtzRgt 1': [9, 6],
    'PzRgt 7': [11, 8], 'PzRgt 8': [12, 9], 'SchtzRgt 69': [12, 4], 'SchtzRgt 86': [13, 5],
    'PzRgt 3': [5, 4], 'PzRgt 4': [4, 8], 'Pi.Btl 505': [9, 5]
  },
  homeEdge: { german: 'north', allies: 'south' },
  homeDir: { german: [0, -1], allies: [0, 1] },
  victory: {
    thresholds: [[28, 2], [15, 1], [6, 0], [-5, -1]], bias: 0,
    sudden: function (g) { if (g.vp.gExit >= 12 && g.turn <= 7) return 2; return null; }
  },
  victoryTexts: {
    '2': { title: 'Victoire décisive allemande', body: 'La Meuse est franchie, Stonne emportée, et les panzers de Guderian galopent déjà vers l’ouest. Le front français est coupé en deux — la « course à la mer » peut commencer en avance sur l’horaire historique.' },
    '1': { title: 'Victoire allemande', body: 'Comme dans l’histoire : la 55e DI s’effondre, Bulson et Chémery tombent, et la tête de pont est solide malgré la résistance acharnée autour de Stonne, le « Verdun de 1940 ».' },
    '0': { title: 'Résultat indécis', body: 'La tête de pont existe mais reste fragile. Les contre-attaques françaises ont fait ce que Huntziger n’a jamais réussi : ralentir Guderian.' },
    '-1': { title: 'Victoire alliée', body: 'La Meuse tient ou la tête de pont est contenue. La 3e DCR et la 3e DIM ont verrouillé le secteur — le plan jaune (Fall Gelb) prend un retard fatal.' },
    '-2': { title: 'Victoire alliée décisive', body: 'L’assaut sur la Meuse est repoussé avec des pertes effroyables. Sans percée à Sedan, c’est tout le coup de faux allemand qui s’effondre.' }
  },
  briefing: 'Sedan, 13 mai 1940, 16 h. Après le passage des Ardennes, le XIX. Panzerkorps de Guderian (1., 2., 10. Pz et Grossdeutschland) doit franchir la Meuse de vive force. En face : la 55e DI, division de série B mal équipée, retranchée dans des blockhaus inachevés.\n\nALLEMAND : franchissez la Meuse (attaquer à travers la rivière divise votre force par deux !), prenez les hauteurs de la Marfée, Bulson, Chémery, puis Stonne — et sortez des blindés par l’ouest (3 PV chacun).\nALLIÉ : la 55e DI ne tiendra pas — gagnez du temps. Vos renforts (213e RI, FCM 36, puis les B1bis de la 3e DCR) doivent contre-attaquer la tête de pont et tenir Stonne et le Mont-Dieu.'
};

/* =====================================================================
   3. ARRAS — 21-22 mai 1940 (~2 h)
   La contre-attaque du « Frankforce » : les Matilda contre Rommel.
   ===================================================================== */
SCENARIOS.arras = {
  id: 'arras', title: 'ARRAS', subtitle: 'La contre-attaque britannique — 21–22 mai 1940',
  duration: '~2 heures', turns: 6, firstSide: 'allies', aiAttacker: 'allies',
  mapW: 16, mapH: 11, hexKm: 2,
  turnLabels: ['21 mai — 14 h', '21 mai — 16 h', '21 mai — 18 h', '21 mai — crépuscule',
    '22 mai — matin', '22 mai — midi'],
  terrain: [
    '................',
    '................',
    '.......cc.......',
    '....c.c..c......',
    '......c.c..c....',
    '.f..c........c..',
    '........c.......',
    '..c..c..........',
    '................',
    '.....c.....c....',
    '................'
  ],
  rivers: [].concat(riverH(1, 0, 15), riverH(6, 7, 15)),
  objectives: [
    { q: 8, r: 2, name: 'Arras', vp: 4, avp: 0, owner: 'allies' },
    { q: 4, r: 5, name: 'Wailly', vp: 1, avp: 2, owner: 'german' },
    { q: 6, r: 4, name: 'Agny', vp: 0, avp: 1, owner: 'german' },
    { q: 8, r: 4, name: 'Beaurains', vp: 0, avp: 1, owner: 'german' },
    { q: 8, r: 6, name: 'Mercatel', vp: 1, avp: 2, owner: 'german' },
    { q: 13, r: 5, name: 'Wancourt', vp: 1, avp: 2, owner: 'german' },
    { q: 11, r: 9, name: 'Croisilles', vp: 0, avp: 3, owner: 'german' }
  ],
  labels: [
    { q: 7, r: 2, t: 'Arras' }, { q: 4, r: 3, t: 'Dainville' }, { q: 6, r: 3, t: 'Achicourt' },
    { q: 9, r: 3, t: 'Tilloy' }, { q: 11, r: 4, t: 'Neuville' }, { q: 2, r: 7, t: 'Ficheux' },
    { q: 5, r: 7, t: 'Boisleux' }, { q: 1, r: 1, t: 'la Scarpe' }, { q: 13, r: 7, t: 'le Cojeul' }
  ],
  exits: null,
  units: [
    ['UK', 'arm', '4th RTR', 'II', 4, 5, 5, 4, 2],
    ['UK', 'inf', '6th DLI', 'II', 3, 3, 4, 4, 2],
    ['UK', 'arm', '7th RTR', 'II', 5, 5, 5, 6, 3],
    ['UK', 'inf', '8th DLI', 'II', 3, 3, 4, 6, 3],
    ['UK', 'rec', '4th NF', 'II', 2, 2, 6, 3, 3],
    ['FR', 'arm', '3e DLM (dét.)', 'III', 5, 4, 6, 2, 4],
    ['UK', 'inf', '1st Welsh Gds', 'II', 3, 4, 4, 8, 2],
    ['DE', 'arm', 'PzRgt 25', 'III', 5, 3, 7, 3, 6],
    ['DE', 'mot', 'SchtzRgt 6', 'III', 4, 3, 5, 7, 4],
    ['DE', 'mot', 'SchtzRgt 7', 'III', 4, 3, 5, 10, 5],
    ['DE', 'rec', 'AufklAbt 37', 'II', 2, 2, 7, 5, 6],
    ['DE', 'art', 'FlakAbt 86 (88)', 'II', 6, 4, 4, 5, 5],
    ['DE', 'art', 'AR 78', 'II', 5, 4, 4, 6, 6],
    ['SS', 'mot', 'SS-T. I', 'III', 3, 3, 5, 2, 6],
    ['SS', 'mot', 'SS-T. II', 'III', 3, 3, 5, 4, 7]
  ],
  reinforcements: [
    { turn: 2, side: 'german', entry: [[15, 4], [15, 5], [15, 6]], units: [
      ['DE', 'arm', 'PzRgt 15', 'III', 5, 3, 7], ['DE', 'arm', 'PzRgt 31', 'III', 5, 3, 7]] },
    { turn: 3, side: 'german', entry: [[15, 4], [15, 5], [15, 6]], units: [
      ['DE', 'mot', 'SchtzRgt 13', 'III', 4, 3, 5], ['DE', 'mot', 'SchtzRgt 14', 'III', 4, 3, 5]] }
  ],
  events: [],
  special: { surprise: { side: 'german', turn: 1 } },
  aiHints: {
    '4th RTR': [4, 5], '6th DLI': [4, 5], '7th RTR': [8, 4], '8th DLI': [8, 4],
    '3e DLM (dét.)': [2, 7], '4th NF': [6, 6]
  },
  homeEdge: { german: 'south', allies: 'north' },
  homeDir: { german: [0, 1], allies: [0, -1] },
  victory: { thresholds: [[6, 2], [-2, 1], [-13, 0], [-19, -1]], bias: 0 },
  victoryTexts: {
    '2': { title: 'Victoire décisive allemande', body: 'Non seulement la contre-attaque est broyée, mais Rommel prend Arras dans la foulée. Le couloir des panzers est sécurisé, l’encerclement du nord se referme plus vite que dans l’histoire.' },
    '1': { title: 'Victoire allemande', body: 'La ligne de canons de Rommel — 88 et obusiers tirant à vue — stoppe les Matilda. La contre-attaque échoue comme historiquement, mais la peur qu’elle a inspirée contribuera à l’ordre d’arrêt devant Dunkerque.' },
    '0': { title: 'Résultat indécis', body: 'Les Matilda ont semé la panique chez les Schützen et la SS-Totenkopf, mais sans pouvoir tenir le terrain. Un coup d’épée dans l’eau — qui fait néanmoins réfléchir l’état-major allemand.' },
    '-1': { title: 'Victoire alliée', body: 'Mieux que l’histoire : le « Frankforce » coupe la route de Rommel et tient ses gains. La 7. Panzerdivision est sérieusement étrillée et le corridor allemand vacille.' },
    '-2': { title: 'Victoire alliée décisive', body: 'La 7. Panzer et la SS-Totenkopf sont taillées en pièces. Le couloir blindé allemand est coupé — l’encerclement des armées du nord vient peut-être d’échouer.' }
  },
  briefing: 'Arras, 21 mai 1940, 14 h. La 7. Panzerdivision de Rommel contourne Arras par le sud, étirée sur des kilomètres. Le « Frankforce » du général Martel contre-attaque : 74 Matilda des 4th et 7th RTR, deux bataillons du Durham Light Infantry, flanc gardé par la 3e DLM.\n\nALLIÉ (attaquant) : vos Matilda sont presque invulnérables aux canons antichars allemands (surprise au tour 1 : défense allemande divisée par deux !). Balayez les colonnes de Rommel, prenez Wailly, Mercatel, Wancourt. Chaque unité allemande détruite rapporte gros.\nALLEMAND : survivez au choc initial, établissez une ligne de feu avec votre artillerie/Flak, et contre-attaquez quand la 5. Panzer arrive à l’est. Arras vaut 4 PV si vous la prenez.'
};

/* =====================================================================
   4. CAMPAGNE — Fall Gelb & Fall Rot, 10 mai – 25 juin 1940 (~6 h)
   ===================================================================== */
SCENARIOS.campagne = {
  id: 'campagne', title: 'LA BATAILLE DE FRANCE', subtitle: 'Campagne complète — 10 mai – 25 juin 1940',
  duration: '~6 heures', turns: 16, firstSide: 'german', aiAttacker: 'german',
  mapW: 26, mapH: 18, hexKm: 22,
  turnLabels: ['10–12 mai', '13–15 mai', '16–18 mai', '19–21 mai', '22–24 mai', '25–27 mai',
    '28–30 mai', '31 mai – 2 juin', '3–5 juin', '6–8 juin', '9–11 juin', '12–14 juin',
    '15–17 juin', '18–20 juin', '21–23 juin', '24–26 juin'],
  terrain: [
    '~~~~~~~c.....xxxxxxxxxxxxx',
    '~~~~~c......C.............',
    '~~~c.....c................',
    '~~c.....C..C..............',
    '~...........c..F..........',
    '......c...cc.F............',
    '...c....c.....fff.........',
    '.....c.......fffff........',
    '.........c....ffff..fff...',
    '...........c..c...........',
    '..c.....c.c......F.F......',
    '............c..c.....F....',
    '.............c.........F..',
    '.......C..................',
    '..........................',
    '...........c..............',
    '..........................',
    '..........................'
  ],
  rivers: [].concat(
    riverV(8, 2, 5),      /* Escaut */
    riverV(11, 2, 4),     /* Dyle */
    riverV(13, 5, 8),     /* Meuse (Namur–Givet) */
    riverH(8, 14, 16),    /* Meuse (Sedan) */
    riverV(15, 9, 11),    /* Meuse (Verdun) */
    riverH(6, 1, 9),      /* Somme */
    riverH(9, 8, 14),     /* Aisne */
    riverH(12, 8, 14),    /* Marne */
    riverH(13, 0, 5),     /* Seine aval */
    riverH(10, 0, 3)      /* Seine (Rouen) */
  ),
  objectives: [
    { q: 7, r: 13, name: 'PARIS', vp: 10, owner: 'allies' },
    { q: 11, r: 3, name: 'Bruxelles', vp: 2, owner: 'allies' },
    { q: 12, r: 1, name: 'Anvers', vp: 2, owner: 'allies' },
    { q: 9, r: 2, name: 'Gand', vp: 1, owner: 'allies' },
    { q: 15, r: 4, name: 'Liège', vp: 1, owner: 'allies' },
    { q: 13, r: 5, name: 'Namur', vp: 1, owner: 'allies' },
    { q: 8, r: 3, name: 'Lille', vp: 2, owner: 'allies' },
    { q: 5, r: 1, name: 'Dunkerque', vp: 2, owner: 'allies' },
    { q: 3, r: 2, name: 'Calais', vp: 1, owner: 'allies' },
    { q: 2, r: 3, name: 'Boulogne', vp: 1, owner: 'allies' },
    { q: 3, r: 6, name: 'Abbeville', vp: 2, owner: 'allies' },
    { q: 5, r: 7, name: 'Amiens', vp: 1, owner: 'allies' },
    { q: 6, r: 5, name: 'Arras', vp: 1, owner: 'allies' },
    { q: 8, r: 6, name: 'Cambrai', vp: 1, owner: 'allies' },
    { q: 9, r: 8, name: 'St-Quentin', vp: 1, owner: 'allies' },
    { q: 14, r: 9, name: 'Sedan', vp: 2, owner: 'allies' },
    { q: 11, r: 9, name: 'Laon', vp: 1, owner: 'allies' },
    { q: 10, r: 10, name: 'Soissons', vp: 1, owner: 'allies' },
    { q: 8, r: 10, name: 'Compiègne', vp: 1, owner: 'allies' },
    { q: 12, r: 11, name: 'Reims', vp: 1, owner: 'allies' },
    { q: 13, r: 12, name: 'Châlons', vp: 1, owner: 'allies' },
    { q: 15, r: 11, name: 'Verdun', vp: 1, owner: 'allies' },
    { q: 2, r: 10, name: 'Rouen', vp: 2, owner: 'allies' },
    { q: 11, r: 15, name: 'Troyes', vp: 1, owner: 'allies' },
    { q: 7, r: 0, name: 'Ostende', vp: 1, owner: 'allies' },
    { q: 12, r: 4, name: 'Louvain', vp: 1, owner: 'allies' },
    { q: 10, r: 5, name: 'Mons', vp: 1, owner: 'allies' },
    { q: 11, r: 5, name: 'Charleroi', vp: 1, owner: 'allies' }
  ],
  labels: [
    { q: 15, r: 7, t: 'ARDENNES' }, { q: 18, r: 11, t: 'Ligne Maginot' },
    { q: 1, r: 0, t: 'Manche' }, { q: 4, r: 6, t: 'la Somme' }, { q: 10, r: 9, t: "l'Aisne" },
    { q: 13, r: 6, t: 'la Meuse' }, { q: 10, r: 12, t: 'la Marne' }, { q: 17, r: 8, t: 'Luxembourg' },
    { q: 23, r: 3, t: 'REICH' }
  ],
  exits: null,
  evac: { side: 'allies', afterTurn: 5, vp: 2, ports: [[5, 1], [3, 2], [2, 3], [7, 0]] },
  units: [
    /* — Belges — */
    ['BE', 'inf', 'I CA belge', 'XXX', 3, 4, 3, 13, 3],
    ['BE', 'inf', 'II CA belge', 'XXX', 3, 4, 3, 12, 2],
    ['BE', 'inf', 'III CA belge', 'XXX', 3, 4, 3, 14, 2],
    ['BE', 'sta', 'PFL Liège', 'X', 2, 5, 1, 15, 4],
    ['BE', 'sta', 'PFN Namur', 'X', 2, 5, 1, 13, 5],
    /* — BEF — */
    ['UK', 'inf', 'BEF I', 'XXX', 5, 5, 4, 7, 4],
    ['UK', 'inf', 'BEF II', 'XXX', 5, 5, 4, 8, 4],
    ['UK', 'inf', 'BEF III', 'XXX', 4, 4, 4, 7, 5],
    /* — Français — */
    ['FR', 'mot', '7e Armée (1)', 'XXX', 4, 4, 5, 4, 2],
    ['FR', 'mot', '7e Armée (2)', 'XXX', 4, 4, 5, 4, 3],
    ['FR', 'inf', '1re Armée (1)', 'XXX', 5, 5, 4, 8, 5],
    ['FR', 'inf', '1re Armée (2)', 'XXX', 5, 5, 4, 9, 5],
    ['FR', 'arm', 'Corps Cav. (DLM)', 'XXX', 6, 5, 5, 10, 4],
    ['FR', 'inf', '9e Armée (1)', 'XXX', 3, 4, 3, 11, 6],
    ['FR', 'inf', '9e Armée (2)', 'XXX', 3, 4, 3, 11, 7],
    ['FR', 'inf', '9e Armée (3)', 'XXX', 3, 4, 3, 12, 8],
    ['FR', 'inf', '2e Armée (1)', 'XXX', 3, 4, 3, 14, 10],
    ['FR', 'inf', '2e Armée (2)', 'XXX', 3, 4, 3, 15, 10],
    ['FR', 'inf', '3e Armée', 'XXX', 4, 5, 3, 18, 10],
    ['FR', 'inf', '4e Armée', 'XXX', 4, 5, 3, 20, 11],
    ['FR', 'sta', 'RIF Maginot 1', 'X', 2, 5, 1, 17, 10],
    ['FR', 'sta', 'RIF Maginot 2', 'X', 2, 5, 1, 19, 10],
    ['FR', 'sta', 'RIF Maginot 3', 'X', 2, 5, 1, 21, 11],
    ['FR', 'sta', 'RIF Maginot 4', 'X', 2, 5, 1, 23, 12],
    /* — Allemands : 6. Armee (nord) — */
    ['DE', 'inf', 'IV. AK', 'XXX', 5, 5, 3, 19, 1],
    ['DE', 'inf', 'XI. AK', 'XXX', 5, 5, 3, 20, 1],
    ['DE', 'arm', '3.Pz', 'XX', 6, 4, 6, 19, 2],
    ['DE', 'arm', '4.Pz', 'XX', 6, 4, 6, 20, 2],
    ['DE', 'mot', '20.ID (mot)', 'XX', 5, 4, 5, 20, 3],
    ['DE', 'inf', 'VI. AK', 'XXX', 5, 5, 3, 21, 2],
    /* — 4. Armee (centre, vers Dinant) — */
    ['DE', 'arm', '5.Pz', 'XX', 6, 4, 6, 20, 4],
    ['DE', 'arm', '7.Pz', 'XX', 6, 4, 6, 21, 4],
    ['DE', 'mot', 'SS-VT (mot)', 'XX', 5, 4, 5, 22, 4],
    ['DE', 'inf', 'VIII. AK', 'XXX', 5, 5, 3, 21, 5],
    ['DE', 'inf', 'II. AK', 'XXX', 5, 5, 3, 22, 5],
    /* — Panzergruppe Kleist (Ardennes) — */
    ['DE', 'arm', '6.Pz', 'XX', 6, 4, 6, 20, 6],
    ['DE', 'arm', '8.Pz', 'XX', 6, 4, 6, 21, 6],
    ['DE', 'arm', '1.Pz', 'XX', 7, 5, 6, 20, 7],
    ['DE', 'arm', '2.Pz', 'XX', 7, 5, 6, 21, 7],
    ['DE', 'arm', '10.Pz', 'XX', 6, 5, 6, 20, 8],
    ['DE', 'mot', '29.ID (mot)', 'XX', 5, 4, 5, 21, 8],
    ['DE', 'mot', '13.ID (mot)', 'XX', 5, 4, 5, 22, 7],
    ['DE', 'inf', 'XIII. AK', 'XXX', 5, 5, 3, 22, 6],
    /* — 16. Armee (sud) — */
    ['DE', 'inf', 'III. AK', 'XXX', 5, 5, 3, 22, 9],
    ['DE', 'inf', 'XXIII. AK', 'XXX', 5, 5, 3, 23, 10],
    ['DE', 'inf', 'VII. AK', 'XXX', 5, 5, 3, 23, 11]
  ],
  reinforcements: [
    { turn: 2, side: 'allies', entry: [[9, 6], [9, 7], [10, 8]], units: [
      ['FR', 'arm', '1re DCR', 'XX', 5, 5, 4]] },
    { turn: 3, side: 'allies', entry: [[9, 7], [10, 8], [9, 8]], units: [
      ['FR', 'arm', '2e DCR', 'XX', 5, 5, 4]] },
    { turn: 3, side: 'allies', entry: [[13, 11], [12, 11], [13, 12]], units: [
      ['FR', 'arm', '3e DCR', 'XX', 5, 5, 4]] },
    { turn: 4, side: 'allies', entry: [[7, 13], [8, 12], [8, 13]], units: [
      ['FR', 'inf', 'Région de Paris', 'XXX', 3, 5, 3]] },
    { turn: 5, side: 'allies', entry: [[9, 10], [10, 11], [9, 11]], units: [
      ['FR', 'arm', '4e DCR', 'XX', 5, 4, 5]] },
    { turn: 6, side: 'allies', entry: [[1, 8], [2, 8], [1, 9]], units: [
      ['UK', 'arm', '1st Arm. Bde', 'X', 4, 4, 5], ['UK', 'inf', 'Div. Beauman', 'XX', 2, 3, 4]] },
    { turn: 7, side: 'allies', entry: [[5, 17], [7, 17], [9, 17]], units: [
      ['FR', 'inf', '10e Armée', 'XXX', 3, 4, 3], ['FR', 'inf', '6e Armée (1)', 'XXX', 3, 4, 3]] },
    { turn: 9, side: 'allies', entry: [[5, 17], [7, 17], [9, 17]], units: [
      ['FR', 'inf', '6e Armée (2)', 'XXX', 3, 4, 3], ['FR', 'inf', 'Armée de Paris', 'XXX', 3, 4, 3]] },
    { turn: 11, side: 'allies', entry: [[7, 17], [9, 17], [11, 17]], units: [
      ['FR', 'inf', 'Rés. Weygand', 'XXX', 3, 4, 3]] },
    { turn: 3, side: 'german', entry: [[25, 3], [25, 4], [25, 5]], units: [
      ['DE', 'inf', 'IX. AK', 'XXX', 5, 5, 3], ['DE', 'inf', 'X. AK', 'XXX', 5, 5, 3]] },
    { turn: 5, side: 'german', entry: [[25, 6], [25, 7], [25, 8]], units: [
      ['DE', 'inf', 'XII. AK', 'XXX', 5, 5, 3], ['DE', 'inf', 'XVIII. AK', 'XXX', 5, 5, 3]] },
    { turn: 8, side: 'german', entry: [[25, 9], [25, 10], [25, 11]], units: [
      ['DE', 'inf', 'XXV. AK', 'XXX', 5, 5, 3], ['DE', 'inf', 'XXVI. AK', 'XXX', 5, 5, 3]] },
    { turn: 10, side: 'german', entry: [[25, 4], [25, 5], [25, 6]], units: [
      ['DE', 'inf', 'XXX. AK', 'XXX', 5, 5, 3], ['DE', 'inf', 'XXXVIII. AK', 'XXX', 5, 5, 3]] }
  ],
  events: [
    { turn: 7, type: 'removeNation', nation: 'BE', msg: '28 mai — La Belgique capitule. Les unités belges déposent les armes.' },
    { turn: 11, type: 'message', msg: '10 juin — L’Italie déclare la guerre à la France. Le gouvernement quitte Paris.' }
  ],
  aiHints: {
    '1.Pz': [14, 9], '2.Pz': [14, 9], '10.Pz': [14, 9],
    '6.Pz': [13, 7], '8.Pz': [13, 8], '5.Pz': [13, 6], '7.Pz': [12, 6],
    '3.Pz': [12, 4], '4.Pz': [12, 5],
    '29.ID (mot)': [15, 9], '13.ID (mot)': [14, 8], 'SS-VT (mot)': [12, 6], '20.ID (mot)': [12, 2],
    'IV. AK': [12, 1], 'XI. AK': [11, 3], 'VI. AK': [12, 4], 'VIII. AK': [13, 5],
    'II. AK': [13, 6], 'XIII. AK': [14, 8], 'III. AK': [16, 9], 'XXIII. AK': [16, 10], 'VII. AK': [18, 9],
    'BEF I': [10, 3], 'BEF II': [10, 4], 'BEF III': [9, 3],
    '7e Armée (1)': [11, 1], '7e Armée (2)': [12, 2],
    '1re Armée (1)': [11, 4], '1re Armée (2)': [11, 5], 'Corps Cav. (DLM)': [12, 5],
    '9e Armée (1)': [13, 6], '9e Armée (2)': [13, 7], '9e Armée (3)': [13, 8]
  },
  homeEdge: { german: 'east', allies: 'south' },
  homeDir: { german: [1, 0], allies: [0, 1] },
  victory: {
    thresholds: [[60, 2], [40, 1], [24, 0], [8, -1]], bias: 0,
    sudden: function (g) {
      var s = scores();
      if (g.owner[0] === 'german' && s.net >= 50 && g.turn <= 13) return 2;
      if (s.net >= 65) return 2;
      return null;
    }
  },
  victoryTexts: {
    '2': { title: 'Victoire décisive allemande', body: 'Paris est tombée, les armées alliées sont anéanties ou jetées à la mer. La France demande l’armistice en avance sur le calendrier historique. Le Blitzkrieg triomphe absolument.' },
    '1': { title: 'Victoire allemande', body: 'Comme dans l’histoire : percée sur la Meuse, course à la mer, Dunkerque, puis l’effondrement de juin. La France signe l’armistice à Rethondes le 22 juin 1940.' },
    '0': { title: 'Résultat indécis', body: 'Le front s’est stabilisé quelque part entre la Somme et la Seine. La campagne s’enlise — une issue que ni Gamelin ni Halder n’avaient prévue. La guerre continue.' },
    '-1': { title: 'Victoire alliée', body: 'La percée est contenue, les panzers émoussés. Le « miracle de la Marne » s’est rejoué en 1940 : l’Allemagne s’installe dans une guerre longue qu’elle redoutait par-dessus tout.' },
    '-2': { title: 'Victoire alliée décisive', body: 'Le coup de faux s’est refermé sur lui-même : les fers de lance blindés sont détruits, le front allemand recule. Une catastrophe stratégique pour le Reich dès 1940.' }
  },
  briefing: '10 mai 1940, 4 h 35. Fall Gelb se déclenche : 135 divisions allemandes, dont 10 Panzer, attaquent de la mer du Nord à la Moselle. Le plan Dyle-Breda jette les meilleures armées alliées en Belgique — pendant que sept divisions blindées traversent les Ardennes « infranchissables ».\n\nALLEMAND : percez sur la Meuse (Sedan, Dinant), foncez vers la mer pour encercler les armées du nord, puis pivotez vers Paris (10 PV). La prise de Paris avec 44 PV nets avant la mi-juin force l’armistice immédiat.\nALLIÉ : vous savez ce qui arrive — mais vos unités obéissent au plan Dyle. Sauvez ce qui peut l’être : tenez la Meuse le plus longtemps possible, évacuez par les ports (2 PV par unité dès le tour 6), bâtissez une ligne Somme-Aisne, et défendez Paris à tout prix.'
};

/* =====================================================================
   5. BIR HAKEIM — 26 mai-11 juin 1942 (~2 h)
   La 1re Brigade Française Libre du général Koenig, encerclée à la
   pointe sud de la ligne de Gazala, tient 15 jours face à l'Axe.
   ===================================================================== */
SCENARIOS.birhakeim = {
  id: 'birhakeim', title: 'BIR HAKEIM', subtitle: 'La France Libre face à Rommel — 26 mai – 11 juin 1942',
  duration: '~2 heures', turns: 10, firstSide: 'german', aiAttacker: 'german',
  mapW: 16, mapH: 12, hexKm: 1.5,
  turnLabels: ['26–27 mai', '28–29 mai', '30–31 mai', '1–2 juin', '3 juin',
    '4–5 juin', '6–7 juin', '8–9 juin', '10 juin', 'Nuit du 10–11 juin'],
  terrain: [
    '....M...........',
    '....M...........',
    '....M....h......',
    '.....M..........',
    '.....MM.........',
    '....M.F..M......',
    '....MFFFM.......',
    '....M.F.M.......',
    '.....M.M........',
    '................',
    '..........h.....',
    '................'
  ],
  rivers: [],
  objectives: [
    { q: 6, r: 6, name: 'Bir Hakeim (PC)', vp: 5, avp: 3, owner: 'allies' },
    { q: 6, r: 5, name: 'Mamelon Nord', vp: 1, avp: 1, owner: 'allies' },
    { q: 6, r: 7, name: 'Mamelon Sud', vp: 1, avp: 1, owner: 'allies' },
    { q: 7, r: 6, name: 'Observatoire', vp: 1, avp: 1, owner: 'allies' }
  ],
  labels: [
    { q: 2, r: 2, t: 'Marais de mines' }, { q: 9, r: 2, t: 'Rigel' },
    { q: 12, r: 1, t: 'vers Gazala' }, { q: 1, r: 10, t: 'vers B.837 (Brit.)' },
    { q: 12, r: 10, t: 'désert de Libye' }
  ],
  exits: null,
  evac: {
    side: 'allies', afterTurn: 8, vp: 2, label: 'Percée nocturne',
    ports: [[0, 9], [0, 10], [0, 11], [1, 11], [2, 11]]
  },
  units: [
    ['FR', 'inf', 'II/13e DBLE', 'II', 3, 4, 3, 6, 5],
    ['FR', 'inf', 'III/13e DBLE', 'II', 3, 4, 3, 5, 6],
    ['FR', 'inf', 'BM 2', 'II', 2, 3, 3, 7, 6],
    ['FR', 'inf', 'B. Pacifique', 'II', 2, 3, 3, 6, 7],
    ['FR', 'rec', 'Patrouille V', 'II', 2, 2, 6, 6, 7],
    ['FR', 'art', '1er RA (75)', 'II', 4, 3, 2, 6, 6],
    ['FR', 'art', 'Fus.Marins DCA', 'II', 3, 3, 2, 6, 6],
    ['IT', 'arm', '132e Ariete I', 'II', 4, 3, 6, 12, 8],
    ['IT', 'arm', '132e Ariete II', 'II', 4, 3, 6, 13, 7],
    ['IT', 'mot', '8e Bersaglieri', 'II', 3, 3, 5, 13, 8],
    ['IT', 'rec', 'Nizza AB41', 'II', 2, 2, 7, 12, 9]
  ],
  reinforcements: [
    { turn: 3, side: 'german', entry: [[8, 0], [9, 0], [10, 0]], units: [
      ['DE', 'mot', '90.le Afrika I', 'III', 4, 3, 5], ['DE', 'mot', '90.le Afrika II', 'III', 4, 3, 5]] },
    { turn: 3, side: 'german', entry: [[6, 0], [7, 0]], units: [
      ['IT', 'mot', 'Trieste (mot)', 'III', 3, 3, 5]] },
    { turn: 4, side: 'german', entry: [[15, 4], [15, 5], [15, 6]], units: [
      ['IT', 'inf', 'Pavia', 'III', 3, 3, 4], ['DE', 'art', 'Art. DAK', 'II', 5, 4, 4]] },
    { turn: 6, side: 'german', entry: [[8, 0], [9, 0], [15, 3]], units: [
      ['DE', 'arm', 'KG 15.Pz', 'II', 5, 3, 7], ['DE', 'inf', 'Pioniere DAK', 'II', 4, 3, 4]] },
    { turn: 6, side: 'allies', entry: [[15, 11], [14, 11]], units: [
      ['UK', 'mot', 'Col. 7th Motor', 'II', 3, 3, 6]] }
  ],
  events: [
    { turn: 3, type: 'message', msg: '1er juin — L\'Ariete repoussée, Rommel resserre l\'étau : la 90. leichte et la Trieste investissent Bir Hakeim. Les Stuka pilonnent le camp retranché.' },
    { turn: 8, type: 'message', msg: '8 juin — « Tenir coûte que coûte » a demandé Ritchie. Koenig prépare la percée : sortie cette nuit vers le point B.837, au sud-ouest.' }
  ],
  aiHints: {
    '132e Ariete I': [6, 7], '132e Ariete II': [7, 6], '8e Bersaglieri': [6, 7], 'Nizza AB41': [6, 9],
    '90.le Afrika I': [6, 5], '90.le Afrika II': [7, 5], 'Trieste (mot)': [5, 6],
    'Pavia': [7, 6], 'KG 15.Pz': [6, 7], 'Pioniere DAK': [6, 5], 'Art. DAK': [7, 4],
    'Col. 7th Motor': [10, 8]
  },
  homeEdge: { german: 'north', allies: 'south' },
  homeDir: { german: [0, -1], allies: [-1, 1] },
  victory: {
    thresholds: [[18, 2], [8, 1], [-4, 0], [-12, -1]], bias: 0,
    sudden: function (g) { if (g.owner[0] === 'german' && g.turn <= 5) return 2; return null; }
  },
  victoryTexts: {
    '2': { title: 'Victoire décisive de l\'Axe', body: 'Le camp retranché est emporté d\'assaut bien plus vite que dans l\'histoire. Le flanc sud de la ligne de Gazala s\'effondre aussitôt et l\'Afrikakorps file vers l\'Égypte sans avoir perdu deux semaines.' },
    '1': { title: 'Victoire de l\'Axe', body: 'Bir Hakeim tombe et la brigade Koenig est en grande partie détruite ou capturée avant d\'avoir pu s\'exfiltrer. Rommel efface la principale épine de son dispositif — mais il a payé le prix du temps.' },
    '0': { title: 'Résultat historique', body: 'Quinze jours de résistance, l\'Ariete saignée, la 90. leichte épuisée — puis la percée nocturne. « Sachez que la nation entière vous regarde » avait écrit de Gaulle à Koenig. La France Libre a gagné ses galons à Bir Hakeim.' },
    '-1': { title: 'Victoire française', body: 'Mieux que l\'histoire : le camp tient jusqu\'au bout et la quasi-totalité de la brigade rejoint les lignes britanniques. L\'offensive de Rommel vers l\'Égypte prend un retard considérable.' },
    '-2': { title: 'Victoire française décisive', body: 'L\'Axe se brise sur les mines et les 75 de la brigade Koenig. L\'Ariete et la 90. leichte sont hors de combat : c\'est toute la bataille de Gazala qui bascule en faveur des Alliés.' }
  },
  briefing: 'Désert de Libye, 26 mai 1942. À la pointe sud de la ligne de Gazala, la 1re Brigade Française Libre du général Koenig — 3 700 hommes : Légion, Bataillon du Pacifique, tirailleurs de l\'Oubangui-Chari, fusiliers marins — tient le camp retranché de Bir Hakeim, ceinturé de dizaines de milliers de mines. Rommel a promis de l\'enlever « en quinze minutes ».\n\nAXE (attaquant) : les champs de mines (3 PM) canalisent vos assauts vers des couloirs étroits. Réduisez d\'abord les positions extérieures, amenez l\'artillerie du DAK, et prenez le PC (5 PV) — vite : si le PC tombe avant la fin du tour 5, victoire décisive immédiate.\nFRANÇAIS : tenez les fortins (défense ×3) le plus longtemps possible, puis exécutez la percée nocturne : dès le tour 8, sortez vos unités par le sud-ouest (2 PV chacune, bouton « Percée nocturne »). Une unité détruite dans le camp ne racontera pas la légende.'
};
