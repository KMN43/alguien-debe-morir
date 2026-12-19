/* Dibujos en píxel, todos generados por código. Sacados de ../maqueta.html */
window.ARTE=(()=>{
const INK='#231a16';
const hash=(a,b=0,c=0)=>{let h=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return h-Math.floor(h)};
const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f((col,x,y,ww=1,hh=1)=>{g.fillStyle=col;g.fillRect(x,y,ww,hh)},g);return c.toDataURL()};

/* madera */
document.body.style.backgroundImage=`url(${cv(160,96,r=>{for(let y=0;y<96;y++){const p=y/16|0;for(let x=0;x<160;x++){
  const n=Math.sin(y*1.9+Math.sin(x/160*6.283*(1+p%2)+p)*1.6+p*4);r(y%16==0?'#1b100d':n>.72?'#2a1a15':n<-.8?'#402a21':'#35221b',x,y)}
  if(y%16==0)r('#1b100d',(p*57+20)%160,y,1,16)}})})`;

/* sprites */
const PAL={k:INK,w:'#f8f0dc',r:'#b3261e',y:'#e0ae3c',g:'#7d9a5b',G:'#55703e',s:'#a9a493',S:'#6f6a5e',b:'#4f7f8c',n:'#7a4a2c',o:'#cf6a35'};
const SP={
pawn:['....kkkk....','...kccCCk...','...kcccCk...','...kcccCk...','....kkkk....','...kccCCk...','..kccccCCk..','..kccccCCk..','..kkcccCkk..','...kcccCk...','...kcccCk...','..kccccCCk..','.kccccccCCk.','.kkkkkkkkkk.'],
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
trasto:['............','...k....k...','..k.k..k.k..','...k.kk.k...','....kSSk....','..kkkkkkkk..','.kssssssSSk.','.kskkssksSk.','.ksskssskSk.','..ksssssSk..','...kkkkkk...'],
house:['......kk......','.....krrk.....','....krrrrk....','...krrrrrrk...','..krrrrrrrrk..','.krrrrrrrrrrk.','kkkkkkkkkkkkkk','.kwwwwwwwwwwk.','.kwbbwwwwbbwk.','.kwbbwkkwbbwk.','.kwwwwknwwwwk.','.kkkkkkkkkkkk.'],
garage:['.kkkkkkkkkkkk.','kooooooooooook','kkkkkkkkkkkkkk','kwwwwwwwwwwwwk','kwkkkkkkkkkkwk','kwkssssssssKwk','kwkkkkkkkkkkwk','kwkssssssssKwk','kwkkkkkkkkkkwk','kwkssssssssKwk','kkkkkkkkkkkkkk']};
const memo={};
const spr=(n,c='#ccc',d='#888')=>memo[n+c]??=(()=>{const s=SP[n],w=Math.max(...s.map(l=>l.length));return cv(w,s.length,r=>s.forEach((l,y)=>[...l].forEach((ch,x)=>{const q=ch=='c'?c:ch=='C'?d:ch=='K'?INK:PAL[ch];if(q)r(q,x,y)})))})();
/* edificios de los lugares: misma caja, con cartel propio */
const bld=(col,sign)=>cv(16,14,r=>{r(INK,0,2,16,12);r(col,1,3,14,3);r('#f8f0dc',1,7,14,6);for(const x of[2,5,10,13])r('#4f7f8c',x,8,1+(x<9),2);r(INK,7,9,2,4);r(INK,5,0,6,6);r('#f8f0dc',6,1,4,4);sign(r)});
const PLACES=[
 ['Hospital',60,14,bld('#b3261e',r=>{r('#b3261e',7,1,2,4);r('#b3261e',6,2,4,2)})],
 ['Bomberos',87,22,bld('#cf6a35',r=>{r('#cf6a35',7,1,2,4);r('#e0ae3c',7,3,2,2)})],
 ['Colegio',12,66,bld('#e0ae3c',r=>{r(INK,6,2,4,1);r(INK,6,4,3,1)})],
 ['Comisaría',36,68,bld('#4f7f8c',r=>{r('#e0ae3c',7,1,2,4);r('#e0ae3c',6,2,4,1)})],
 ['Gasolinera',87,54,bld('#b3261e',r=>{r('#b3261e',6,1,3,4);r(INK,9,2,1,3)})],
 ['Súper',17,83,bld('#7d9a5b',r=>{r('#55703e',6,2,4,2);r(INK,6,4);r(INK,9,4)})],
 ['Ferretería',47,86,bld('#7a4a2c',r=>{r('#6f6a5e',6,1,4,2);r('#7a4a2c',7,3,2,2)})],
 ['Desguace',80,85,bld('#6f6a5e',r=>{r(INK,6,1,4,4);r('#a9a493',7,2,2,2)})]];
const BASE=[63,51];

/* plano de la ciudad, píxel a píxel */
const ciudad=lienzo=>{const W=480,H=320,g=lienzo.getContext('2d'),t=new Uint8Array(W*H),im=g.createImageData(W,H);
 const river=x=>118+42*Math.sin(x/88+.6)+x*.18;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const d=y-river(x),i=y*W+x;
  if(Math.abs(d)<15){t[i]=[118,262,408].some(b=>Math.abs(x-b+d*.2)<5)?9:1;continue}
  if(Math.abs(d)<21){t[i]=0;continue}
  const a=d<0?-.16:.11,u=x*Math.cos(a)+y*Math.sin(a)+900,v=y*Math.cos(a)-x*Math.sin(a)+900;
  const bw=44,bh=30,ci=u/bw|0,cj=v/bh|0,fu=u%bw,fv=v%bh,s=ci%3==0?7:4;
  if(fu<s||fv<(cj%3==0?7:4)){t[i]=0;continue}
  const h=hash(ci,cj,d<0?1:2);
  if(h<.13){t[i]=2;continue}
  const n=2+(h*7|0)%2,lot=(fu-s)/((bw-s)/n)|0,half=h>.5&&fv>17?1:0;
  t[i]=3+(hash(ci*7+lot,cj*5+half,3)*5|0)}
 const C=['#f6edd6','#8db5b0','#a9b87f','#e2cd9d','#d8bd87','#e9d9b2','#cfa97c','#dcc7a0','',"#e9d9b2"].map(c=>c?[1,3,5].map(k=>parseInt(c.substr(k,2),16)):0),ink=[35,26,22];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=t[i],R=x<W-1?t[i+1]:v,D=y<H-1?t[i+W]:v,L=x?t[i-1]:v,U=y?t[i-W]:v;
  let c=C[v];const solid=k=>k>=2&&k!=9;
  if(v!=R||v!=D)c=ink;
  else if(!solid(v)&&v!=1&&x>1&&y>1&&solid(t[i-2*W-2]))c=[201,184,150];
  else if(v==1&&(L!=1||U!=1||t[Math.max(0,i-3*W)]!=1))c=[190,213,203];
  else if(v==1&&hash(x>>3,y,5)<.07)c=[90,134,132];
  else if(v==2&&hash(x>>1,y>>1,8)<.16)c=[99,122,74];
  else if(v>2&&v<9&&hash(x,y,4)<.025)c=c.map(q=>q-34);
  im.data.set([...c,255],i*4)}
 g.putImageData(im,0,0)};

