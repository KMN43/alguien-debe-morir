/* Estilo común de «Alguien debe morir» (variante A de la guía de estilo):
   paleta, letra pixelada, sprites, cartas y retratos de 1 bit. Lo usan pantalla.js y el servidor de pareja. */
window.ESTILO = (() => {
'use strict';
const P = {
  tinta: '#231a16', tinta2: '#3b2d25', marron: '#5d4a38', crema: '#f2e7cc', papel: '#fffaf0', arena: '#c8b27c', arena2: '#e6d6b0',
  metal1: '#3f3a36', metal2: '#5f5a50', metal3: '#8f8878', metal4: '#b9b2a0', brillo: '#e9e3d3',
  madera1: '#5d3a24', madera2: '#7a4a2c', madera3: '#a8693a', madera4: '#c98f5a',
  verde1: '#4f5d38', verde2: '#6f7f4e', verde3: '#a3b077', azul1: '#31403c', azul2: '#4f7f8c', azul3: '#86aca4',
  rojo1: '#7c2a20', rojo: '#b3261e', naranja: '#e2702f', amarillo: '#e0ae3c', amarillo2: '#f2c14e', violeta1: '#4a3f5a', violeta2: '#6b5a7a',
  piel1: '#8a5a3c', piel2: '#c48a64', piel3: '#e2b48e'
};
const TIPOS = {
  arma:    { n: 'ARMA',    r: ['#3a1612', '#7c2a20', '#b3462e'] },
  defensa: { n: 'DEFENSA', r: ['#1c2628', '#31403c', '#4f7f8c'] },
  cura:    { n: 'CURA',    r: ['#232a1a', '#4f5d38', '#7d8a50'] },
  equipo:  { n: 'EQUIPO',  r: ['#3a2a12', '#8a6a2c', '#c99a3a'] },
  gasto:   { n: 'GASTO',   r: ['#3a1c10', '#9a4a22', '#e2702f'] },
  truco:   { n: 'TRUCO',   r: ['#221c2c', '#4a3f5a', '#7a6a8a'] },
  pieza:   { n: 'PIEZA',   r: ['#232220', '#5f5a50', '#8f8878'] },
  nada:    { n: 'TRASTO',  r: ['#2a201a', '#5d4a38', '#8a7058'] },
};

const G = {};
const def = (ch, s) => { const [arr, desc] = s.split(';'); G[ch] = { r: arr.split('/'), d: desc ? desc.split('/') : [] }; };
`A .###./#...#/#...#/#####/#...#/#...#/#...#
B ####./#...#/#...#/####./#...#/#...#/####.
C .###./#...#/#..../#..../#..../#...#/.###.
D ####./#...#/#...#/#...#/#...#/#...#/####.
E #####/#..../#..../####./#..../#..../#####
F #####/#..../#..../####./#..../#..../#....
G .###./#...#/#..../#.###/#...#/#...#/.####
H #...#/#...#/#...#/#####/#...#/#...#/#...#
I ###/.#./.#./.#./.#./.#./###
J ..###/...#./...#./...#./#..#./#..#./.##..
K #...#/#..#./#.#../##.../#.#../#..#./#...#
L #..../#..../#..../#..../#..../#..../#####
M #...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#
N #...#/##..#/#.#.#/#..##/#...#/#...#/#...#
O .###./#...#/#...#/#...#/#...#/#...#/.###.
P ####./#...#/#...#/####./#..../#..../#....
Q .###./#...#/#...#/#...#/#.#.#/#..#./.##.#
R ####./#...#/#...#/####./#.#../#..#./#...#
S .####/#..../#..../.###./....#/....#/####.
T #####/..#../..#../..#../..#../..#../..#..
U #...#/#...#/#...#/#...#/#...#/#...#/.###.
V #...#/#...#/#...#/#...#/#...#/.#.#./..#..
W #...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#
X #...#/#...#/.#.#./..#../.#.#./#...#/#...#
Y #...#/#...#/.#.#./..#../..#../..#../..#..
Z #####/....#/...#./..#../.#.../#..../#####
a ...../...../.###./....#/.####/#...#/.####
b #..../#..../####./#...#/#...#/#...#/####.
c ...../...../.###./#..../#..../#..../.###.
d ....#/....#/.####/#...#/#...#/#...#/.####
e ...../...../.###./#...#/#####/#..../.###.
f ..##/.#../####/.#../.#../.#../.#..
g ...../...../.####/#...#/#...#/#...#/.####;....#/.###.
h #..../#..../####./#...#/#...#/#...#/#...#
i #/./#/#/#/#/#
j ..#/.../..#/..#/..#/..#/..#;..#/##.
k #.../#.../#..#/#.#./##../#.#./#..#
l #./#./#./#./#./#./.#
m ...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#
n ...../...../####./#...#/#...#/#...#/#...#
o ...../...../.###./#...#/#...#/#...#/.###.
p ...../...../####./#...#/#...#/#...#/####.;#..../#....
q ...../...../.####/#...#/#...#/#...#/.####;....#/....#
r ..../..../#.##/##../#.../#.../#...
s ...../...../.####/#..../.###./....#/####.
t .#../.#../####/.#../.#../.#../..##
u ...../...../#...#/#...#/#...#/#...#/.####
v ...../...../#...#/#...#/#...#/.#.#./..#..
w ...../...../#...#/#...#/#.#.#/#.#.#/.#.#.
x ...../...../#...#/.#.#./..#../.#.#./#...#
y ...../...../#...#/#...#/#...#/#...#/.####;....#/.###.
z ...../...../#####/...#./..#../.#.../#####
0 .###./#...#/#..##/#.#.#/##..#/#...#/.###.
1 .#./##./.#./.#./.#./.#./###
2 .###./#...#/....#/...#./..#../.#.../#####
3 ####./....#/....#/.###./....#/....#/####.
4 ...#./..##./.#.#./#..#./#####/...#./...#.
5 #####/#..../####./....#/....#/#...#/.###.
6 .###./#..../#..../####./#...#/#...#/.###.
7 #####/....#/...#./..#../.#.../.#.../.#...
8 .###./#...#/#...#/.###./#...#/#...#/.###.
9 .###./#...#/#...#/.####/....#/....#/.###.
. ./././././././#
, ../../../../../.#/.#;#.
: ./././#/./././#
; ../../.#/../../.#/.#;#.
! #/#/#/#/#/./#
¡ #/./#/#/#/#/#
? .###./#...#/....#/...#./..#../...../..#..
¿ ..#../...../..#../.#.../#..../#...#/.###.
- .../.../.../###/.../.../...
+ ...../..#../..#../#####/..#../..#../.....
( .#/#./#./#./#./#./.#
) #./.#/.#/.#/.#/.#/#.
/ ....#/...#./...#./..#../.#.../.#.../#....
« ...../...../.#.#./#.#../.#.#./...../.....
» ...../...../.#.#./..#.#/.#.#./...../.....
· ./././#/./././.
[ ##/#./#./#./#./#./##
] ##/.#/.#/.#/.#/.#/##
' #/#/./././././.
× ...../...../#...#/.#.#./..#../.#.#./#...#
= ..../..../####/..../####/..../....
% ##..#/##.#./...#./..#../.#.../.#.##/#..##`.split('\n').forEach(l => def(l[0], l.slice(2)));
/* tildes: se montan sobre la letra base */
const tilde = (ch, base, marca, ancho) => { const b = G[base]; const r = b.r.slice(); const w = r[0].length; const m = marca.map(f => f.padStart(Math.ceil((w + f.length) / 2), '.').padEnd(w, '.'));
  if (base === base.toLowerCase() && base !== 'i') { r[0] = m[0]; r[1] = m[1]; G[ch] = { r, d: b.d }; } else G[ch] = { r, d: b.d, sup: m }; };
for (const [a, b] of [['á', 'a'], ['é', 'e'], ['ó', 'o'], ['ú', 'u'], ['Á', 'A'], ['É', 'E'], ['Í', 'I'], ['Ó', 'O'], ['Ú', 'U']]) tilde(a, b, ['.#', '#.']);
G['í'] = { r: ['.#', '#.', '..', '.#', '.#', '.#', '.#'], d: [] };
tilde('ñ', 'n', ['.##.#', '#.##.']); tilde('Ñ', 'N', ['.##.#', '#.##.']); tilde('ü', 'u', ['#.#', '...']);
const ANCHO_ESP = 3;
function medir(s) { let w = 0; for (const ch of s) w += ch === ' ' ? ANCHO_ESP : (G[ch] ? G[ch].r[0].length + 1 : 4); return Math.max(0, w - 1); }
/* y = línea superior de las mayúsculas; deja 2 filas arriba para tildes de mayúscula */
function texto(g, s, x, y, col, esc = 1) {
  g.fillStyle = col; let cx = x;
  for (const ch of s) {
    if (ch === ' ') { cx += ANCHO_ESP * esc; continue; }
    const gl = G[ch] || G['?']; const w = gl.r[0].length;
    const pinta = (filas, y0) => filas.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] === '#') g.fillRect(cx + i * esc, y + (y0 + j) * esc, esc, esc); });
    pinta(gl.r, 0); pinta(gl.d, 7); if (gl.sup) pinta(gl.sup, -2);
    cx += (w + 1) * esc;
  }
  return cx;
}
function partir(s, ancho) { const out = []; let l = ''; for (const p of s.split(' ')) { const t = l ? l + ' ' + p : p; if (medir(t) > ancho && l) { out.push(l); l = p; } else l = t; } if (l) out.push(l); return out; }

