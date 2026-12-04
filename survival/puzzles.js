(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CascadePuzzles=api;
})(globalThis,()=>{
'use strict';
const dot=(x,y)=>[x,y,'dot'],relay=(x,y)=>[x,y,'relay'],stop=(x,y)=>[x,y,'insulator'];
const grid=(x,y,cols,rows,step)=>Array.from({length:cols*rows},(_,i)=>dot(x+i%cols*step,y+Math.floor(i/cols)*step));
const path=(coords,relays=[])=>coords.map(([x,y],i)=>relays.includes(i)?relay(x,y):dot(x,y));
const ring=(cx,cy,r,count,offset=0)=>Array.from({length:count},(_,i)=>{
 const angle=(i/count+offset)*Math.PI*2;
 return dot(Math.round(cx+r*Math.cos(angle)),Math.round(cy+r*Math.sin(angle)));
});
const group=(x,y)=>[dot(x-22,y),dot(x,y-22),dot(x+22,y),dot(x,y+22)];
function board(id,name,brief,moves,par,raw,chap,goal=raw.length){
 return Object.freeze({id,name,brief,moves,par,goal,chapter:chap,pts:Object.freeze(raw.map(([x,y,kind],id)=>Object.freeze({id,x,y,kind,lit:false})))});
}
const L=[
 Object.freeze({id:'the-crossing',name:'The Crossing',brief:'Two banks and two quiet squares. Find the opening on each side.',goal:30,moves:3,par:2,chapter:1,pts:null}),
 board('pilot-light','Pilot Light','The empty middle is the only place that can start both small chains at once.',2,1,[
  ...path([[105,184],[145,193],[190,201],[235,200]]),...path([[355,200],[398,189],[440,181],[480,200]])
 ],1),
 board('paper-clip','Paper Clip','A narrow loop shares one tiny bridge. Leave nothing outside the loop.',2,1,[
  ...path([[175,107],[215,107],[255,107],[295,107],[335,107],[375,107],[415,107],[455,107],[455,151],[455,195],[415,195],[375,195],[335,195],[295,195],[255,195],[215,195],[215,239],[255,239],[295,239],[335,239],[375,239],[415,239],[455,239],[455,283],[415,283],[375,283],[335,283],[295,283],[255,283],[215,283],[175,283],[175,239],[175,195],[175,151]])
 ],1),
 board('the-divide','The Divide','The squares end a link. Aim into each bank instead of at the border.',3,2,[
  ...grid(100,121,4,5,37),...grid(426,121,4,5,37),...Array.from({length:5},(_,i)=>stop(248,121+i*37)),...Array.from({length:5},(_,i)=>stop(389,121+i*37))
 ],1),
 board('switchback','Switchback','Use the diamonds to cross gaps an ordinary dot can’t span.',2,1,[
  ...path([[65,164],[108,176],[150,198],[225,216],[268,246],[310,264],[387,244],[431,214],[477,185],[551,156],[588,166]],[2,5,8])
 ],1),
 board('dog-ear','Dog-Ear','One shot takes the fold. Expect an isolated point outside it.',3,2,[
  ...path([[188,90],[228,122],[271,151],[316,178],[359,207],[405,233],[445,262],[405,282],[360,298],[313,317],[268,335],[220,341]],[5]),dot(530,64)
 ],1,12),
 board('tuning-fork','Tuning Fork','The two arms don’t link. Aim in the gap to seed both.',3,1,[
  ...path([[126,94],[170,94],[214,94],[258,102],[273,146],[273,186]]),...path([[513,300],[469,300],[425,300],[382,291],[367,249],[367,211]])
 ],2),
 board('end-cap','End Cap','One bank feeds a square, but the loose dot beyond it needs a second start.',3,2,[
  ...grid(116,144,4,4,38),stop(265,182),dot(376,182),dot(416,182),dot(457,182),dot(499,182)
 ],2),
 board('morse','Morse','Long gaps interrupt the row. One spark should do double duty.',3,2,[
  ...path([[61,218],[102,218],[143,218],[249,218],[290,218],[331,218],[500,218],[541,218],[582,218]])
 ],2),
 board('two-bridges','Two Bridges','The left bridge carries farther than it looks. The right loop needs its own start.',3,2,[
  ...path([[61,121],[106,130],[151,151],[221,167],[266,182],[310,197],[380,212],[425,235]],[2,5]),...ring(530,105,50,7)
 ],2),
 board('opposed-coils','Opposed Coils','The neighboring ends almost meet. Aim between them instead of chasing the curves.',2,1,[
  ...path([[133,150],[133,109],[173,88],[220,87],[260,112],[278,152],[278,198]]),
  ...path([[507,250],[507,291],[467,312],[420,313],[380,288],[362,248],[362,202]])
 ],2),
 board('north-window','North Window','Start low enough to catch both rows, then use a precise shot on the pane above.',3,2,[
  ...path([[136,231],[186,231],[236,231],[286,231],[336,231],[386,231],[436,231],[486,231]]),
  ...path([[136,337],[186,337],[236,337],[286,337],[336,337],[386,337],[436,337],[486,337]]),...group(319,56)
 ],2),
 board('triptych','Triptych','Three islands, three sparks. There is no bridge between panels.',4,3,[
  ...ring(124,120,48,8),...ring(326,273,57,9),...ring(527,118,46,8)
 ],3),
 board('kite-string','Kite String','The two wings split at the bottom. The tail has no direct link back.',4,3,[
  ...path([[83,98],[121,110],[163,130],[201,160],[238,190]]),...path([[555,98],[517,110],[475,130],[437,160],[400,190]]),...path([[320,324],[320,352],[320,378]])
 ],3),
 board('four-corners','Four Corners','Four sealed pockets. Clear a corner with each spark.',5,4,[
  ...group(117,104),...group(520,107),...group(119,303),...group(519,305),
  stop(162,104),stop(473,107),stop(164,303),stop(473,305)
 ],3),
 board('a-false-center','A False Center','The four outer islands are linked in pairs. The center square is on its own.',4,3,[
  ...ring(135,75,35,6),...ring(135,260,35,6),...ring(505,75,35,6),...ring(505,260,35,6),
  ...path([[135,150],[135,194],[505,150],[505,194]]),stop(320,169)
 ],3),
 board('split-second','Split Second','Each pair has a sweet spot. Take both halves with exactly two starts.',3,2,[
  ...grid(65,95,3,2,38),...grid(260,95,3,2,38),...grid(301,299,3,2,38),...grid(496,299,3,2,38)
 ],3),
 board('two-plus-one','Two Plus One','Set off a pair low and a pair high. Save one spark for the dot that ties nothing together.',4,3,[
  ...path([[77,100],[117,100],[157,100],[257,100],[295,100],[335,100]]),
  ...path([[308,300],[348,300],[388,300],[488,300],[528,300],[568,300]]),dot(72,331)
 ],3),
 board('sparse-array','Sparse Array','The scattered dots can share a spark, but only if you aim in empty space.',4,3,[
  dot(97,75),dot(211,94),stop(154,132),dot(385,70),dot(505,84),stop(445,132),dot(256,288),dot(368,294),stop(313,341)
 ],4),
 board('glass-terminal','Glass Terminal','Squares make dead ends. Each island needs a new spark even when its square lights.',5,4,[
  ...path([[83,89],[121,106],[160,122]]),stop(202,138),
  ...path([[552,83],[517,108],[480,130]]),stop(437,150),
  ...path([[83,313],[121,298],[160,280]]),stop(202,262),
  ...path([[551,316],[516,293],[480,273]]),stop(437,252)
 ],4),
 board('signal-quartet','Signal Quartet','A quick opening clears both top banks. Save two starts for the widely separated lower islands.',4,3,[
  ...path([[82,119],[128,119],[173,119],[302,119],[347,119],[392,119]]),
  ...ring(120,302,46,8),...ring(531,299,66,10)
 ],4),
 board('proof-of-life','Proof of Life','Read the whole sheet before firing. The left pair shares a shot; the center pocket, right pocket, and stray dot do not.',5,4,[
  ...path([[65,84],[105,84],[145,84],[258,84],[298,84]]),
  ...ring(327,307,53,8),...ring(527,154,57,9),stop(530,350)
 ],4)
];
// The advanced folios are specified by ten geometry recipes, not random shuffles.
// A row controls span, angle, and board features; later folios mix the recipes.
const chapterTitles=Object.freeze(['First Marks','Make a Bridge','Split the Board','Fine Placement','Second Impressions','The Long Way','Break the Pattern','Tight Margins','The Deep Cuts','Master Sheets']);
const affix=['First','Copper','Offset','Cold','Double','Narrow','Black','Last'];
const degree=n=>n*Math.PI/180;
function pose(raw,x,y,angle=0){
 const a=degree(angle),c=Math.cos(a),s=Math.sin(a);
 return raw.map(([u,v,k])=>[Math.round(x+u*c-v*s),Math.round(y+u*s+v*c),k]);
}
const paired=(gap,tail=40)=>[dot(-gap/2-tail,-8),dot(-gap/2,0),dot(gap/2,0),dot(gap/2+tail,8)];
const tripod=(r,withStops=false)=>Array.from({length:3},(_,i)=>{
 const t=degree(i*120-90);return (withStops?stop:dot)(r*Math.cos(t),r*Math.sin(t));
});
const pins=(r,variant)=>[dot(-r,-r),dot(r,-r),dot(-r,r),dot(r,r),...(variant?[stop(0,0)]:[])];
function chain(coords,start=[0]){return coords.map(([x,y],i)=>(start.includes(i)?relay:dot)(x,y));}
const families=[
 {id:'paired-banks',name:'Banks',brief:'Aim in the space between the inner nodes, not on an outer bank.',build(i){
  const gap=[98,104,111,116,120,123,125,128][i],angle=[0,18,-25,33,-39,25,-24,32][i];
  const raw=pose(paired(gap,40),186,128,angle);
  if(i>=2)raw.push(...pose(paired(gap-(i%2?4:2),39),453,274,-angle*.6));
  if(i>=6)raw.push(stop(512,77));
  return [raw,1+(i>=2)+(i>=6)];
 }},
 {id:'relay-stairs',name:'Relay Stair',brief:'Catch the diamond at the start of each long span. It can carry onward without a second spark.',build(i){
  const d=[64,67,68,70,72,73,74,76][i],tilt=[0,-10,17,-13,9,-20,12,-24][i];
  const raw=pose(chain([[0,0],[d,-10],[d+37,14],[d*2+37,2],[d*2+76,20],[d*3+76,6],[d*3+112,27]],[0,2,4]),[140,155,165,160,170,165,181,181][i],153,tilt);
  if(i>=3)raw.push(...pose(paired([90,93,98,103,105,111,116,122][i]),201,300,-10));
  if(i>=7)raw.push(stop(512,321));
  return [raw,1+(i>=3)+(i>=7)];
 }},
 {id:'tripod',name:'Tripod',brief:'Find a spot that reaches all three tips at once. None can link to another.',build(i){
  const rad=[47,49,52,54,56,58,60,62][i],rot=[0,20,35,-15,49,-33,17,60][i];
  const raw=pose(tripod(rad,i>=4),175,138,rot);
  if(i>=1)raw.push(...pose(tripod(rad-2,i>=5),464,265,-rot+36));
  if(i>=6)raw.push(stop(315,327));
  return [raw,1+(i>=1)+(i>=6)];
 }},
 {id:'rail-pairs',name:'Rail Pair',brief:'Each long row carries on its own. Start between the two rows before they diverge.',build(i){
  const gap=[94,105,109,116,120,123,126,130][i],tilt=[0,9,-9,13,-13,18,-18,21][i];
  const shape=[...path([[-86,-gap/2],[-44,-gap/2],[0,-gap/2],[42,-gap/2],[84,-gap/2]]),...path([[-77,gap/2],[-34,gap/2],[9,gap/2],[51,gap/2],[95,gap/2]])];
  const raw=pose(shape,i>=4?144:320,166,tilt);
  if(i>=4)raw.push(...pose(shape,495,236,-tilt));
  return [raw,i>=4?2:1];
 }},
 {id:'end-stops',name:'End Stop',brief:'A square can receive the chain, but cannot pass it. Catch the live ends to keep moving.',build(i){
  const g=[62,64,71,74,75,78,80,82][i],a=[15,8,-22,26,-33,36,-14,12][i];
  const shape=[dot(-g,-9),dot(-g-35,9),stop(0,0),dot(g,9),dot(g+35,-9)];
  // The mirrored sides deliberately need a different initial spark once the gap exceeds the starting diameter.
  const raw=pose(shape,316,135,a).concat(pose(shape,320,283,-a));
  return [raw,g<=67?2:3];
 }},
 {id:'islands',name:'Islands',brief:'Choose one opening per island. The distant dark squares won’t transmit to their neighbors.',build(i){
  const r=[28,31,35,37,38,40,43,45][i],n=[6,7,7,8,8,9,9,9][i];
  const sites=[[120,83],[517,80],[117,320],[511,325]];
  const raw=sites.flatMap(([x,y],j)=>[...ring(x+(j%2?1:-1)*i*2,y+(j>1?1:-1)*i,r+(j%3),n+(j%2),i/17+j/9),...(i>=4?[stop(x,y)]:[])]);
  if(i>=6)raw.push(stop(320,196));
  return [raw,4+(i>=6)];
 }},
 {id:'hinges',name:'Hinge',brief:'A tempting central shot couples the wrong tips. Start with the outside pairs.',build(i){
  const u=[115,118,120,121,123,124,126,127][i],angle=[0,11,-12,9,-9,13,-13,15][i];
  const shape=[dot(-u*1.5,-15),dot(-u*.5,5),dot(u*.5,-5),dot(u*1.5,15)];
  const raw=pose(shape,320,i>=3?121:200,angle);
  if(i>=3)raw.push(...pose(shape,320,286,-angle));
  if(i>=7)raw.push(stop(191,125));
  return [raw,i>=3?4:2];
 }},
 {id:'wide-needle',name:'Needle',brief:'A narrow shot can touch both tips and the square tucked behind them.',build(i){
  const r=[49,51,53,54,55,57,59,61][i],m=[43,49,50,52,53,56,57,60][i];
  const wedge=[dot(-r,9),dot(r,9),stop(0,-m),dot(-r-41,12),dot(r+41,12)];
  const raw=pose(wedge,170,105,[0,9,-12,15,18,-11,18,-16][i]);
  if(i>=2)raw.push(...pose(wedge,469,276,180));
  if(i>=6)raw.push(...pose(pins(26,i===7),530,80,30));
  return [raw,1+(i>=2)+(i>=6)];
 }},
 {id:'relay-delta',name:'Relay Delta',brief:'One relay throws the chain down each branch. It’s easier to start before the branches split.',build(i){
  const d=[60,63,66,69,71,74,77][i],ang=[-5,4,14,-17,22,-19,25][i];
  const f=[relay(0,0),dot(d,-23),dot(d+36,-43),dot(d,-0),dot(d+40,0),dot(d,24),dot(d+36,46)];
  const raw=pose(f,113,123,ang).concat(pose(f,526,274,180-ang));
  if(i>=4)raw.push(stop(316,205));
  return [raw,i>=4?3:2];
 }},
 {id:'constellation',name:'Constellation',brief:'Each outer pair has its own overlap. The little center pocket is a separate target.',build(i){
  const h=[86,98,104,109,116,122,130][i],a=[0,6,-7,9,-9,11,-11][i];
  const sparse=[dot(-h/2,0),dot(h/2,0),stop(0,33)];
  const raw=pose(sparse,168,108,a).concat(pose(sparse,476,106,-a),pose(sparse,163,294,-a),pose(sparse,473,292,a));
  if(i>=2)raw.push(...pose(pins(21,i>=5),320,200,a));
  return [raw,i>=2?5:4];
 }}
];
for(let i=0;i<8;i++){
 for(const [j,f] of families.entries()){
  if(i===7&&j>=8)continue;
  const [raw,par]=f.build(i);
  const chapter=Math.min(10,4+Math.floor((L.length-22)/11));
  // A few score boards let players scrape a clear without finding all the bonus nodes.
  const scoreBoard=(par===2&&j%3===0)||(i>=4&&par>=3&&j%2===1);
  const goal=scoreBoard?Math.max(1,raw.length-(par>=3?3:2)):raw.length;
  L.push(board(f.id+'-'+String(i+1),affix[i]+' '+f.name,f.brief,par+1,par,raw,chapter,goal));
 }
}
const lookup=new Map(L.map(level=>[level.id,level]));
const get=id=>lookup.get(id);
function legacyPoints(){
 // Reproduce the shipped 603191 trial without needing a preloaded engine.
 const pts=[];let seed=603191+7919;
 function random(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;}
 function add(x,y,kind,j=7){pts.push(Object.freeze({id:pts.length,x:Math.round(x+(random()-.5)*j),y:Math.round(y+(random()-.5)*j),kind,lit:false}));}
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)add(86+i*44+(j%2)*9,86+j*44,i===3&&j===2?'relay':'dot');
 for(let j=0;j<4;j++)for(let i=0;i<4;i++)add(418+i*43+(j%2)*9,161+j*43,i===0&&j===2?'relay':'dot');
 add(300,167,'insulator',0);add(340,167,'insulator',0);
 return Object.freeze(pts);
}
L[0]=Object.freeze({...L[0],pts:legacyPoints()});lookup.set(L[0].id,L[0]);
const levels=Object.freeze(L);
function fresh(E,id=levels[0].id){
 const p=get(id);
 if(!p)throw new RangeError('Unknown puzzle: '+id);
 const s=E.fresh(603191,'steady','trial');
 return Object.assign(s,{puzzleId:p.id,par:p.par,goal:p.goal,moves:p.moves,pts:p.pts.map(n=>({...n})),boss:null});
}
function stars(s){
 if(!s||s.phase!=='won')return 0;
 const perfect=s.popped===s.pts.length,par=s.shots<=(get(s.puzzleId)?.par??2);
 return perfect&&par?3:perfect||par?2:1;
}
return Object.freeze({levels,chapterTitles,get,fresh,stars});
});
