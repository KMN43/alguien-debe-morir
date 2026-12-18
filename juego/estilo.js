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
function sprite(n) { if (CACHE[n]) return CACHE[n]; const s = SP[n], w = Math.max(...s.map(l => l.length)), h = s.length; const [c, g] = lienzo(w, h, 1);
  s.forEach((l, y) => [...l].forEach((ch, x) => { if (LET[ch]) R(g, LET[ch], x, y); })); return CACHE[n] = c; }
function sombra(n) { const k = 's' + n; if (CACHE[k]) return CACHE[k]; const s = sprite(n); const [c, g] = lienzo(s.width, s.height, 1); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; R(g, P.tinta, 0, 0, s.width, s.height); return CACHE[k] = c; }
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
  const [cv, g] = lienzo(CW, CH, 1); const T = TIPOS[c.t] || TIPOS.nada; const s = sprite(SP[c.id] ? c.id : 'trasto');
  R(g, P.crema, 0, 0, CW, CH); R(g, P.tinta, 1, 1, CW - 2, CH - 2); esquinas(g, CW, CH); R(g, P.tinta2, 3, 3, CW - 6, CH - 6);
  const xv = c.v != null ? 18 : 4;
  if (c.v != null) { R(g, P.tinta, 4, 4, 12, 12); R(g, T.r[1], 5, 5, 10, 10); texto(g, String(c.v), 10 - (medir(String(c.v)) >> 1), 7, P.crema); }
  let nombre = c.n.toUpperCase(); if (medir(nombre) > CW - xv - 10) nombre = nombre.split(' ')[0];
  R(g, P.tinta, xv, 4, CW - xv - 4, 12); texto(g, nombre, xv + 3, 7, P.crema);
  R(g, P.tinta, 4, 18, CW - 8, 48); fondo(g, 5, 19, CW - 10, 46, T.r, [...c.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0);
  const esc = Math.max(1, Math.min(3, Math.floor(Math.min(64 / s.width, 40 / s.height))));
  const sx = Math.round(CW / 2 - s.width * esc / 2), sy = Math.round(42 - s.height * esc / 2);
  g.drawImage(sombra(SP[c.id] ? c.id : 'trasto'), 0, 0, s.width, s.height, sx + 2, sy + 2, s.width * esc, s.height * esc); g.drawImage(s, 0, 0, s.width, s.height, sx, sy, s.width * esc, s.height * esc);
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
return { furgo, pista, P, TIPOS, texto, medir, partir, lienzo, sprite, anverso, reverso, retrato, caraBits, fotoPixel, noches, G };
})();