function lienzo(w, h, esc = 3) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.style.width = w * esc + 'px'; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const R = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const tram = (x, y) => BAYER[y & 3][x & 3] / 16;
function azar(sem) { let s = sem >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

const LET = { k: P.tinta, K: P.tinta2, 1: P.metal1, 2: P.metal2, 3: P.metal3, 4: P.metal4, 5: P.brillo, n: P.madera1, o: P.madera2, O: P.madera3, p: P.madera4, c: P.crema, C: P.papel, s: P.arena,
  g: P.verde1, h: P.verde2, H: P.verde3, b: P.azul1, B: P.azul2, l: P.azul3, r: P.rojo1, e: P.rojo, f: P.naranja, y: P.amarillo, Y: P.amarillo2, v: P.violeta1, V: P.violeta2 };
const SP = {
  escopeta: [
    '...........kkkkkkkkkkkkkkkkkkkkkk',
    '..kkk.....k554444444444444444443k',
    '.kOpOkkkkkk33333333333333333333k',
    'kOOOOOOOOk2222221111111111111111k',
    'kOOOOOOOOk22222kooooooooooooook',
    '.kkOOOOOOkk2k2kkOpppppppppppOk',
    '...kkkkkkk.kkk..kkkkkkkkkkkkkk'],
  hacha: [
    '..........kkk...',
    '.........k544k..',
    '........k54443k.',
    '.......kk44433k.',
    '......kOkkeeeek.',
    '.....kOpk.keeek.',
    '....kOpk...kkk..',
    '...kOpk.........',
    '..kOpk..........',
    '.kOpk...........',
    'kOpk............',
    'kOk.............',
    'kk..............'],
  vendas: [
    '................',
    '...kkkkkkkk.....',
    '..kCCCCCCCCk....',
    '.kCcccccccc4k...',
    '.kCc444444c4k...',
    '.kCc4kkkk4c4k...',
    '.kCc4k33k4c4k...',
    '.kCc4kkkk4c4k...',
    '.kCc444444c4k...',
    '.kCcccccccc4kkkk',
    '..kCCCCCCCCkccck',
    '...kkkkkkkkkceek',
    '...........kkkk.'],
  whisky: [
    '......kkkk......',
    '......k43k......',
    '......kkkk......',
    '......kOOk......',
    '......kOOk......',
    '.....kOOOOk.....',
    '....kOpOOOOk....',
    '....kpOOOOOk....',
    '....kcccccck....',
    '....kceeeeck....',
    '....kcccccck....',
    '....kOOOOOnk....',
    '....kOOOOOnk....',
    '....kOOOOOnk....',
    '.....kkkkkk.....'],
  linterna: [
    '................',
    '..........kkk...',
    '.kkkkkkkkkk44k..',
    'k5444444444kYYk.',
    'k333e333333kYCYk',
    'k2222222222kYYk.',
    '.kkkkkkkkkk33k..',
    '..........kkk...'],
  bateria: [
    '................',
    '...kkk...kkk....',
    '...kek...k3k....',
    '.kkkkkkkkkkkkk..',
    '.k44444444443k..',
    '.kBBBBBBBBBBBk..',
    '.kBBBBBBBBcBBk..',
    '.kBcccBBBcccBk..',
    '.kBBBBBBBBcBBk..',
    '.kbbbbbbbbbbbk..',
    '.kkkkkkkkkkkkk..'],
  calavera: [
    '...kkkkkkkk...',
    '..kccccccccK..',
    '.kccccccccccK.',
    'kccccccccccccK',
    'kcckkkccckkkcK',
    'kcckkkccckkkcK',
    'kcckkkccckkkcK',
    'kccccckkccccsK',
    '.kcccckkcccsK.',
    '..kcccccccsK..',
    '..kckckckcsK..',
    '..kckckckcK...',
    '...kkkkkkK....'],
  mano: [
    '....kk.kk......',
    '...khkkhhk.kk..',
    '...khhkhhkkhhk.',
    '.kkkhhkhhkkhhk.',
    'khhkhhkhhkhhgk.',
    'khhhhhhhhhhhgk.',
    '.khhhhhhhhhhgk.',
    '..khhhhhhhhgk..',
    '..kkhhhhhhgk...',
    '...kbbbbbbbk...',
    '...kbBbbbbbk...',
    '...kbbbbBbbk...',
    '...kbbbbbbbk...'],
  zombi: [
    '..kkk..',
    '.khhhk.',
    '.kekek.',
    '.khhhk.',
    'kkkbkkk',
    'khbbbhk',
    'k.kbk.k',
    '..kbk..',
    '.kb.bk.',
    '.kk.kk.'],
  refugio: [
    '...kk.....',
    '...kek....',
    '...keek...',
    '...kk.....',
    '..kkkkk...',
    '.kccccck..',
    'kcccccccK.',
    'kcsscsscK.',
    'kcsscsscK.',
    'kccckcccK.',
    'kKKKkKKKK.'],
};
const CACHE = {};
/* Objetos del juego dibujados con PixelLab (arte-pixellab/, elección de Jorge en eleccion.json). Cada letra es un color de p. */
const OBJ = {"cuchillo":{"p":["#231a16","#8f8878","#b9b2a0","#5f5a50","#e9e3d3","#f2e7cc","#3f3a36","#5d4a38","#3b2d25"],"f":["........................aa",".......................aba","......................acba",".....................acdca","....................acddca","...................aeddbca","..................afddddd.",".................afbdbbca.","................afbbbdgca.","...............afbbbbdca..","..............acbbccbbca..",".............aebdbhccea...","............aebbbbbcfa....","...........acdbdbecfa.....","..........acdbbbbcca......",".........acddbbbeea.......","........aaibdbbbfa........",".......adiiicbbfa.........","......adhgbiddfa..........",".....ahdciaaafa...........","....adhdiia..a............","...adhdgia................","..adhdgga.................",".ahgdiia..................","ahgeiaa...................","aggiia....................",".aggia....................","..aaa....................."]},"bate":{"p":["#231a16","#3c312a","#9b633b","#c98f5a","#654631"],"f":[".......................aaa..",".....................bbcdea.","....................becddcea","...................eecdddbea","...................bccecebea","..................bccdccbeaa",".................becdcceeae.","................becddceeab..","...............ecdcdcbea....","..............eecdcceeaa....","..............bcdcceeae.....",".............bcdcceea.......","............acdcccea........","...........bcddccea.........","...........eddccea..........","..........bcdceea...........",".........accceba............","........beceeaa.............","........accca...............",".......aeeba................","......aebaa.................",".....aebaa..................","....aebaa...................","...aebaa....................",".aaeeaa.....................","adcba.......................","accba.......................",".aeca.......................","..aa........................"]},"hacha":{"p":["#5f5a50","#231a16","#8f8878","#7a4a2c","#8a5a3c","#5d3a24","#7c2a20","#5d4a38","#3f3a36","#3b2d25","#b9b2a0"],"f":["............abbb............","............bcdebb..........",".............bfggebb........","..............bgggeeb.......","...............bbdfchb......","...............bfhffffb.....","..............bdfhhgfgfb....","..............bfhhdddfhab...","..............bbhhdgdhaaebb.",".............bbbbffghhfffhcb","............bbibbbffhgffhhcb","............biiibbbddffhhcab","...........biiiibb.bfjfhccb.","...........biiibb...bfjccb..","..........biijbb....bhcab...",".........biiibb......bbb....","........bcjibb..............",".......bikcjb...............","......bkkacb................",".....bcaacb.................","....bccccb..................","...bkkacb...................","..bccccb....................",".bbjccb.....................","biiijb......................","biijb.......................","bbiib.......................","bbjbb.......................",".bbb........................"]},"pistola":{"p":["#231a16","#3b2d25","#5f5a50","#8f8878","#3f3a36","#b9b2a0","#5d4a38"],"f":["...aa...................aa.",".aaabaaaaaaaaaaaaaaaaaaabaa","aaacacdedcdafffedddddddddda","aaeaaabeeaeedcceeeeeeeeeeea",".aeaeabeaeeeeeeeeeeeeeaaaba",".aaaaaaaaaaaaaaaaaaaaaaeea.","abeeeccececeeeeeeeeeeaaaaa.",".aaebbebeeeaaaaabaaaaa.....","..aabeeeaeaaa..aa..........","...abbaaaea.a..aa..........","...aaabaeebaabbea..........","..adddaaaeaaaaaa...........","..adfffdda.................",".acggddfda.................",".afffffda..................","addddccca..................","abaaffcca..................","aebaaafa...................",".aeeeeba...................","..aaaaa...................."]},"escopeta":{"p":["#231a16","#5f5a50","#3f3a36","#3b2d25","#5d4a38","#8f8878","#31403c","#4f7f8c","#5d3a24","#7a4a2c"],"f":["..........................a..",".........................aaa.","........................aabba",".......................abbaa.","......................abbaaba","....................aabaaacaa","...................adbaaedaa.","..................afbaabdda..",".................abgaaecda...","................abaaaecaa....","..............aabaaaedda.....",".............abacacaeda......","............ahbaaecaaa.......","..........aaffacaaa..........",".........abfaadcaa...........","........abbaaccaa............","........ahdcccaa.............",".......abcdccaa..............",".......acdddaa...............","......aaecaa.a...............","......aeiaa.aa...............","....aaeedaaaa................","...aeededa...................","..ajedddda...................",".aeedddaa....................","aadcddaa.....................",".adddda......................","..adda.......................","...ada.......................","....a........................"]},"molotov":{"p":["#b3261e","#a8693a","#e0ae3c","#e2702f","#231a16","#5d3a24","#c8b27c","#7a4a2c","#5d4a38","#3b2d25","#8a5a3c","#8f8878","#3f3a36","#c98f5a","#e6d6b0","#b9b2a0","#5f5a50"],"f":["......................a....","...................b..b....",".....................acb...","....................aadd...","....................addda..","...................adccddb.","..................edccccda.",".................eeccfcccd.",".................egeehcccc.","................eijhkeccccd","...............elljee.ecccd","..............ekkjje..ecccd",".........eeeeekkjje...eccdb","........eemffffjje...encdkh",".......eelongffje....enbffe","......eepghhhhhje....ebffe.",".....eelpmmmjhfje....eijme.","....eelpmmjjjjfje....ejjije","...eeqlmmmjiiiiee.....ejjje","..ejjpmmmjjjjmjee.....ejje.",".eejleeejjeejeee.......eje.","eeeleeeejeeejee.........e..","emqeeeeeeeejee.............","ejeeeeeeeejee..............","emeeeeeeejee...............","eemeeeeejee................",".eemeeejee.................","..eemejje..................","...eeeje...................","....eee...................."]},"adrenalina":{"p":["#231a16","#8f8878","#4f7f8c","#31403c","#e9e3d3","#f2e7cc","#5f5a50","#b9b2a0","#c8b27c","#a8693a","#c98f5a","#e6d6b0","#7a4a2c","#e2702f","#e0ae3c","#3f3a36","#3b2d25","#8a5a3c","#86aca4"],"f":["..........................aa",".........................aba","........................aba.",".......................aca..",".....................aaba...",".................aaaadea....","................afbghha.....","...............aijfgbba.....","..............aiklmegda.....",".............alkllnmhaa.....","............aokllonnmha.....","...........aijllkknjka......","..........aijloknjkoa.......",".........afjloknjooa........","........aealonnjooa.........","....a..aepbqkjjjka..........","...ahaaebphearmka...........","...abpeggepebpia............","...abhdgebcdbsa.............","....abdbbbphha..............",".....aegsdsba...............",".a..aspeddsa................","aeaahhgasbca................","achgbga.abhg................",".abeca...aaa................","..ahca......................","...abha.....................","....aaa....................."]},"tablones":{"p":["#231a16","#8f8878","#3f3a36","#5f5a50","#8a5a3c","#7a4a2c","#5d4a38","#4f7f8c","#5d3a24","#a8693a","#c98f5a","#3b2d25","#c8b27c"],"f":[".................a..........","................aba.........",".................acaaaa.....",".................adaaeea....",".................adaeeffa...","....a............agaeeeeeaa.","...aha..........agaijeeeijja","....aca.......aaeaiejejfjjea",".....aa......akeeeeefjfjjjga","..aaaadaaaaaabeejefjjejfklga","..ajjjaljjelkfejeejejejbilaa","..agfiligaleekeejjjeejjlcaga","..ajjjebajjeeeejjkjeklllalaa","aaaaaalabeeeeejjjejkillaliba","ajjkjeaeaajeejjjekkllaalbeea","aifeeabaabljjeeekjllaallllca","aeeaakjabajjjejjjllaagkkkba.","agabjeeeaaeeejjillaligiiiia.","aajeeefflagejjlllalleeeeeea.","ajeeeaejeafjjllaalgfkkmmkka.","aeeeieeefeejllallllllllllla.","acijjjjiejellaaaaaaaaaaaaaa.",".allieiejilla...............","..aagikjella................","....aciilla.................",".....allca..................","......aaa..................."]},"alambrada":{"p":["#231a16","#3b2d25","#3f3a36","#5d3a24","#8f8878","#5f5a50","#5d4a38","#b9b2a0"],"f":["........a....................",".........aabbabbbaaa.a.......",".......aacadaaaabeccaba......","....aaacca.a....aabaafba.....","...agaa...acaaaabba..aaga....","...da..aaaaaaaaaaaaaa..aaa...","..aa.aaaaaa........aaaa.aa...","..acaba..aaaaaaaaaa..aaaagaga",".aabcaaaaaaaaaaaaaaaab.aacga.","agabaabaaaa........aaaaaaga..","abafaaa..aaaaaaaaa...aaccaa..",".aaagaaaaabaaaaaaaaabccaaca..","..abaebaaba..afaffbccaaeaaa..","..aababffaaaagaaaaaaggaaca...","..aaaaaaaaccca....fbaaabaaa..","..acaccabaaaagbgaaaaacabaga..",".aacaca..hacgaaaaga..ababaea.","agbacaaaag.aa...abaaafaeaca..",".agga..agabcccaacacaaafacab..",".aabca..aaaaaaabafa..aabaaga.","..aaagaag........agaagfaabaaa","..aafaafaaaaaaaaagccgaa.aba..","..aga..aaaaffbffbaaaa..aga...","..gagaa..adaafaaa....aaga....",".ba.aafcgaa..e...abbbbga.....","......aaagabaeaaagaaaab......",".........aaaaagaaa....a......",".............aaa.............","...............a............."]},"medicinas":{"p":["#231a16","#8f8878","#5f5a50","#5d4a38","#8a5a3c","#a8693a","#7c2a20","#b3261e","#5d3a24","#3b2d25","#c98f5a","#b9b2a0","#7a4a2c"],"f":["........aaaaaaaaaa........",".......abbcccccccca.......",".......accaaaaaadca.......",".aaaaaaacaaaaaaaacaaaaaaa.","aaefffgacaggggggacaghhggia","agggggggjgggggggijggggggga","aggffffhffkfffffhffffffgga","agbggggggggggggggggggggbga","afiggiggggggggggggggigggga","agggggggggggggggggggggggia","afggggggggglbblgggggggggga","aeggggggggglbblgggggggggga","aegggggggggbbbbgggggggggga","aegggggglblbbblbbbggggggga","aeggggggllllbbllbbggggggga","amigggggbbbbbbbbbbggggggga","aeiggggggggbbbbgggggggggia","aegggggggggblbbgggggggggia","aggggggggggblbbgggggggggia","aeggggggggggggggggggggggia","aigggggggggggggggggimggjja","aiigggggggggggggigijiijiia","ajiiiiiijiiiggiiiiiiiiiiia",".aaaaaaaaaaaaaaaaaaaaaaaa."]},"vendas":{"p":["#231a16","#b9b2a0","#8f8878","#5d3a24","#8a5a3c","#7a4a2c","#5d4a38","#3b2d25","#5f5a50","#a8693a","#c98f5a","#7c2a20"],"f":["......aaaaaaaaaa......","...aaabbbbbcccbbaaa...","..abbdeddffffddeecca..",".abegbecchhddcbebdeca.","accgbebgdigeehebebecca","ahbbgecbbccbbbbeeccbfa","ahhcbbdeefffffffbbbhha","agdhhfbbbbbbbbceehhdia","agbccdhdhhhhhaahddccea","aibbbbcbcccccfcbbcccca","aebbcbbbbbbbejkcebbbga","agebbbbbbbbbbeldccbbia","aihibbbbbceclllebccbia","aibbcceclelllllfdccbia","aibbbbbdhdhhhhahhdecia","agcbbbbbbllllllfeccbga","aggeebbeccflldfeccbbga","aecceebbefcelddfecbcga","addebbeceedfeeccccffda",".aadccbbbecdhhfefedda.","..aaaadfddddddfdaaaa..","......aaaaaaaaaa......"]},"linterna":{"p":["#231a16","#3b2d25","#3f3a36","#5f5a50","#8f8878","#e6d6b0","#f2e7cc","#6f7f4e","#5d4a38","#31403c"],"f":["..................aa........",".................abcaa......","................adebcba.....","...............addeafdda....","...............addeebghda...","..............acaeehebfeca..","..............adeaeheebfica.","..............adedaehddbgcaa","..............adeddadddeaaaa",".............adaedddadddddia","..........aaadddadddjajddaa.",".........adaededjajjjcadda..","........acaeeeeddcaccccaa...","........abdeeedddccaaaa.....","........adeeddddcca.........",".......adeeedddcca..........","......adeeedddcca...........",".....adeeedddcca............","....adeeedddjca.............","...aheeedddcca..............","..aaddedddjca...............",".accaedddjca................","aidddaddjca.................","abddjdajca..................",".aicdccaa...................","..aiccca....................","...accba....................","....aaa....................."]},"mochila":{"p":["#231a16","#5d4a38","#3f3a36","#3b2d25","#5f5a50","#8f8878"],"f":[".......aaaaaaaaaaaa.......","...aaaabcdeeeeeedccaaaa...","..aeeeabaeeeeeeeeabdeeea..",".aceeeabaeeeeeecaabdeeeca.",".aceecaeaccccccacabaceeca.",".accccabacccccccaabacddca.",".acccaacaccccccceabaaccca.",".accccacaddddccccacaadada.","..acccadaddddaaaaadacccca.","..aaaaadaccccccccadaaaaa..","...aaaaeeaaaaaaaaffaaaa...","..acccadaaccccccadcaccca..","..aceeaffaceeeecaffaccca..","..acecaaaadaaaaaaaaaeeca..","..aceaadaddccccccadaacca..",".aadccadaccccccccadaccaaa.","aeeaccaaaaaaaaaaadaaccaeea","aeeacaceeeeeeeeeeecaacaeea","aeaacaeeeeeeeeeeeeccacaaea","aacacaeeeeeeeeeaaadcacacaa","accacaceaccceeafffacacacca","accacacacbbdddaffffaacacca","accacadbbcdcccaffffdacacca","acdacadddcccddaaceadacacca",".acaaaadddddddddddaaccaca.","..aadddaaaaaaaaaaaadccaa..","....addddddcccccccddca....",".....aaaaaaaaaaaaaaaa....."]},"chaleco":{"p":["#231a16","#3f3a36","#5f5a50","#8f8878","#3b2d25","#5d4a38"],"f":["...aaa...........aaaa...","..abbca.........aadbca..","..abbcaa........aacbba..","..abbcaaa......aaacbba..","..abbbcaaaaaaaaaacbbba..","...abbcaaaaaaaaaacbba...","...abbbcaaaaaaaacaaaa...","...abccecaaaaaaceccaa...","...acebbbccccccbbeeca...","...acebbbebbbbbbbbbca...","...abbbbbbbbbbbcccbca...","..abbbccbbbbbbbcccbcba..","..abbbccbbbbbbbbccbbba..",".aabbfcbbbbbbbbbbbbbbaa.",".abbbbbbbbbbbbbbbbbbbba.","aaaabbbbbbbbbbbbbbbbaaaa","abccabbeeeeeeeeeeebacbba","abbcacbbbccccccbbbcacbba","aabcabebebbbbbbbbebacaaa","aaeaaeeeeeeeeeeeeeeaaaaa","abaaabebbbbbcccbbbbaaaba","abbcaeeeebeebeeeeeeacbba","aabbabaeeeeeeeeeeaeabbaa",".aaaabbbbcbbcccbbbbaaaa.",".aaaaaabeeeeeebbbaaaeea.","..aaeeeaaaaaaaaaaeeeea..","...aaabebeeeebbbbeaaa...","......aaaaaaaaaaaa......"]},"plano":{"p":["#3b2d25","#231a16","#f2e7cc","#e6d6b0","#8f8878","#b9b2a0","#c8b27c","#5f5a50","#3f3a36","#e9e3d3","#8a5a3c","#86aca4","#6f7f4e","#a3b077","#c98f5a","#a8693a","#4f7f8c"],"f":["....aaaaaa........aaaaaa....","ababccccddaab..aaacccccebba.","adddfffceedfdbbcccgcefggdffa","adgffecceehfeedfffgceggfefdi","adeejefceehfeefffggcegkkfedi","adflffdcefhfmmfffddcegffehdi","adfnddogpphfmefdddppppkkkgdi","adedegdceehkfejdppgdegegfffi","adffdggceeeppeopgdgdegegefdi","idfggggceehefefdedgdegeegedi","idddgopppkeffefdejdcefeeeedi","idfggggdeehggeddhqqqqqqhhhdi","idggedfdeefpkkppdfdcefefffdi","adffddgceefkfecpdegcefefeedi","adeeeeeehefkfhdpdeccefefeedi","adfddffcffhhehjpjecjefefeeda","adeedefokkpkkheeeeeeeqfffefi","adeqfefcekekeedgdecceqhhhfdi","adqejegdfgkkeedodecfefeffhfi","adeedegcegekkmgofegdegehefdi","adeefegdeeekeedodeddegeeeedi","adeefegdegegeedegefgeeeeggdi","adeedgddddegeededecdddeeemdi","addjddbaaafffededdaaabfffedi","adjaab....badfcdbb....bbbfdi","aab.........aaab.........aaa"]},"whisky":{"p":["#231a16","#5f5a50","#3b2d25","#4f5d38","#6f7f4e","#e9e3d3","#5d4a38","#f2e7cc","#3f3a36","#a8693a","#c98f5a","#8a5a3c","#7a4a2c","#c8b27c","#e6d6b0","#5d3a24","#8f8878","#b9b2a0","#7c2a20"],"f":["......aaaa......",".....abbbba.....",".....abaaaa.....",".....aaaaaa.....",".....abaaca.....",".....abddba.....","....aefgddda....","....aehiggga....","....ajkjjjla....","....alkjjmma....","..aamnjjlmllaa..",".ajjnnjjjjmjjja.","ajjhojjjjjjmmjla","ajhommmmmmmmppla","ajhmmmmmmmmmnmla","ajolnnnnkkkjnmqa","ajognnancnannqqa","ajogpnqaoaranqqa","ajogppnagaranqqa","ajonnnnnnnnnnqqa","ajnnnggqpnpnnqqa","ajnnnnnnnnnnnqqa","ajnnngggggnpnpla","alnnnnnnnnkpmpma","ajkmnnjjnkpmmpma","alkmmmmmmmsppmla","alkpmmpcpppppmla","allppppcppccpmla","aplmlllllmmmllca",".aaaaaaaaaaaaaa."]},"diario":{"p":["#231a16","#5f5a50","#8f8878","#5d4a38","#3b2d25","#6f7f4e","#3f3a36","#8a5a3c","#5d3a24","#b9b2a0","#c8b27c"],"f":["..aaa..........aa.....",".abbbaaaaaaaaaacdaaa..","abebebccccbbcccddccca.","abebebcfcccccccccdcca.","agheheccccccccccccdcea","ahicebccccccccccccdcea","dgeeebccccccccccccbcda","agebabccbdddddddccccda","abegcdccccccccccdcceda","abebebccdcdddddcdccbda","abebebccccccccccccccda","abebebccdbidbdbbcccdea","abebgbccccccccccccccea","abecgbccccccccccccccda","abecebccccccccccccccca","abecgbcccccccccccccbca","abebebccccccccccccbcea","adaedecccccccbcccbccaa","adhheecccccccbbbbcccaa","cheedgccccccbbccccccaa","dgebebccccbbbcccccccaa","addbebcdccbcccccbcjada","addbebbccjccjjcjcccada","adaaaeaeeaeeeeeaaaajda","adaccjkkkkkkkkkjkkkada","aegaaggggggdddddddddaa",".agggaaaaaaaaaaaaaaaa.","..aaa................."]},"trasto":{"p":["#231a16","#5d4a38","#7a4a2c","#8a5a3c","#3b2d25","#5d3a24","#c98f5a","#a8693a","#c8b27c","#3f3a36","#8f8878","#5f5a50","#b9b2a0","#e9e3d3"],"f":[".........aaaa..............","......aaabccdaaa...........",".....accceeefdddaaaa.......",".....agghhhhffffbbfaa......",".....agggiighhheefhfa......",".....jakiihigiiighffa......","...aakahgiiiiiiiiefa.......","..akklaggghgigggdecaaaa....",".almaaacghhghggghecaklla...","aannmnnaaaaadgghhecaamnma..","aklllknnnnnaaaaddaaankkmma.","akklkkkklmmnnnmaaeemmmmmla.","aklkkkkkklllkkknnnmmnnljla.","amkkkkkkblkkkkjllknmnkalla.","amkkkkkkljbkkkklklkmllaaaa.","aklkkkkkkjblkkklellmjlajjla","akklkkkkkkljkkkkbklmjajjjaa","alfkkkkkkkkjkkkkkkkmjaaaaa.","alckjkkkkkkkekkkkkkmllajla.","abeekkkkkkkkmkkkllkmllajla.","abbeelkkkkkkkkkleblmllajla.",".aaaajllkllkkkkfeemnlljjla.",".....aaaajlllkkjefbmlllla..","........eaaaaakklebmjlla...",".........a....aaajbllaa....","..........a......aaaaa.....","............a..............","............a..............","...........a..............."]},"combustible":{"p":["#231a16","#7a4a2c","#7c2a20","#5d3a24","#8a5a3c","#c98f5a","#5f5a50","#5d4a38","#3b2d25","#a8693a","#b3261e"],"f":[".........aaaaaaaaaaa..","........abccbbbcdccca.","..aaa..aebaaaaaaaafcca",".aghaaaeca.....iajccca","ahgiiacccaaaaaaijcccca","aagidjjcccccccccccccda",".aaajjccccccccccccccda",".adfcccccccdccccccccda","acjccccccccddecccjccda","acccdcccccccjiccdiccda","acccddcccccccjccifccda","acccfciccccccccdfcccda","adccejdiiiddcdddfcccda","adccdfidccccecdcccccia","adccdcidjcccccdcccdcia",".acddddddcccccicccdcia",".acjcceccccccciccdicia",".accccfcjjccccicccdcia",".acccjciieccccicccdcda","acedfjdiidddddicccccda","accccdicjjffecdiecccda","acccciiccccccccdicccda","acccddccccccccccdcjcda","accccjcccccceckjjjcdda","accccccccccccffccjcdia",".adddcddccccccccccddaa","..aaaaaaaaaaaaaaaaaaa."]},"bateria":{"p":["#291e19","#251b16","#45413c","#423d39","#6a6459","#590303","#261d18","#3e2e26","#062666","#091e44","#480303","#bf1c1d","#f9f7f7","#2a110c","#403128","#625d52","#051e4c","#3469c5","#2860c4","#05225b","#b0191b","#403b36","#2354b0","#052053","#5f4b38","#928b7a"],"f":["........aaaabaabaa........",".......accdccddedca.......","...fffbghahbbhhhadbgiiij..","..klmlnoppppppppppaqrrstb.",".afumunoovvvvoohhdbqwswtb.","bvkabnbhhhhhhhohohhgxxxqpa","bppyppppppppzzpppyyppppppb","advhvvvvdddddddddvvvdvddva",".bbbbbbbbbbbbbbbbggbbbbbbb",".bhhhhhhohohhoooohhhhhhhb.",".bhhuhhhhhhhhhohhhhhhhhha.",".bhuuuhhhhhhhhhohhhhwwwhb.",".ahhuhhhhhhhhhhhhhhhhhhhb.",".ahhhhhhhhhhhhhohhhhhhhhb.",".ahbohhhhhhhhhhhhhhhhhhhb.",".ahhhhhhhhhhhhhhhhhhhhhhb.",".ahhhhhhdhhhhhhhhhhhhhhhb.",".ahhhhhhhdhdohhhhhhhhhhdb.",".bvhohhhhhhdddpddohdhvhdb.","baobbbbbbbbbbbbgbbgbbbadbb","ahppddppppppppppppppddppob","bobohhhhhhhhhhhhhhhhhhbhhb","bgbbgbgggbbbbbbbbbbbggbbbb"]},"llave":{"p":["#231a16","#8f8878","#5f5a50","#b9b2a0","#3b2d25","#8a5a3c","#3f3a36","#5d4a38","#5d3a24","#7a4a2c"],"f":["...................aaaa.....",".................aabbcca....","................addbcea.....","...............abcfgha....a.","..............abccbca....aha","..............abcbba....aija","..............ahccbba..ahiha","..............ahbaabbaajiiha","..............ahabaabchiieea","..............aiaabaabceeea.","..............aiiaacahbeea..",".............ajiiieahgeha...","............ajeeiheieeaa....","...........ajaeefiaaaa......","..........ajeeiiea..........",".........ajeeahia...........","........ajeeihea............",".......aiaeeiea.............","......ajeeehea..............",".....ajeeeiea...............","....ajeeehia................","...ajeeihia.................","..ajaiihea..................",".ajaeiiia...................","aha.eiia....................","aiaeeia.....................","aihhia......................",".aaaa......................."]},"correa":{"p":["#231a16","#3f3a36","#3b2d25","#5d4a38","#5f5a50"],"f":["...............aaaaaa.......","............aaabbbbbbaa.....",".........aaacbbabaababbaa...","........abcabababaabacabca..","......aabababacaaaaaacaacca.",".....abababaaaa......aacaba.","....abaabaaa...........aabba","...ababaaa..............aaba","..abbaca.................aba","..abaaa..................ada",".abaaa...................ada",".abaa....................aba","abca....................acba","adaa...................aabba","acaa................aaabdca.","aba..............aaabbbbba..","aba.............adddbdbba...","aba............aedbbcbaa....","ada...........aebbbcaa......","aca..........aebbaaa........","acba........aecba...........",".abba.....aaebba............",".abddac.aaedbba.............","..abbbccddbdca..............","...abcdbbddaa...............","....aaaaaaa................."]}};
const LETRAS_OBJ = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function spriteObj(n) { const o = OBJ[n], [c, g] = lienzo(Math.max(...o.f.map(l => l.length)), o.f.length, 1);
  o.f.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== '.') R(g, o.p[LETRAS_OBJ.indexOf(ch)], x, y); })); return c; }
function sprite(n) { if (CACHE[n]) return CACHE[n]; if (OBJ[n]) return CACHE[n] = spriteObj(n); const s = SP[n], w = Math.max(...s.map(l => l.length)), h = s.length; const [c, g] = lienzo(w, h, 1);
  s.forEach((l, y) => [...l].forEach((ch, x) => { if (LET[ch]) R(g, LET[ch], x, y); })); return CACHE[n] = c; }
function sombra(n) { const k = 's' + n; if (CACHE[k]) return CACHE[k]; const s = sprite(n); const [c, g] = lienzo(s.width, s.height, 1); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, P.tinta, 0, 0, s.width, s.height); return CACHE[k] = c; }
/* silueta clara de 1 píxel alrededor de un dibujo, para que destaque sobre el fondo de la carta */
function halo(n, color = P.arena2) { const k = 'h' + n; if (CACHE[k]) return CACHE[k]; const s = sprite(n); const [c, g] = lienzo(s.width + 2, s.height + 2, 1);
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]]) g.drawImage(s, dx, dy);
  g.globalCompositeOperation = 'source-in'; R(g, color, 0, 0, c.width, c.height); return CACHE[k] = c; }
function dibuja(g, n, x, y, esc = 1) { const s = sprite(n); g.drawImage(s, 0, 0, s.width, s.height, x, y, s.width * esc, s.height * esc); }


