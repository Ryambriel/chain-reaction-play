'use strict';
const R=window.Reaction, $=id=>document.getElementById(id), cv=$('field'), ctx=cv.getContext('2d'), light=['#81f5d0','#ffb45e','#c8a6ff','#ceff71'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, key='chain-reaction-playtest-v1';
let audio=null, sound=false, lastTone=-9999, pop=[], float=[], pointer=null, needPaint=true, won=false, blocked=false, resetting=false;
function getSave(){try{return localStorage.getItem(key)}catch{blocked=true;return null}}
const s=R.restore(getSave());let lab=new R.Lab(s,Math.random,events);
function save(){if(resetting)return;try{localStorage.setItem(key,JSON.stringify(s))}catch{blocked=true;$('save').textContent='Saving unavailable in this browser.'}}
function tone(hz,volume,time,type='sine'){if(!sound||!audio||audio.state!=='running')return;const a=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;a.type=type;a.frequency.setValueAtTime(hz,t);a.frequency.exponentialRampToValueAtTime(hz*.75,t+time);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+time);a.connect(g);g.connect(audio.destination);a.start(t);a.stop(t+time+.01);}
function events(k,v){
 needPaint=true;
 if(k==='spark'){if(!reduced){for(let i=0;i<10;i++)burst(v.x,v.y,3)}tone(155,.12,.24,'triangle');}
 if(k==='hit'){if(!reduced){for(let i=0;i<4&&pop.length<390;i++)burst(v.p.x,v.p.y,v.p.kind)}if(v.p.kind&&float.length<16)float.push({x:v.p.x,y:v.p.y,age:0,text:'+'+v.value,color:light[v.p.kind]});if(lab.time-lastTone>.045){tone(Math.min(900,245+15*v.count),.045,.14);lastTone=lab.time;}}
 if(k==='chain'){
  const prev=v.previous;
  if(v.mode==='manual'||v.stage>prev){$('cue').textContent=v.stage>prev&&v.stage<3?R.GOALS[v.stage].chamber+' unlocked.':v.count?v.count+' hit · +'+v.reward+' charge':'No particles hit. Aim at a tighter cluster.'; }
  if(v.stage===3&&prev<3&&!won){won=true;$('summary').textContent='You hit '+s.hits.toLocaleString()+' particles and built a '+s.best+'-particle chain.';if(!$('finish').open)$('finish').showModal();}
  save();
 }
}
const TAU=2*Math.PI;
function burst(x,y,kind){const a=Math.random()*TAU,k=35+Math.random()*110;pop.push({x,y,vx:Math.cos(a)*k,vy:Math.sin(a)*k,age:0,life:.22+Math.random()*.45,kind});}
function fit(){const {width,height}=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(width<1||height<1)return;cv.width=Math.round(width*d);cv.height=Math.round(height*d);ctx.setTransform(d,0,0,d,0,0);lab.resize(width,height);}
new ResizeObserver(fit).observe(cv);fit();
const upgrades=R.UP.map(u=>{
 const b=document.createElement('button');b.className='up';b.type='button';b.dataset.upgrade=u[0];
 b.innerHTML='<i>'+u[1]+'</i><span><strong>'+u[2]+'</strong><small></small></span><span class="price"><strong></strong><small></small></span>';
 b.onclick=()=>{if(R.buy(s,u[0])){$('cue').textContent=u[2]+' upgraded to level '+s.levels[u[0]]+'.';tone(540,.055,.19,'triangle');save();renderHUD();}};$('upgrades').append(b);return [u,b,b.querySelectorAll('small'),b.querySelector('.price strong')];
});
function renderHUD(){
 const g=R.GOALS[s.stage], fmt=n=>n.toLocaleString();
 $('credits').textContent=fmt(s.money);$('best').textContent=fmt(s.best);$('hits').textContent=fmt(s.hits);
 $('chapter').textContent=g.name;$('chamber').textContent=g.chamber;$('target').textContent=g.hits?fmt(s.hits)+' / '+fmt(g.hits)+' hits':'Playtest complete';$('next').textContent=g.hits?'Best chain '+s.best+' / '+g.best+' · '+g.guide:g.guide;
 $('progress').value=g.hits?100*(Math.min(1,s.hits/g.hits)+Math.min(1,s.best/g.best))/2:100;
 $('chain').textContent=lab.chain?(lab.chain.count?lab.chain.count+' IN CHAIN':'SPARKING…'):lab.time<lab.last?'RECHARGING…':'FIELD READY';
 $('pulse').disabled=Boolean(lab.chain)||lab.time<lab.last;
 for(const [u,b,small,amount] of upgrades){const l=s.levels[u[0]],lock=!R.unlocked(s,u[0]),max=l===u[6],cost=R.price(s,u);small[0].textContent=lock?(u[0]==='nova'?'Unlock the Nova chamber.':'Unlock the Prism chamber.'):u[3];amount.textContent=lock?'LOCK':max?'MAX':cost.toLocaleString();small[1].textContent='LV '+l;b.disabled=lock||max||s.money<cost;}
 needPaint=false;
}
function ignite(x,y){if(lab.spark(x,y)){ $('tutorial').hidden=true;needPaint=true;save();}}
function smart(){ignite(...lab.cluster());}
$('tutorial').hidden=s.shots>0;$('first').onclick=smart;$('pulse').onclick=smart;
cv.addEventListener('pointerdown',e=>{if(e.button>0)return;const r=cv.getBoundingClientRect();ignite(e.clientX-r.left,e.clientY-r.top);});
cv.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=cv.getBoundingClientRect();pointer=[e.clientX-r.left,e.clientY-r.top];});
cv.addEventListener('pointerleave',()=>{pointer=null;});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&!$('finish').open&&!e.target.closest('button,input,textarea,select,dialog')){e.preventDefault();smart();}});
$('sound').onclick=async()=>{sound=!sound;if(sound){try{audio??=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();tone(440,.07,.2);}catch{sound=false;}}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);};
$('reset').onclick=()=>{if(confirm('Wipe this device’s prototype progress?')){resetting=true;try{localStorage.removeItem(key)}catch{}location.reload();}};
$('endless').onclick=()=>$('finish').close();window.addEventListener('pagehide',save);
function circle(x,y,r){ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);}
function draw(dt){
 const {w,h}=lab;if(!w)return;
 ctx.fillStyle='#0a1318';ctx.fillRect(0,0,w,h);ctx.fillStyle='#23383c';ctx.globalAlpha=.65;for(let x=14;x<w;x+=24)for(let y=14;y<h;y+=24)ctx.fillRect(x,y,1,1);ctx.globalAlpha=1;
 if(pointer&&!lab.chain&&!reduced){ctx.strokeStyle='#ceff7155';ctx.setLineDash([4,5]);circle(...pointer,lab.radius());ctx.stroke();ctx.setLineDash([]);}
 for(const p of lab.p){const base=p.kind?4.2:2.8;ctx.globalAlpha=.11;ctx.fillStyle=light[p.kind];circle(p.x,p.y,base*2.7);ctx.fill();ctx.globalAlpha=.82+.16*Math.sin(p.seed+lab.time*3);circle(p.x,p.y,base);ctx.fill();if(p.kind){ctx.fillStyle='#fff';ctx.globalAlpha=.7;circle(p.x-.6,p.y-.7,1.3);ctx.fill()}}ctx.globalAlpha=1;
 for(const a of lab.waves){const q=Math.min(1,a.age/a.duration),radius=a.r*(1-(1-q)**2),color=light[a.kind<0?3:a.kind];circle(a.x,a.y,radius);ctx.fillStyle=color;ctx.globalAlpha=(1-q)*(reduced?.07:.20);ctx.fill();ctx.strokeStyle=color;ctx.globalAlpha=(1-q)*.7;ctx.lineWidth=a.kind<0?2:1.2;ctx.stroke();}ctx.globalAlpha=1;
 for(const a of pop){a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;ctx.globalAlpha=Math.max(0,1-a.age/a.life);ctx.fillStyle=light[a.kind];circle(a.x,a.y,1.6);ctx.fill()}pop=pop.filter(a=>a.age<a.life);ctx.globalAlpha=1;
 ctx.font='bold 12px monospace';for(const a of float){a.age+=dt;ctx.globalAlpha=Math.max(0,1-a.age/.55);ctx.fillStyle=a.color;ctx.fillText(a.text,a.x+4,a.y-a.age*29);}float=float.filter(x=>x.age<.55);ctx.globalAlpha=1;
}
let last=performance.now(),hudTime=0,readyState=true;function loop(now){const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;if(!document.hidden&&!$('finish').open){lab.step(dt);const ready=!lab.chain&&lab.time>=lab.last;if(ready!==readyState){readyState=ready;needPaint=true;}draw(dt);hudTime+=dt;if(needPaint&&hudTime>.06){renderHUD();hudTime=0;}}requestAnimationFrame(loop)}
if(blocked)$('save').textContent='Saving unavailable in this browser.';renderHUD();requestAnimationFrame(loop);