/* retratos */
const ROLES=[
 {n:'Policía',c:'#4f7f8c',d:'#2f5864',cap:2,w:1,t:'Maneja bien las armas.',skin:'#d9a27c',hair:'#33201a',x:r=>{r('#2f5864',9,5,14,4);r(INK,8,9,16,1);r('#e0ae3c',15,6,2,2);r('#e0ae3c',19,26,2,2)}},
 {n:'Bombero',c:'#cf6a35',d:'#96431c',cap:2,w:0,t:'Su traje: la primera herida no le infecta.',skin:'#c98d66',hair:'#7a4a2c',x:r=>{r('#b3261e',10,4,12,5);r('#b3261e',7,9,18,2);r('#e0ae3c',14,5,4,3);r('#e0ae3c',5,28,22,1);r('#7a4a2c',12,18,8,1)}},
 {n:'Prostituta',c:'#b0476b',d:'#7c2a48',cap:2,w:0,t:'Sabe cuándo le mienten.',skin:'#e3b290',hair:'#8e2b22',x:r=>{r('#8e2b22',8,6,16,6);r('#8e2b22',7,9,3,13);r('#8e2b22',22,9,3,13);r('#b3261e',14,18,4,1);r('#e0ae3c',10,18);r('#e0ae3c',21,18)}},
 {n:'Profesor',c:'#7d9a5b',d:'#55703e',cap:1,w:0,t:'Encuentra lo que otros no ven.',skin:'#e0b08d',hair:'#a9a493',x:r=>{r(INK,11,12,4,1);r(INK,17,12,4,1);r(INK,11,15,4,1);r(INK,17,15,4,1);r(INK,15,13,2,1);r('#a9a493',12,19,8,2);r('#b3261e',15,24,2,6)}},
 {n:'Mecánica',c:'#e0ae3c',d:'#a3761c',cap:2,w:0,t:'Repara el vehículo.',skin:'#a86f4c',hair:'#231a16',x:r=>{r('#b3261e',10,7,12,3);r('#f8f0dc',12,8);r('#f8f0dc',17,8);r('#6f6a5e',19,16,2,1);r('#4f7f8c',11,25,10,7)}},
 {n:'Médica',c:'#f1e6cb',d:'#b9ac8a',cap:1,w:0,t:'Trata la infección.',skin:'#8a5638',hair:'#33201a',x:r=>{r('#33201a',13,2,6,4);r('#4f7f8c',14,24,4,8);r('#b3261e',22,26,1,3);r('#b3261e',21,27,3,1)}}];