/* Dibujos de la versión anterior, mientras se rehacen en la fase 3. Se pintan con la paleta nueva. */
const SP_VIEJO = {pawn:['....kkkk....','...kccCCk...','...kcccCk...','...kcccCk...','....kkkk....','...kccCCk...','..kccccCCk..','..kccccCCk..','..kkcccCkk..','...kcccCk...','...kcccCk...','..kccccCCk..','.kccccccCCk.','.kkkkkkkkkk.'],
zombie:['...kkkkk....','..kgggGGk...','..kgwgrGk...','..kggggGk...','..kgkkgGk...','...kggGk....','kkkkSSSkkkk.','kggkSSSkggk.','.kkkSrSSkk..','...kSSSSk...','...kbbbbk...','...kbkkbk...','..kkbkkbkk..','..kkk..kkk..'],
combustible:['...kkkkk....','..kk...kkkk.','..kkkkkkrrk.','.krrrrrrrkk.','.krwrrrwrrk.','.krrwrwrrrk.','.krrrwrrrrk.','.krrwrwrrrk.','.krwrrrwrrk.','.krrrrrrrrk.','.kkkkkkkkkk.'],
bateria:['..kk....kk..','.krrk..kssk.','kkkkkkkkkkkk','kSSSSSSSSSSk','kbbbbbbbbbbk','kbwbbbbbrbbk','kbbbbbbrrrbk','kbwbbbbbrbbk','kbbbbbbbbbbk','kkkkkkkkkkkk'],
llave:['..kkk..kkk..','.kssk..kssk.','.kssk..kSSk.','.ksskkkkSSk.','.kssssssSSk.','..kssssSSk..','...kssSkk...','....ksSk....','....ksSk....','....ksSk....','....ksSk....','....ksSk....','....kkkk....'],
correa:['..kkkkkkkk..','.kSSSSSSSSk.','kSSkkkkkkSSk','kSk.k..k.kSk','kSkk....kkSk','kSk......kSk','kSkk....kkSk','kSk.k..k.kSk','kSSkkkkkkSSk','.kSSSSSSSSk.','..kkkkkkkk..'],
pistola:['............','kkkkkkkkkkk.','kssssssssSk.','kSSSSSSSSSk.','kkkkkkknnnk.','....k.knnk..','....kkknnk..','......knnk..','.....knnk...','.....kkkk...'],
bate:['.........kkk','........knnk','.......knnnk','......knnnk.','.....knnnk..','....knnnk...','...knnnk....','..knnkk.....','.knnk.......','kwwk........','kwk.........','kk..........'],
medicinas:['............','...kkkkkk...','...k....k...','kkkkkkkkkkkk','kwwwwrrwwwwk','kwwwwrrwwwwk','kwwrrrrrrwwk','kwwrrrrrrwwk','kwwwwrrwwwwk','kwwwwrrwwwwk','kkkkkkkkkkkk'],
linterna:['............','......kkkkk.','kkkkkkkyyyk.','krrrrrkyywk.','krrrrrkyywk.','kkkkkkkyyyk.','......kkkkk.'],
cuchillo:['..........kk','.........kwk','........kwsk','.......kwsk.','......kwsk..','.....kwsk...','....kwsk....','.kkkwsk.....','..kkkk......','.knkkk......','knnk........','kkk.........'],
hacha:['.....kkkk...','....ksssskk.','...kssssrrk.','...kwsssrrrk','...kwwskkrrk','....kkknk.kk','......knk...','.....knk....','....knk.....','...knk......','..knk.......','..kk........'],
escopeta:['............','............','..........kk','kkkkkkkkkknk','kssssssssnnk','kkkkkkkknnnk','.knnnnkknnnk','.kkkkk..knnk','.........kkk'],
molotov:['.....yy.....','....yoy.....','....woo.....','....kwk.....','....kgk.....','....kgk.....','...kgggk....','..kgwggGk...','..kgwooGk...','..kgoooGk...','..kgoooGk...','..kkkkkkk...'],
adrenalina:['.........kk.','........kssk','.......kssk.','...kk.kwsk..','..krrkwrk...','...krrrrk...','....krrk....','...kkrrk....','..kwkkk.....','.kk.........','k...........'],
tablones:['kkkkkkkkkkkk','knnnnnnnnnnk','kokkkkkkkkok','kkkkkkkkkkkk','koooooooooyk','kkkkkkkkkkkk','knnnnnnnnnnk','kokkkkkkkkok','kkkkkkkkkkkk','koooooooooyk','kkkkkkkkkkkk'],
alambrada:['k..k..k..k..','.kk.kk.kk.kk','k..k..k..k..','nk.....kn...','nn..S..nn.S.','nnSS.SSnnS.S','nn..S..nn.S.','nnSS.SSnnS.S','nn..S..nn.S.','nn.....nn...','kk.....kk...'],
vendas:['............','..kkkkkkk...','.kwwwwwwwk..','kwwkkkwwwwk.','kwkwwwkwwwk.','kwkwkwkwwwk.','kwkwwwkwwwkk','kwwkkkwwwwwk','.kwwwwwwwwwk','..kkkkkkkkkk'],
mochila:['....kkkk....','...kk..kk...','..kkkkkkkk..','.kGGGGGGGGk.','.kGgggggGGk.','.kkkkkkkkkk.','kGkGGGGGGkGk','kGkGkkkkGkGk','kGkGkyykGkGk','kkkGkkkkGkkk','.kGGGGGGGGk.','.kkkkkkkkkk.'],
chaleco:['.kkk....kkk.','.kbbk..kbbk.','.kbbbkkbbbk.','.kbbbbbbbbk.','kkbkkkkkkbkk','kbbbbbbbbbbk','kbkkkbbkkkbk','kbkykbbkykbk','kbkkkbbkkkbk','kbbbbbbbbbbk','kkkkkkkkkkkk'],
plano:['............','kkkk...kkkk.','kwwwkkkwwwk.','kwgwkbbwrwk.','kwwwkbwwwwk.','kwwbbbkwwwk.','kbbbwwkggwk.','kbwwwwkggwk.','kwwwkkkwwwk.','kkkk...kkkk.'],
whisky:['....kkk.....','....knk.....','....kok.....','...kkokk....','..kooooyk...','..kwwwwwk...','..kwkkkwk...','..kwwwwwk...','..koooonk...','..koooonk...','..kkkkkkk...'],
diario:['.kkkkkkkkk..','.krrrrrrrkk.','.krryyyrrkwk','.krrrrrrrkwk','.krrkkrrrkwk','.krkrrkrrkwk','.krrkkrrrkwk','.krrrrrrrkwk','.krrrrrrrkwk','.kkkkkkkkkwk','..kwwwwwwwwk','..kkkkkkkkkk'],
trasto:['............','...k....k...','..k.k..k.k..','...k.kk.k...','....kSSk....','..kkkkkkkk..','.kssssssSSk.','.kskkssksSk.','.ksskssskSk.','..ksssssSk..','...kkkkkk...']};
const LET_VIEJO = { k: P.tinta, w: P.crema, r: P.rojo, y: P.amarillo, g: P.verde2, G: P.verde1, s: P.metal4, S: P.metal2, b: P.azul2, n: P.madera2, o: P.naranja };
for (const [k, v] of Object.entries(SP_VIEJO)) if (!SP[k]) SP[k] = v.map(f => [...f].map(c => ({ k: 'k', w: 'c', r: 'e', y: 'y', g: 'h', G: 'g', s: '4', S: '2', b: 'B', n: 'o', o: 'f' }[c] || '.')).join(''));
function fondo(g, x0, y0, w, h, rampa, sem) {
  const rnd = azar(sem); const [o, m, c] = rampa;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) R(g, y < h * .45 ? (tram(x, y) < (y / (h * .45)) * .9 ? m : c) : m, x0 + x, y0 + y);
  /* humo: bolas tramadas */
  for (let k = 0; k < 7; k++) { const cx = rnd() * w, cy = rnd() * h * .6, r = 6 + rnd() * 10;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1 && tram(x, y) < (1 - d) * .9) R(g, d < .45 && (x - cx) + (y - cy) < 0 ? c : o, x0 + x, y0 + y); } }
  /* ruinas: edificios rotos en silueta */
  let x = -2; const suelo = h - 6;
  while (x < w) { const bw = 6 + (rnd() * 9 | 0), bh = 10 + (rnd() * 22 | 0); for (let i = 0; i < bw && x + i < w; i++) { if (x + i < 0) continue; const top = suelo - bh + ((i * 7 + bw) % 5 === 0 ? 3 : 0) + (i > bw * .6 ? (rnd() * 5 | 0) : 0);
      for (let y = Math.max(0, top); y < h; y++) R(g, o, x0 + x + i, y0 + y);
      if (i % 3 === 1) for (let y = top + 3; y < suelo - 2; y += 4) if (rnd() < .5) R(g, m, x0 + x + i, y0 + y); }
    x += bw + (rnd() < .3 ? 2 : 0); }
  for (let i = 0; i < w; i++) R(g, P.tinta, x0 + i, y0 + h - 2, 1, 2);
}

function caraBits(sem, fijo = {}) {
  const rnd = azar(sem * 7919 + 3), pick = a => a[rnd() * a.length | 0];
  const N = 32, B = new Uint8Array(N * N); /* 0 papel, 1 tinta */
  const at = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const set = (x, y, v = 1) => { x = Math.round(x); y = Math.round(y); if (at(x, y)) B[y * N + x] = v; };
  const linea = (x0, y0, x1, y1, v = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) set(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, v); };
  const masc = f => { const m = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) m[y * N + x] = f(x, y) ? 1 : 0; return m; };
  const borde = m => masc((x, y) => m[y * N + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !at(x + a, y + b) || !m[(y + b) * N + x + a]));
  const pinta = (m, v = 1, f = () => true) => { for (let i = 0; i < N * N; i++) if (m[i] && f(i % N, i / N | 0)) B[i] = v; };
  const cx = 15.5, cy = 13 + rnd(), rx = 7.2 + rnd() * 1.4, ry = 9.3 + rnd() * 1.2, forma = pick([2, 2.4, 3.2]);
  const cara = masc((x, y) => Math.abs((x + .5 - cx) / rx) ** forma + Math.abs((y + .5 - cy) / ry) ** 2 < 1);
  const ancho = 10 + rnd() * 4, cuerpo = masc((x, y) => y >= 23 && Math.abs(x + .5 - 16) < 3 + ancho * Math.sqrt(Math.min(1, (y - 22) / 7)));
  const cuello = masc((x, y) => y >= cy + ry - 3 && y <= 25 && Math.abs(x + .5 - 16) < 2.6);
  let pelo = pick(['corto', 'corto', 'largo', 'mono', 'rizado', 'calvo', 'raya']), gorro = rnd() < .3 ? pick(['gorra', 'lana', 'capucha', 'sombrero']) : null;
  let barba = rnd() < .35 ? pick(['llena', 'sombra', 'bigote']) : null, gafas = rnd() < .14, ropa = pick(['cuello', 'chaqueta', 'capucha', 'bufanda', 'rayas']);
  ({ pelo = pelo, gorro = gorro, barba = barba, gafas = gafas, ropa = ropa } = fijo);
  /* capucha detrás de la cabeza */
  if (gorro === 'capucha') { const cap = masc((x, y) => ((x + .5 - cx) / (rx + 3)) ** 2 + ((y + .5 - cy + 1) / (ry + 3)) ** 2 < 1 && y < 27); pinta(cap); }
  /* pelo largo detrás */
  if (pelo === 'largo' && !gorro) pinta(masc((x, y) => ((x + .5 - cx) / (rx + 2)) ** 2 + ((y + .5 - cy + 1) / (ry + 1)) ** 2 < 1 || (Math.abs(x + .5 - cx) < rx + 2 && y > cy && y < 27 && Math.abs(x + .5 - cx) > rx - 3)));
  /* cuerpo */
  pinta(cuerpo, 0); pinta(borde(cuerpo));
  if (ropa === 'chaqueta') { linea(16, 26, 16, 31); linea(12, 25, 15, 30); linea(20, 25, 17, 30); }
  if (ropa === 'cuello') { linea(13, 25, 16, 28); linea(19, 25, 16, 28); }
  if (ropa === 'rayas') for (let y = 27; y < 32; y += 2) for (let x = 0; x < N; x++) if (cuerpo[y * N + x]) set(x, y);
  if (ropa === 'capucha') pinta(masc((x, y) => y >= 24 && y <= 26 && Math.abs(x + .5 - 16) < ancho - 1), 1, (x, y) => (x + y) % 2 === 0);
  /* cuello y cara */
  pinta(cuello, 0); pinta(borde(cuello)); pinta(cara, 0); pinta(borde(cara));
  if (ropa === 'bufanda') pinta(masc((x, y) => y >= cy + ry - 2 && y <= cy + ry + 2 && Math.abs(x + .5 - 16) < rx), 1, (x, y) => (x + (y >> 1)) % 2 === 0);
  /* orejas */
  if (gorro !== 'capucha') { const fy = Math.round(cy); let xl = 0, xr = N - 1; while (xl < N && !cara[fy * N + xl]) xl++; while (xr > 0 && !cara[fy * N + xr]) xr--; for (const [ex, s] of [[xl - 1, -1], [xr + 1, 1]]) { set(ex, fy - 2); set(ex + s, fy - 1); set(ex + s, fy); set(ex, fy + 1); } }
  /* pelo */
  const top = cy - ry;
  if (pelo === 'corto' || pelo === 'largo') pinta(masc((x, y) => cara[y * N + x] && y < top + 4 + (Math.abs(x + .5 - cx) > rx - 2 ? 3 : 0)));
  if (pelo === 'raya') { pinta(masc((x, y) => cara[y * N + x] && y < top + 4 + (x > cx ? 2 : 0))); linea(cx - 2, top + 1, cx - 4, top + 4, 0); }
  if (pelo === 'mono') { pinta(masc((x, y) => cara[y * N + x] && y < top + 4)); pinta(masc((x, y) => (x + .5 - cx) ** 2 + (y + .5 - (top - 1)) ** 2 < 7)); }
  if (pelo === 'rizado') pinta(masc((x, y) => ((x + .5 - cx) / (rx + 2)) ** 2 + ((y + .5 - top - 2) / 4.5) ** 2 < 1 && y < top + 5), 1, (x, y) => (x * 3 + y * 5) % 4 !== 0);
  if (pelo === 'calvo') { set(cx - 3, top + 2, 1); set(cx - 2, top + 2, 1); }
  /* gorros */
  if (gorro === 'gorra') { pinta(masc((x, y) => cara[y * N + x] && y < top + 4)); linea(cx - rx - 1, top + 4, cx + rx + 3, top + 4); linea(cx + rx - 1, top + 5, cx + rx + 3, top + 5); }
  if (gorro === 'casco') { pinta(masc((x, y) => ((x + .5 - cx) / (rx + 1.5)) ** 2 + ((y + .5 - top - 3) / 6) ** 2 < 1 && y < top + 4)); linea(cx - rx - 3, top + 4, cx + rx + 3, top + 4); linea(cx - .5, top - 2, cx - .5, top + 3, 0); }
  if (gorro === 'lana') pinta(masc((x, y) => ((x + .5 - cx) / (rx + 1)) ** 2 + ((y + .5 - top - 3) / 5) ** 2 < 1 && y < top + 5), 1, (x, y) => (x + y) % 2 === 0 || y === Math.round(top + 4));
  if (gorro === 'sombrero') { pinta(masc((x, y) => Math.abs(x + .5 - cx) < rx - 1 && y > top - 4 && y < top + 3)); linea(cx - rx - 4, top + 3, cx + rx + 4, top + 3); linea(cx - rx - 3, top + 4, cx + rx + 3, top + 4); linea(cx - rx + 1, top + 1, cx + rx - 2, top + 1, 0); }
  /* cara */
  const ey = Math.round(cy - .5), ojo = pick(['punto', 'linea', 'grande']), ceja = pick(['recta', 'enfado', 'alta', 'gruesa']);
  for (const s of [-1, 1]) { const ex = Math.round(cx + s * 3.5 - .5);
    if (ojo === 'punto') set(ex, ey); else if (ojo === 'linea') { set(ex, ey); set(ex + s, ey); } else { set(ex, ey); set(ex, ey + 1); }
    const by = ey - 2 - (ceja === 'alta' ? 1 : 0); if (ceja === 'enfado') { set(ex - s, by + 1); set(ex, by); set(ex + s, by - 0); } else { set(ex - 1, by); set(ex, by); set(ex + 1, by); if (ceja === 'gruesa') { set(ex - 1, by + 1); set(ex + 1, by + 1); } } }
  if (gafas) for (const s of [-1, 1]) { const ex = Math.round(cx + s * 3.5 - .5); for (let i = -2; i <= 2; i++) { set(ex + i, ey - 2); set(ex + i, ey + 2); } for (let j = -1; j <= 1; j++) { set(ex - 2, ey + j); set(ex + 2, ey + j); } }
  if (gafas) set(cx, ey - 1);
  const nariz = pick([1, 2, 3]); linea(cx - .5, ey + 1, cx - .5, ey + 2 + (nariz > 1)); if (nariz === 3) set(cx + .5, ey + 3);
  const my = Math.round(cy + ry * .55), boca = pick(['recta', 'triste', 'sonrisa', 'abierta']);
  if (barba === 'llena') { pinta(masc((x, y) => cara[y * N + x] && y > ey + 2 && (Math.abs(x + .5 - cx) > rx - 3 || y > my - 1))); pinta(masc((x, y) => Math.abs(x + .5 - cx) < 2.5 && y === my), 0); }
  if (barba === 'sombra') pinta(masc((x, y) => cara[y * N + x] && y > my - 1 && y < cy + ry - 1), 1, (x, y) => (x + y) % 2 === 0);
  if (barba === 'bigote') { linea(cx - 3, my - 1, cx + 2, my - 1); set(cx - 3, my); set(cx + 2, my); }
  if (barba !== 'llena') { const v = boca === 'triste' ? 1 : boca === 'sonrisa' ? -1 : 0; linea(cx - 2, my, cx + 1, my); if (v) { set(cx - 3, my + v); set(cx + 2, my + v); } if (boca === 'abierta') { set(cx - 1, my + 1); set(cx, my + 1); } }
  if (rnd() < .2) linea(cx + 2, ey + 1, cx + 4, ey + 4); /* cicatriz */
  return B;
}
/* foto -> 1 bit: bordes en tinta más un tramado suave de las sombras */
function fotoPixel(img) {
  const N = 32, s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = (img.height - s) * .3;
  const [t, tg] = lienzo(N, N, 1); tg.imageSmoothingEnabled = true; tg.drawImage(img, sx, sy, s, s, 0, 0, N, N);
  const d = tg.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); let mn = 1, mx = 0;
  for (let i = 0; i < N * N; i++) { L[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .55 + d[i * 4 + 2] * .15) / 255; mn = Math.min(mn, L[i]); mx = Math.max(mx, L[i]); }
  for (let i = 0; i < N * N; i++) L[i] = (L[i] - mn) / Math.max(.05, mx - mn);
  const B = new Uint8Array(N * N), l = (x, y) => L[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const gx = l(x + 1, y - 1) + 2 * l(x + 1, y) + l(x + 1, y + 1) - l(x - 1, y - 1) - 2 * l(x - 1, y) - l(x - 1, y + 1);
    const gy = l(x - 1, y + 1) + 2 * l(x, y + 1) + l(x + 1, y + 1) - l(x - 1, y - 1) - 2 * l(x, y - 1) - l(x + 1, y - 1);
    const v = L[y * N + x]; B[y * N + x] = Math.hypot(gx, gy) > 1.1 || v < .18 || (v < .42 && tram(x, y) < .5 - v) ? 1 : 0; }
  return B;
}

