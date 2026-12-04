'use strict';
(function(root){
const UP=[
 ['reach','◉','Blast radius','Bigger sparks reach more neighbours.',22,1.69,8],
 ['density','⠿','Particle density','More targets in the chamber.',32,1.66,8],
 ['yield','✦','Charge yield','Earn more per particle destroyed.',52,1.74,7],
 ['auto','⟳','Auto spark','Ignites clusters while you watch.',115,1.72,5],
 ['nova','✺','Nova catalyst','More orange particles with wide blasts.',195,1.78,5],
 ['prism','◇','Prism matrix','More purple particles worth triple charge.',330,1.73,4]
];
const GOALS=[
 {name:'01 / FIRST SPARK',chamber:'SEED CHAMBER',hits:50,best:8,guide:'Unlock orange Nova particles.'},
 {name:'02 / RUNAWAY',chamber:'NOVA CHAMBER',hits:320,best:22,guide:'Unlock purple Prism particles.'},
 {name:'03 / CRITICAL MASS',chamber:'PRISM CHAMBER',hits:1050,best:42,guide:'Complete the playtest.'},
 {name:'04 / ENDLESS',chamber:'PRISM CHAMBER',hits:0,best:0,guide:'Keep upgrading and break your record.'}
];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
function fresh(){return {money:0,hits:0,best:0,stage:0,shots:0,levels:Object.fromEntries(UP.map(u=>[u[0],0]))}}
function restore(raw){
 const s=fresh();try{const o=JSON.parse(raw);if(!o||typeof o!=='object') return s;
 for(const k of ['money','hits','best','shots']) if(Number.isFinite(o[k])) s[k]=clamp(Math.floor(o[k]),0,1e12);
 for(const u of UP){const n=o.levels?.[u[0]];if(Number.isFinite(n))s.levels[u[0]]=clamp(Math.floor(n),0,u[6]);}
 promote(s); }catch{}return s;
}
function promote(s){while(s.stage<3&&s.hits>=GOALS[s.stage].hits&&s.best>=GOALS[s.stage].best)s.stage++;return s.stage}
const price=(s,u)=>Math.round(u[4]*u[5]**s.levels[u[0]]);
const unlocked=(s,k)=>k==='nova'?s.stage>=1:k==='prism'?s.stage>=2:true;
function buy(s,key){const u=UP.find(x=>x[0]===key);if(!u||!unlocked(s,key)||s.levels[key]>=u[6]||s.money<price(s,u))return false;s.money-=price(s,u);s.levels[key]++;return true}
class Lab{
 constructor(state=fresh(),rng=Math.random,emit=()=>{}){this.s=state;this.rng=rng;this.emit=emit;this.w=0;this.h=0;this.p=[];this.waves=[];this.last=0;this.time=0;this.auto=0;this.cursor=0;this.serial=0;this.chain=null;this.respawn=0;}
 capacity(){return Math.min(170,Math.round(clamp(this.w*this.h/4100,30,72)+this.s.levels.density*7+Math.min(this.s.stage,2)*9))}
 scale(){return clamp(Math.sqrt(this.w*this.h/210000),.68,1.25)}
 radius(){return (45+this.s.levels.reach*6)*this.scale()}
 resize(w,h){if(!w||!h)return;if(this.w)for(const p of this.p){p.x=p.x*w/this.w;p.y=p.y*h/this.h}this.w=w;this.h=h;if(!this.p.length){for(let i=0;i<this.capacity();i++)this.spawn();}}
 spawn(){const r=this.rng,t=r()*Math.PI*2,v=12+r()*28;
 const roll=r();const prism=this.s.stage>=2?.09+this.s.levels.prism*.023:0,nova=this.s.stage>=1?.15+this.s.levels.nova*.025:0;
 this.p.push({x:12+r()*(this.w-24),y:17+r()*(this.h-34),vx:Math.cos(t)*v,vy:Math.sin(t)*v,kind:roll<prism?2:roll<prism+nova?1:0,seed:r()*6.283});}
 cluster(){if(!this.p.length)return [this.w*.5,this.h*.5];let pick=this.p[0],max=-1;for(const p of this.p){let n=0;for(const o of this.p)if((p.x-o.x)**2+(p.y-o.y)**2<(this.radius()*.93)**2)n+=o.kind===1?1.6:1;if(n>max){max=n;pick=p}}return [pick.x,pick.y]}
 spark(x,y,mode='manual'){if(!this.w||this.chain||this.time<this.last)return false;
 this.chain={count:0,reward:0,mode};if(mode==='manual')this.s.shots++;
 this.wave(x,y,this.radius(),-1);this.emit('spark',{x,y});return true}
 wave(x,y,r,kind){this.waves.push({x,y,r,kind,age:0,duration:kind<0?.37:.32});}
 step(dt){
 this.time+=dt;
 for(const p of this.p){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<7||p.x>this.w-7){p.vx*=-1;p.x=clamp(p.x,7,this.w-7)}if(p.y<8||p.y>this.h-8){p.vy*=-1;p.y=clamp(p.y,8,this.h-8)}}
 if(this.chain){
  let newWaves=[];
  for(const a of this.waves){a.age+=dt;const q=Math.min(1,a.age/a.duration);const effect=a.r*(1-(1-q)**2);
   for(let i=this.p.length-1;i>=0;i--){const p=this.p[i];if((p.x-a.x)**2+(p.y-a.y)**2>effect**2)continue;
    this.p.splice(i,1);const value=(p.kind===2?3:1)*(1+this.s.levels.yield);this.s.money+=value;this.s.hits++;this.chain.count++;this.chain.reward+=value;this.s.best=Math.max(this.s.best,this.chain.count);
    newWaves.push([p.x,p.y,this.radius()*(p.kind===1?1.58:p.kind===2?1.03:.81),p.kind]);this.emit('hit',{p,value,count:this.chain.count});
   }
  }
  this.waves=this.waves.filter(a=>a.age<a.duration);for(const w of newWaves)this.wave(...w);
  if(!this.waves.length){const result=this.chain;this.chain=null;const old=this.s.stage;promote(this.s);this.last=this.time+.24;this.emit('chain',{...result,stage:this.s.stage,previous:old});}
 }else{
  this.respawn+=dt;if(this.respawn>.035){this.respawn=0;for(let i=0;i<4&&this.p.length<this.capacity();i++)this.spawn();}
  if(this.s.levels.auto){this.auto+=dt;if(this.auto>=Math.max(1.1,4.7-.68*this.s.levels.auto)&&this.p.length>=this.capacity()*.83){if(this.spark(...this.cluster(),'auto'))this.auto=0;}}
 }
 }
}
const api={UP,GOALS,fresh,restore,promote,price,unlocked,buy,Lab};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Reaction=api;
})(globalThis);
