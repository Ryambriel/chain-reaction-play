(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Cascade=api;})(globalThis,()=>{
'use strict';
const W=640,H=400,TOTAL=8;
const stages=[
 ['Warm Start','Pop 10. Clearing the whole board is a bonus.',10,3,'warm'],
 ['Split Field','Start a chain in each pocket. Save a spark for stragglers.',17,3,'split'],
 ['Drift Belt','Relay diamonds carry a chain farther than ordinary dots.',23,3,'belt'],
 ['The Gatekeeper','Feed a chain into the core. After a plate breaks, you can also spark the exposed core directly.',18,4,'boss'],
 ['Cross Current','Insulators stop links. Light each bank from the inside.',35,3,'cross'],
 ['Twin Banks','Spark both banks, or use a strong relay build to bridge the gap.',47,3,'banks'],
 ['Fault Line','Three pockets. Only two base sparks. Make them count.',37,2,'fault'],
 ['The Long Night','Feed a chain into the core. Then fire at its two exposed fuses, one at a time.',34,5,'final']
];
const upgrades={
 bloom:['Wide Spark','Your starting spark reaches 15 units farther.'],
 reach:['Copper Links','Ordinary nodes pass the chain 8 units farther.'],
 ammo:['Spare Fuse','Start each later round with one extra spark.'],
 echo:['Long Relay','Diamond relays reach 19 units farther.'],
 armor:['Patch Kit','Restore one Hull, up to 3.'],
 power:['Resonant Coil','Breaks 2 Gatekeeper plates per hit. Exposed fuses are easier to hit.']
};
// Authored patterns repeat under stricter quotas, deterministic orientation, and fresh jitter.
const deepStages=[
 ['Relay Flats','Three islands. Two strong launches can hit the quota.',24,2,'flats'],
 ['Needle Run','Watch the long diagonal. Catch a relay rather than an end point.',24,2,'needle'],
 ['Switchyard','Three separate tracks. Light the longest ones from the inside.',35,3,'switchyard'],
 ['The Bell Tower','Crack the bell with a chain, then strike the left and right fuse.',28,5,'bell'],
 ['Sundial','The outer tips are thin. Use a spoke to start a wider cascade.',30,3,'sundial'],
 ['Breakwater','Two banks and a low pocket. Focus on the two banks to clear.',36,3,'breakwater'],
 ['Four Corners','Four pockets. Three launches. The two dense pockets matter most.',42,3,'corners'],
 ['The Rail Crown','Link into the crown first. The exposed targets move along its rail.',32,5,'crown'],
 ['Spiral Press','Start where two turns nearly meet for a stronger opening.',32,3,'spiral'],
 ['Pocket Relay','Catch the center diamonds or divide the job across the pockets.',38,3,'pockets'],
 ['Glassworks','The glass squares absorb a spark but do not carry the chain.',42,3,'glass'],
 ['The Tide Lock','Crack the center with a chain, then alternate the marked fuses.',34,6,'tide'],
 ['Broken Compass','Four arms point away from the center. Plan your next spark before firing.',36,3,'compass'],
 ['Dead Channel','Find the two long channels; the center section is short on nodes.',41,3,'channel'],
 ['Relay Orchard','Three rows with uneven gaps. A relay-heavy build can tie them together.',44,3,'orchard'],
 ['The Switching House','Start with a chain, then hit the three marked fuses one at a time.',36,6,'house']
];
const deepBosses={
 bell:[[112,205,'left fuse','A',43],[527,205,'right fuse','B',43]],
 crown:[[320,82,'upper fuse','I',42],[320,315,'lower fuse','II',42]],
 tide:[[142,282,'lower fuse','A',40],[494,116,'upper fuse','B',40],[320,195,'center fuse','C',38]],
 house:[[128,114,'first fuse','1',39],[508,287,'second fuse','2',39],[482,92,'third fuse','3',37]]
};
const temporary={
 reserve:['Reserve Spark','One extra spark on the next board only.'],
 overdrive:['Overdrive','Your starting spark reaches 18 farther on the next board.'],
 jumper:['Hot Relay','Diamonds carry chains 24 farther on the next board.'],
 wager:['Clean Ticket','Earn 18 bonus points next board if every shot hits and you use no bonus sparks.']
};
function stageFor(s){
 if(s.round<=TOTAL)return stages[Math.max(0,s.round-1)];
 const k=s.round-TOTAL-1,cycle=Math.floor(k/deepStages.length);
 const [name,brief,goal,moves,kind]=deepStages[k%deepStages.length];
 // Advance the quota in small steps and cap it below the required clusters' minimum.
 const pressure=Math.min(4,cycle);
 const headroom={flats:0,needle:2,switchyard:2,bell:4,sundial:4,breakwater:3,corners:4,crown:4,spiral:4,pockets:3,glass:4,tide:4,compass:4,channel:3,orchard:4,house:4};
 return [name,brief,goal+Math.min(pressure,headroom[kind]),moves,kind];
}
const starters={
 steady:['Standard','Balanced starting spark and chain reach.'],
 wide:['Flare','Wider starting spark, shorter chains. Unlocked by beating the Gatekeeper.'],
 relay:['Threader','Smaller starting spark, longer chains. Unlocked by clearing round 8.']
};
function rng(n){return()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
function deepBoard(s){
 const round=s.round,kind=stageFor(s)[4],rand=rng(s.seed+round*7919),pts=[];
 const flipX=rand()<.5,flipY=rand()<.5;
 const add=(x,y,type='dot',j=6)=>{
  const dx=(rand()-.5)*j,dy=(rand()-.5)*j;
  const px=Math.round((flipX?W-x:x)+dx),py=Math.round((flipY?H-y:y)+dy);
  if(pts.some(p=>Math.hypot(p.x-px,p.y-py)<13))return;
  pts.push({id:pts.length,x:px,y:py,kind:type,lit:false});
 };
 const grid=(x,y,c,r,spacing,mark=()=> 'dot')=>{
  for(let j=0;j<r;j++)for(let i=0;i<c;i++)add(x+i*spacing+(j%2)*5,y+j*spacing,mark(i,j));
 };
 const relay=(x,y)=>add(x,y,'relay');
 const line=(x,y,n,dx,dy,mark=i=>i%5===2?'relay':'dot')=>{
  for(let i=0;i<n;i++)add(x+i*dx,y+i*dy,mark(i));
 };
 const section=(x,y,c,r,d=34)=>grid(x,y,c,r,d,(i,j)=>i===Math.floor(c/2)&&j===Math.floor(r/2)?'relay':'dot');
 const spokes=(n,depth,d,rx=62)=>{
  for(let i=0;i<n;i++){
   const a=(.1+i/n)*2*Math.PI;
   for(let j=0;j<depth;j++){
    const r=rx+j*d;
    for(let k=-1;k<=1;k++)add(320+Math.cos(a)*r-Math.sin(a)*k*26,195+Math.sin(a)*r*.78+Math.cos(a)*k*26,j===0&&k===0?'relay':j===depth-1&&k===-1?'insulator':'dot');
   }
  }
 };
 let boss=null;
 if(deepBosses[kind]){
  const fuses=deepBosses[kind];
  boss={x:320,y:flipY?205:195,hp:1+fuses.length,max:1+fuses.length,variant:kind};
  if(kind==='bell')spokes(3,4,33);
  if(kind==='crown'){spokes(4,3,34);line(157,195,9,40,0);}
  if(kind==='tide'){spokes(3,4,33);line(100,315,4,35,0);line(432,75,4,35,0);}
  if(kind==='house'){spokes(4,4,33);relay(320,95);relay(320,291);}
  return {pts,boss};
 }
 switch(kind){
 case 'flats':section(48,59,4,3);section(278,235,4,3);section(489,61,4,3);break;
 case 'needle':
  for(let i=0;i<15;i++){
   const x=54+i*37,y=195+Math.sin(i*.48)*71;
   add(x,y,i%4===1?'relay':'dot');add(x,y+(i%2?32:-32));
   if(i%3===0)add(x,y+(i%2?64:-64));
  }break;
 case 'switchyard':line(80,63,14,36,0);line(55,195,15,36,0);line(95,333,14,36,0);line(80,95,13,36,0,i=>i%4===1?'insulator':'dot');line(105,304,13,36,0,i=>i%4===1?'insulator':'dot');break;
 case 'sundial':spokes(5,3,35);add(320,195,'relay',0);break;
 case 'breakwater':section(46,63,5,4);section(436,62,5,4);section(281,288,3,2);line(95,220,4,32,0,()=> 'insulator');line(453,221,4,32,0,()=> 'insulator');break;
 case 'corners':section(47,47,5,4);section(438,48,5,4);section(49,261,4,3);section(463,258,4,3);break;
 case 'spiral':
  for(let i=0;i<42;i++){
   const a=i*.34,r=43+i*3.1;
   add(320+Math.cos(a)*r*1.47,200+Math.sin(a)*r*.89,i%7===2?'relay':'dot',4);
  }break;
 case 'pockets':section(57,79,5,4);section(450,79,5,4);section(261,257,4,3);relay(249,155);relay(320,214);relay(405,152);break;
 case 'glass':grid(51,65,6,6,35,(i,j)=>i===5&&j%2===0?'insulator':i===3&&j===3?'relay':'dot');grid(420,66,5,6,35,(i,j)=>i===0&&j%2===0?'insulator':i===2&&j===3?'relay':'dot');line(319,64,7,0,44,()=> 'insulator');break;
 case 'compass':
  section(56,151,4,3);section(474,151,4,3);section(266,46,4,3);section(266,278,4,3);
  for(const [x,y] of [[222,185],[320,155],[422,185],[320,241]])add(x,y,'insulator');break;
 case 'channel':section(53,50,6,4);section(407,215,6,4);section(274,154,3,2);line(113,267,5,32,0,()=> 'insulator');break;
 case 'orchard':section(51,59,5,3);section(253,191,5,4);section(450,54,5,3);line(69,331,5,34,0);line(435,331,5,34,0);break;
 }
 return {pts,boss};
}
function board(round,seed,trial=false){
 let pts=[], rand=rng((seed|0)+round*7919), boss=null;
 const add=(x,y,kind='dot',j=7)=>{let dx=(rand()-.5)*j,dy=(rand()-.5)*j;pts.push({id:pts.length,x:Math.round(x+dx),y:Math.round(y+dy),kind,lit:false});};
 const grid=(x,y,c,r,d,k=()=> 'dot')=>{for(let j=0;j<r;j++)for(let i=0;i<c;i++)add(x+i*d+(j%2)*9,y+j*d,k(i,j));};
 if(trial){grid(86,86,4,4,44,(i,j)=>i===3&&j===2?'relay':'dot');grid(418,161,4,4,43,(i,j)=>i===0&&j===2?'relay':'dot');add(300,167,'insulator',0);add(340,167,'insulator',0);return{pts,boss};}
 switch(round){
 case 1: grid(225,125,5,4,43,(i,j)=>i===2&&j===2?'relay':'dot');add(138,106);add(505,285);break;
 case 2: grid(83,94,4,4,46,(i,j)=>i===3&&j===1?'relay':'dot');grid(399,149,4,4,48,(i,j)=>i===0&&j===2?'relay':'dot');add(315,191,'relay');break;
 case 3: for(let i=0;i<13;i++){if(i===6){add(301,177,'relay');continue;}const x=63+i*41,y=191+Math.sin(i*.65)*53; add(x,y,i%4===1?'relay':'dot');add(x,y+45); if(i%2===0)add(x,y-43);}break;
 case 4: case 8: {
 const final=round===8;boss={x:320,y:195,hp:final?3:2,max:final?3:2};
 const count=final?4:3;
 for(let i=0;i<count;i++){
  let angle=(.08+i/count)*Math.PI*2;
  for(let j=0;j<(final?4:3);j++){const d=63+j*43;for(let k=-1;k<=1;k++){const shift=k*30;add(320+Math.cos(angle)*d-Math.sin(angle)*shift,195+Math.sin(angle)*d*.83+Math.cos(angle)*shift,j===0&&k===0?'relay':(final&&j===2&&k===-1?'insulator':'dot'));}}
 }
 if(final){add(107,70);add(528,94);add(525,336);add(103,322);}break;}
 case 5: grid(49,73,4,6,41,(i,j)=>i===3?'insulator':'dot');grid(439,82,4,6,41,(i,j)=>i===0?'insulator':'dot');for(let j=0;j<5;j++)add(320,86+j*49,'insulator');break;
 case 6: grid(50,86,5,6,40,(i,j)=>i===4&&j===2?'relay':'dot');grid(440,86,5,6,40,(i,j)=>i===0&&j===2?'relay':'dot');add(324,166,'relay',0);break;
 case 7: grid(60,70,4,5,40,(i,j)=>i===1&&j===2?'relay':'dot');grid(455,75,4,5,40,(i,j)=>i===0&&j%2===1?'insulator':i===2&&j===2?'relay':'dot');grid(274,290,3,3,35,(i,j)=>j===0?'insulator':'dot');break;
 }
 return {pts,boss};
}
const power=(s,k)=>s.mods[k]||0;
const sparkRadius=s=>70+power(s,'bloom')*15+(s.starter==='wide'?16:s.starter==='relay'?-12:0)+(s.temp==='overdrive'?18:0);
const linkRadius=(s,p)=>p.kind==='insulator'?0:55+power(s,'reach')*8+(s.starter==='relay'?9:s.starter==='wide'?-7:0)+(p.kind==='relay'?27+19*power(s,'echo')+(s.temp==='jumper'?24:0):0);
const aim=(s,x,y)=>s.pts.filter(p=>!p.lit&&Math.hypot(p.x-x,p.y-y)<=sparkRadius(s));
function fresh(seed,starter='steady',mode='run'){
 const s={version:1,seed:seed>>>0,starter:starters[starter]?starter:'steady',mode,round:1,hull:3,mods:{},phase:'aim',best:0,perfect:0,points:0};return setup(s);
}
const baseSparks=s=>s.mode==='trial'?3:stageFor(s)[3];
function setup(s){
 Object.assign(s,s.mode==='endless'&&s.round>TOTAL?deepBoard(s):board(s.round,s.seed,s.mode==='trial'),{phase:'aim',moves:baseSparks(s)+power(s,'ammo')+(s.temp==='reserve'?1:0),popped:0,shots:0,blankShots:0,offer:[]});
 s.goal=s.mode==='trial'?30:stageFor(s)[2];return s;
}
function coreTarget(s){
 const b=s.boss;if(!b?.hp)return null;
 if(b.variant){
  if(b.hp===b.max)return {x:b.x,y:b.y,name:'core',direct:0};
  const [x,y,name,label,direct]=deepBosses[b.variant][b.max-b.hp-1];
  return {x,y,name,label,direct:direct+power(s,'power')*12,chainable:false};
 }
 if(s.round!==TOTAL||b.hp===b.max)return {x:b.x,y:b.y,name:'core',direct:b.hp<b.max?30:0};
 const first=b.hp===2;
 return {x:first?172:468,y:first?260:125,name:first?'left fuse':'right fuse',label:first?'A':'B',direct:42+power(s,'power')*20};
}
function trace(s,x,y){
 if(s.phase!=='aim'||s.moves<=0||!Number.isFinite(x)||!Number.isFinite(y))return null;
 const hit=new Map(), waves=[];let frontier=aim(s,x,y).map(p=>({p,from:{x,y},depth:0}));
 const target=coreTarget(s);
 let boss=target?.direct&&Math.hypot(x-target.x,y-target.y)<=target.direct?{from:{x,y},depth:0,target}:null;
 while(frontier.length){
  let current=frontier.filter(({p})=>!hit.has(p.id));frontier=[];
  for(const item of current){
   const {p,depth}=item;if(hit.has(p.id))continue;hit.set(p.id,item);(waves[depth]??=[]).push(item);
   const r=linkRadius(s,p);
   if(target&&!boss&&target.chainable!==false&&r>0&&Math.hypot(p.x-target.x,p.y-target.y)<=r+12)boss={from:p,depth:depth+1,target};
   if(!r)continue;
   for(const q of s.pts)if(!q.lit&&!hit.has(q.id)&&Math.hypot(p.x-q.x,p.y-q.y)<=r)frontier.push({p:q,from:p,depth:depth+1});
  }
 }
 return {x,y,waves,boss,count:hit.size};
}
function offer(s){
 if(s.round===1)return ['bloom','reach','ammo'];
 const r=rng(s.seed+s.round*9511);
 const upgradesAvailable=Object.keys(upgrades).filter(k=>((k!=='armor'||s.hull<3)&&(k!=='power'||s.round>=3)&&(power(s,k)<(k==='power'?1:2))));
 const shuffle=values=>values.map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);
 if(s.mode!=='endless'||s.round<TOTAL)return shuffle(upgradesAvailable).slice(0,3);
 const available=shuffle(upgradesAvailable.filter(k=>k!=='armor'||s.boss));
 // Offer permanent improvements while possible, and never leave a late draft empty.
 // Hull is repaired only at deep boss checkpoints, so mistakes can accumulate into a loss.
 if(s.boss&&s.hull<3)available.splice(0,available.length,'armor',...available.filter(k=>k!=='armor'));
 return [...available.slice(0,2),...shuffle(Object.keys(temporary))].slice(0,3);
}
function apply(s,t){
 if(!t||s.phase!=='aim')return false;
 s.moves--;s.shots++;s.best=Math.max(s.best,t.count);
 for(const wave of t.waves)for(const {p} of wave)if(!s.pts[p.id].lit){s.pts[p.id].lit=true;s.popped++;}
 if(!t.count&&!t.boss)s.blankShots=(s.blankShots||0)+1;
 if(t.boss&&s.boss?.hp)s.boss.hp=Math.max(0,s.boss.hp-1-((s.round===TOTAL||s.boss.variant)?0:power(s,'power')));
 if(s.popped>=s.goal&&!(s.boss?.hp>0)){
  const perfect=s.popped===s.pts.length;
  if(s.mode==='trial'&&s.moves&&!perfect&&s.shots<(s.par??2))return true;
  if(perfect)s.perfect++;
  const ticket=s.temp==='wager'&&!s.blankShots&&s.shots<=baseSparks(s)?18:0;
  s.points+=s.popped+5*Math.max(0,baseSparks(s)-s.shots)+(perfect?12:0)+ticket;
  if(s.mode==='trial')s.phase='won';
  else if(s.round===TOTAL&&s.mode!=='endless')s.phase='won';
  else {s.phase='reward';s.offer=offer(s);}
 }else if(s.moves===0){
  if(s.mode==='trial'){s.phase='lost';return true;}
  s.hull--;s.phase=s.hull?'retry':'lost';
 }
 return true;
}
function select(s,k){
 if(s.phase!=='reward'||!s.offer.includes(k))return false;
 if(s.mode==='endless')s.temp=temporary[k]?k:null;
 if(k==='armor')s.hull=Math.min(3,s.hull+1);else if(!temporary[k])s.mods[k]=power(s,k)+1;
 s.round++;setup(s);return true;
}
function retry(s){if(s.phase!=='retry')return false;setup(s);return true;}
return{W,H,TOTAL,stages,stageFor,upgrades:{...upgrades,...temporary},starters,fresh,setup,trace,apply,select,retry,sparkRadius,linkRadius,aim,coreTarget,baseSparks};
});