/* ---------- cartas (variante A) ---------- */
const CW = 80, CH = 112;
const esquinas = (g, w, h) => { for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) g.clearRect(x, y, 1, 1); };
const MEMO = {};
/* c = { id, n, t, v, x }; devuelve un lienzo de 80×112 */
function anverso(c) {
  const k = [c.id, c.n, c.t, c.v, c.x].join('|'); if (MEMO[k]) return MEMO[k];
  const [cv, g] = lienzo(CW, CH, 1); const T = TIPOS[c.t] || TIPOS.nada; const s = sprite(OBJ[c.id] || SP[c.id] ? c.id : 'trasto');
  R(g, P.crema, 0, 0, CW, CH); R(g, P.tinta, 1, 1, CW - 2, CH - 2); esquinas(g, CW, CH); R(g, P.tinta2, 3, 3, CW - 6, CH - 6);
  const xv = c.v != null ? 18 : 4;
  if (c.v != null) { R(g, P.tinta, 4, 4, 12, 12); R(g, T.r[1], 5, 5, 10, 10); texto(g, String(c.v), 10 - (medir(String(c.v)) >> 1), 7, P.crema); }
  let nombre = c.n.toUpperCase(); if (medir(nombre) > CW - xv - 10) nombre = nombre.split(' ')[0];
  R(g, P.tinta, xv, 4, CW - xv - 4, 12); texto(g, nombre, xv + 3, 7, P.crema);
  R(g, P.tinta, 4, 18, CW - 8, 48); fondo(g, 5, 19, CW - 10, 46, T.r, [...c.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0);
  const esc = OBJ[c.id] ? 1 : Math.max(1, Math.min(3, Math.floor(Math.min(64 / s.width, 40 / s.height))));
  const sx = Math.round(CW / 2 - s.width * esc / 2), sy = Math.round(42 - s.height * esc / 2);
  g.drawImage(sombra(OBJ[c.id] || SP[c.id] ? c.id : 'trasto'), 0, 0, s.width, s.height, sx + 2, sy + 2, s.width * esc, s.height * esc); if (OBJ[c.id]) g.drawImage(halo(c.id), sx - 1, sy - 1); g.drawImage(s, 0, 0, s.width, s.height, sx, sy, s.width * esc, s.height * esc);
  const tw = medir(T.n) + 6; R(g, P.tinta, 4, 67, tw + 2, 11); R(g, T.r[2], 5, 68, tw, 9); texto(g, T.n, 8, 69, P.tinta);
  R(g, P.tinta, 4, 80, CW - 8, CH - 84); partir(c.x, CW - 14).slice(0, 3).forEach((l, i) => texto(g, l, 7, 83 + i * 9, P.crema));
  return MEMO[k] = cv;
}
function reverso() {
  if (MEMO.reverso) return MEMO.reverso;
  const [cv, g] = lienzo(CW, CH, 1); const fon = P.tinta2, orn = P.crema, orn2 = P.marron;
  R(g, P.crema, 0, 0, CW, CH); R(g, P.tinta, 1, 1, CW - 2, CH - 2); esquinas(g, CW, CH); R(g, fon, 3, 3, CW - 6, CH - 6);
  for (let y = 3; y < CH - 3; y++) for (let x = 3; x < CW - 3; x++) { const mx = Math.min(x, CW - 1 - x), my = Math.min(y, CH - 1 - y);
    if ((mx + my) % 6 === 0 && (mx < 10 || my < 10)) R(g, orn2, x, y);
    if ((mx === 7 || my === 7) && mx >= 7 && my >= 7) R(g, orn, x, y);
    if ((mx === 9 || my === 9) && mx >= 9 && my >= 9 && (x + y) % 2) R(g, orn, x, y); }
  for (const [x, y] of [[7, 7], [CW - 8, 7], [7, CH - 8], [CW - 8, CH - 8]]) { R(g, orn, x - 2, y, 5, 1); R(g, orn, x, y - 2, 1, 5); R(g, fon, x, y); }
  const cx = CW / 2, cy = CH / 2;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const d = Math.abs(x + .5 - cx) / 30 + Math.abs(y + .5 - cy) / 40; if (d > .96 && d < 1.0) R(g, orn, x, y); else if (d < .96 && ((x + y) % 4 === 0) && d > .8) R(g, orn2, x, y); }
  const s = sprite('calavera'); g.drawImage(s, 0, 0, s.width, s.height, Math.round(cx - s.width), Math.round(cy - s.height), s.width * 2, s.height * 2);
  return MEMO.reverso = cv;
}
/* ---------- retratos de 1 bit ---------- */
const OFICIOS_CARA = [
  { gorro: 'gorra', barba: null, ropa: 'chaqueta', pelo: 'corto' },        /* policía */
  { gorro: 'casco', barba: 'bigote', ropa: 'cuello' },                       /* bombero */
  { gorro: null, pelo: 'largo', barba: null, gafas: false, ropa: 'bufanda' },/* prostituta */
  { gorro: null, pelo: 'raya', gafas: true, barba: 'sombra', ropa: 'chaqueta' }, /* profesor */
  { gorro: 'lana', barba: null, gafas: false, ropa: 'rayas' },               /* mecánica */
  { gorro: null, pelo: 'mono', barba: null, gafas: false, ropa: 'cuello' },  /* médica */
];
function retrato(of, bits) {
  const k = 'r' + of + (bits ? Math.random() : ''); if (!bits && MEMO[k]) return MEMO[k];
  const B = bits || caraBits([11, 23, 37, 41, 53, 67][of] || of + 3, OFICIOS_CARA[of] || {});
  const [cv, g] = lienzo(32, 32, 1); for (let i = 0; i < 1024; i++) R(g, B[i] ? P.tinta : P.crema, i % 32, i / 32 | 0);
  return bits ? cv : MEMO[k] = cv;
}
/* ---------- línea de tiempo de las noches ---------- */
function noches(noche, horda, base, max, total = 10) {
  const W = 236, H = 52; const [cv, g] = lienzo(W, H, 1); R(g, P.tinta2, 0, 0, W, H);
  const n = Math.max(total, noche + 2), paso = Math.floor((W - 20) / (n - 1)), x0 = 10, ly = 24;
  for (let x = x0; x <= x0 + paso * (n - 1); x++) { const hecho = x <= x0 + paso * (noche - 1); if (hecho || x % 3 !== 0) R(g, hecho ? P.crema : P.metal3, x, ly); }
  for (let k = 1; k <= n; k++) { const x = x0 + paso * (k - 1), hoy = k === noche;
    R(g, k <= noche ? P.crema : P.metal3, x - 1, ly - 2, 3, 5); if (k < noche) R(g, P.rojo, x, ly - 1, 1, 3);
    const t = String(k); texto(g, t, x - (medir(t) >> 1), ly + 5, hoy ? P.amarillo : P.metal3); }
  const zx = x0 + paso * (Math.max(1, noche) - 1); dibuja(g, 'zombi', zx - 7, ly - 21, 2);
  const lab = 'HORDA ' + horda, lw = medir(lab) + 6, lx = Math.max(1, Math.min(W - lw - 2, zx - (lw >> 1)));
  R(g, P.tinta, lx - 1, 0, lw + 2, 11); R(g, P.rojo, lx, 1, lw, 9); texto(g, lab, lx + 3, 2, P.crema);
  const vy = 41; dibuja(g, 'refugio', 2, vy - 2); texto(g, 'REFUGIO', 14, vy, P.crema);
  const bw = Math.floor((W - 58 - 34) / max), col = base <= 3 ? P.rojo : base <= 6 ? P.amarillo : P.verde2;
  for (let i = 0; i < max; i++) { const x = 56 + i * bw; R(g, P.tinta, x, vy - 1, bw - 1, 9); R(g, i < base ? col : P.tinta2, x + 1, vy, bw - 3, 7); }
  texto(g, base + '/' + max, 56 + max * bw + 3, vy, P.crema);
  return cv;
}

