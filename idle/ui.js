'use strict';
const $=id=>document.getElementById(id), E=window.Idle, cv=$('field'), ctx=cv.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, key='chain-reaction-idle-v3';
const ink=['#9edbe2','#f3ba79','#b8a4fa','#eff9ed'];const TAU=2*Math.PI;
let s=E.fresh(), hidden=document.hidden, sound=false,audio=null,lastNote=-9, marks=[], dust=[], backdrop, noteReset=0, lastPaint='',pointer=null;
try{s=E.restore(localStorage.getItem(key))}catch{$('save').textContent='Saving unavailable'};
let field=new E.Field(s,Math.random,fx), w=0,h=0, now=0;
const fmt=n=>n.toLocaleString();
function note(text){$('note').textContent=text;noteReset=now+7}
function save(stamp=!hidden){if(stamp)s.at=Date.now();try{localStorage.setItem(key,JSON.stringify(s))}catch{$('save').textContent='Saving unavailable'}}
function resume(){const paid=E.catchUp(s);if(paid)note('While you were away: +'+fmt(paid)+' charge.');save();}
if(!hidden)resume();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!hidden){save(true);hidden=true;}else if(!document.hidden&&hidden){hidden=false;resume();}});
window.addEventListener('pagehide',()=>{if(!hidden){save(true);hidden=true;}});
window.addEventListener('pageshow',()=>{if(hidden&&!document.hidden){hidden=false;resume();}});
function soundNote(f,v=.03,t=.28){
 if(!sound||audio?.state!=='running')return;
 const a=audio.createOscillator(),g=audio.createGain(),n=audio.currentTime;a.type='sine';a.frequency.setValueAtTime(f,n);g.gain.setValueAtTime(.0001,n);g.gain.linearRampToValueAtTime(v,n+.025);g.gain.exponentialRampToValueAtTime(.0001,n+t);a.connect(g);g.connect(audio.destination);a.start(n);a.stop(n+t+.02);
}
function fx(k,v){
 if(k==='spark'&&!v.auto)soundNote(164,.048,.25);
 if(k==='hit'){
  if(marks.length<120)marks.push({p:v.p,from:v.from,age:0});
  if(!reduced)for(let i=0;i<4&&dust.length<290;i++){const a=Math.random()*TAU,z=15+Math.random()*75;dust.push({x:v.p.x,y:v.p.y,vx:Math.cos(a)*z,vy:Math.sin(a)*z,age:0,life:.35+Math.random()*.4,k:v.p.kind});}
  if(now-lastNote>.10){const degrees=[0,2,5,7,9,12,14,17,19];soundNote(196*2**(degrees[Math.min(v.depth-1,8)]/12));lastNote=now;}
  if(v.unlock)note(v.unlock+' discovered.');
 }
}
function fit(){
 const c=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);
 if(c.width<60||c.height<60)return;
 w=c.width;h=c.height;cv.width=Math.round(w*d);cv.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);field.resize(w,h);
 backdrop=ctx.createRadialGradient(w*.5,h*.43,10,w*.5,h*.43,Math.max(w,h)*.72);
 backdrop.addColorStop(0,'#1e3345');backdrop.addColorStop(1,'#101720');
}
const ups=E.U.map(u=>{
 const b=document.createElement('button');b.className='up';b.dataset.key=u.key;
 const n=document.createElement('strong'),p=document.createElement('span'),d=document.createElement('small');p.className='price';b.append(n,p,d);
 b.onclick=()=>{if(E.buy(s,u.key)){note(u.name+' · level '+s.l[u.key]);soundNote(392,.05);save();paint();}};
 $('upgrades').append(b);return {u,b,n,p,d};
});
function paint(){
 $('auto').value=Math.min(1,field.clock/E.tempo(s));
 const snap=[s.bank,s.best,s.cores,(s.total>=60),(s.total>=300),(s.total>=E.PRESTIGE),...Object.values(s.l)].join(':');
 if(snap!==lastPaint){
 lastPaint=snap;$('bank').textContent=fmt(s.bank);$('best').textContent=fmt(s.best);$('tempo').textContent='Every '+E.tempo(s).toFixed(1)+'s';
 $('mark').textContent=s.total>=300?'SEA GLASS FIELD':s.total>=60?'AMBER FIELD':'DRIFT FIELD';
 for(const {u,b,n,p,d} of ups){const l=s.l[u.key],cost=E.price(s,u),lock=u.requires&&!s.l[u.requires];n.textContent=u.name+(l?' · '+l:'');p.textContent=lock?'LOCK':l===u.max?'MAX':fmt(cost);d.textContent=lock?'Buy '+E.U.find(x=>x.key===u.requires).name.toLowerCase()+' first.':u.note;b.disabled=Boolean(lock)||l===u.max||s.bank<cost;}
 $('core').hidden=s.total<300&&!s.cores;$('core-note').textContent=(s.cores?'Core bonus: ×'+E.multiplier(s)+' charge. ':'')+'Condense after '+fmt(E.PRESTIGE)+' hits. Permanent bonus; field upgrades reset.';$('prestige').disabled=s.total<E.PRESTIGE;
 }
 let high=0;for(const g of field.groups.values())high=Math.max(g.n,high);
 $('chain').textContent=high>1?'CHAIN × '+high:'';
}
function extra(){
 const p=field.aim();if(p)field.spark(p.x,p.y);
}
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){const r=cv.getBoundingClientRect();pointer=[e.clientX-r.left,e.clientY-r.top];}});
cv.addEventListener('pointerleave',()=>{pointer=null;});
cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect();field.spark(e.clientX-r.left,e.clientY-r.top);});
cv.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat){e.preventDefault();extra();}});
$('spark').onclick=extra;
$('quiet').onclick=()=>{const on=document.body.classList.toggle('watching');$('bench').hidden=on;$('quiet').textContent=on?'Show upgrades':'Hide upgrades';$('quiet').setAttribute('aria-pressed',on);};
$('sound').onclick=async()=>{sound=!sound;if(sound){try{audio??=new(window.AudioContext||window.webkitAudioContext)();await audio.resume();soundNote(329,.04)}catch{sound=false}}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);};
$('prestige').onclick=()=>{if(s.total>=E.PRESTIGE&&confirm('Condense your current field into a permanent charge bonus? Current charge and field upgrades reset.')){if(E.prestige(s)){field=new E.Field(s,Math.random,fx);field.resize(w,h);dust=[];marks=[];note('Core formed. Permanent ×'+E.multiplier(s)+' charge.');save();paint();}}};
function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,Math.max(.02,r),0,TAU);}
function draw(dt){
 if(!backdrop)return;
 ctx.globalAlpha=1;ctx.fillStyle=backdrop;ctx.fillRect(0,0,w,h);
 if(pointer){ctx.strokeStyle='#b7cfdf65';ctx.setLineDash([2,5]);circle(...pointer,field.radius()*1.15);ctx.stroke();ctx.setLineDash([]);}
 for(const p of field.p){
  const k=p.kind,alpha=p.wake>field.t?.33:.82;
  ctx.globalAlpha=alpha*.12;ctx.fillStyle=ink[k];circle(p.x,p.y,k?10:7);ctx.fill();
  ctx.globalAlpha=alpha;circle(p.x,p.y,k?3.6:2.5);ctx.fill();
  if(k){ctx.strokeStyle=ink[k];ctx.globalAlpha=alpha*.48;circle(p.x,p.y,6);ctx.stroke();}
 }
 for(const m of marks){
  m.age+=dt;const a=Math.max(0,1-m.age/.58);ctx.strokeStyle=ink[m.p.kind];ctx.globalAlpha=a*.5;ctx.lineWidth=1;ctx.setLineDash([2,5]);ctx.beginPath();ctx.moveTo(m.from.x,m.from.y);ctx.lineTo(m.p.x,m.p.y);ctx.stroke();ctx.setLineDash([]);
  ctx.globalAlpha=a*.8;ctx.fillStyle='#e7f9ff';circle(m.p.x,m.p.y,a*4);ctx.fill();
 }marks=marks.filter(m=>m.age<.58);
 for(const a of field.waves){
  const q=Math.min(1,a.age/a.duration),r=a.r*(1-(1-q)**2),c=ink[a.kind];ctx.fillStyle=c;ctx.strokeStyle=c;ctx.lineWidth=a.depth===0?1.7:1.05;
  ctx.globalAlpha=(1-q)*(reduced?.024:.063);circle(a.x,a.y,r);ctx.fill();ctx.globalAlpha=(1-q)*.72;ctx.stroke();
  if(!reduced){ctx.globalAlpha=(1-q)*.35;circle(a.x,a.y,r*.63);ctx.stroke();}
 }
 for(const d of dust){d.x+=d.vx*dt;d.y+=d.vy*dt;d.age+=dt;ctx.globalAlpha=Math.max(0,1-d.age/d.life)*.8;ctx.fillStyle=ink[d.k];circle(d.x,d.y,1.25);ctx.fill();}
 dust=dust.filter(d=>d.age<d.life);ctx.globalAlpha=1;
}
fit();new ResizeObserver(fit).observe(cv);paint();
let previous=performance.now(),hud=0,autosave=0;
function tick(t){
 const dt=Math.max(0,Math.min(.045,(t-previous)/1000));previous=t;
 if(!hidden){now+=dt;field.step(dt);draw(dt);hud+=dt;autosave+=dt;if(hud>.09){paint();hud=0;}if(autosave>5){save();autosave=0;}if(noteReset&&now>noteReset){$('note').textContent='Watch it run, or tap to add a spark.';noteReset=0;}}
 requestAnimationFrame(tick);
}requestAnimationFrame(tick);
