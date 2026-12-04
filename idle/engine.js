'use strict';
(function(root){
const U=[
 {key:'reach',name:'Wider ripples',cost:13,growth:1.75,max:14,note:'Each spark reaches farther.'},
 {key:'tempo',name:'Quicker sparks',cost:19,growth:1.83,max:14,note:'Less time between auto-sparks.'},
 {key:'density',name:'Denser field',cost:28,growth:1.79,max:15,requires:'reach',note:'More drifting particles to link.'},
 {key:'yield',name:'More charge',cost:43,growth:1.91,max:16,requires:'tempo',note:'Earn more for every particle hit.'}
];
const MAX_AWAY=7200, PRESTIGE=1200, clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const fresh=(now=Date.now())=>({v:3,bank:0,total:0,best:0,auto:0,cores:0,at:now,l:Object.fromEntries(U.map(x=>[x.key,0]))});
const price=(s,u)=>Math.round(u.cost*u.growth**s.l[u.key]);
const tempo=s=>.95+3.55*Math.pow(.82,s.l.tempo);
const multiplier=s=>1+s.cores;
const rate=s=>.55*multiplier(s)*(3.5+s.l.reach*.8+s.l.density*.52)*(1+s.l.yield)*1/tempo(s);
function buy(s,key){const u=U.find(u=>u.key===key);if(!u||(u.requires&&!s.l[u.requires])||s.l[key]>=u.max||s.bank<price(s,u))return false;s.bank-=price(s,u);s.l[key]++;return true}
function prestige(s,now=Date.now()){
 if(s.total<PRESTIGE)return false;
 const next=fresh(now);next.cores=s.cores+Math.floor(Math.sqrt(s.total/PRESTIGE));
 Object.assign(s,next);return true;
}
function catchUp(s,now=Date.now()){
 if(!Number.isFinite(now)||now<=s.at)return 0;
 const elapsed=(now-s.at)/1000;s.at=now;
 if(elapsed<25)return 0;
 const reward=Math.floor(Math.min(MAX_AWAY,elapsed)*rate(s));s.bank+=reward;return reward;
}
function restore(raw,now=Date.now()){
 const s=fresh(now);try{const x=JSON.parse(raw);if(x?.v!==3)return s;
 for(const k of ['bank','total','best','auto','cores','at'])if(Number.isFinite(x[k]))s[k]=clamp(Math.floor(x[k]),0,k==='at'?now:1e12);
 for(const u of U)if(Number.isFinite(x.l?.[u.key]))s.l[u.key]=clamp(Math.floor(x.l[u.key]),0,u.max);
 }catch{}return s;
}
const seeded=n=>()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
class Field{
 constructor(s=fresh(),rng=Math.random,emit=()=>{}){this.s=s;this.rng=rng;this.emit=emit;this.w=0;this.h=0;this.p=[];this.waves=[];this.groups=new Map();this.t=0;this.clock=tempo(s)-.9;this.lastTap=-999;this.serial=0;this.refill=0;}
 scale(){return Math.sqrt(this.w*this.h/182000);}
 radius(){return (55+this.s.l.reach*3.2)*this.scale()}
 capacity(){return 37+this.s.l.density*4}
 resize(w,h){if(w<60||h<60)return;
  if(this.w){const sx=w/this.w,sy=h/this.h;for(const u of [...this.p,...this.waves]){u.x*=sx;u.y*=sy;if(u.r)u.r*=Math.sqrt(sx*sy)}this.w=w;this.h=h;return;}
  this.w=w;this.h=h;for(let i=0;i<this.capacity();i++)this.spawn(true);
 }
 spawn(initial=false){const r=this.rng, a=r()*6.283, v=(11+r()*19)*this.scale(), t=r(), blue=this.s.total>=300, amber=this.s.total>=60;
  this.p.push({x:14+r()*(this.w-28),y:23+r()*(this.h-39),vx:Math.cos(a)*v,vy:Math.sin(a)*v,kind:blue&&t<.08?2:amber&&t<.21?1:0,wake:initial?0:this.t+.65});
 }
 aim(){
  let best=null,n=-1;for(const p of this.p){if(p.wake>this.t)continue;
   let v=0;for(const a of this.p)if(a.wake<=this.t&&(p.x-a.x)**2+(p.y-a.y)**2<(this.radius()*.86)**2)v+=1+(a.kind===1?.3:0);
   if(v>n){n=v;best=p;}
  }return best;
 }
 spark(x,y,auto=false){if(!this.w||(!auto&&this.t-this.lastTap<.45))return false;
  if(!auto)this.lastTap=this.t;else this.s.auto++;
  const g={id:++this.serial,n:0,active:0,from:auto?'auto':'tap'};this.groups.set(g.id,g);
  this.wave(x,y,this.radius()*(auto?1:1.15),3,g,0);this.emit('spark',{x,y,auto});return true;
 }
 wave(x,y,r,kind,g,depth){this.waves.push({x,y,r,kind,g,depth,age:0,duration:kind===3?.55:kind===1?.67:.49});g.active++}
 step(dt){
  if(!this.w||!Number.isFinite(dt)||dt<=0)return;
  this.t+=dt;
  for(const p of this.p){
   p.x+=p.vx*dt;p.y+=p.vy*dt;
   if(p.x<7||p.x>this.w-7){p.x=clamp(p.x,7,this.w-7);p.vx*=-1}
   if(p.y<15||p.y>this.h-8){p.y=clamp(p.y,15,this.h-8);p.vy*=-1}
  }
  this.refill+=dt;
  while(this.refill>.075){this.refill-=.075;if(this.p.length<this.capacity())this.spawn();}
  this.clock+=dt;
  if(this.clock>=tempo(this.s)){
   const p=this.aim();if(p){this.spark(p.x,p.y,true);this.clock=0;}
  }
  const current=this.waves;this.waves=[];
  for(const a of current){
   a.age+=dt;const q=clamp(a.age/a.duration,0,1),r=a.r*(1-(1-q)**2);
   for(let i=this.p.length-1;i>=0;i--){
    const p=this.p[i];if(p.wake>this.t||(p.x-a.x)**2+(p.y-a.y)**2>r*r)continue;
    this.p.splice(i,1);a.g.n++;this.s.best=Math.max(a.g.n,this.s.best);
    const before=this.s.total++; const value=multiplier(this.s)*(1+this.s.l.yield)*(p.kind===2?3:1);this.s.bank+=value;
    this.wave(p.x,p.y,(33+this.s.l.reach*3.8)*this.scale()*(p.kind===1?1.55:1),p.kind,a.g,a.depth+1);
    this.emit('hit',{p,from:{x:a.x,y:a.y},value,depth:a.depth+1,count:a.g.n,unlock:before===59?'Amber echoes':before===299?'Sea glass':''});
   }
   if(a.age<a.duration)this.waves.push(a);else a.g.active--;
  }
  for(const [id,g] of this.groups)if(g.active===0){this.groups.delete(id);this.emit('end',g);}
 }
}
const e={U,MAX_AWAY,PRESTIGE,multiplier,prestige,fresh,price,tempo,rate,buy,catchUp,restore,seeded,Field};if(typeof module!=='undefined'&&module.exports)module.exports=e;else root.Idle=e;
})(globalThis);
