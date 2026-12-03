'use strict';
const E=window.Cascade,$=id=>document.getElementById(id),field=$('field'),ctx=field.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const KEY='chain-reaction-rounds-1',TRIAL=603191;
const defaults=()=>({run:null,trial:null,mode:'run',unlocks:[],bestRound:0,bestScore:0,stars:0,sound:false});
function save(){try{localStorage.setItem(KEY,JSON.stringify(profile));}catch{}}
function load(){try{const p=JSON.parse(localStorage.getItem(KEY));if(!p)return defaults();return {...defaults(),...p,run:p.run?.version===1?p.run:null,trial:p.trial?.version===1?p.trial:null};}catch{return defaults();}}
let profile=load(),s,animation=null,hover=null,audio=null,lastPop=null,ink=null,retryNotice='';
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
function recordFinishedRun(run){
 if(run&&['won','lost'].includes(run.phase))profile.bestScore=Math.max(profile.bestScore||0,run.points||0);
}
function start(mode,starter='steady',reset=false){
 recordFinishedRun(profile.run);
 animation=null;hover=null;lastPop=null;ink=null;retryNotice='';$('chain').textContent='';profile.mode=mode;
 if(reset||!profile[mode])profile[mode]=E.fresh(mode==='trial'?TRIAL:seed(),starter,mode);
 s=profile[mode];retryRound();save();render();
}
function retryRound(){
 if(!E.retry(s))return false;
 lastPop=null;ink=null;$('chain').textContent='';
 retryNotice='Hull lost ('+s.hull+' left). Same board. Aim again.';
 return true;
}
function ping(wave,accent=false){
 if(!profile.sound||!audio)return; const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();
 o.type='sine';o.frequency.value=(accent?196:293.66)*Math.pow(2,[0,2,4,7,9,12][Math.min(wave,5)]/12);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.045,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.16);
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.17);
}
function fire(x,y){
 if(animation||s.phase!=='aim')return;
 if(profile.sound){try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
 const t=E.trace(s,x,y);
 const oldBoss=s.boss?.hp;
 if(!E.apply(s,t))return;
 retryNotice='';ink=null;
 if(s.mode==='run'&&(s.phase==='reward'||s.phase==='won')){
  profile.bestRound=Math.max(profile.bestRound,s.round);
  if(s.round===4&&!profile.unlocks.includes('wide'))profile.unlocks.push('wide');
  if(s.round===E.TOTAL&&!profile.unlocks.includes('relay'))profile.unlocks.push('relay');
 }else if(s.mode==='trial'&&s.phase==='won')profile.stars=Math.max(profile.stars,stars());
 if(s.mode==='run')recordFinishedRun(s);
 save();
 const ms=reduce.matches?14:95;
 animation={t,oldBoss,start:performance.now(),last:-1,ms,duration:reduce.matches?170:Math.max(390,(t.waves.length+1)*ms+330)};
 lastPop=t.count||(t.boss?null:0);$('chain').textContent=t.count?t.count+' IN CHAIN':'';
 ping(0);render();
}
function stars(){return s.popped===s.pts.length&&s.shots<=2?3:s.popped===s.pts.length||s.shots<=2?2:1;}
function button(title,description,fn){
 const b=document.createElement('button');b.type='button'; b.append(document.createTextNode(title));
 if(description){const span=document.createElement('span');span.textContent=description;b.append(document.createTextNode(" "),span);}
 b.addEventListener('click',fn);return b;
}
function textEl(tag,str){const el=document.createElement(tag);el.textContent=str;return el;}
function aimFocus(){field.focus({preventScroll:true});}
function actions(){
 const a=$('actions');a.replaceChildren();a.hidden=!!animation||s.phase==='aim';if(a.hidden)return;
 const won=s.phase==='won', trial=s.mode==='trial';
 let heading,copy;
 if(s.phase==='reward'){
  heading=s.popped===s.pts.length?'Perfect clear. Pick an upgrade.':'Round clear. Pick an upgrade.';
  copy='It lasts until this run ends. Score: '+s.points+'.';
  const choices=textEl('div','');choices.className='choices';
  for(const k of s.offer){
   const [name,desc]=E.upgrades[k], next=E.stages[s.round]?.[3];
   const details={
    bloom:'Starting spark radius: '+E.sparkRadius(s)+' to '+(E.sparkRadius(s)+15)+'.',
    reach:'Node-to-node link reach: '+E.linkRadius(s,{kind:'dot'})+' to '+(E.linkRadius(s,{kind:'dot'})+8)+'.',
    ammo:'Next round: '+(next+(s.mods.ammo||0))+' to '+(next+(s.mods.ammo||0)+1)+' sparks. No score bonus for unused extras.'
   };
   choices.append(button(name,details[k]||desc,()=>{E.select(s,k);lastPop=null;ink=null;$('chain').textContent='';save();render();aimFocus();}));}
  a.append(textEl('h2',heading),textEl('p',copy),choices);

 }else{
  heading=trial?(won?'Puzzle cleared.':'Out of sparks.'):(won?'The last core is down.':'Run ended.');
  copy=trial?(won?('★'.repeat(stars())+'☆'.repeat(3-stars())+' · Best '+profile.stars+'/3 stars. Pop every dot and use at most 2 sparks for all 3.'):'The layout stays the same. Try a different opening.'):s.points+' points · '+s.perfect+' perfect clears · '+profile.bestRound+' rounds cleared on your best run.';
  const replay=button(trial?'Retry puzzle':'New run','',()=>{start(s.mode,s.starter,true);aimFocus();});
  a.append(textEl('h2',heading),textEl('p',copy),replay);
  if(won&&!trial&&s.starter!=='relay'){
   const other=button('New run as Threader','Smaller starter spark, longer chains.',()=>{start('run','relay',true);aimFocus();});
   replay.className='replay';other.className='replay';a.append(other);
  }
 }
}
function loadouts(){
 const el=$('loadouts');el.replaceChildren();
 for(const [k,[name,desc]] of Object.entries(E.starters)){
  const ok=k==='steady'||profile.unlocks.includes(k);
  const choose=button(name+(profile.run?.starter===k?' · equipped':ok?'':' · locked'),desc,()=>{
   if(profile.run?.shots+profile.run?.round>1&&!['won','lost'].includes(profile.run.phase)&&!confirm('Start fresh and replace the current survival run?'))return;
   start('run',k,true);aimFocus();
  });
  choose.className='pick';choose.disabled=!ok||(profile.mode==='run'&&profile.run?.starter===k&&!['won','lost'].includes(profile.run.phase));el.append(choose);
 }
}
function roundStatus(){
 if(animation)return 'Cascade resolving…';
 if(s.phase!=='aim')return '';
 if(retryNotice)return retryNotice;
 const target=E.coreTarget(s);
 if(target?.name.endsWith('fuse'))return 'Spark the glowing '+target.name+'.';
 if(target?.direct>0)return 'Core exposed. Spark the center.';
 if(lastPop===0)return target?'Core shielded. Spark a nearby cluster.':'No nodes hit. Aim closer to a cluster.';
 if(lastPop)return lastPop+' popped. Place another spark.';
 return 'Aim at a cluster. Click or tap to spark.';
}
function render(){
 const trial=s.mode==='trial',def=E.stages[s.round-1];
 $('chapter').textContent=trial?'FIXED PUZZLE':'SURVIVAL / '+String(s.round).padStart(2,'0')+' OF 08';
 $('title').textContent=trial?'The Crossing':def[0];
 $('brief').textContent=trial?'Same layout every time. Pop 30. Clear every node in two sparks or fewer for three stars.':s.round===6?'Aim at each bank. Two Long Relay upgrades can bridge them from the middle.':def[1];
 $('popped').textContent=s.popped+' · goal '+s.goal;
 $('sparks').textContent=s.moves?'● '.repeat(Math.min(s.moves,7)).trim():'0';
 $('sparks').setAttribute('aria-label',s.moves+' sparks remaining');
 $('thirdLabel').textContent=s.boss?'CORE PLATES':trial?'BEST STARS':'HULL';
 $('third').textContent=s.boss?s.boss.hp+' / '+s.boss.max:trial?profile.stars+' / 3':s.hull+' / 3';
 $('best').textContent=trial?'BEST CHAIN '+s.best:'BEST RUN '+profile.bestScore;
 const owned=Object.entries(s.mods).map(([k,n])=>E.upgrades[k][0]+(n>1?' ×'+n:''));
 $('build').textContent=owned.length?'This run: '+owned.join(' / '):'';
 $('build').hidden=!owned.length;
 $('status').textContent=roundStatus();
 $('runTab').setAttribute('aria-pressed',String(!trial));$('trialTab').setAttribute('aria-pressed',String(trial));
 $('sound').setAttribute('aria-pressed',String(profile.sound));$('sound').textContent=profile.sound?'Sound on':'Sound off';
 actions();loadouts();
}
function line(x,y,toX,toY,color,w=1){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(toX,toY);ctx.stroke();}
function circle(x,y,r,stroke,fill,w=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke();}}
function node(p,lit,hot){
 const col=hot?'#fff1ce':lit?'#69748b':p.kind==='relay'?'#ffa276':'#f4e6c3';
 if(p.kind==='insulator'){ctx.strokeStyle=lit?'#69748b':hot?'#fff4df':'#c3cde4';ctx.lineWidth=2;ctx.strokeRect(p.x-4,p.y-4,8,8);}
 else if(p.kind==='relay'){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.PI/4);ctx.fillStyle=col;ctx.fillRect(-4,-4,8,8);ctx.restore();}
 else circle(p.x,p.y,lit?3.5:5,null,col);
}
// Registration marks give the schematic an edge; the only interior lines are played chains.
function boardInk(){
 ctx.fillStyle='#242838';ctx.fillRect(0,0,E.W,E.H);
 const faint='#636d85';
 for(const [x,y,sx,sy] of [[17,19,1,1],[623,19,-1,1],[17,381,1,-1],[623,381,-1,-1]]){
  line(x+sx*4,y,x+sx*21,y,faint);
  line(x,y+sy*4,x,y+sy*21,faint);
 }
 for(let i=1;i<8;i++){const x=i*80;if(i===4){line(x,12,x,22,faint);line(x,378,x,388,faint);}else {line(x,13,x,17,'#535d75');line(x,383,x,387,'#535d75');}}
}
// The path draws from each parent to its child, then stays as ink.
function printShot(shot,elapsed=Infinity,step=0,muted=false){
 const stamp=muted?'#986e68':'#ffb489';
 line(shot.x-5,shot.y,shot.x+5,shot.y,stamp,1.6);
 line(shot.x,shot.y-5,shot.x,shot.y+5,stamp,1.6);
 for(const wave of shot.waves){
  for(const {p,from,depth} of wave){
   const age=elapsed-depth*step;
   if(age<0)continue;
   const progress=reduce.matches?1:Math.min(1,age/65);
   const fresh=!reduce.matches&&age<150;
   line(from.x,from.y,from.x+(p.x-from.x)*progress,from.y+(p.y-from.y)*progress,
    fresh?'#d9bb9c':muted?'#4f586e':'#8794b2',fresh?2.25:1.35);
  }
 }
}
function frame(now){
 const rect=field.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
 const aw=Math.max(1,Math.round(rect.width*d)),ah=Math.max(1,Math.round(rect.height*d));
 if(field.width!==aw||field.height!==ah){field.width=aw;field.height=ah;}
 const scale=Math.min(aw/E.W,ah/E.H),ox=(aw-E.W*scale)/2,oy=(ah-E.H*scale)/2;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,aw,ah);ctx.setTransform(scale,0,0,scale,ox,oy);
 ctx.save();ctx.beginPath();ctx.rect(0,0,E.W,E.H);ctx.clip();
 boardInk();
 const elapsed=animation?now-animation.start:0;
 const liveTarget=!animation&&s.phase==='aim'?E.coreTarget(s):null;
 const nodes=new Map();
 if(animation){printShot(animation.t,elapsed,animation.ms);for(const wave of animation.t.waves)for(const e of wave)nodes.set(e.p.id,e);}
 else if(ink)printShot(ink,Infinity,0,liveTarget?.direct>0);
 const targets=new Set(hover&&!animation&&s.phase==='aim'?E.aim(s,hover.x,hover.y).map(n=>n.id):[]);
 for(const p of s.pts){
  const ev=nodes.get(p.id), age=ev?elapsed-ev.depth*animation.ms:Infinity;
  node(p,ev?age>=155:p.lit,targets.has(p.id)||!!ev&&age>=0&&age<155);
  if(ev&&age>=65&&age<270&&!reduce.matches){
   const t=(age-65)/205;
   circle(p.x,p.y,6+t*12,'rgba(255,216,161,'+((1-t)*.57)+')');
  }
 }
 if(s.boss){
  const b=s.boss,t=animation?.t.boss,age=t?elapsed-t.depth*animation.ms:Infinity;
  const hp=t&&age<0?animation.oldBoss:b.hp;
  for(let i=0;i<b.max;i++)circle(b.x,b.y,15+i*7,i<hp?'#f0997e':'#4b5751',null,1.8);
  circle(b.x,b.y,7,null,hp?'#f0997e':'#4b5751');
  const target=animation?(age<0?t?.target:null):liveTarget;
  if(liveTarget?.direct>0){
   const {x,y,direct}=liveTarget;
   const over=hover&&Math.hypot(hover.x-x,hover.y-y)<=direct;
   ctx.setLineDash([5,5]);
   circle(x,y,direct,over?'#ffdbb5':'#e8a68e',null,1.55);
   ctx.setLineDash([]);
  }
  if(target?.name.endsWith('fuse')){
    const {x,y}=target;line(x,y,b.x,b.y,'#a77353',1.4);
    circle(x,y,20,'#ffd29d','#4a3d2c',2);
    circle(x,y,12,'#ffd29d',null,1.2);
    ctx.fillStyle='#fff3d4';ctx.font='bold 14px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(target.name.startsWith('left')?'A':'B',x,y);
  }
  if(t&&age>=0&&age<420&&!reduce.matches){
    const {x,y}=t.target;
    line(t.from.x,t.from.y,x,y,'#ffd29d',2.5);
    if(x!==b.x)line(x,y,b.x,b.y,'#ffd29d',2.5);
    circle(x,y,22+age*.11,'rgba(255,174,135,'+(1-age/420)+')',null,2);
  }
 }
 if(animation){
  if(!reduce.matches&&elapsed<410)circle(animation.t.x,animation.t.y,5+elapsed/410*E.sparkRadius(s),'rgba(255,210,157,'+(1-elapsed/410)+')',null,2);
  const wave=Math.floor(elapsed/animation.ms);
  if(wave!==animation.last&&wave>0&&wave<=animation.t.waves.length){animation.last=wave;ping(wave,!!animation.t.boss&&wave===animation.t.boss.depth);}
  if(elapsed>=animation.duration){ink=animation.t;animation=null;if(retryRound())save();render();if(s.phase!=='aim'&&document.activeElement===field)$('actions').querySelector('button')?.focus();}
 }else if(hover&&s.phase==='aim'){
  ctx.setLineDash([4,5]);circle(hover.x,hover.y,E.sparkRadius(s),'#ffdcaa','rgba(241,207,149,.065)');ctx.setLineDash([]);circle(hover.x,hover.y,2,null,'#ffdcaa');
 }
 ctx.restore();requestAnimationFrame(frame);
}
function pos(clientX,clientY){
 const r=field.getBoundingClientRect(), sc=Math.min(r.width/E.W,r.height/E.H);
 const x=(clientX-r.left-(r.width-E.W*sc)/2)/sc,y=(clientY-r.top-(r.height-E.H*sc)/2)/sc;
 return x>=0&&x<=E.W&&y>=0&&y<=E.H?{x,y}:null;
}
field.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')hover=pos(e.clientX,e.clientY);});
field.addEventListener('pointerleave',()=>{hover=null;});
field.addEventListener('click',e=>{const p=pos(e.clientX,e.clientY);if(p){aimFocus();fire(p.x,p.y);}});
field.addEventListener('keydown',e=>{
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(d){e.preventDefault();hover??={x:E.W/2,y:E.H/2};hover={x:Math.min(E.W,Math.max(0,hover.x+d[0]*14)),y:Math.min(E.H,Math.max(0,hover.y+d[1]*14))};}
 if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat){const p=hover||{x:E.W/2,y:E.H/2};fire(p.x,p.y);}}
});
$('runTab').onclick=()=>start('run');$('trialTab').onclick=()=>start('trial');$('sound').onclick=()=>{profile.sound=!profile.sound;save();render();};
start(profile.mode==='trial'?'trial':'run');requestAnimationFrame(frame);
