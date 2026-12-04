'use strict';
const $=id=>document.getElementById(id), R=window.CR, cv=$('field'), ctx=cv.getContext('2d');
const key='chain-reaction-v2', colors=['#efe2bc','#ffbf62','#cbb1ed','#ff7451'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let s=R.fresh();try{s=R.restore(localStorage.getItem(key))}catch{$('save').textContent='Saving unavailable'};
let round, end=null, w=0,h=0,px=0,py=0,pointer=null, kb=false, dust=[], traces=[], time=0,lastSound=0,sound=false,audio=null, automate=false, manualHold=false, showResultAt=Infinity,lastPaint='',seed=(Date.now()>>>0), resetting=false;
const fmt=n=>n.toLocaleString();
function save(){if(resetting)return;try{localStorage.setItem(key,JSON.stringify(s))}catch{$('save').textContent='Saving unavailable'}}
function pluck(freq,vol=.06,dur=.23,shape='sine'){
 if(!sound||!audio||audio.state!=='running')return;
 const n=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=shape;o.frequency.setValueAtTime(freq,n);
 o.frequency.exponentialRampToValueAtTime(freq*.87,n+dur);g.gain.setValueAtTime(.001,n);g.gain.linearRampToValueAtTime(vol,n+.014);g.gain.exponentialRampToValueAtTime(.0001,n+dur);
 o.connect(g);g.connect(audio.destination);o.start(n);o.stop(n+dur+.02);
}
function events(k,v){
 if(k==='fire'){$('intro').hidden=true;pluck(122,.09,.30,'triangle')}
 if(k==='hit'){
  traces.push({x:v.p.x,y:v.p.y,color:colors[v.p.kind],age:0});
  if(!reduced)for(let i=0;i<5&&dust.length<300;i++){const a=Math.random()*Math.PI*2, v0=28+Math.random()*115;dust.push({x:v.p.x,y:v.p.y,vx:Math.cos(a)*v0,vy:Math.sin(a)*v0,age:0,life:.24+Math.random()*.36,color:colors[v.p.kind]})}
  if(time-lastSound>.055){const seq=[0,2,5,7,9,12,14,17,19,21];pluck(185*2**(seq[Math.min(seq.length-1,v.depth-1)]/12),.035,.25,'triangle');lastSound=time;}
 }
 if(k==='done'){end=v;showResultAt=time+(reduced?.08:.42);if(v.first){pluck(440,.05,.32,'triangle');pluck(660,.035,.46);}save();}
}
function nextRound(i=s.board){
 s.board=i;end=null;dust=[];traces=[];showResultAt=Infinity;lastPaint='';round=new R.Round(s,(seed+Math.imul(s.rounds+1,174763)+i*2017)>>>0,events);
 round.resize(w,h);$('result').hidden=true;$('bench').hidden=true;$('intro').hidden=s.rounds>0;save();paint();
}
function fit(){
 const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);if(!r.width||!r.height)return;
 w=r.width;h=r.height;cv.width=Math.round(w*d);cv.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);if(round)round.resize(w,h);px=w/2;py=h/2;paint();
}
const tabs=R.BOARDS.map((b,i)=>{
 const t=document.createElement('button');t.textContent=String(i+1).padStart(2,'0');t.setAttribute('aria-label',b.name);t.onclick=()=>{if(i!==s.board&&i<=R.highest(s)&&round.mode!=='chain'){automate=false;nextRound(i)}};$('stages').append(t);return t;
});
const upgrades=R.UP.map(u=>{
 const b=document.createElement('button');b.className='up';b.dataset.key=u.key;
 const a=document.createElement('strong'),p=document.createElement('span'),d=document.createElement('small');a.textContent=u.name;p.className='readout';d.textContent=u.note;b.append(a,p,d);
 b.onclick=()=>{if(R.buy(s,u.key)){save();pluck(550,.045);lastPaint='';paint();}};$('upgrades').append(b);return [u,b,a,p,d];
});
function paint(){
 if(!round)return;
 const i=s.board,r=round,b=R.BOARDS[i], lock=r.mode==='chain', snapshot=[s.bank,i,s.rounds,r.n,r.total,r.mode,s.best[i],automate,...Object.values(s.l)].join('/');
 if(lastPaint===snapshot)return;lastPaint=snapshot;
 $('bank').textContent=fmt(s.bank);$('name').textContent=b.name;$('count').textContent=r.n+' / '+(r.total||b.count);
 $('phase').textContent=lock?'CHAIN LIVE':r.mode==='done'?'ROUND OVER':'ONE SPARK';
 $('goal').textContent=s.cleared[4]&&i===4?'ALL BOARDS CLEARED':'CLEAR '+Math.ceil((r.total||b.count)*b.goal)+' TO UNLOCK'+(i===4?' ENDLESS':'');
 $('personal').textContent='BEST '+s.best[i]+'%';
 for(let j=0;j<tabs.length;j++){const t=tabs[j];t.disabled=j>R.highest(s)||lock;t.setAttribute('aria-current',i===j);}
 for(const [u,btn,a,p,d] of upgrades){const l=s.l[u.key],locked=R.highest(s)<(u.at||0);a.textContent=u.name+(l?' · '+l:'');p.textContent=locked?'LOCK':l>=u.max?'MAX':fmt(R.cost(s,u));d.textContent=locked?'Clear '+R.BOARDS[u.at-1].name+' first.':u.note;btn.disabled=locked||l>=u.max||s.bank<R.cost(s,u);}
 $('loop').hidden=s.l.auto===0;$('loop').textContent=automate?'Auto on':'Auto off';$('loop').setAttribute('aria-pressed',automate);
}
function result(){
 if(!end||time<showResultAt||!$('result').hidden||!$('bench').hidden)return;
 const v=end,last=s.board===4;
 $('verdict').textContent=v.n===v.total?'PERFECT CHAIN':v.first?(last?'FULL CIRCUIT':'BOARD CLEARED'):v.newBest?'PERSONAL BEST':v.n?'CHAIN COMPLETE':'MISFIRE';
 $('score').textContent=v.pct+'%';$('reward').textContent=v.n+' of '+v.total+' linked · +'+v.payout+' charge'+(v.depth>1?' · '+v.depth+' steps':'');
 $('forward').hidden=!(s.board<R.highest(s));$('again').classList.toggle('secondary',!$('forward').hidden);$('again').textContent=v.first&&last?'Play endless':'Play again';$('result').hidden=false;
}
function showBench(show){
 manualHold=show;if(show){automate=false;$('result').hidden=true;}$('bench').hidden=!show;lastPaint='';paint();
 if(show){$('bench').scrollIntoView({block:'nearest'});$('back').focus({preventScroll:true})}else result();
}
function aim(e){
 const rect=cv.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};
}
function spark(pos){if(round?.mode==='aim'&&pos)round.fire(pos.x,pos.y);}
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons){kb=false;pointer=aim(e)}});
cv.addEventListener('pointerdown',e=>{if(e.button!==0||round.mode!=='aim')return;e.preventDefault();kb=false;pointer=aim(e);if(e.pointerType==='mouse')spark(pointer);else cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse'){spark(aim(e));pointer=null}});
cv.addEventListener('pointercancel',()=>{pointer=null});cv.addEventListener('pointerleave',()=>{pointer=null});
cv.addEventListener('keydown',e=>{
 if(round.mode!=='aim')return;
 if(e.code==='Space'||e.code==='Enter'){e.preventDefault();spark(kb?{x:px,y:py}:round.anchor());return}
 const shift=e.shiftKey?28:12;
 const d={ArrowLeft:[-shift,0],ArrowRight:[shift,0],ArrowUp:[0,-shift],ArrowDown:[0,shift]}[e.key];if(d){e.preventDefault();kb=true;px=Math.max(5,Math.min(w-5,px+d[0]));py=Math.max(25,Math.min(h-5,py+d[1]));}
});
$('sound').onclick=async()=>{sound=!sound;if(sound){try{audio??=new(window.AudioContext||window.webkitAudioContext)();await audio.resume();pluck(440)}catch{sound=false}}$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',sound);};
$('loop').onclick=()=>{automate=!automate;manualHold=false;lastPaint='';paint();};
$('again').onclick=()=>{manualHold=false;nextRound();};$('forward').onclick=()=>{manualHold=false;automate=false;nextRound(s.board+1);};$('shop').onclick=()=>showBench(true);$('back').onclick=()=>showBench(false);
$('reset').onclick=()=>{if(confirm('Start over? This resets this playtest only.')){resetting=true;try{localStorage.removeItem(key)}catch{}location.reload()}};
window.addEventListener('pagehide',save);
const TAU=Math.PI*2;
function path(x,y,r){ctx.beginPath();ctx.arc(x,y,Math.max(.01,r),0,TAU);}
function draw(dt){
 const r=round;
 ctx.fillStyle=r.b.ink;ctx.fillRect(0,0,w,h);
 // Registration marks and felt flecks are fixed to the board, not decorative UI.
 ctx.fillStyle='#f5e4aa0c';for(let x=15;x<w;x+=15)for(let y=14;y<h;y+=15){const j=(x*17+y*13)%7;ctx.fillRect(x+j*.37,y+(j%3)*.9,1,1);}
 ctx.strokeStyle='#c6b99622';ctx.lineWidth=1;
 for(const x of [12,w-12])for(const y of [33,h-12]){ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x+4,y);ctx.moveTo(x,y-4);ctx.lineTo(x,y+4);ctx.stroke()}
 for(const t of traces){t.age+=dt;ctx.globalAlpha=Math.max(0,1-t.age/1.1)*.38;ctx.fillStyle=t.color;path(t.x,t.y,2);ctx.fill();}traces=traces.filter(t=>t.age<1.1);ctx.globalAlpha=1;
 for(const p of r.p){
  const ink=colors[p.kind],z=p.kind?4.2:3.4;ctx.fillStyle='#141510';path(p.x+.7,p.y+1.4,z+1);ctx.fill();ctx.fillStyle=ink;
  if(p.kind===2){ctx.beginPath();ctx.moveTo(p.x,p.y-z-1);ctx.lineTo(p.x+z,p.y);ctx.lineTo(p.x,p.y+z+1);ctx.lineTo(p.x-z,p.y);ctx.closePath();ctx.fill();}
  else{path(p.x,p.y,z);ctx.fill();if(p.kind===1){ctx.strokeStyle=ink;ctx.globalAlpha=.45;path(p.x,p.y,z+3);ctx.stroke();ctx.globalAlpha=1;}}
 }
 if(r.mode==='aim'){
  const m=kb?{x:px,y:py}:pointer;
  if(m){ctx.strokeStyle='#f7dcc58c';ctx.setLineDash([3,5]);path(m.x,m.y,r.radius());ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle=colors[3];path(m.x,m.y,3);ctx.stroke();}
 }
 for(const a of r.waves){
  const q=Math.min(1,a.age/a.duration),rr=a.r*(1-(1-q)**2.1),ink=colors[a.kind];path(a.x,a.y,rr);
  ctx.fillStyle=ink;ctx.globalAlpha=(1-q)*(reduced?.06:.13);ctx.fill();ctx.strokeStyle=ink;ctx.globalAlpha=(1-q)*.91;ctx.lineWidth=a.depth===0?2:1;ctx.stroke();
 }
 for(const d of dust){d.x+=d.vx*dt;d.y+=d.vy*dt;d.age+=dt;ctx.globalAlpha=Math.max(0,1-d.age/d.life);ctx.fillStyle=d.color;ctx.fillRect(d.x,d.y,1.8,1.8)}dust=dust.filter(d=>d.age<d.life);ctx.globalAlpha=1;
}
fit();nextRound();new ResizeObserver(fit).observe(cv);
let prev=performance.now();let lastHud=0;
function tick(now){
 const dt=Math.min(.04,(now-prev)/1000);prev=now;
 if(!document.hidden){time+=dt;round.step(dt);draw(dt);result();
  if(automate&&!manualHold){
   if(round.mode==='aim'&&round.age>1.3)spark(round.anchor());
   else if(end&&time>showResultAt+2.5)nextRound();
  }
  if(time-lastHud>.06){paint();lastHud=time;}
 }requestAnimationFrame(tick);
}requestAnimationFrame(tick);