for(const [i,p] of ROLES.entries())p.img=cv(32,32,r=>{const bg=['#e0ae3c','#8db5b0','#d8bd87','#cf8a66','#8db5b0','#b3564a'][i];r(bg,0,0,32,32);for(let k=0;k<32;k++)if(k%4<2)r('#ffffff30',k,k%8<4?2:4,1,28);
 r(INK,4,23,24,9);r(p.c,5,24,22,8);r(p.d,21,24,6,8);r(INK,13,19,6,6);r(p.skin,14,19,4,6);
 r(INK,9,5,14,17);r(p.skin,10,6,12,15);r('#0000001f',19,9,3,12);r(p.hair,10,6,12,3);r(p.hair,10,9,1,3);r(p.hair,21,9,1,3);
 r(INK,12,13,2,2);r(INK,18,13,2,2);r('#00000040',15,15,2,2);r(INK,14,18,4,1);p.x(r)});

/* vehículo desde arriba */
const VAN=cv(200,96,r=>{r('#0003',8,12,188,82);
 for(const x of[30,146])for(const y of[2,82])r(INK,x,y,26,10);
 r(INK,4,6,180,82);r(INK,184,12,8,70);r('#cf6a35',6,8,178,78);r('#cf6a35',184,14,6,66);r('#e58a50',6,8,178,3);r('#96431c',6,80,178,6);
 r(INK,12,16,126,62);r('#6b4a38',14,18,122,58);for(let x=14;x<136;x+=8)r('#5c3d2e',x,18,1,58);
 r(INK,142,14,18,66);r('#8db5b0',144,16,14,62);r('#cfe0d4',146,18,3,58);r('#96431c',166,22,2,50);r('#96431c',172,22,2,50);
 r('#e0ae3c',186,16,4,10);r('#e0ae3c',186,68,4,10);r(INK,140,2,4,6);r(INK,140,86,4,6);r('#f2e7cc',20,10,40,3);r('#f2e7cc',64,10,12,3)});
const SEAT=cv(16,16,r=>{r(INK,0,0,16,16);r('#b9ac8a',1,1,14,14);r('#8d8165',1,1,3,14);r('#d9cda9',5,2,9,1)});
const SPOT=[[50,31],[50,67],[32,31],[32,67],[14,49]];


const CARA={1:[[3,3]],2:[[1,1],[5,5]],3:[[1,1],[3,3],[5,5]],4:[[1,1],[5,1],[1,5],[5,5]],5:[[1,1],[5,1],[3,3],[1,5],[5,5]],6:[[1,1],[5,1],[1,3],[5,3],[1,5],[5,5]]};
const dado=n=>cv(11,11,r=>{r(INK,1,0,9,11);r(INK,0,1,11,9);r('#f8f0dc',1,1,9,9);r('#d9c79c',1,9,9,1);r('#d9c79c',9,1,1,9);for(const[x,y]of CARA[n])r(n==1?'#b3261e':INK,x+1+(x==5?1:0)-(x==1?0:0),y+1,x==3?2:1,x==3?2:1)});
const vida=lleno=>cv(9,8,r=>{['.kk...kk.','krrk.krrk','krrrkrrrk','krrrrrrrk','.krrrrrk.','..krrrk..','...krk...','....k....'].forEach((l,y)=>[...l].forEach((c,x)=>{if(c=='k')r(INK,x,y);if(c=='r')r(lleno?'#b3261e':'#cdbb92',x,y)}))});
/* El tablero puede ser la ciudad inventada o el barrio real (barrio.js). Cambia en su sitio PLACES y BASE. */
const ponMapa=(cual,lienzo)=>{
 if(cual!='barrio'||!window.BARRIO)return ciudad(lienzo);
 PLACES.forEach((p,i)=>{[p[1],p[2]]=BARRIO.sitios[i]});[BASE[0],BASE[1]]=BARRIO.base;
 const i=new Image;i.onload=()=>{lienzo.width=BARRIO.ancho;lienzo.height=BARRIO.alto;lienzo.getContext('2d').drawImage(i,0,0)};i.src=BARRIO.img};
return{spr,ponMapa,ROLES,PLACES,BASE,VAN,SEAT,SPOT,dado,vida};
})();