/* ---------- iconos pequeños de la mesa ---------- */
const MINI = {
  peligro: ['.kkkkk.', 'kcccccK', 'kckckcK', 'kcccccK', '.kckcK.', '..kkk..'],
  carta: ['kkkkk', 'kcccK', 'kckcK', 'kcccK', 'kckcK', 'kcccK', 'kKKKK'],
  ojo: ['..kkk..', '.kcccK.', 'kcckccK', '.kcccK.', '..kkk..'],
  diana: ['.kkkkk.', 'keeeeeK', 'kecccek', 'keckcek', 'kecccek', 'keeeeeK', '.kkkkk.'],
  plaza: ['kkkkk.', 'kyyyk.', 'kyyyk.', 'kyyykk', 'kyyyyk', 'kkkkkk'],
  fuera: ['..kk..', '.kcck.', '..kk..', '.kcck.', 'k.kk.k', '.k..k.', 'k....k'],
};
for (const k in MINI) SP['m_' + k] = MINI[k];
/* la furgoneta del juego: generada con PixelLab (arte-pixellab/furgo/furgoneta.png) */
/* versión pequeña para la cabecera y piezas en 16 px (PixelLab, arte-pixellab/eleccion-cabecera.json) */
const furgoMini = 'data:image/png;base64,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';
const PIEZA16 = {"combustible": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAsAAAAOCAYAAAD5YeaVAAABo0lEQVR42l2S3WoTQRTHf7M7sx+zxcYk0EK0ClYRitBaJF7qjSB9AK98CJ/HJ+kLSFHsVajQ+EGK8aKYhKRmsjuzu+PFlhR6Ls/5f/HniEwn3J7DrY4H8CpBuByvEk5/j4W8DXx+r+f32hv8nU8Bi/QSHQru9Lpevj3Y9Yko+TG+RJHyOBQMZ1M+ngzQNueov88rHTLMPeLZowc+riwf+tsAfBrO1y4rH9KuKwCO/1UErVDyfifl+MsfzgczukXNxAsA3j2JALi/2ZAD4XLOJzXzWrKUAXUSkkaCbCNlMC35ZiyFU7RCiTS+RtuK/UxxZh3GeAAuyTkNBG+6GVe2ZGUNUosAAGMrbCo5uKvWmU8mK0aLAm0rglg1ytAQIleSL5u8wjgIQNtqTZYAXiuysoa6YmTdzaUGHYUYWxF71UgK41jKAFN6Xm+1eaojXrT0Op7XCuHya3/g86LgqNfh5+yKaV4xWhS87KSc4VmVNV4lN+C+DPg1niKMo3u9e9jZZFs2v1MIh8h0wuHujs+LnNg3TcTCIiJNXpTEwmLjlK/fL8R/oxKzzN59b0sAAAAASUVORK5CYII=", "bateria": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAALCAYAAABPhbxiAAABVklEQVR42oWSv0rDYBTFf/mS9EvbmOIfhFYpCFZErB11cPQB1M3NQaEI4mvokzj5AkIXLQ5uiogIIurQurS00iRfTBOH0n9Q8MCZ7j33cA5XS6csAM6PyzHAZbWC46SJlEJISaQULTfB0+uDxggEwM5yNt74bnJzfYXyFSlLIqQEwM44uD91FguncX7lItaTazGAVj47ib/u7vGikIRjDS7OZhwAOq0GQZDANUw8fR7VarBZzGFsFUs8Vm9RvkLSHQiDtg+ATxdQPXdRxxawniuipVMWq0v5eEZotAIPAEsOnTvDW0hLonzFy/unJgD00GfbSlJIJDHszGgHpPUep+ay2AslwqiX3egvVJQLGhi/ikmImjX8Zo2MOdKqF441TWhK/oMYzdJn39UwUxOzAmhH+7vx88cbAEkRYNrTEx3a7c7gMfYODjG8yB2IACI1OaOFPjb7A6wqfwd/YXp9AAAAAElFTkSuQmCC", "llave": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAAOCAYAAAAfSC3RAAABfUlEQVR42o3RzU4aYRTG8f8LYpGZMI1hoChNVGwrLtpEiRtr/CCksVUjiy70Srqot+Gy695Fk4YFaSdYQMloiJIZUQG1YJsiir7umliVcva/85wPoXjcdFLvEu9lOvmFw+qxAHD8DwwFA3L902e5b/4gl0+zu52TQd0nRbvEoO6TS/EYqY00zfMmyW9JpseiNFqifeLYxDib+SyjkTCJxbeEByM8i4zQaF3R1Q7WShaH5VN+N1sMhAaYffmcaqVKT5fzYaipihx5FUUt7vC010+tXMKunPDn7Be7lZ/i3h01VZHxWIzykcVo+AWFosVBwcTxyMWWXREAd6Cn2ylXVlYxMwZ93l6M/Hf2ji/Ev81vjRrQVLmwnMDMGOgeN6mMgV2/i279UVMVGX8zz5bxleEnOql0DrveFA/dQCgeNwFNldHXk9RKFo+dLrKF7bYIwBHUfXJqZo5idgOvuOwIATiuL8758HENv1fBtK2O0N9RQ/1+qXa7MfesjhDADY0QkvAuNOzsAAAAAElFTkSuQmCC", "correa": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAA4AAAANCAYAAACZ3F9/AAABXElEQVR42nWSYVPaUBBFz0sICUnaaAzGIFRA//+/cZhhptqK7fQBExMUmpCm2w8o4DTut52ds/fu3FWe6/BRxYEvx73vt/j6I1MARhMwCGyJA19G/TMc06LfDQGQvzaDwBYAdawYuqZYVgfHtDiJI9KfD/vZlt2C+UJjmC6tYxXDdBkllzykC2bf70g3tTr4KAHkZjRmMp3uwDjw5fzVzuTxGzp/UU0nDHt9JtMpltVBjZNILnoJmV5S1NWH0EnbFrtjEX12Wa42O8XnbIVhrNHpthFy26Zcf4kBSLNf6HyrWkUtsFmj82bowmnJ8PqSqhSy3yvul9tDHKdhyDiJpSnHq9ENVSnMF3qf4R58SlNOPfs/aNjr86faMF9oZnn5zpHyXIekG0m7rgF4LlYMrsZkekkUfmqE3j1A4HuSdM/wzMOwKAtuZ/PG2/cPkL+slWMqeXrt21SNSm/1DyYqkGefjpP3AAAAAElFTkSuQmCC"};
/* el refugio: icono del mapa y la casa por dentro (PixelLab) */
const refugioIcono = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB0AAAAeCAYAAADQBxWhAAADzklEQVR42q2XwWsbRxSHv10S6MWSiIqzmDhZlGBCWjvCx8UIQX0LpIUEapqeTEnUxvhQcP6I9CaUsO5BJ9s00B5yTgKLCfIhYIRNhBHporqGKsFKZLu3Gm0P0oxnZ1ey03pPmtnRfPN+7/fe7hqXR4Y5pStQfhuDFp45LZhjJ+REpbEfDAKb/xMWOHYCK51k8uZteaN3gOA0oQEQ3MuP8XW2m5rMUECpWD4x2PwvkTl2gkWvTiqVCkFKxTI3rg8fCzY/FqZuuOjVQ9FZ6SR/Xcoxmvpk4IbmcTArnQzB1MtKJ0NjIbOugB5tP2hwwbZjb/gHRgSizjl2gqebbxm3rb5gs190O40GTjZDs7UXiUaHZIaCyJpFr94XbMbZv9naw8lm1Lo7NvHiIOqBFr16aI0AmyIyK52k0tiXwMlcnm8LBebmZ2NlVcdirtLYl/eED1SjyXZ1eWRYaiNgAP9svARgs33YjbbqY6WTUkr/wIjIKlTRupMc9xQzjF7vDURE66seo/zNzcJX8o+rv3icnZiiVCyHNowDq3NCDc0XR1CRQxHp+qoHwP3CNABrtUNKxTJ6n+0HVmEXbBvbHuGlVwEwZMO/X5gObfzYfUiSNzxyn8vDzM3PyhKJk1ZcKuxiyqRS9bHtkehTRkgocvtD4YGEAyy5LoAEZ4YS0kC6y51shu12h51Gg52YJiKhuZm8jIr2riwZAVdz3scgocgAVham+bH8imZrjyuaewGCZfcuAHcKP8fVFpXGPvfyY+Rm8pF14oAC9qI0xrn0Od633vPFXB0nm8FMWTKnEjqVd3iz+ZrMaJpK1WdlYZrSM19uJKIVpSTdrABXFrqme/psgyfVd6HDT+WdqJG+n/mctYmr0kjf/NSVetm9i/G7L8ci0rVat3632x0ODz4AcP7SNm//uMiT6jsZXafdDB08lNNH7nMqVb8rZ+pTuUCXW3UzwOHBB27fuUWpWO5KaTe70bd36bR3Y1topDmISFVjqPkSpSTKK65Xo8FE6nqlJHMqnwCiJJxsJiSLlU7y5fh52RYnc/mjZqEZSc9lp90MGemM/tpYKpYD3ZViw7MTt5jsjYWhAPw/W5FHoID1QIAvAgriXkGNHiTQwbr8egcSKQKobmyFUlKrbcmDDnrvDcEFUJTN9ZnvAKjVtuT8r8u/cWX8s9Amj92HLLkuZsoiOzEFXh3jI97wg371ur7qxeZTlRqINIdjgWob1AFz87Ncu3aVJdelUvUjMh/ltaveSaCBMIVqKpFvM2WFFguA5mgjrk5P+mGkfyD1uzfwY+pfaI4TNMq2mJgAAAAASUVORK5CYII=';
const refugioFondo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQYAAADaCAYAAABEvuzcAABo+ElEQVR42u29f3Bc5Xk2fHmzDim15TWrguJKYrMoGle2VMUJTdDrGAXTTBMytichhUBT+JwGO9T1MPkBJG4633RiCoR2GMdxZNN64A12TGtnjAfSvKlNFqNvgdfFbCRZr0YRm0XS6yyOFq8kxknwsv7+OHs/e597n+f8WK1kG59nhsHaPXv27DnPcz3Xfd2/5l2z5EoE45Id50r/nxfcimDwEQ5uwSUNCKa/OVicC4AjAIZgXFqA4PXYgFlcYiMU3IJLBhBqsfOf8wkuwQgYQzAuUpPB75gXMIiAMQTj4mYIsw02AXsIGEMwLkKG4Hs0RBcBALK5yWq+M2AQAWMIxrtQQ7ABBIGETxMjYBEBMATjAgOEmi9KHwBxbo5MmWAEwBCMuQSEhugiZHOTWjOiCgYRAEQADMF4tzAEGgFAXNojEB8vHkCYdTs+vHAxIMCAwIHAILxwsfW3eL+K3xGMgDEEY4YMAbPNEGg0xmKuDKIwfTpgEAEwBOMCMBk86QNzMcYzmcDECIAhGBc6Q9DFHXhdoDMBE2IQZFoEABEAQzAuIIbANYAqgpNqxiACgAiAIRgXgIaQ1YiE1QDCTE0Q0iScAMKkWwQAEQBDMGbIEGZj1IJZkBBJAKPTIArTpwMGEQBDMGaDIcwWC3ACh8ZYDF2dcfV/p+NMDCYwMQJgCMYFzhBmMkbzRazs7qp4Pbxwsc19GWgQATAE4wJhCNWyBd2xcpGP5otojljTpJjPas8Tb4q6flcNASJI1gqAIWAI53M0R0IKFGKxJUiP5bQmxWi+6BmUahAHESRrBcAQMITzPkEiDYothBcuxmi+6Kg3+NE2gkCpABgChlAl7Z+riMbGWKzCjCBQoBGLLam4rvFMZkZmjw4gwgsXozEWCwAiAIZLkyHIBCX+bx6s5HUXnQmIECiEFy5W5ynms0pXCEUa1L9H80WbVkDmRrXgwAGCxEzuBg00iAAYLkmGoFv8fBelReO2SGoZl6BjDqFIg4011LW21vSmruzuCjSIABguHYbgFKrcGIupyEB6XxcpSLuq6f2ZDukt8DLq3n57Rt+p82as7O7Cyu6uIA4iAIZ3L0PQ7eQ0qTkg6BaofI/O4bSAZ2JKjGcy6twSwLhJIbUGMi1010CLvFr2oGMQ4YWLAw0iAIaLW0MwgYQTIJjovAlI5myiMO+EJzbR2opM5qTv7+nsWOrIIOQ9ChhEAAwXrYbgd3GbWMNsDbpupwhGAgXpqZCgl81NYvnqOJqbCkaPxabN62fEIHTnDQAiAIaLQkPgk1QCAqnuciHKY2ZislTzOaLpJlDgozkScr3G5avjalH7vW7JHDhAdHXGAw0iAIYLmyFw96KsiUCAoAMBp1ENKMyVKcH/NoHIwJG0+ndvImkDvWrYghxTUQt0ujrjFaHWgQYRAMN51xBo16Idj/4tGYJcQHwSSwbB4wl0TMLpNa+U3A8YSG3Bi8bQ1RnH6FhYAeZI/wntcVy09DMi7zQg8k4DRvNFda+lSBloEAEwXBAaAgGC6RiduOiXSdRiVCMImpiDLhJSjvrOKOJNUYxnMsZQatNnTeYEvR65ppzL0dVZZhCBBhEAwwWrIbiZCSYb2cnOnwlw0eIpTJ+uim0Qe+CMwcQEFCMYC2N0LIypqOWlSI/lHAHTKyBw5iCDrnRxEPw7AoAIgKHmGoIECZ2XwW1h04TlKrsEDv5fLXMlRvNFZHOTChy8ipUcEDhjcPqdf/0XKwEAzU0F9f/6zqjxnvCR6htyBQn5XijSYDNNpBeDXyuFfVcJEJfECF8CgFD1g9XlMujiEArTpytMBbloCADIxidRjiYqfYazjfDCxRjPZFRzF3lOsq1rwSachslN6WYGWZGR/vcer2Aghwy8ovvdm0iq+ySfXZUFdN/1jXPC73JAmOcHDHjYsS5vwUTBTeKiEyCQOr99226b5sBBwu+gfAo5eMFWPwAhhUa3OAY3s6K5qYDEiQS6l3Vrj+lNJB0XvgkoOMNwA0Z6HvI++ACIc5cCQITfpYBQlYZgYgxuDEE33ADBCVx0565Wd+DXMxusQYJSNbEU5NLN5iaxfdtux/vkhTm4AQaxiBkCxLuaQYTfZYBQNUOQrzmZDNzN6NVk2LR5PVJ9Q0j1DaGYz2LFqm47ABlCpWcDFLK5SXjd90lf0IFCvCmqZVg0miMhTAHIv1ZE8zWW1mBiC/GmqGJLEiD8sgjTPeSmD2dsHJzo2EZ2LR7HvHcTQITeBYBQtZdBMgNTHIJcoLpYAxK5SPTqTSTRm0hi0+b1ChQ6O5aiN5FEMpVGW9tSbN+2G42xmJqkBCo6270at6YEA1LpG2Mxz2DjFLfgFodA4Be5JuQKXFRbMt4Utd377dt2q8VbLXsgkJIj1Tekno8MlKoiDmJOGg8HjGEONQRaOF7ceJIleDUZCChGMsMAgJZYq/Lr799zwJWGmxayHwFytnMvdNdP2oKJLdACHM9kMA6oe0LXOhMTw6v+QOfdvm23TaSUzXsvJQ0ifJECQtUMwSQqusUeyGhFLyYDf50DAtgCSI/lyotek1pdy8VsUuZnczQ3FTA6FrY8FMvcj0+m0rZrDC9crMweJ4AwgQCxNNMgJifnRw0A4qLWIMIXGSD4Yggm21eKim403S9D4BORAIFAoTEWw02x9+LZzNtVex/8CnszqctIGoNOZ1i35gZs37YbzZEQ0tP2z0hwiLyzxDeI0fOhgi7KfRtdpAWIarQI+owOVPi9I4BQma/vcg0ifJEAgi+GoAMBpwpIXhanF4Yg2QEfLbFWPHHPGiRTQ+jPF9QEL0yfxs23fw779xyoWBC1ENxqARIy4tGP1tC9rBuJEwnk35MF4G3hytiD5hK7ao6E0NwZt0VQejUxvACEZBbNkRDWSZFSo0H4NDEuCoAIX+CAMGMvg18NwSsg0N9ugHDnnXeiN5HEE/eswc7EgKLLDdFFaifcvm23av4606rLbqzBzz3gCVTVxi+k+obQ3dHt2db3al50NUWRHsup510NQHhlGKm+Iazs7kIxn1XX8m6PgwhfoIDgW0MwuR2rtandGILUD6ZzI1qWAAB7eu7C93sOK02B6wucps4EFGZj+AUE3XOgxee2CL0sLB6cNIrFiDdZCVo6gKDnVgtXJ53j+NEsVnZ3IZM5WQG0VTCIC1qDCF9ggOCbIch/O8UhzBQQJENIvnwEfxD+PaZzI1gYbakAhZ/vuh+jg4M41HMQo/nLUZg+rVgCgQLZzV5EUC9m01z1oXAy2/hInEgok6JCmIyEMIrFSnT1Ihiq4KTcJBCLKRenBAj6vBMwSOGRnofpGZD7Nf+eLCLXxJF/raiNpKwyDuKCAojwBQIIVTEEme04mwwh1TekdgoyGQgQOFvgLGHf3h+jP19Aeuz3AH5vA4XwwsW4KfZe7EwMI/nyEXR9dHVFaLSTIDcbIqVfbcELY8i/VqyIY6BdnWh5tUO6OAkg+LndYiB0YMWFVLdjI6UqVVScpgYM4oLQIMLnGRCq0hB0N3k2NATaTUwaArEE+n9LrBUbulux6tZum+nAy6TT36P5InYmhrGyuwt79+xB8uUj+MtbvlT19euGLubC6R45hU1XqzNQ9CPlSGzfthsbulvxbOZtdY3ymfpdzFyDaI6EbG303MBHsgZdarhJUJ0qPda6HCq+72LXIMLnCRB8MwQJDnOhIdAE1YmKOj3h57vux4GBU46gQP0fiXk8+i8PAgDuve/b+Pen/s0VHJwWt1v3ar/3ibMFN1DgJlGlgGlnHf35AmKxJRjpP2EzA6qwzW2/mxgE/51dnXFHcJCmBL8WL+AAYLYA4ryaGOE5BoSqNYTZZggcEPjrr77yE/x6JIEFixsrdAQyJz704U/jiXvWMNMhpyYZYLnzSF+gCUNgQztWZ8dSBQ6f/fRntabEXAQmhRdW2vw6sNABhc6UKOazgKYMQ28iqZR+fq+qBYmbb/+cAnJpYngFBXpWXkf3Mru3JR/N2p5VcyRkYzM8e/ZCB4jwHAPCrGQ71kJUpInCk2q4mUAgwF8jUNi0eT2SqV4FCuGFi1VsPk3ylvZltpBoAPjZTw9WTNR77/s2fvyTHxvBwcmMcBIfawkqfkyKFausnbWObcLtkTDQGVcVoGRHKjK1GjTPXidKmu7TTDUMvyPyToMSJ5sjIUxFKxlEYykJj5hclS7qWQeI8KUKCLwoqi4Wobv7kzYwkLoCiYxW0FIZFHSmA32vNEk6P/Rh7N13EAcPPYfmSEgtOAKHajQHEwtwi7L0Mjmr1RmkR2JnYhhdnXHEm6IIRRoUQHBAbY6EgEiZcelAwsvgKdazOWRINplQU1ELMFZ2N6h5QPOcsweTKeYiUl40jGFW6iHQjaslQzDpCI/+y4P40h03G8976o0xdH10NZ64Z01pkg84iozSdCBNgU+or9y6XP39g30Dijn86F+/hS/8zQO1MxEugCHTnbs6UXHfJIvgIJEey1XQ8PMZ/6HL0Yi801B6vWRKRey/X0ZRkhbkEyDOzSZYhGsMCDXREJxy/GthMvDX+YK956v3G8+7MNqCllgrGqKLsKfnLhzdl0B/vlABCnxiJ1NpvHB4FwDg5Z8+AgC4rq18y5eErgAAnCy+CQB4cbBQsrktzeGb33ncVXPw4iuXgqWJPTjdbx1bOHjoOa3IqRu6mIHGWMxG94lFyPtIKdk6s4NAz68nY+5Awzz3TdGoTs+VnhGvnzmRUvEbNTMxwjUGhJowBG57mZR2vwVSaPjxNEhQeOKeNThWrFegQEIVn8w0kQkURkf+W51nEi0YHCxfy7WhQbF4JrSaw3/+7Ef41Ce/oF3MbqAgdYdqA6iqDYl2EvqkYClBgjMGHZPg990k5rllVzqNZCptK6hTDXtwWwfZ3KQ2UUtmlcrnnT1itQIcOJKuaHTE1ua8uQaGWQME0/uNYlHwMuxOGoIf1yPpCb8tXGZ7vSXWij09d6EwlMXxowlb1CIXGbnp8PNd9ytQeHGwUDrTEK4NTThOrONHsxWv/d3XvuNJc9DdX26GXWgdrngwkZzYdB958JLJ1ODv8ehRnqat8zboWIwyu1iIdUN0EW6+/XOzdh/k3G0UKf4NKLuDl6+OYyKVQ31nFBOpnGoDOJHK4Uz0KjRYv/vcTEXK8AxAAbMFCMQW+P/lg/OqITglOHkZH/rwp/HzXfdjy45/VxOMXGpyJ6PJvLK7C9/ee1SdgzSEFwcLOFasR1vbUvzhUK9n2u1Vc/ASEu1W2p4D8ExZwkx0CF105IbuVrRHrgIAPN3/RgUwKLCIlL0aNFf86hDcW0AA0xiLYd2aG2asQZhGhQeDJY3R3wQK0pyw/l3AwPCkAg/BHnwBRNgnGMzzoyNUAwi0sznZxFRCzaQhuGU86kZb21L1/9Srr6hJsaG7VYEC1xLIZCBlOZlKq2se6T+BlvZlamK8OFhAW9tSXNc2ghcHCxgcHMK1hmpnK1Z1qxBsuZu5aQ6mIWtVehEFL8SxMzFsA4kTqEcxn7UFJNHz4YJlQRTnoWrUbglWsorUeCaD7dt216T/plNOhjSPZbtDytHg7IFGXWsrJlJvoL4zivpSAAnrJerZvAj7AIVZYwheRTOdeCgfUjUawsoPX1txnRR8oxMYdaYDBbQAQChWLlV0ts9iBoOa7z1WrMe1oQkcK9bbBL11a26oAAfaefzEOZgmIE24rs64sqHf//pRjE6GsKG7FfM7VmL7tt0qCOlCGuR+tEDCCinnYUxupoabGSGDkugeNjKWWosaEE45GTJa01TynhZ89sgk6lpbMTU8jLrWVpsoSTU0Sa9jZsa8ufBK1BQQuH9XNmKhxVANIFBsgjznj/7pK9a543F8/Ma7VCNWKSqaQMEpwo52tRWMmQwODuGx1ASK+QGkIg3o7KhXhVriTVE1ab2Ag9/diWsymcxJdV2jk2UK8/7Xj2LrWiteY8vTlXEfF9LgwuLK7i6sjYRxAvW29nk6T4YfUZCebzNLl/dbh9IERFLg7U0kjfOJe+t0JQqBUuev0u/N5iZxJnoVpkprws86dAOGmsUheL0wYgncXtZVZfYCCBSZSOf55623qPdeHCwoIXDf3h8rqkrH8iw9/qBo1yHTgVcfJoGrGfaw4VCkQWVnkouvMH0ava8cQ0usFb2JJF44vAtPHXoJ27ftxsruBiM40Lj3vm/jH7Zuwd0b7/WkJ9C937R5Pc729WJ+iUofP5oAUIpGZCDRvKioKLt1by5cgKAdsTeRRC+Ars4C1raXtQgKSa9mo8vmJrVCKK/9KUvdz6QojYk1yGuS625qeNggTBaAprg0KUwygSsw1NRkkMVOvdh1fuyxkcwwTr0xZlPt6XhyMQLA0X0J9X5/voDjpcUsbTla7CZQ4HkaXO2mFmnLMFH6jqzt4cqCLnfeeSc2bV6P69rCNrem3GVM4PBkT49K2XazUwkQ3v/6UWAR8GwJEMiUIMBat+YGZf4AUAAhGYSfKFS5s9Yq7Zo/aylYJoXiDyxxbcIrnydnV1T2n5uNo/liVc1y3NbUaN5KVXcLl9ZttGeiVwEo9wklMFi+Oi4reZ1jsRLzvDIGR4GxViaDm65AgGACBXoQf73uL9SkJru+edEfYXQypGos8ofOz0eLnL6HJ/FISidDs2WvRKK1vew+cSZz6o0x7N2zX+utMHkmJDhw0AhFGvD1DV/Gq6/8BB/68Ke193LT5vUWGJQAgcZNV1vgRwBB944YBE0NAgYaW9e24NdXr/IsUloMqKsCIAh8SFCcydxx0lromXR1xl0TxNxsf25ijHOAgHsla6+VpFralyGTOWnlllwTwnim8rc2ONyvqeFhDAxbImRzU0G5M+W8V/fNHhilQCKsAYB5JnCoFhCqqYYswUGGikp1+GxfL5vUQH8eSI/9Rl0fj0/n+gDpGCbTgYakk8lUugLN3QTPe+/7NgDgn/7+ThTSaRwYOFUBBiZw4IAgY/L/7mvf0TKHDd2tOH40gRWrui1w0AwJEMQg6F7O76j87P49B1zTmU06gB18yqYK9zzU0jMid3t6zbRQnbIrSYSkOW3L4oyUvVWySEw1DIJSuSmIybCgKwYBwsARCyA4MHBPhZtpEfaiL8yEIVRTrkx6Izgo0E0+fjRRnmB5i7qP4oqK7+JVfeQi52BhAgVeLown5PjxelB+xG23rgMAPHXoJaNIJReRjjHoxtc3fBkvHN6Fz9/yDXW98ztWYgVbiAQCJoB49vWiOlYCRHskrEre8/vpJWydok/lbxvNFzGaf1s9s3hTFF2dcZvewV2UOpDxY7PzZ+lHY9BtcFSQNplKV2waXZ1xm4nqFyBisSXIvHZSVb7SgYMcy1fHMToWVoyBnsvoWFiJknW5sjnMXZxexMd5XsyGWpgMugfnlgvf1Rm3Jmp+AqO4gtEjuuzTjio0nxhSZORFWiWAjGSG0RJrxeOPP+7rN333zs/gBOrR2bFUxUn8Yt+/qkVriYArXc+jMyt0ivY3v/M4/uOp7+LjN95l8zAoVvB60REg+HHENFas6sb+PQeQHivdq0jU97Ml/YLbuDYQjtjdiemxMqhLRqEDi7kafIPi81WyEtlNSwKEV3DoG5so7f7+tRia58s7oxg4ksYoLCaRTVnsOf9asXqvhKnH42wNnqNuWthl/Drt6orSRSVSiLDc+UysgpiBV4bws58eRHtLBPd9/UH81caN+FMAg4NDNkAg00eCA6fYTuDgNL7wNw8os+JsX69eV/AAEKOTIZsL1UtVI5MGtG7NDdi/54DNnFzZ3WVzCeueQXosZwMJaX5QvAX3DMyFB0QGtOnMTppn1AvDSWzlAXE2FnB5AckjaRt7MZnlA0fSthgG3euUV+Ep/sUP+szmGM0XjVWZuA/eKWbANHml6cCj4qRtSUqtX7ccFV2xkqSWYsWqbvzhUC/uePSQ1pY+gXp0sv9zumla/F7AIRZbgq9v+DKSLx/BE/d9xeZ69AoQ3+v9jZo8fmMAdGYEhRNztgCkbbuw7rnqgMJ6Vta1NecTyvQgcJ1tgCBxkmdHSl1MsYRSJWv6nKkOpQ4UOEvmxxPYjBuER+01M9ZBYe+u3de8goJb09WZojBFZvmpaehlF+P1IXnSEz+H9Pe/+spP8Hdf+46nCsm/HkmgfySPwcEhrR1djgMYxobuVqXGd5YmMjW75YKY0+JP9Q3htlvXYe++g8ZrCkUa0PXR1Xjh8C48+Z1HHHUFAgjSEGzm1fTMny39jqn3vlcxBa4V2MHCOVhMAgXFJ6THgLUlX1ClmJl03K2rGbQOdAIsz5/hmlSzS5k5p2cJpD2tPS9FabxWjHKMY6BF5SWueyagwCm+Tm3lr+vAQHosSBPgYELiE2cKvAwbPeAdPQ+Lh6If07kRvHhsAP+4Zattsuzpucvmfty/54AS1XYmhpWrjrL2TCzBCRz27jvoCg4kcv7V338dT37nkQrWIAHie71vOGozfpkDaSo0Ls+9gSkPk1QuNB1Q2MKeS8+TV52ma22PhG1mx/49B7QLjLMML4vG5JEpTJ9GerrSa9AQXeQJ+PSg4N1zYrUB9L4R+wEGT+7JmYg2XrwQUgF2PWdusqJ5LLcHyUY2lV1LptLYtHk9vnTHzfi3J/bjumuXezIZDh56ToVTf+KuB/HEPWtKqdkDqrhIeOFiW8cpGanZEmtVAKDLqnQCBy+aw1OHXsKtt30WyWf3uz6jWoFC2aSymEFXrA7AOWRzzmyRANaUXemUgq2YIBMylWAKAA76jWQaUtykwCjJNnWMhnsj+L1tMABfLUcsfqVWqNS95mYBhM6ntuAUPcdrCFC2JfUf4HHsI5lhR1DQ2cocFKiMe1vbUiyMtlTsdDph8cmeHhw/msAPv3UrThbfVNmX4aUN2JkYsFUccgrnlgyBwMHNNSnNCqdd+9rQBEYHB9F1082+n4/O1eskGvPfMhu2PrkGaXHx67OAIIfRfFGBGb0XijS4mp39+QL68wXM71ipojxp/us0ANPOz7WEau6liaHwc5o22Wcee0nFLcx0Uw952e1r4WnwcqFuzVMaYzEFJiu7u7Bp83oFBAQKjbFYRdCSXeXO2XL0Oajo+k/+7KcH1X979x3EN7/zOLbe/ZfY0L0c+/b+GD/YN1BB7Sgikl7n32e6DzJZitvnTuPJnh5HcKBwcDdw8Goqmkw53SbCd+FkZsqzoOv0u0lh5yDBgUCyNMAqS2dalBLAjh9NqCxTN5Ay3R85H8YzGV9l6b2aFE73qL4zagtuIoBpjoQ8PWudxqAiHnl242wNXmPfy7H8Wm67/fYKUJBClaywRA/Vyf341mm75vuPW7YivHAxHrr/k5hEC7bs6GH23kmlEt++cVcJtBoqRE0vv9GrS5JP+NF8EQ88uAPfuv9urebAK0YROOjMCqdn7LTbcpVcgsMJ1AMY9mVCuo2OJfXoFeq77GTVGIspWl+YPo2W9mW2PAmqq0lj0+b1Sgsi9kCvn+3rVQLmTJhxYfp0hSfMS4g2bRSyspfTaG4qqIpOTiYPfJoS53Q7wUzBQU4asi2pgAhnC/RvbWy3BvFbYq2KakmmwFkCgcKrr/zE06IDgLs33osf/dNXsG7NDTi6L4G9+w4quspNBvr+J+5Zg95E0mbu+BFuvaTnyp2kMH0aDzy4A50dS5HJnNQyBgkO1ZoV/D6aWB7twr2JJG7pvLLifV5+r1YVnld2dylGMp7JqJD18MLFFUq93IEJFCQLoLgSYg9e9AGb3sHMCy9mZDWsgW84da2tNrekdF8Sa0mP5VznZMiN2teiUYkbKzBNDjcwotyAxljM1u2JbgIBAj0sYgq6jlI6qjjSf0J1mDp+1CoAm8mcVN/j9MBfOLwLP991v1GnaYm1KjPIFAbtSXBiiVwHDz2HWGyJDdR0tv7o4CBin7qhKobAPTj0THULxhT+S7+rqzOOYj6rjpuJntUYi6nzSnOFl2fTfcemzeuRzU3aIl/57yf2QLpDNd4FN/NtJmnaZ6JXoSG6CMtXx61aDD6A3q8pUXNwkO5Oolb8vCaV1AQOvHGHZAoSJGQUIx/TuRH82xP70da2FG+dHlf1Dfb03IVJtGBnTw9CkQaM5k+W0Z9RQrkoxn81iCfuWYP0M89g/FeDjqyJTy5ZLcmrWVHMZ233iEDm57vuV2Xpv7blKQDAQ1+8vny/hrKIfeoGZP6zXB8CkagCU1nGjv9Wqm5l5TRc5RqiTPoCp/DtkTD68wWc7evFhu5W7EwM10zspiI0sdgSW3alKVeCvCAU2BZnABlvipbAIYyta1uw5ekRIzhwBjlXY2p4GGhtxcCRYaUpVBNC7cYY5rH/Zs0T0RwJmWs2eBQoJSjQ54kmST1BgsKvRxL49UjCpiN8/Ma7sKfnLjxxzxr8YN+ACmMe6T+BwvRp20Mn4WtHz8O22AeqhNTc1oYtT4/YdiupLnOFvVqzgpsTfKJ/4Zs/AGD1rvjnrbfgn7fegvt++Dzu++HzyrwgcGj8QFvFTsZ3FLpOun4Z+KXbPVN9Q+iK1WEs/zubaUbj6f43sGJVN57NvI3+fAEbusvmYDWJUrwH6Ej/iYqAKrdBzKU3kUQo0oD2SFg1ICbm8OzrRWzobnU0LazEMH9Co6w/6ZUt2sAB5YSpmbIFHWM4N9sIV5g+jWRmsiLBhEDDybSQ/m45Kblfm3YHHSAsWNyo/v7UJ78AwCrvNjo4qDpVA8DTwu1FD5y7SqV7dGdiGM2LihVsQRcOy6MidazBK3OQ9uK1oQlc+8Xr8f2ewxjNF/HQ/VZJu3/eegsKQ1nc8ehupYcUhrJagOb+eBNtpkrNuonWm0gyRjhV8f7a9quwfdtuloxUQHskjPYSe/A7aDEdPPQcWtqXoe/kRMX95P0vexNJrbnTGIuhN5FEJhbDTbH3VrQe7M8XVOCU6TpNIctaNuzAkmTKvRtgUs1HY2i0DzYz692udT0heIyB1xBNCQp8stIkpolo8jpM50YwOvLfaC5JDPd9/UFFrykWQQKMDhCSLx+xdqMPX6s1s4gp8IpFnIbzHeFsX68xhp6Dg8mM4KKUvI8buq1Arfse/BkK06fx0Bevx/z5Z7D3GzcCAL66+3kAqOiZwLsgUS4C2dq6+6NbXOOZjKLyEuyIusuM2mczbzvmFHhhDfSduoQiCcamis8Umr8zQ8dHteBgqqztN+HMj6bkFXR0w4+p4woMs9F6nSZeow9PB9cgaOJQ8UxeHFPGJnBzYcHiRrw4WMD3ex5EKNKAv914o63VHAEMn7DcLqWJ8NlPf1Yp9LLIKo0n7lmjdmYKod3Q3Yr+fBZn+yZswhZnFabKzETFqby8VKopAU0HslvXdViAdbBP/T1//hkFinSd8aao+v3xpqitLkJ7JOzIEPgz8upp4KnXNGmlp8cPOBAL6Ds5Ydw1KWdlg0dmwhvw8tGfLwBHE2iPlLWHWon1poI9pvVQLUicV8ago00yi5LX7ycWYfo8V8IbojlbLsd4JqNckS//9BE0t3ykxBA+AgD42y9tAgD81caN+MOhXmU2cITnIhUhM2kId2+815MSv33bbtzx6CFbii5NspXdXejPZ33dO94DUZoWBBheJiQHiML0aWVaUIPeOx49pA3scQMESdW92vWUQ9DVGVe0vcLz5BEcqObD9m27Udfa6ngN/fmCCoP3shmZqnrRufrzltdidDJkKyhczZBmo1+9oVaswRUYZjvASXo+5PfpQop5Ljxls1FW5Funx/HW6XEFBoBVo4AWAjV8oXwGbp+HFy6uSKa6e+O9KlEKAOILz+GmP70SW56eVDoDVaMmSkkFaI8fTagMRZrgTuXBdQuAKjmHIg0KBHij1FCkAdlU2lOgjAQI6a3ghXMB2OoxeB2mak1OIhgVb7VAqWDbzW6KvdeT7hCLLVFMZWp4WAVB6QCiPRJGElDFaCRVl1mlpiQovsisDNWQIxOpJvpRZ0Y6AY+JKdnWk4diO6HZ9EC4/QgTANFideugRLsxgQKZCwDQP5LH52/5Br625SlsXdeBh754PY7uS6iScOmxXIWPm4qnbtq8Hg88uMPGEGg3bIq8z1pcJb92S6wVC6MtynyRi56uPRRpQFdn3DbJpOpPJhFfVAQK0qwgkKBjky8fUfeAakC4jYe+eD0e+uL12JkYwM7EAMZ/NYj3v34U+/ccUEE/fuP7aSLz0HUvINEQXYSdiWGEIg24KfZeNQeIRRCT8eux0KXB08L12rBW9ZAUz46nWFdzrdVkLJvAhe43aSsyHNo3w3fzRMw2W5Dfo2vAyvMtaIFyzwDlOFAo8ze/8zhG+k8oqrwzMWAThqRWwQuz6AKCuHejJdaK58d+rz7Tm0iiJdaq3t/QvRzHivVqgdB1WpRwKXA0oZgJ1wSIUazs7kKWTSjOFHS6w6bN69HWtlQVmqXqTdTlystQIuUPn/fNEJy9EfYhozJ14NCbSGJZd2s5jDkStXkC+jNZJDNTvhgMF3/z+bzvhUdshNd5pGfGq1tRzANP996ZGK7KfSkLAMv5KDdczpY4KBBQuDGJOWcMXgQSysng/3FA0oETJVGRuPjW6XHFEor5LB764vX4wb6BClCgByp3dnJh0c5LIbbhhYttYuZIZtgGJC8c3oUN3a2qI/axYj3O9vU62oakvJMJxRdSMZ9VIiQfpt1t+7bdqj7DbbeuU92pvIKCid7PZJgSdWKxJZ5s5p2JYRTzWVtWY3++gHw+j/ZYg2uC00yv3Ysgz7WPlvZl5fwDlDM1iVmOZzKe1oFXPcGNhQ8cSWPgSFobDel1ow+5MYbZKNAig5OcWITUAPgiSvUNqcKnn7/lG7h747146IvXY0P3cuxMDKiGp/SfqWI0LfxXX/kJ9u7ZY3s/kfiZ7e+/XvcXauEW81k8deglPN3/hgVuQ1lVoengoecUEDVEF2mZCM92cxK4qJMVNylCkQb1dzGfxZM9PXiypwfxhdbjlDkSczma8Ja6DvIU+BHRGmMxJFNpxTBowf1/+cvRny+geVFRmXJ+RldnHE+lTvkSSOWgLud8/hQzA1pQ6c8X8J+TVyovCNfSvLIIv+HSda2tqrkMgQRnC17Xsyen5kzAQVdQVmcumL7TqXoUTbYPffjTeOiL1+OJe9Yoe5kzBBMgSFCgHIrfFi5Tdvx0bgSn3hjDnXfeiTvvvBMPPXI//ufBnyoR6/jRBLK5Sdx8++eQTA0pFZ9csrrimytWddvcoS3ty9RETY/llJlhslHJTUvv33R1CO2RMG66OqQ0EB1jCC+dm7b2tPiqHZT/QclQcsE9+3rRlhrtJxHLFKXplU2Q6ZAey5XjZjJTRs9JJnPSlq3p9VolkMq/nRrO0D0ZHQtr4zm8gNKcuSulPeSlZJybR4SCZFas6sbOREL9aN6nwKT8ywCoF48NABhQhVpoN6bIyH/YugXtLRH0j+TxnoVjivJaJkeDysSjm67LSuVViRqii4CIBVikIcgmOGbPRboiSvTW2ywTYnTvjwGUF+Ydjx5S7shaDD9JRF2xOiQzU7ZuVNV+Z1dn3Oq3kLHS3Gmx+QmjJkCdaf9NGfhmKh8fijSoPqb9+QLaWV6IU20Or0MKu7z/BPWtlHkTXuOHXIGh1uIjT7f2wkSku5IWAj3gYj5rK7tuAgUTIFCpNirn9uKxAbwz/Zq64eS2HBwcwnXX3oy7N96FxlhMPZRiPluy/y23It8ReIky+ps8DclUWt0Djv62aED2upz4/HtGJ0PAs/ttHau5d4L+P1OASKbSKuqz66OrjeBwS+eVGMv/TomE0tPiZbeUx1vCbIMCB9rBKfDKLWBpQ3cr5nsIK3YzI/i8klGIpDso4BfHc92BYh44a6kmZuEzX/6YrXITYOVMNDcVMDoWRkN0kdXxusQkvILRrMcxSITyVD3G8H0cZflOy11G1QACT8N+smdTBSDQbs9DaFN9Q2rhyxBY7uHY0fMw7t54L1Z2d9k+r4rTMsCkyD/6rdycoG7YbW1LMTg4pM61fdtuzO9Yif8sTSwCojsePYQdPQ9jESyPzZLQFfjEXQ9i0+b1VQmTlDBG3g/6XVyEcwpvp+c2k4VJn7UiSAtqsZE3QAcOdD+6OpeqCM9qB68MpWOj1OSWxMbGWEwbXv8soGIe+vMFXyyGx1kU81k881hagcJEKqfMCdWerilqMYdhVET1ugGDYwPb2XRX+mENZK/LQqCmazQBwss/fQSTaLEVfKXUawB46JH7LTu5tAjLEyuudnvyEKT6hironHzAtHgIxHgnaZMaTouL29rvWXgNUn2PK3uYFiZnJb2JJJ64Zw3mzz+D2757GIODQ+r7Vt1q92pwcZKAwu1ZUwHatraleODBHbb7LIHbTXOaSTgvhSmbmAEHB35/+Hs8BdxPnkIoZrlRTUVyqfYIxcUQ4EuAILcmDVlVirMnkwZCpeVHx8K4PPcGzkSvwvJS67mJVE41myG2QHVL+AZ0wWgMvDEoZxV8wjSISaorHx9viiIUaahobe7GED75F1/XAsItaz5mPbCRPACoUuO6CUjgQA9MggE9TOlDB6wy5ulSRCFfLEQ/eVgx/21/ecuXVEdqAhxiITrzgXZLEugo9Fnumn4armYyJ5HJnFQFYXTs4BPvnEURlyE9PU9pDDq/+0ztap0Xx0vmY3kRVjd4/UhdTwmqacGvlTpjc7F5GSZU5ibXtKq5HwAwknvD5po8E70KKFVxkr0vvTKGc3MNDm6Vk02vS9bAy3pTApSOIXgBBAIFinZsaV+GFoeJJMFBp3LLKEBqpSbNCB4sRcfTBKTj/kfkDI4f2m8T9mjw8G0ar77yE/y2cJnSArpKoNEYi+Fb99+NwcEh3Hb77ej66GrP2sO6NTfg2tCELYBLjtcjYTQBuL7pMlWLgQOeX4CQyUJcfzCBAzc3CDiPFetVX49U39CMwIEWclenPow93hStqEGpaDwWY6T/BDpv/5yxpD0PbpKMRreo+05OoLnT3sW6rrWVeSQKvn9fTRlDV2dcReo5Jb7oFj7VfZQTRxf1SItFNovhoFDWENbZNISXf/oIXhws2BjC3n0HMdJ/QvU08Oq+cjuOmxgyLVx3LAcH2Z8gEomg4+qiEhv7M1kVI0BFYMm82NHzsAI+eo3Mn3VrbmBFY/dU3uuI2ZMDWC7P62DP1+CD3KUm15qTCaF7T7JJk8eC7pkuQGnvN25E8vdlFjVTr4Rps3BLR+deC8pDIVbq1bSRuRzWsUPoPZJUzMDqfA2lN6Apfv6Agbcec9sVpKDJjyeAkGG1sqiFKskuAOHRf3kQbW1LK0RFakV/y5qPqXoMxBDo+lsMi90UlizrIdDf8nVqbMoDniQ4NkdCFW3buNINoFzE9dn96I/UA5iy9cEgofSBB3cofYI8NrRz8l4UpBM4CY4SCDO/LSL2B23aZ5fNTWIMC5Aey+H6psu0uz5f5Pz8pr6lTmDCsx+5DkTMgXbXs2cvN2o7OgGx2kEMr6LcXykH5+Ch51Rshuy8xiNbJWNwuz7OoiyWUFBFW6QZcV4YA12cW2UaGeDEF4kEhbBGj+CuPAIFEhXv+er9tuM5IBAYtLdEVMQkFU5x2/29ggMdSy412rG5SaEL++aTiZseJDABwL69P6ZvQHrsNwCsknQUOkym1f+InEHHIiuW4dk8KjwGVLJu3ZobKjQKWZSGUsezuUlPIl0ylVbuSvnMOIjoqnXRAqJd3c2DIQGD2AMxB+lO9FLDQJdd6Tb4wmxpX4Zw5mSF21p65LK5SdfqTX5GYyym2AKNatlCzYChXOiT1dD3wBac3JIcHOh8fHLTzb7zzjvR2bFUAcJ0bgQLoy0KEG67/Xa8M/2aTbSTgqETKHgtyEohynQfxjOZUh/LIbXr88UmPRB8ofDYBkpKIvtYTayEtaCvb7oMyI8gEongUyv/SKWDf6DVOl9o8owCFgBYhgmsurUbS0JX4MDAKZtgye+v3L15ez3+mizyO57JVEQ+OjFIaSbw75ANcJ0GF3p1FaD68wXbPa2myrPJVKH5MZovAqzPCB9UL0LeK7/Cowm4dCA/kwzLmgADLYZqG8foTAdTNRx+Q1N9Q3j88cdt71MEIzGE1KuvKECgwCQ/i5+/7pbpSA+YJidvbkvUkTpS6RYHf31ldxeWYUIVSZELk+9+G++2AIMayfzfSAuSv2+2XbsOrN//+lHbuQrTp20Lhnt9yBySdDasKdvHfwed25QNKOcNHU9gwIu0eh3JVFqJs3u/cSOePzbku9yaaVFWM4gBZTKwsQSnuI+Dh56zeaF0pkQmc7KCWYyOhZV7kprO6NiX36a22t1bZxNL6kw7W62TrghEdOft7FiqGAIVZX3h8C5lMpgYgl8R0YtJYQeHNP524434wb4BdSzP6Zd0mAeBbdq8HsePJjDSfwIj4iGagJcAgSIfeR6F1GhOoB7zBwsATiE1eSWAESWAkQmkRGDmq3eLG+FzRbI93XVLbcL02wgMaXLLZyXNAzoP7arnrokDx0YRX6hvqut36OIXuCmhAw9dtqxp6OpveBXCiTXR/+s7reCm3iOV1+ZWN9ITY9BNBP7wZQ6+19ZbfsBBxzQAK4GKFlSqb8gq8PrI/crt6MfLMNNBAAlY1ZFuvv1zOH40W9GujlNnrjvQQqDJTYBIoEbh12f7em3UmAChP5O1LRadOdCbSKpd5rZb16nr5fUz6fsymZM2QGhpX6atqcBNPa/CoVzcXHeyxbQwBkHgwE0M0/mzuUmbG5bXcJhpsxjZt8RG8zXPmn5jS/syTwBRzGdtrNiP3sDNTWIPJEByU8hNb6nKlCAKxKmQ167OJrGR27ZeO1PJKr900z9+413Y0fMw9u47aAMFnVBYLQAQE6DzWd9t2bR7eu7C93sO2/oh6haKyVRS9iJzZYUiDSpuosgSiJ5KpcGTpuicXaX6ABXt0jrjWjt+pP8EGqKLcPPtn1P3zOpqVe79OdJ/wlZ3wPTMZZVpGjzSj4CMAqBQAjLODomBSvOCwEHmolTMl6UNFeXx3VifV8+DySVJr1dTyZlS672yC5Npw+8J1xlmtXy8TnDyJWoYgIPb4Py8NFHk5/bvOaBcQHwi0uf+ccvW0o5dpma1AAU+uTgYcUB7cbCAFau6ESrVPtRpCPK+8cpU27ftRmMsZssmtJLFslrhd6T/hIrp4NcXi9g1IN2Oya+fbFve5k5OeJ33RGe7UsTlCdSrc8loxK1rW9Aea1DvSU+ITDCTHjCK4+ALgZslLw4WcG0Ijja9BBbpQq1GnDS5POU9leYxxdJUMySrWL46jonUG0BTFHW5SnPI7Xt8AwPPW9CJhdVqDLTwdQ/PFBDFH6pukpKAw8FB7vTVDrmg6He/cHgXPn/LNypcdPSbiA7TdcmHRPeQwMAJ5dNjOYTzReWu5O3YTJORf5YfS5O5ORKyZS/KBWPSmzggNC8qYnTSfp94iX8a1H+jqzNuyzjkgW5Si5DagsxepVZzAHBdWxiFoXKVawnsxIzou/mY37HSloPiBBp0HMXVGKuc614TsTm1NMGzuUm0vLMMnauWIpmaZVOCch3GMxlbzgPdDL9x8dXW4Te51eSD0FU+oiIsOnBwMzd4p2ZqQy8nSkv7MmSZGMtpNV+ooUgDwqV25DzxhguluoXN27vza+Kh0Y2x8jH8HAQIMvaBms7s33NAsQ8ZfSkrefP3iCFYFZbKKcVeXJXJVBrpsUVY234Vq+s4afRYyM9zgOAKfGEoi2RqCGvbr8LOxKRx03r29SIAscsfTRi1CGkS8cGZjwSUcR9eAZ2prHSM6fI8WDFLellNA5zox84U+bwAi1S+TSZKJnNS7c60GE3goPub7Hq5G9Ox46mkbdLe9/UHbcBBE1wCGD30kf4Ttia/45mMo/1LBWOBJbaFnXz5CFKvvoL2logqCAsALbC7HQkQ6DtIU6D7I9vc62IJSBPgk5ZnoRITkKKim2a1MzGJDd2taIq8D12d9aoCuAQHuStygKDrtLptndGaMLp7ytPe5bVWesXMdTH91KOU19UcCQGCMZu6Zc32qBoYZJCO151fVyZeUi2vVWZMk01eT6pvCH+1cSOe7OmpCEbiYCDDmXnTWVmrz3p46QrziUJbZUCLybajhTnSXxbcZHIQzw2Rrq+RzDB+PZJA6tVXMDg4hMFBINX3uK2gCl/gZCZQyLS8ThlARu9T2zZ677q2sLLj+fEEELRYdS0AdDkx9Dd1ihrLF3BL55V4KnVKy0J10ZQyWOrs2ctxAvUAhsvzgXk4uPlBre14kp5tRKIKNEw5EdSD06+Ib5s7RxM2ZiHd7Fy/MJmZPHrUxKbdTH5XYPCze3vtQ+l2UdWaFybmMNJ/AoMdS21qNNcaeI4DvWcqYcZtbdNv4RWl6J5wjYG+j+8GOleWNBlo56bGOgsWN+LOO+9UuQ/cvUUFVXjZeyqPxgGCJhj9LnLvSsDg5hCBAtnxTgBh8rzI9gBKY1q4WIEDEEFD9PfaJCy3efn+D34Eo4ODRvYli6NQdW4OxLoYDg4G8vXC9GlbVKJbxW3d3KGsTW7GVVPdqSG6yJhr4SXs21NpNz9VnKpZ1G5RkPJGmiaFUxr3/j0H8A9bt+DJnh5kMieV8i5tfm4yUEtzvnDkxCYbnk+SUKQBhbETFdezafN67N9zQC30LuE65OdWrKGU7VjMZ9EeCaNz83r87Zc2qfcf2fmYAgEOEP/093fiPQuvUYFftOB1gDDOdiYTg7il80qMYQGSqTRWDBZs4HB0XwLzO1bawKJNpILLRDkvJgaAUrVpc9q27FpG8Qu//uV/A7jcyFKo3BzXAejeywXt5pr0CgRco9C14yPvQqoPaEYW61jAkk5j0A0S3PlmogOHOdcYZtrUk8dIeFV2vZaLe+DBHVaY6dGEcgPqAEFSNWlO8N1fqtVE4SgYiB97/GjC9sBCkQY0RHMqGIlcdDpBlEwUio2g/Iuuj65W+gL1lwCgksT4pOrsWKp+NwGCDjC4YMpt5rHSZLYYUbcCgT+99W9UtSiqFEUl5fb0WNdx+8Zd5WfMniOPi9B6T6bnVTAG6RmR9+yORw+pjt6j+aK6V6bz0DPincnchpcgKV1Zt+ZIub8lidQ09/gOX63XzE/F7DkDBqed3q3TlBMzMf1YJxDSeS0K06eV6m43DdI2hiDPISkmHUuCHv0t1WjdJJIMhYp66MKeSWikgrd0PL1H5+366Grs6HkY//T3d1YAArnk+MIvC5iouB8yDkHudO3drXi6/w0kSzvZD/YN4Cu3wgYKusEBgt9XaTPT78rn84hEIlpvBGlQEhDomD09d1nVh4ayNjYQuSakUpA56+OAz5saczufu6clgzQBhy4yUgrYZtYwZGN6BBr8fiVTaWMjIpPpQdfuZorNWWk3jsq6Bc3DnuXnKKGoeVG5UAn3d+smtpstJ33OPJpP0ladQk+IP9J/wqY7EJW949FDtgmtmwTcx29iP/xzpH1QqDcXrYiy7+h5WNVlICYgA4UaYzEFFLJStRdVfW37VejPR7F/zwHl5pzfsRJH9yWw6tZuvChMDQCYRAsWYQT/747/BwAwMTTPpkMUpk8jmZlk3x/Rxh/onikPbhvPZFS0I/X5oOcduSauIgEJIBoEG3ViL3Sdo1iszeCUoO6XYZiGV33BKQqUQIEzqFkBBj9mQ5a5trZv210R4aZbEJI99Gey6KedK9ZgtDFN329TrFkegc4nb0JTYgj0WfpbHk+g4GbfkXrM4xF4YA8vQsLLg9Euwbtg0/39xb5/rbBfZVSoDrC7OuNowlsV7/dnsrb7LW3q7dt2Y38plHp+x0olQr44WDBOVPqNO3oexgMP7ihfAytX53VeuQnBnIlNpCwmsHx1JUA0+ih6TCIjMQJT7Qh6ZrpGxnDwPHAwcBIe+ef4vXZycc5qroSfQRdIKb4633ejEKN4tCBRqfT0POXe27/ngK0Aipvr0knN5gUz5HtUcDZbWrCUhci9BbodmTIkZapveiyndtizfb2KLhIg6MCEVxmmXYcEQq6RHNfUD5SeFZ2ZZGcI9l16bftVChQIbCi4hwS0DSXTgpcq0+2S9LmdiWGVb0Bl6O7eeG8FU+nPZJHNTRk9XUawy02q/qGmDYLKrOt0Iy9eBJ23QoqP2dykKphLr8dZQ1wZ/KZb/G7eCL+eCh7dOmsag4kt8Bu8dW0LRksPaJS64fX1qslH1ZOcXFt0c0b6Tyif/823fw579x1UgTw86tLrLgMxgekhc3ZBIcdkrjRq+grQ7926tgWNH2jDHY8esmVIcpv+5lXdapfv7FiJ4tGE2m1M104mT0N0UUXwTXoaAItxMOkrOkDQhQGXzYRCBRjoov3otbXtV5UXdD5qgUYmC+RZ/4qSmFYGgCjiC8+p8vrkoqTvTGamqnJ/m/qE0v2VkZPS0+Vap6A0B+JNUSUecuB3E1O9ehe41mACAL6xmIb8/Hgmo+pq1BwYdCKhDIw529er4uVtO0GpQQgXTXjLcLlzU/IQNUk1FVXhKbo6OudEablGwMUnYisj/eVSbHxXkB2TkqkhJRby+o6yOtGmzd1KG0j1DXnatbgJpGNHOm1EZ4dTLgOAUk5DyLjgyyZcfcXruueK/IRiGPT/fD6PMSxQmwEHEZTqVvLydfQ8nNr0yd9IIdy6e84HhYyTG9VtI5EUn1obKLagKf5iKghTTX8Wmue8l4l0tzrpDX6bCdeEMUjbfNPm9Tjb16ulcPM7Viqqqyt6+anSRJVJMNJtFSqhXzEzYLN7pbkgJ4BJRCIw4UCk8ulFgg5Rep2ptH3bbnyv9zelaxjWmgT8IZoqMXnVdrxEAeoAgRZwfx5KTxjDAscFz02J/nxBfY48BhxM+vOlmhCR+gqzg8KIy8FLlYObMW73hJt1TguSa0t8LtAcoSY6OpahayQkBWPd4jcBt64CtzfhcamZ+bqM40cTuOLaK2cHGNzKvZPdLMHg/a8ftToTizJVBBI3XW1faO9//SieuGcNjhXrKx5UfOE5LMOE9dlIvU1gk9F2XJWXwpAUZZwyNKmqEU2IcWE30++QKq+fhT6Tjkx+AIHYGF0/AULERWCULKI/v8D6vNAcOJDQs8nn80YAIOZFId5+O1Tx9m9e7onM0iSQoPnAE9B0ni6KlHQz/XSgMJovVqwhN6+A3Dz5zu8lF4l+lzV/y9pCs0fviKfSbk55ERRVyMGheVERzzKGsEL8SAkItu/71SC2Pz1iW2y0G7ndUHIT7mednrhI1RwJqffCrJRaW9tS3L3x3oqai0DZ/8+P4+BAdr8pPXg2hltYML1v6QiwaQq0K1O/x/ZI2AgKxBA4OygDREGZGojU285TASKZrG2BytoOXrUEnZmkawxsMi2lx8du3pUrfUkvmey76VSkVgEA+17lqteYKBR9KVlLrRKnvBQznhWvBLXlogVnTTi7yWBiCHJY6a/lXS4pdiLa9WSCEHcTKgGrJHxRnT/KEbiZXRf1ZNCF7VLRDHqIx48mkOobUiyCT5LODnvNhxbMrHmr18XhBApdnXE8+3oRN11dKS7yhf10/xu4vuky2+JXbCw/gTEAY6hkB/TvPN6HsfwE+vOoBJj8RIU5KL0lMrXbiSFQs1ivYiE/VoqPOiDnmhEHB24yc9teahDyWnhQGQcTHmVLDIQ6lNHcmmk5wu3bduMzX7YKIkc+CCBhrnKtG/OuWXLlOa/eB12pcxm4wfP9KTjHFRB+cUrtOnxQ89L0WA7xheeQzEzZAni4yEL/puvZ9OdxPH9sVJVd5zsDZy8UQkwUktuvurBUor3EkOSOIxG6lgDhJaGtot8mEwQrQH1R0br3Qk+wsQba7SPOAiT1YVTAIz7HAYDiFXgdRvk7dQ1qdvQ8jPaWiK1RkN/B3dwmlmea86ZIS52HjQYtzmcee8luppb6etJ1hBcuVhmesrYln0t+3KtU6/EzX/4YnnnsJZtO5lbFyRNj8JsDEW+K2lqWVxTB4IBgmJA68RGwN1gxLbr2SBjPHxu12bhSuyCAIPFJPuzRfFGVRuPfxYGls2Nphb5BO4U0S+g73KLT5GLgAqebBsS/U4mLkfpKICi9Jnf5fo1uwDUDp9GEt4CF5yz9oORBQqTeZvp1dcaB/IQREPgz0PUVAYDtX//7CuHTBCqclvOOXU4ahLyXTvOePydZyp02imceS1Z8hu5PGSAtj1PkGmvR9p2cUHPOjZV4AYc3j50qs/tamRLVlmqjm0Y27d+t/KNKhuABEJKptG3xxReeQzEzgPT0PJWvLz0EOrg4VqzHtaEJ1QnZ5PLkAh1Pv+Ydqzo7luIrty7HJFrwZE+P7TMmoZPMKXpNVyhWClNEtffvOWCrMuwUBr5p83r85ugzSlzsYGXWAKu35Jhh57fpBzqmkZ9AP+q1n6XOU3b9YMp2rV4EN1Ol6Z/vuh/79v4rPt39MRwr1uPnt30WAPCJux7ULnTpmZI6htQRdIDgVJ1cznWq1UkLWed5ovn5iXcux+viHnLwr3v7bXQYdAza/d3GZ778MWTS1tqY8u8McTcl+IP1akroKumqwKCF5zwBApkScrfsitVh0+f/DOeuieNQz0EFDG5iDXWKJq1C7vymHVkex80QGhS3wAUvLmbx7Mjjhg7HfOHoahro0F6mgvNoRmJLUjugiEVdxWb5XCSD0H6O6RHcPODzQgcI3FTLv8cyOwaOpLU0fkfPw1iEERSGsiqqcdWt3SonQoagE+OQ2bMmFiK1B68p4fxzJkGSzx/+HmcOycyUMh949a261lbUvf02xjMZfObLH0P+lyFVqdutmvTy1XHU5YArrr0SmfQpDBxJa7usV80YvFZT8mJepMdynkFBd3NpofxqOAMMZ9Qu9cQ9a7AzUV5wOuFTfi+PqLQFKb18BO9Mv4YFixvx1ulxfPzGu7Bp83qlRTzZ06MmtAyHluDEy747AQLP2kym0upYbreOGxYbf228BAqkzXAQaF5URPOiEEYnDWxB81xuujqkPBnXN12Gm66uw+ikHWDU9UhAcDAZdDEBfJLSPaWFzPWEPT13oRBaisJQVrXWk6aXKo5TvsPGgCmdGKkDDavqsn5RdXXGK8xH+p0ypT358hHs3bOnFK9TOc+pcxpg9Z6c0rAE67vTWjDia4X0DdNarKlXgmiTSQjjceGzMiL1ynuRnp6nmops6F4OAHgsNaEAYTRfxE2x92pPk8mcRCZzEi3ty3BzafGRt+M9C6/Bhz682jZhBgeHVGFZSp7SBVSRabFiVbcrSzCVCGuPhPF0/xtoiTTgbF+vlkGYsvUogOjp/jeQHrPOnc/n0byoTukMumhHneiYj7wPY1iA65suw1j+dxjDAqUXqdBlTT5GM960CWtSFOUTmV4jtkW0XVdoGLDXddABgq75ja6Go2S/dAyJypnfDuKZx15CQ3SRrTeDbpelwjxU8p97H/hr5EnbtHm9LW6CNpHjR7O2orbEpug6TOyEvoO8G2qOp08hFr+yqmVWlbtSRgrOJhCQ1+Ha0AS2rm1RhUa5eMPHSP8JjPSfsBKAIu7nt7mPmPuTJllL+zLbwua0mBYseUnO9vVq2YpXQJCjmC9llAp9Qscg+E7J8w4ovDgSCdlMAV7vQCvglhhEBEA+bzGCrs76SsYSq1NiJtH/cYNyLwveFKZP27wVXsKGdZ4EGdvAxXKtyeBQQ5Ja1a/s7ioXiH3Nm0uVFqdcvHQ++v/BQ8/ZKmVxc9nqcXlSucs5+NE5+05OoGNJva1sIDfr6ZlzhmNiSjUFBi8nnungFXTppj1xzxo8cU+b/viD1uJZ2+5NRY/Fljh6CmgixFk9BJrYVHQEgK1xLZU3MwGCqY6kaYQiDci/J6sahlDZLt7ZWQIDmSMEDu0lgCiHGxMYLTBGL1IuBTEzYAG6Yr+zmQfcZHASFmVJN9MiNYGCFP5kTIEfAVPndiSzRZf1K0FOZxL1JpKIfLAI9FubktzN5d9UVpCAf7z0fXzX11031yo6ltRXmA90zfQc6HP1morW6bFc7dOuTaG2tWIMdD5Jn7s647jvh88j3hRVZgMHBG4jj+aLCEXqFXPQDS446iavrm8DXRNvVtseCbsCArfnvICCVdnYWsgTqRzqmqKYigKRaEgl1GzavB6fW34lPnHXg2pijGcyKJRyP8Kloqr0rNojV9kYBH9eJFRapgJUlKkN1DSiYvn1KV+AYFL+Ta5Yt5oZfGeVlcCcEsvonFIgbIguUuaik0ai7t8vQ2oN6ACB9wPtTSS1eUbbt+1GYfo06lpb0dxUsHWtJq2Cz0UeC8Ljd2hjWNndhcgHi1oPRrUawzwA50z+XvmaKRZ/poBg9WjM2kKjaTJvOdhXFsg0ohl1U3KipoTSMse+rGVE1eSQhVKt3pLWA1pRqr1gYgjy/ukWpm4QKNV3Rm3LbioKJE4kSr8hrbwfdJ942i8vya4AQukPZXOGTIoxDdPSsRyn4Bh+T50AwcQ8jbu9JuTZNEelhmACHV2LON3xnE1wMZFrB8TwVnZbhXM4QOTfk1Udp1XuTsk04BtUNjeJuuhVGB0LK6/E1PCwYhm9iaQSl6WHR2fqSm2Cb5zVaAzn3G5gvClakUbrBSB0C1UCgpN6zxc+j7LT7dCm9/hkMoKCWBDEDsj9tX/PAdUzkqO1yZbmNQKdgJOOWYYJS3xkhWPzr1kPk4JgaJzt60Um83bF/SFw47SRAwQNEinlfXArn29ya+uqLBMYykXP3ZE0dFGJTuxA6hPSzHByOYYXLkaDNCVFNCP3YFFfTwkIXK8ik2Bld4PRpOCbHY996E0kMTU8jLrWVu25+XMjBqcaGzk0CKrQ768JYeDILGkM9PCrAQgdIJwtFXCRzVmrGRIUdAvC9D2yp6PJnKICHeR35j5iAg2ePOMFEIwP8p0G4Jos8q8VUZcrRWXGloBqGDg1UiUG0cgWEb8f/F7xncgtDkHHEihvRt5LJ0CwqklbgvIkWirUercIRRki7Kc9ovxMfacd0PguT6AAF83BEr/LrQV4N3ETIyJX5/LVccTiV1bQ/2a8ifHS8+mK1dlEdwIA8pzQNZMwWW1XOM99JWoFEGTncpOBblqtPRv03ZyyycxIHjvudg28oMtDX7wedzx6SHkyeF8C3STQufXI7atT2mni1+WAIrJA1EL6KVhaA96pnOQm8JFViug7JBB4ZQdavUQDCCZToizejtjeX4QRW+Oa69rCyj1pWvDVAAJnHsQ6uEuSBuUadHYs9ZSlONJ/wtYCkM9rHhE6rhHCY7ElGEmdwEQqp931pQeOMwYJCF4G/baqgcFrSLRXgFi3eT1CJf88TwH2jWguri0696bN65U2IOtE8qo//Bq4C02G0j5xzxokU0MY/9WgSvMm1mDKKeF58BxcTPbv//3gFWjOn1IBUpEPFjGVPmX8rSa2YOqgxGsWEkh4rQ/A9REqaiPB1R0QzINXl35xsIA9PXdhEi3quUmGYHJLevGmcVDIv2alz3PWwN19xBi4V4EWbi9rYMwriLdEGlxpPb1PvUik2G3rm8oSr3SxDNLTYmSQrxUrTNIKodFLSLS8qX6abRBAdHUuxbFiva1IqluuAFdZ5Xc6BS8REO3oeRh79x3U0jb6XSZ9QaZ285qOOpeVLtGJT1q3kFuapERHP/LZP7Gp3qRzUDk47nF5NvO2jTHwBerFLJMl0Pn18euWRVDd/uYBYIsEO6BxdF9CgeEf//JNY2+KSbTYTAxeYdzNqyGZBUVV8sUxcCRtYw15EbvAQ9xpQXItYGp42LEKN80TXdl5XkyIezxkI2J+DAcEndeGz0FeCXwqClUte0amhN+29iYGMb9jpWpu4gYIbqXZvA7KnDx46DlMvfe9qHv77ZJHYbfjNezoeVi1fSOW8ezrRSSfPlThOaEHxLM2rw1N4I5HD9kmo1NbPWqXp/OZ538ZsvzkuFJlyS3DBIpNUczvWImDh55Ti8Krx8PN68DNA22+i6FKMjGXSkAYsbGAs329mN+x0lYG8I9/+aZy+5I5wdkDAYvUINzC9WkTWL46jtGxMOqbCsq3b6LS/HXpNq9rbUXHknoFBrrv4otURnvyfBg6Jxckea0GKl1Ar5VTuJMV80maVLqFPxW1TFN0RoEUahPHUK2IQT5Tp2xC6Rriu7yk/3YTx9nz0NmxFMePJhT1u+3WdRXnqkgLBlQrO6rYRMfx9GnaPTil49dKodp3PHrICK6yXR0viBr7AyuQ63g+gTePQdXtkzU1+a4uOztVAwg6NsdfS4/ljD5w6WXQsYTr2sJAW7fqd3ldW9gWJKZrVsMZA58XTiIl3XMShSdSOVwOYCLn7BodOJK2LS5ya9sKrQwPK3ZRl4My95557CXlWtWl4/Pdngc1cZclRT5ShzTre63/8xRuExNyY/5WyHoIEzMVH73Y834YhNugpq+0AE2Mwes1rVjVjbN9vejPF/BkT49t8dLiII2A/v4fkTM429eLX5QWIdmMxXwW+/ecUNfHqeXK7i7cvfFetRNQxt/eb9yIs2cvVyYILURZBIZ2BWIDMmb+j385gTeZBpF87CVtezI308HNDSnjFZwYgjQxnQBBDp3JoAOEMoMYwnVtYS1ADA4OVQSr8RYAWYfq2hzUCtOL7F6P0gI/eOg5W0wLPatvft7qjznvtTRu++5hG8P4nz/trXB70nMm4c/SJKx6kpQoRXoFhWPTd0U+WAQSld3TJSjqSsuRx2UilUN9ZxTJIzVqUeen2/WMAaRUb+F4ZqBCcPHjiaAhq1Pz6k/0IO+979sVzIQm7s7EMLK5SYRLolNLpEElYFGBW84eKLeD2MZt3z2MrWtbKgBC+rl1GoUVzFICjO5WFWX55tGEb/POjSHMFBCkyWAaOjPBBAj8+MxvB3F235v401vtwEDPU+7QXCtpNHjWvBY9sRinXXDsXmbND/KabOhuxbOZt9VcIHOjd3jYZgp85oMfw9Hn37Tdv+Wr4yoY6Uz0KoyXTJRmVvpNpx3w3+CF0Wdzk0DKmwfHsylRqy66XkZT5H3ouNpyz1CVJ3IHegUEGpQeXG70stS2UKiQrRQppVuOmti2tC/DujU3INU3pOx7ysijqtSyStSWbbvRFTuFTZ//MzxxzxqM/2oQW562i002VxirlVjh9jXkgZgEYVNchpvJMJovGpuf8uaxOrej0wL3MuSx17WFcR06gA8DfOoTQ5NArwDCgSm4VtgW+RNybN+2G9uZK5G0tM6OG2zhy9wEofiE5avjQFPZXUj/5xGe5SAoD7u7h0174Egada2tOAPg8twbtUmikmik8xLUcnRcXYcPtFogcPXzJzEq6BO3pTkgcNuQOhLxXo/bt+22iTvJVBrxhedUEReluUUiSi1XdlkkhFDMqqAkAYL0E/oezibKO/8wNgGYP/8MPtAaU8lgsqYAH9df24yn/6sPY1hgA4hqWrB7BQT+tykD0YvbUccQTPqBEyi0tS2tAAO5QDkgmERDKcq5VdiWtUFpcXNmRzUveLyMNA11XbJJxyCTYuvaFnygNWZjlKP5oq/q2V4GiaWX14oxcPce93vPFjg8+4tTaHrdMh/GImGV6EL0nHb7nRn7jm4Kx5WuIVP7cc4+aPKrytQl9CbWQunaK7u7VOs80kdI7FRFYjSFUebPP2N5ToSJAVjBK7d0XqlAKqIRr/wCgk7roSpbVBFIBpr5cTt6GW6goDvmdo3GpNvJTY1cTSYGsQhZZl6KeKQlEShIs4+YQmMsVlEJ7AuRy9W/f1TK1Lyl80pEIhHLRD1idfcenQS2lDQKuga/dVYls5egQiDktcGRaxyDl+EGELLMm7R75WRf2d2FvpMTqqwVX8wrVnWr3pAmtV8+eNM1JlNpW0SZVXMgrvVWyL+JscimOzxDj+IMTqCcJrv3Gzea6el/WSB2S+eV2PTIdwAAR7/3MJ79xSm0xxpwAvUqLp43zjU1kvUyTEFQ/B44MQRiATr673Xw4isU8UhBTTzIR8YS8OKrJuagAxAnxkBzRjIGcilSKjwvlUbeGl4zoTeRtAND/owqufdU6pS2LaOsv8C7ZX/ks3+iKj1z0KB/65LG+LzgWZszMSVsGZb8C3Un9MseZLwC0cOV3V02l+IUAw1TkU0Zsk32MVdnHa+NFRnh6cMcIHQuQHogdByB1c23fw69iaRqDtseCWMZJtAL4IXDu/DxG+8ygsOmP49j05/H8dXdx7D2f/07/mTFW/j0rfXY8vRICbTKi+9sXy/aI2GVAFUtIDgBtpvJQDEJR0vJrv35Av52442+AUEWzd2+zV77ktc5IDA4eOi5iqrMXipwm0wMaUpU6D4lT1ImcxKdf95QEQPR0r4M8XwWxcyA2mB+xDYTnqfzhcjlNhOYA4DXwee8ZBf8N5BbdXQMKpXbi5RvAoZzJooid0831ds0eFQieQQymZN44MEdtklAFFH30GVTELLNpCfFtCvqmICXwe2/QimgiHzSXiYnH3+y4i38n+MLbK/9y/prcdt3D2NPz124feMuZYPexuimDBCqBSDw+2TaeYkZ0Hf35wtYsaob17WFscoBAHTxKLrv4CXxKJQ9m7OclLxdWyy2RIUpS+bgpYuTrlweADSU5pLuOXZ2LEXkg0VVfZkPVaQ1thxdkayah5s2r8f+PQdUzQsqXsx3fJ2pLhc/jeZICOOwF57hx0qTiERHGYw1E41hng4guFJtYg9eFhkFEaX6hhRANONNNEXeB+RHSg8tqQCE2MU/btlaEe+uQ1L+umxtzxeGDCPW/RZps1GOBT0UyhnIZE46agAfv/GuUuDTGfXam7k3AdiBYft//G/FLl595Sf40Ic/DWDE1htDLYD+AzUDBHrPRDO5uUDu3BP7BhRrkLEJnBEMDg7ZFqNu8codmgu4PMLT3gVsaYX+QrU8dHEeXhmEjknULz2HxIFKUAhFGtBCGs1YztKZIpabk4Tpp0TYOa9NyZk4/5tEf90zM+VG1LW24vLcG1rRsVbAcM7RHwo49mt0C6RpxpsV3gAAWPvnHerfT6UOKwCh8GYdouqYg1zQUo+Qi8GpFgGvr8ADiAjp401RdYxTaq5lQpyxsQXgClwRrWQNKJkeP/nHzcr0uO27lkBJtS+9sBMnoNaBBR2f+e2g5SJ00Q2+cutyBRrf7zmsTAlpJvBFL0FB17hVDtpEAOBmzXG8RSDXI+Q5dV3Xda5K6ekCgP9+9f9oP0NsgSJZuYhLJiWxU2k2SG2Ad2G3meouYiPFQNAamKk3Y0a9KznKNWq6IXGGIc2Pq/MFFGMLEIlE0LyoqIKYnv6vPvUaDeqLOdJ/QlEkDk5uAViy7yF/4HJxJFNpZQ8+m3kbzXgTXbE6pKfnqRqAXZ1xG6Ckx3Iq+cnPeDP3Jq6IXoGf7JvAB1oX6K/9A214/tgQrr+2mQHE4ZoAAje/ZMRk7A/a8P0e63vcdAMKb97QvVyrGwCo2MFNIiK9pwMJHo7O/809Bk49QgArtJzCzTlT4Pk53DVKi7QhuqiiTkIo0qAYQiZzEoWxSoAYzVuJbO2RMNIuhWxl+XueB0JNY7jozQHFygotYOBIGlOY+QjX4Byu7bxM1JTYwa+Grc+np+cBEatI6c5EmVm0t7M2apmsqsfv150jm5tKBkElzvP5vKp/qLSJhecQXmg9MN2i8wsKAPDtR7K46U+LaPxAG766+3n8y/prtW5NDpLcs6EDCKdCM7q0aF5MRtJnWsjf7zmM0XwRD93/SSMoAFZMhokNSFAwsYNyBa9KsOBl+3l8AL9uDgq67yBQcAIEroNxcdyk+BfzWRUdSQCxtv0qLCuxhfRYDu2RqyrmojR1TcFYDdFFSuyk50WZnRQlWY+oY32F8wIMOoCQKcXSo1GMLcDT/9VXsWh1IHL9tc02YHBzN5muSwcO8lzpsRyw8BwQWWCVN194BZpLWQrNeBPNJfdmenpeBUDodAoqTKO1+6fn4dP/sM3644fP214vpNP49S//GwCw5ekRbF0LFfTFAYLHQJi8Q/K6+OR+4fAumwaiGytWdWMFgK9teQoA8M9bb6nQGgCoSEATAOhMBlnKT1J8MhF4cxpZjJWiDZ1MES8MQQ4KtybhVLoGuRiN/ElVcKWYD6n4hpb2ZYh7NMnVGhGbls4tny0BArkhawkKBAzz3DSFWjAIqq9HN+M/z0RUPDkAZFPmoB0OIGRySF1BpzF4zTyT76Wn5wHTLPYiX/mZ+MJziC+s0wKETrykHf6Je9ao4CYAeOv0OArptO0asrlJnCy+iSUf/AhOFi1QevYXp7CpFB1Hn9/+H//b1lreFPZs+s0ECk8desm2AGBY4BSrcd+DP0NzJGQzMW7fuKuCLUhQ0IGECRDofXIRevE0OMUyuAHC4OBQReNb/h6vxE1DiaClBLuR/hOqBgZpC/Sa7HGS1Sx+uUnx+SvLzp0Zu0oJi6NoRY3HvLDwQswKQGjbmg8Po3d4WEuteMBIKLYcY7ZIxVMKXW1RfNPlwiS6xiZ+dRPSRSxxsQRg+QkjQJSBoBSVmRhW1Z52JobxwuFdWLC4ER/68KfRGIvh4c+3lMu4xe0LeuvaFlvQD497SKaGFGsiUJCg5AYIJGwSIAAwLgqiypzak7fg+z2H1W7utHAlKBBLoPZ9OlMi5LH6kQSZxlhM9d/goODEEIgZSHCgf5PwbXKbU/AT1xaoC5gpAlV6I0xCfl1rK+qbCphI5XAmehWamyzPEP1/YLg6r4PBC+loSkg35byZgoWu2Yeu5De5AjlYOGWWkRDTHAkpz8C46dzk/gE0iSr6a64UKAVA2IKjgK7OerVz33R1CPPnn1ENdGkR0uR6/phVfaqQTtuYUcfVdWj8QJtorHNGsSbq16llOiW3KQGkroHpjp6H0d4SQf9IXk1+mXGqMyWcXu9NJFW/CzdQoDZ/Jm8BAQKJlRSS7MQGuJkhAcH0GVrwkt1IcKBjeAYtB0J7oxerboIMKdcxBrdIRfV67g1M5KDERRo1NB3m+dEY5mEWBmcQMmKRAEFm9Om0BO6F4J/jjMMktknb0ClRRaI5B4gmvIUxBhBNeAtjWFDKcXgLfa8Do5OjavLQRKKgnf58AZs2r8fJ4puqOvLdG+9Fx9V1SKaGSkBjTdCv7j5W3nkiC4xgptudbC3iSuXq9u7Zo15rb4koNvBkT4+qTcHdf15s91CkoSKDVdch3KQvyD6fHGSoGCvXHGQTWRkuLQVEnalAjYqdWAR9vy5jkgM9sWIeOk01Hy3RVC8+6lgDpV5T1OLAkbQyHTiTmCFTcFzj865Z4qnp5bnZAAqKC+At5D0JI6UdcSpqR04ZeEU3lur3yRx2ynmgJC23uAB5fZQL0Z8vAPkJtMcalEeDEqd2JoZxS+eVGMv/Dk2R92Es/zskM1O2rtQrVnVj/54DWNt+lc0D8b3e39iAzSSiSgFU5ops2rwet6z5mGItlIvAJ//BQ8/hW/ffrRYQD1PXuRvlrswXC1XOMjENCSAmQDCZC7yPghc9wUk/cAIE/p0ERLrQbKeYAV6Yh/QGimPgQUkAUPf22xVFWnl9RlljcjaYgl+vxLzZAAjeG9Ctwo78XCG6CPXRqA1VucnSHAkhnXIGHF0OhAQPJwZhq4jNKjK1R8IqBFbtLJ//M2vS/lcalJOxdW0LRidD+M3RZ3B902UKFAgQCBR016IrzCFDv0fzRaBUnqytbakyG2RFpL37DipQoMUgXXVdnXGj8i+9BKm+IatNoCHASKcruAGCNCk/8+WPqdZwukHRlnQOL8BAx5t0Dkrm49fKn01jLKZqi9J7Jk8RX+ykF0ykTgOsHmVdayumNKAwW2BQDWOYMwbhJBZKJkClqgaOpG2TM5M5qYI+eAMPXSKYNCWIRXAR0y+D4KDwVOqUytsHLHerTKvu6lyK8V8NOjIE3b2S71MUpgxY4uXwXzi8S+kLDzy4AwDwrfvvtu2sHCCIbhNAyB2ad1Lig8qsy0pXRMvp/3Kh8S7Q/B5IRuLFQ7FJ0z7wrzZu1HojOIhQJi/P/qVS/tykSZeCmyRoyd4lTs+RTIJyslNYMQJuLtSALfiSB6oFhlkFCBkXQAuZ+gASvdKlSHMNQy5uU1w6FxtpYZkSW3RUXgLE3638IwBA3+tTKmmGMhW/tuUpZHNWHr4bQ3D6fhOg8SEFSHku8kxwJkA7K4GDqSM4F98kMPDeCxyoyd2p0x948JLue/wOnYlD9n42N2kzM6TZIEu568BL1/RYx3zrO6OqvSB/XZ8BGValBtyAZDbAoJbAMKsAQYuP6uFH3mlQtQ50Hg+50/C6f7rgFF17MyfTwy2H3cQgZNk5Crkut6bXn98p/sL0W7hA6+Ql4u5KDgbSVcfZgg6o6HslEMicEd1r3HavBgi8JEvxaku8AC81ppX3jNdU4GyHwvJp8ArfkjHouloRwyWwsJm0jCU4jbkCBT8aw3nRIPgEtKrP5CoWH++byFOul6+OWzX0CSg05ye6zV2cvIGHU0cfL14MWvhb15YLmI5OhlwBwel1XS9HeZybKbaj52H0j+QVhSZA4GAgRUjdfad76LVkvdPwCwhlk2Kpp/NaAFE2OTlIyaaw3FUqAcGLKUwm7kQqZ/OISUCwaQmzEItwIQDDrAIEPTS5m5ddeFGbLUegQMKPlxZuVDFHJyr5ZTjyOr/X+xvEm6Joj4RtoKBL6sr67N0hs011rlnJqnh0I49+5OYDgYLuuvgilpqAG1uQ//ZbwsxJqPQOEJWZs3Zvw1LFEqghEJkhOsYj50xjLKbMXd5MOHKNvV+kX0HRBTxqGmJQK1Nizk0MKdBxAJBt5wk0JP2WnZOrBQSnxc1f69L0r3QyIXRsQOogul1LBszIdm6SOnMvBDcfZIs9p12dA4RXYOA+f1p0XIcwMQUSAmXtTj+Awesv8D4mx48mbM+HmwyUXk2iI3c/6p5D5JqQqppkMg1mICbWHAzmEhhmFSAAy22VSZ9C/rWiYzg0r6EnF6CTi3Iuh1N9C6/AoDufDCbT5ZbIc0mA4QFaPLpQ7uYUfGTSHEzAwBefBAjpWQCgBYZqQYK+Qyd2y1HMZ1WsiNOccSqFWCNgmDebczE8R3N+3mwBxDOPvYTlq+OqRbybnS136VqX6HYyMdyGW4OXakAmrGm2IusF6oBUsg4yMdatuUGxA1lWjS9GnbgnF5hu0A5Ntv3Nt3/OYZEvtYmQ1QCCTkOgMn26wXUsp2fqZU6RS/JCAYPzwRjmhEEsXx1H5J0Gm5jEF+VcgIATMLgBBHfTVssYvPRP0LlEveoYvCIT7e4EPrxSthtboGfktAhNDELu9DMBBCqdLzUEbkLwazGZDtVqRBciKJxPYJhVgKBqSvIhmRJWLhRgIHDwAgxcq5C/UbdryS7MXiJNOV3m166j2HzhEJPgsQqcZXBgkKZEtQDBAckpAIoAwbTwde9RHMZczpnzBQgXCjDMKkB4sfPmYtB18NqQtTARnOIYTNTWayq6E6vQ3U9emNUUXESDZ0MS2+CLkcwQySQIeAAYdQ4ncVR+j5dBcTPnYQ7NO59z9kIBhlkFiDmgeXMODPxc3EtjEhXdGILOM+Mnf4Wba3zR0i6eyZw0hpnrgqSKeasEu8nD4YVBcJbgBxBkSPSlAga2+YALa8xaoBQVrD0fGoOfQjG1+K3U4syNSZhK7/spcEN6RwMDFeoZypOQnMrqk6mSyZTBIRRpAPInlWtSDlroBw89h+ZISFtTkrME8iZIgOBVl2Sh1UsVFC5ExjDrDOJ8sAfdLj8b5+Liqm4hmorjEAB49YqYyufpGMTK7q6KsGfd9chGKSYzxEmD4NdFUa1SWOTxB5TkRcd7cQG/2wHhYgGGWQOIuYxdmA1gkOBm8r7w4ixUUKQaQDDtqrXKKzHVnKjGBJCD4g6aIyGtB+I8mZnzLuQFF8bFMWa9YO35Dm6qxlzQmUt87Oh5GPfe920AZaWeFwrxAgh0zGi+aNtR3dycuutz+gzt8M3MK5PNTSKrCYLyO2RlKw4gcwwI8y6WOXaxMIaLmkHUkjE4fQctPlr8XbE6hGLL1WLwUySXLyY/gGBiDk6fo9Rkql5EWYjy8zxvwS9rkOwhMBneHYxhThmElyItszFk1SSvWgktdCWulhbT1fkCkEpZCya2QP0+GR5Ng1felsVqKL5ipoBAWYf0bxoECgNH0li+Oo78a0UUpk/bNaHcpLpGNwbBQ6Z5WTXZgi4Ag3cXY7ioGIQXxsCLmbq1WePX5wR0X4hcjr+40yo9T2XsTQlVnEHwRU1eB79uS50poatTwLMNZQAar9Slo/5SoJRsgUrbX4pxCAEwXAQA4dWUoPBgXdSm7pym6tcU1PWFyOWKKQBWmTknQNElUtHrbs1RvJgMxFAi14QUIPBiPLTLTzFJgGobAOWivvIaqUirBIbzwfoudkB4twLDrAHETNycXoCBGufGF57D1fkCfpQ/U7E4+Q7JezfKHZ/b0FRbkkrM6YBBVzvS6bc6AYKbyKhLI+fXzFkCgQiVRiOviC6a1Ut0ZgAI736NYc41CFnsZLbEq63fuhtbHtgB5CtBgTwL+/ccwI6eh7F330EbVeaLnnZSAgQdKLgBgkzq4iHMOkDweg+1r5X+T0yCAKIuB9SVWgVMARhPZRwBKmAIAWO4IE0MU3EVL4zBRoMzUxXAwMU0zhy8VEDiuoIbqOna3ZkAwY0JmN6nKlvk8TDVSbRK+i2ymSEEGF5a8QWAEDCGOWUQpoa51U7IZGaqAhz4YpYdkLwMblrwqtlOlaM4GNh+kwsgyJR2blLoQAGAVeA3GkLkGjso8LYAgL5WoqyCFbCDgDFckAxipoxBfk434WXas05nkIDgBmQmgVEuaLf3vNav5Mxg4EhaeSIICHSdnetyUIIkFy3nmCnMu5QWyKUKDLMCEG7hyromujozQC5sovCmhjlOjEEGPfm1zU2FXqRJoqvDKX+nyYRxMyMIKLjbco4AYd6lujAudWCYNfbgJlI6AYJcfCbPg5uZw+MCZH6EUz8OLxTdiTE4aRduLkQ/qd4BQwiA4aIFCRN1d2IHPJ9BRiZK4DABgjxegoHpPb92u1cx0g/bCgDh/I9wcAu0k6Lmbk7e9lxHy23Hl8wGXYs5N4bAwYV/B2ceOg/FbORAuOkNJpCS7CYAhIAxXFJmhlzYRLd5CLKOMeiqM5lMEr7YdB22qmEHTp/z686UJo0JDANACIDhkgEH3iwHgLEBrQlI5G7rFnXodad3Cl7y4g1wcmm6MYE5jGAMACEAhgtbg6jGlvZTfs1tsfvZ4U3n9sIgeKVsp+NnOekpAIQAGC4egNB13paLi6IfdZ2QvCxM6bLkIqdXUJCL2rTInRgAX/gBQwiAIQAIHwDBdQBpajiJc067tQ6A5Ps6HUSXjm0CBTdTJQCEABgCcKgRSNBC9tJlys30kAzDa4CTGyhcgIAQgMIMRuCurM3kmxVw4KxBRj16XWAmhuB1UcpjTH/71SAChhAwhoBB1Ig9+PXryzyIWtU6lKaJyaSZY0AIQCEAhksTJLzmODglNc1U8Ze1H3RahR8TJwCEABgCcJiD4XVRVlORygswBQwh0BiC4U+DmDcXIOEW5CTf88IgvIBIoCEEwBCM6ifzrPTmdAIJv0zCDyAEJkMADMGYnQl+bjYBwU9RVjedIjAZAmAIxrtguHkxTGzArY5EAAiXyM4ViI8XxJgV5uAlAEkXHRkAQjACxvAuNi28uCy9pF3PYZn2ABACxhAMFwYxq14MUyRlEIcQjIAxXPgMYtZAwZQzEZgMwQgYQ6BBBIAQjIAxvEsYRM3rUQaAEIwAGN4dIFFzDSIAhGAEwPDuYhDBdQYjAIZgaBfeuQv0uoIRAEMwAoAIACEAhmAEABEAQgAMwQgAIgCEABiCEQBEAAgBMAQjAIgAEIIRAEMAEAEgBCMAhmBUCRABIATAEIwAIAJACIY1/n8dZPgksNAihQAAAABJRU5ErkJggg==';
const furgoPNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAmCAYAAACYsfiPAAAFmElEQVR42s1azWsbRxT/rbSCYlfSBoERRpaWTQkJSVMdDAFRqEXOPbUQTG+B4ksIveefKG0vptBbES0tNO3ZlVLMQiEU4STYGCMk2QTRVnhlJaJFH9uD9o1nR7Or1UqieWD2Q7Oz83sfv3nvrZWr62vwERvziYI3TFQ/kDtb1wAAN542AQCv72bYoNW9M+mEh5tZAMBF9Qwlq2e/acpSBAvb29oKu7gzGLlANjsRdp5NjtDsRJBNjjwnX907w+FmFjeeNnG4mXWNpWdpTvptde8Mr+9m8OjxyVKUMgE4nUrCiI8Nk7MGc2v01gfrAIDnT16ycz8hJfHKuKi6vSmRzyCbHJFSlLkBA2Cga93wnlUc9hfihqKinj95yc5LVm8m0BMxTED5ay9LNzRVep/GNzQVta4CI26zIymR7k0TI24DHECScjQm8o4yl0vnrAEamjrVrXnQs4YALbrV7viOI68jjylZPXaPe14JZeHisA9YwQGQYsJIq91BQU/AiCd8vSRnXQLlSXVR2xL3ogGWLbWuIrWwSScWUEslURz2x1aV8EI6lUSr3Qnk1pGg7hrE0mFE5AySBw/v48HD+xMeUbJ6uJdfcylJjV8J/L7IogH4xWpYET0gUn8Veq7IIgD5sXg5GkOr3ZkZdPXgCNWDo8DjM7oeKBWOLMNN+efJOq12JzS5ifFK5NVqd2Zy54VZ2EucpGDpclavhwJsz0v5ovDzpVPJhfECvwcPuueu6//Vwg1NRUFP+LKxl+xXTORvX5f+9s67N11uTVYOEseRIIsm8glLZn7W9bP6V198I2Xsk2cvlsPSlAub9YtQTEuAisP+QgiLY2OpmweJ5akW5vfAWd1yUYzPx6iur7M18W4t7NX2zKklW6SegFm/cF5qLyXlJHIjLxArrFr3clypYnoqhYqeO4MRPnv1jzTVVINYJqetjHNYa7nbC1Oko9QcgHI35sn8lMVtO+u79d46vtz/Cw3Nxs5mFruVY1vsjKhB8mdZRUTaX0aBQXOWozF8/MlH+OHbHwM99+jxCba1FST0jEs5Tm9NkQIOyqY5p5IJW3CI85Wjsbk7JJ+//Ra+11SYlWOXJ9zLr+G76p82AEWVsXJYmcXiDU1lCvMCWxz2A1sXAH5XIywEidDK0Rhw+u9EDNssXgN2KHjmZIu1ZqiMusF6X8Vhf5yizpgFbjugnVoZvjHs7jYMLntTG6mxJZ0jU8Rpmy0uqFs2NBWt9vLzbAK7s3UNu5VjW5V1IHI+YM1qzbU3GhspGBspNK0RSvV64BZMzhrADJmu8mFjxG0pl1DhQh8T/LuWXGyhOwZlVmuuLIcv+/gMSLZPk2uR9fkx5WhsIvbFOfjWDn+/HI3BkOQYItjdyjG7pq6l7ZXZiNmW1290n67J0nxMF4d9BhAAS2hkYcB7GIH0KjfpXR9+WgAA/PK1yRoPInDl6vqaXcgbiGhpVqUEBeXRTGPnvEV59ifgnuTHMTcdRbBeCuat/P5WATfxN29lJQIAtdM2RlYLJ89eTLCaDGxG16U1qAiArCvbc712Afoz4jZKVo8dZe/i1ykbk799HbuVY+bSAGxWPNQcphVjU3xJRtcx6J67mNqvACcAfgWJJPl3kei0d4jvI/BUXvIdUBWA4vR0Pd2Fl0H3HGr8CsxqDYW8wVjbLxm5LD7G10Y8AbPeYXEsU0SrjQlv81tfOpVEybkmcNQErB4csWaCIvkgLtKeAucTDFmYugtUf06LbZlQJ0SWmfEx7zenl8L5fvZPP//q6n3JEl/FawOnIjudSmLQPZ8G1jdHNesXNgD5Xmz518a0lqbl/W36j98qrH7evywpFWXKvzxMWF5k4jBgZxRbBlYk1CnepQSuh0XXFglkyWAD5QWkBGEt0nXMYuGpHcElAQ7bV5Ku4z+YlEqy57YVMwAAAABJRU5ErkJggg==';

