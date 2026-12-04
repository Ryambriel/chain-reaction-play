'use strict';
(function(root){
const BOARDS=[
 {name:'Spool',count:26,goal:.42,spots:[[.27,.37],[.49,.52],[.70,.62]],ink:'#24261d'},
 {name:'Crosswind',count:35,goal:.51,spots:[[.28,.30],[.68,.30],[.49,.52],[.29,.73],[.68,.72]],ink:'#28231d'},
 {name:'Twin Dial',count:47,goal:.60,spots:[[.23,.49],[.43,.57],[.59,.44],[.77,.53]],ink:'#22251e'},
 {name:'Slipstream',count:60,goal:.67,spots:[[.22,.65],[.38,.56],[.53,.43],[.69,.37],[.79,.59]],ink:'#282120'},
 {name:'Overflow',count:78,goal:.77,spots:[[.25,.32],[.74,.31],[.52,.48],[.26,.70],[.74,.70]],ink:'#28251b'}
];
const UP=[
 {key:'radius',name:'Radius',base:12,grow:1.85,max:5,note:'Wider blast on the initial spark.'},
 {key:'power',name:'Afterburn',base:21,grow:1.92,max:5,note:'Every particle passes on a wider blast.'},
 {key:'density',name:'Density',base:26,grow:1.84,max:5,note:'Adds particles along gaps in each board.'},
 {key:'echo',name:'Echo',base:48,grow:2.2,max:3,at:1,note:'Gold particles fire a second, wider ring.'},
 {key:'auto',name:'Auto spark',base:88,grow:1,max:1,at:2,note:'Optional: start and repeat boards hands-free.'},
 {key:'split',name:'Splitter',base:125,grow:2.1,max:3,at:3,note:'More purple particles fork into two sparks.'}
];
const rngSeed=n=>()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fresh=()=>({v:2,bank:0,board:0,rounds:0,best:Array(5).fill(0),cleared:Array(5).fill(false),l:Object.fromEntries(UP.map(u=>[u.key,0]))});
function highest(s){const n=s.cleared.findIndex(x=>!x);return n<0?4:n}
function restore(raw){
 const s=fresh();try{const o=JSON.parse(raw);if(o?.v!==2)return s;
 for(const k of ['bank','rounds'])if(Number.isFinite(o[k]))s[k]=clamp(Math.floor(o[k]),0,1e9);
 for(let i=0;i<5;i++){s.best[i]=Number.isFinite(o.best?.[i])?clamp(o.best[i],0,100):0;s.cleared[i]=(i===0||s.cleared[i-1])&&o.cleared?.[i]===true;}
 for(const u of UP)if(Number.isFinite(o.l?.[u.key]))s.l[u.key]=clamp(Math.floor(o.l[u.key]),0,u.max);
 if(Number.isInteger(o.board))s.board=clamp(o.board,0,highest(s));}catch{}return s;
}
const cost=(s,u)=>Math.round(u.base*u.grow**s.l[u.key]);
function buy(s,key){const u=UP.find(x=>x.key===key);if(!u||s.l[key]>=u.max||highest(s)<(u.at||0)||s.bank<cost(s,u))return false;s.bank-=cost(s,u);s.l[key]++;return true}
class Round{
 constructor(s,seed,emit=()=>{}){this.s=s;this.b=BOARDS[s.board];this.rng=rngSeed(seed);this.emit=emit;this.p=[];this.waves=[];this.waiting=[];this.mode='aim';this.age=0;this.n=0;this.chainDepth=0;this.w=0;this.h=0;}
 scale(){return Math.sqrt(this.w*this.h/(440*470))}
 radius(){return (52+this.s.l.radius*7)*this.scale()}
 resize(w,h){
 if(w<75||h<75)return;
 if(this.w){const sx=w/this.w,sy=h/this.h;for(const o of [...this.p,...this.waves,...this.waiting]){o.x*=sx;o.y*=sy;if(o.r)o.r*=Math.sqrt(sx*sy)}this.w=w;this.h=h;return}
 this.w=w;this.h=h;
 const S=this.b.spots,L=this.s.l;this.total=this.b.count+L.density*5;
 for(let i=0;i<this.total;i++){
  const rand=this.rng,spot=S[i%S.length],scatter=i<this.b.count?.165:.24,dx=(rand()+rand()-1)*scatter,dy=(rand()+rand()-1)*scatter;
  const x=clamp(spot[0]+dx,.05,.95)*w,y=clamp(spot[1]+dy,.09,.91)*h;
  let kind=0;if(this.s.board>0&&i%Math.max(4,9-L.echo)===1)kind=1;if(this.s.board>1&&i%Math.max(5,12-L.split*2)===3)kind=2;
  const dir=rand()*Math.PI*2,speed=(12+this.s.board*4+rand()*16)*this.scale();
  this.p.push({x,y,vx:Math.cos(dir)*speed,vy:Math.sin(dir)*speed,kind});
 }
 }
 wave(x,y,r,kind,depth,delay=0){const o={x,y,r,kind,depth,age:0,duration:depth===0?.47:.44,delay};(delay?this.waiting:this.waves).push(o)}
 fire(x,y){if(this.mode!=='aim'||!this.total)return false;this.mode='chain';this.wave(x,y,this.radius(),3,0);this.emit('fire',{x,y});return true}
 anchor(){
 let best=this.p[0],high=-Infinity;
 for(const a of this.p){let n=0;for(const p of this.p)if(Math.hypot(p.x-a.x,p.y-a.y)<this.radius()*.88)n+=p.kind===1?1.4:1;if(n>high){best=a;high=n}}
 return best||{x:this.w/2,y:this.h/2};
 }
 step(dt){
 if(!this.total||this.mode==='done')return;
 this.age+=dt;
 for(const p of this.p){
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x<9||p.x>this.w-9){p.vx*=-1;p.x=clamp(p.x,9,this.w-9)}
  if(p.y<26||p.y>this.h-10){p.vy*=-1;p.y=clamp(p.y,26,this.h-10)}
 }
 if(this.mode!=='chain')return;
 const next=[];
 this.waiting=this.waiting.filter(o=>{o.delay-=dt;if(o.delay>0)return true;this.waves.push(o);return false});
 for(const a of this.waves){
  a.age+=dt;const q=clamp(a.age/a.duration,0,1),r=a.r*(1-(1-q)**2.1);
  for(let i=this.p.length-1;i>=0;i--){
   const p=this.p[i];if((p.x-a.x)**2+(p.y-a.y)**2>r*r)continue;
   this.p.splice(i,1);this.n++;const depth=a.depth+1;this.chainDepth=Math.max(depth,this.chainDepth);
   const rr=(37+this.s.l.power*8)*this.scale();
   next.push([p.x,p.y,rr,p.kind,depth]);
   if(p.kind===1)next.push([p.x,p.y,rr*(1.31+this.s.l.echo*.13),1,depth,.12]);
   if(p.kind===2){
    const d=this.rng()*Math.PI*2,shift=rr*.61;
    for(const side of [-1,1])next.push([clamp(p.x+Math.cos(d)*shift*side,5,this.w-5),clamp(p.y+Math.sin(d)*shift*side,5,this.h-5),rr*.72,2,depth,.1]);
   }
   this.emit('hit',{p,n:this.n,depth});
  }
 }
 this.waves=this.waves.filter(a=>a.age<a.duration);
 for(const p of next)this.wave(...p);
 if(!this.waves.length&&!this.waiting.length)this.finish();
 }
 finish(){
  if(this.mode!=='chain')return;
  this.mode='done';
  const i=this.s.board,pct=Math.round(this.n/this.total*100),clear=this.n>=Math.ceil(this.total*this.b.goal),first=clear&&!this.s.cleared[i],newBest=pct>this.s.best[i];
  const payout=this.n+(first?Math.round(this.total*.58):0)+(this.n===this.total?Math.ceil(this.total*.18):0);
  this.s.bank+=payout;this.s.best[i]=Math.max(pct,this.s.best[i]);this.s.rounds++;if(clear)this.s.cleared[i]=true;
  this.emit('done',{pct,clear,first,newBest,payout,n:this.n,total:this.total,depth:this.chainDepth});
 }
}
const api={BOARDS,UP,rngSeed,fresh,highest,restore,cost,buy,Round};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CR=api;
})(globalThis);
