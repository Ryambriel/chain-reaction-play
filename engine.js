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
 power:['Resonant Coil','Breaks 2 Gatekeeper plates per hit. The final core’s fuses are easier to hit.']
};
const starters={
 steady:['Standard','Balanced starting spark and chain reach.'],
 wide:['Flare','Wider starting spark, shorter chains. Unlocked by beating the Gatekeeper.'],
 relay:['Threader','Smaller starting spark, longer chains. Unlocked by finishing a run.']
};
function rng(n){return()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296;};}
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
const sparkRadius=s=>70+power(s,'bloom')*15+(s.starter==='wide'?16:s.starter==='relay'?-12:0);
const linkRadius=(s,p)=>p.kind==='insulator'?0:55+power(s,'reach')*8+(s.starter==='relay'?9:s.starter==='wide'?-7:0)+(p.kind==='relay'?27+19*power(s,'echo'):0);
const aim=(s,x,y)=>s.pts.filter(p=>!p.lit&&Math.hypot(p.x-x,p.y-y)<=sparkRadius(s));
function fresh(seed,starter='steady',mode='run'){
 const s={version:1,seed:seed>>>0,starter:starters[starter]?starter:'steady',mode,round:1,hull:3,mods:{},phase:'aim',best:0,perfect:0,points:0};return setup(s);
}
const baseSparks=s=>s.mode==='trial'?3:stages[s.round-1][3];
function setup(s){
 Object.assign(s,board(s.round,s.seed,s.mode==='trial'),{phase:'aim',moves:baseSparks(s)+power(s,'ammo'),popped:0,shots:0,offer:[]});
 s.goal=s.mode==='trial'?30:stages[s.round-1][2];return s;
}
function coreTarget(s){
 const b=s.boss;if(!b?.hp)return null;
 if(s.round!==TOTAL||b.hp===b.max)return {x:b.x,y:b.y,name:'core',direct:b.hp<b.max?30:0};
 const first=b.hp===2;
 return {x:first?172:468,y:first?260:125,name:first?'left fuse':'right fuse',direct:42+power(s,'power')*20};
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
   if(target&&!boss&&r>0&&Math.hypot(p.x-target.x,p.y-target.y)<=r+12)boss={from:p,depth:depth+1,target};
   if(!r)continue;
   for(const q of s.pts)if(!q.lit&&!hit.has(q.id)&&Math.hypot(p.x-q.x,p.y-q.y)<=r)frontier.push({p:q,from:p,depth:depth+1});
  }
 }
 return {x,y,waves,boss,count:hit.size};
}
function offer(s){
 const r=rng(s.seed+s.round*9511), options=Object.keys(upgrades).filter(k=>((k!=='armor'||s.hull<3)&&(k!=='power'||s.round>=3)&&(power(s,k)<(k==='power'?1:2))));
 return s.round===1?['bloom','reach','ammo']:options.map(k=>[r(),k]).sort((a,b)=>a[0]-b[0]).slice(0,3).map(v=>v[1]);
}
function apply(s,t){
 if(!t||s.phase!=='aim')return false;
 s.moves--;s.shots++;s.best=Math.max(s.best,t.count);
 for(const wave of t.waves)for(const {p} of wave)if(!s.pts[p.id].lit){s.pts[p.id].lit=true;s.popped++;}
 if(t.boss&&s.boss?.hp)s.boss.hp=Math.max(0,s.boss.hp-1-(s.round===TOTAL?0:power(s,'power')));
 if(s.popped>=s.goal&&!(s.boss?.hp>0)){
  const perfect=s.popped===s.pts.length;
  if(s.mode==='trial'&&s.moves&&!perfect&&s.shots<2)return true;
  if(perfect)s.perfect++;
  s.points+=s.popped+5*Math.max(0,baseSparks(s)-s.shots)+(perfect?12:0);
  if(s.mode==='trial')s.phase='won';
  else if(s.round===TOTAL)s.phase='won';
  else {s.phase='reward';s.offer=offer(s);}
 }else if(s.moves===0){
  if(s.mode==='trial'){s.phase='lost';return true;}
  s.hull--;s.phase=s.hull?'retry':'lost';
 }
 return true;
}
function select(s,k){
 if(s.phase!=='reward'||!s.offer.includes(k))return false;
 if(k==='armor')s.hull=Math.min(3,s.hull+1);else s.mods[k]=power(s,k)+1;
 s.round++;setup(s);return true;
}
function retry(s){if(s.phase!=='retry')return false;setup(s);return true;}
return{W,H,TOTAL,stages,upgrades,starters,fresh,setup,trace,apply,select,retry,sparkRadius,linkRadius,aim,coreTarget,baseSparks};
});