/* ---------- la furgoneta: pequeña, oxidada, con una rueda pinchada y agujeros de bala ---------- */
function furgo() {
  if (MEMO.furgo) return MEMO.furgo;
  const W = 64, H = 30, [cv, g] = lienzo(W, H, 1), az = azar(77);
  const px = (x, y, c) => R(g, c, x, y, 1, 1);
  /* chasis inclinado: la rueda delantera está pinchada, así que el morro baja un píxel */
  const caida = x => x > 40 ? 1 : 0;
  for (let x = 2; x < 60; x++) {
    const techo = x < 40 ? 4 : x < 50 ? 4 + Math.floor((x - 40) * 0.9) : 13, suelo = 22;
    for (let y = techo; y < suelo; y++) {
      const yy = y + caida(x); let c = y < 8 ? P.rojo : P.rojo1;
      if (y === techo || x === 2 || x === 59) c = P.tinta;
      else if (y === suelo - 1) c = P.tinta2;
      else if (y === 15) c = P.tinta2;
      R(g, c, x, yy, 1, 1);
    }
  }
  /* óxido a manchas, con trama */
  for (let i = 0; i < 260; i++) { const x = 3 + az() * 55 | 0, y = 7 + az() * 14 | 0; const m = Math.hypot(x - 14, y - 18) < 7 || Math.hypot(x - 33, y - 9) < 5 || Math.hypot(x - 52, y - 19) < 5;
    if (m && g.getImageData(x, y, 1, 1).data[3] && (x + y) % 2) px(x, y, az() < .5 ? P.naranja : P.madera2); }
  /* ventanas */
  for (let y = 7; y < 12; y++) for (let x = 42; x < 52; x++) if (x - 42 < (y - 7) * 1.1 + 6 && y > 6) px(x, y + 1, y === 7 ? P.tinta : (x + y) % 5 ? P.azul2 : P.azul3);
  R(g, P.tinta, 41, 8, 1, 6); R(g, P.tinta, 30, 7, 1, 14);
  R(g, P.azul1, 22, 7, 6, 4); R(g, P.tinta, 22, 11, 6, 1);
  /* parachoques y faro */
  R(g, P.metal3, 56, 19, 5, 2); R(g, P.tinta, 56, 21, 5, 1); px(59, 15, P.amarillo2); px(59, 16, P.amarillo);
  R(g, P.metal3, 1, 19, 3, 2);
  /* agujeros de bala */
  for (const [x, y] of [[9, 10], [12, 12], [10, 13], [25, 17], [36, 12], [38, 14], [47, 17]]) { px(x, y, P.tinta); px(x + 1, y, P.rojo); px(x, y + 1, P.rojo); px(x - 1, y - 1, P.naranja); }
  /* ruedas: la trasera bien, la delantera aplastada */
  const rueda = (cx, cy, rx, ry) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1) px(cx + x, cy + y, d > .55 ? P.tinta : d > .2 ? P.metal1 : P.metal3); } };
  rueda(14, 23, 5, 5); R(g, P.tinta, 8, 21, 12, 1);
  rueda(48, 25, 6, 3); R(g, P.tinta, 41, 27, 14, 1);
  R(g, '#0005', 4, 28, 56, 1);
  return MEMO.furgo = cv;
}
/* pista de las noches: un zombi avanza una casilla cada noche */
function pista(noche, total = 10) {
  const n = Math.max(total, noche + 1), paso = 6, W = paso * (n - 1) + 9, H = 14, [cv, g] = lienzo(W, H, 1), ly = 12;
  for (let k = 1; k <= n; k++) { const x = 4 + paso * (k - 1); R(g, k <= noche ? P.crema : P.metal2, x - 1, ly - 1, 3, 3); if (k < n) for (let i = 2; i < paso - 1; i += 2) R(g, k < noche ? P.crema : P.metal2, x + i, ly, 1, 1); }
  dibuja(g, 'zombi', 4 + paso * (Math.max(1, noche) - 1) - 3, 0);
  return cv;
}
return { furgo, furgoPNG, furgoMini, PIEZA16, refugioIcono, refugioFondo, pista, P, TIPOS, texto, medir, partir, lienzo, sprite, anverso, reverso, retrato, caraBits, fotoPixel, noches, G };
})();
