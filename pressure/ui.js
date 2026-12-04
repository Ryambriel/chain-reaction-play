'use strict';
const E=window.Pressure,PZ=window.FaultPuzzles,$=id=>document.getElementById(id),field=$('board'),ctx=field.getContext('2d');
const motion=matchMedia('(prefers-reduced-motion: reduce)'), touch=matchMedia('(pointer: coarse)');
const KEY=PZ?'chain-reaction-circuit-puzzle-run-1':'chain-reaction-fault-test-2',STARKEY='chain-reaction-circuit-puzzle-stars-1', C={bed:'#151716',track:'#717769',text:'#f0e2ba',pulse:'#88ddd1',danger:'#f2a64a',dead:'#53574a'};
let state,aim=null,anim=null,sourceType='',audioOn=false,audio,playing=!PZ,frameRequest=0;
let best={};if(PZ)try{best=JSON.parse(localStorage.getItem(STARKEY))||{};}catch{}
const stars=n=>{const count=Math.max(0,Math.min(3,Math.floor(Number(n)||0)));return '★'.repeat(count)+'☆'.repeat(3-count);};
const newSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));return s?.nodes?.length&&s.stage&&s.round?s:null;}catch{return null;}}
state=load()||(PZ?PZ.fresh():E.fresh(newSeed()));
if(PZ){
 const stage=PZ.get(state.puzzle);
 if(!stage)state=PZ.fresh();
 else {state.stage=stage;state.round=PZ.levels.indexOf(stage)+1;}
}
function circuitTarget(){
 const next=PZ.levels[state.round];
 if(state.phase==='won'&&next)return {id:next.id,label:'Continue to '+next.name};
 if(state.phase==='aim'&&state.shots)return {id:state.puzzle,label:'Resume '+state.stage.name};
 return {id:state.puzzle,label:state.phase==='aim'?(state.round===1?'Play':'Play '+state.stage.name):'Replay '+state.stage.name};
}
function puzzleMenu(){
 const list=$('puzzleIndex');if(!PZ||!list)return;
 const signature=state.puzzle+JSON.stringify(best);
 if(list.dataset.ratings!==signature){
  const groups=[['Workshop',0,4],['Switchboard',4,8],['Load Test',8,14],['Overtime',14,PZ.levels.length]];
  list.replaceChildren(...groups.filter(([,from,to])=>from<to).map(([label,from,to])=>{
   const group=document.createElement('section'),heading=document.createElement('h3'),tickets=document.createElement('div');
   group.className='level-section';tickets.className='level-index';
   heading.textContent=label;heading.className='level-section-title';
   for(let i=from;i<to;i++){
    const l=PZ.levels[i],b=document.createElement('button'),num=document.createElement('span'),name=document.createElement('span'),rating=document.createElement('span');
    b.type='button';b.className='level-ticket';num.className='level-num';rating.className='level-stars';
    num.textContent=String(i+1).padStart(2,'0');name.textContent=l.name;rating.textContent=stars(best[l.id]);
    rating.setAttribute('aria-label',(best[l.id]||0)+' of 3 stars');
    if(state.puzzle===l.id)b.setAttribute('aria-current','true');
    b.append(num,name,rating);b.onclick=()=>enterCircuit(l.id);tickets.append(b);
   }
   group.append(heading,tickets);
   return group;
  }));
  list.dataset.ratings=signature;
 }
 const cleared=PZ.levels.reduce((n,l)=>n+(best[l.id]>0?1:0),0);
 const rating=PZ.levels.reduce((n,l)=>n+(Number(best[l.id])||0),0);
 set('campaignProgress',cleared+'/'+PZ.levels.length+' cleared · '+rating+'/'+(PZ.levels.length*3)+' stars');
 set('continueCircuit',circuitTarget().label);
}
function enterCircuit(id){
 if(!PZ.get(id))return;
 if(state.puzzle!==id||state.phase!=='aim')state=PZ.fresh(id);
 playing=true;
 $('circuitMenu').hidden=true;$('circuitPlay').hidden=false;
 const shell=$('circuitShell');
 if(document.fullscreenEnabled&&!document.fullscreenElement&&shell.requestFullscreen){
  try {shell.requestFullscreen().catch(()=>{});} catch {}
 }
 rerender();if(playing)frameRequest=requestAnimationFrame(frame);
}
function exitCircuit(leaveFullscreen=true){
 if(!playing)return;
 playing=false;cancelAnimationFrame(frameRequest);frameRequest=0;aim=null;anim=null;save();
 $('circuitPlay').hidden=true;$('circuitMenu').hidden=false;
 if(leaveFullscreen&&document.fullscreenElement===$('circuitShell'))document.exitFullscreen().catch(()=>{});
 puzzleMenu();$('continueCircuit').focus();
}
function set(id,text){const el=$(id);if(el&&el.textContent!==String(text))el.textContent=text;}
function btn(name,event,detail=''){const b=document.createElement('button');b.type='button';b.textContent=name;if(detail){const span=document.createElement('span');span.textContent=detail;b.append(span);}b.onclick=event;return b;}
function focusBoard(){field.focus({preventScroll:true});}
function rerender(){aim=null;anim=null;save();render();focusBoard();}
function restart(){state=PZ?PZ.fresh(state.puzzle):E.fresh(newSeed());rerender();}
function sound(freq=392){
 if(!audioOn)return;
 try{
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type='triangle';o.frequency.value=freq;g.gain.setValueAtTime(.034,t);g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.13);
 }catch{}
}
function timingLabel({min,max}){return max===null?min+'+ arrows':min===max?min+(min===1?' arrow':' arrows'):min+'–'+max+' arrows';}
function bossHint(){return state.boss.timing?'Reach the marked feed in '+timingLabel(state.boss.timing)+'. The starting dot counts as zero.':'Route one pulse through both bracketed feeds.';}
function render(){
 if(PZ){
  puzzleMenu();
  $('reset').disabled=!state.shots;
  const {pass,total,clock,pair}=state.stage;
  set('puzzleGoal','Pass '+pass+'/'+total+' · Three stars '+total+'/'+total+(clock||pair?' + lamp rule':''));
 }
 set('title',state.stage.name);set('round',String(state.round).padStart(2,'0')+' / '+String(PZ?PZ.levels.length:E.boards.length).padStart(2,'0'));
 set('brief',state.stage.brief);set('hull',PZ?stars(best[state.puzzle]):state.hull+' · HEAT '+state.heat+'/'+E.HEAT_LIMIT);
 set('sparks',state.moves);
 set('inputHint',PZ?(touch.matches||sourceType==='touch'?'Tap a dot, then Fire spark.':'Click a dot. Keyboard: arrows, Enter to fire, R to restart.'):(touch.matches||sourceType==='touch'?'Tap a dot to preview, then Fire spark.':'Hover to trace a chain. Click to fire. Keyboard: arrows, then Enter.'));
 set('goal',PZ?(state.cleared-(anim?.result.popped.length??0))+'/'+state.stage.total:state.boss?state.boss.hp+' core hits left':state.cleared+' of '+state.stage.goal+(state.round===1?' dots':' needed'));
 const last=state.last;
 const firstSparkHint=state.cleared
  ? state.nodes.find(n=>n.id===last?.roots?.[0])?.kind==='relay'
    ? 'Finish from the other cyan junction.'
    : 'That was the end of a track. Start at a cyan junction next time.'
  : touch.matches||sourceType==='touch'?'Tap a cyan junction, then tap Fire spark.':'Click a cyan junction to start its chain.';
 const recap=last?.fired?.some(q=>q.opens)?'Bypass opened. ':last?.fired?.length?last.fired.length+' burn'+(last.fired.length===1?'':'s')+' fired. ':last?.prevented?.length?'Burn prevented. ':'';
 set('status',PZ?'':anim?'Pulse resolving…':state.phase==='aim'?(state.round===1?firstSparkHint:(recap+(state.boss?bossHint():state.stage.gate&&recap==='Bypass opened. '?'Fire from the main diamond relay into the open bypass.':state.stage.gate?'The amber fuse opens the dashed shortcut. The red one destroys the main relay.':state.threats.length?'A marked burn fires after this spark unless you hit its source.':'Aim a spark along the printed tracks.'))):'');
 if($('fire')){
  $('fire').hidden=(PZ&&(!!anim||state.phase!=='aim'))||!(touch.matches||sourceType==='touch');
  $('fire').disabled=!draft(aim)?.roots.length;
 }
 const a=$('actions');a.replaceChildren();a.hidden=!!anim||state.phase==='aim';
 if(!a.hidden){
  const h=document.createElement('h2'),p=document.createElement('p');
  if(PZ){
   h.textContent=state.stars?stars(state.stars)+' · '+(state.stars===3?'Perfect clear':'Puzzle cleared'):'Not quite';
   p.textContent=state.cleared+' of '+state.stage.total+' dots.';
   if(state.stars===2)p.textContent+=' '+PZ.resultNote(state);
   else if(!state.stars)p.textContent+=' Pass target: '+state.stage.pass+'.';
   a.append(h,p,btn('Retry puzzle',restart));
   const next=PZ.levels[state.round];if(next&&state.stars)a.append(btn('Next puzzle',()=>{state=PZ.fresh(next.id);rerender();}));
  }else if(state.phase==='reward'){
   h.textContent=state.round===1?'Full clear · 7 of 7 dots':'Board clear';
   p.textContent=state.round===1?'Both junctions cleared. Next board adds burn hazards.':state.boss?'Both feed pairs hit. Pick a setup for the next board.':state.cleared+' dots cleared · '+state.stage.goal+' needed. Run score: '+state.score+'.';
   a.append(h,p);
   for(const item of state.offer)a.append(btn(item.name,()=>{if(E.advance(state,item.id)!==false)rerender();},item.brief));
   if(!state.offer.length)a.append(btn('Next board',()=>{E.advance(state);rerender();}));
  }else if(state.phase==='retry'){
   h.textContent=state.round===1?'Try that again':'Hull lost';p.textContent=state.heat>=E.HEAT_LIMIT?'Heat reached '+E.HEAT_LIMIT+'. Stop the marked burns first.':state.boss?.timing?'No sparks left. Hover over a route to check its arrival before firing.':state.boss?'No sparks left. Find a route that keeps both feeds alive.':state.round===1?'No hull lost. Start each shot at a cyan junction, not at the end of an arrow.':'No sparks left before the target. Try a different first route.';a.append(h,p,btn('Retry board',()=>{E.retry(state);rerender();}));
  }else{
   h.textContent=state.phase==='won'?'Circuit survived':'Test ended';
   p.textContent=(state.phase==='won'?'All '+E.boards.length+' tests cleared':'Run ended on test '+state.round)+' · Score '+state.score;a.append(h,p,btn('Run again',restart));
  }
 }
}
function draft(a){
 if(!a||anim||state.phase!=='aim')return null;
 return (PZ||E).preview(state,a.x,a.y);
}
function updateAim(a){
 aim=a;const p=draft(aim);
 if(PZ){if($('fire'))$('fire').disabled=!p?.roots.length;return;}
 if(!p?.roots.length){set('aimInfo',p?'No starting dot in reach.':'');if($('fire'))$('fire').disabled=true;return;}
 const lost=p.fired?.length||0,protectedCount=p.prevented?.length||0;
 const pop=p.popped?.length||0;
 const timing=state.boss?.timing||state.stage.clock;
 const boss=timing?(p.arrival===null?' · FEED NOT REACHED':' · '+p.arrival+(p.arrival===1?' ARROW':' ARROWS')+
   ((p.bossHit||p.ruleHit)?' · CORE HIT':p.arrival<timing.min?' · TOO EARLY':' · TOO LATE')):p.feedCount!==undefined?' · '+p.feedCount+'/2 LAMPS':state.boss?(p.bossHit?' · CORE HIT':' · CORE SAFE'):'';
 const opens=p.fired?.some(q=>q.opens);
 const consequence=(opens?' · BYPASS OPENS · HEAT '+p.heatAfter+'/'+E.HEAT_LIMIT:lost?' · '+lost+' BURN'+(lost===1?'':'S')+' → HEAT '+p.heatAfter+'/'+E.HEAT_LIMIT:protectedCount?' · BURN STOPPED':'');
 set('aimInfo',pop+' POP'+(pop===1?'':'S')+boss+consequence);
 if($('fire'))$('fire').disabled=false;
}
function fire(a){
 if(!playing||!a||anim||state.phase!=='aim')return;
 const before=state.nodes.map(n=>({...n}));const result=(PZ||E).fire(state,a.x,a.y);
 if(!result?.roots.length){
  set('status',state.boss&&Math.hypot(a.x-state.boss.x,a.y-state.boss.y)<30?'Shielded. A direct shot cannot hit the core.':'No live contact in range. No spark spent.');
  return;
 }
 if(PZ&&state.stars>(best[state.puzzle]||0)){
  best[state.puzzle]=state.stars;try{localStorage.setItem(STARKEY,JSON.stringify(best));}catch{}
 }
 anim={result,before,start:performance.now(),step:motion.matches?35:90,beat:-1};save();
 set('aimInfo','');sound();render();
}
function boardGeometry(width,height){
 const portrait=!!PZ&&height>width;
 const boardW=portrait?E.H:E.W,boardH=portrait?E.W:E.H;
 const k=Math.min(width/boardW,height/boardH);
 return {portrait,k,ox:(width-boardW*k)/2,oy:(height-boardH*k)/2};
}
function xy(cx,cy){
 const r=field.getBoundingClientRect(),{portrait,k,ox,oy}=boardGeometry(r.width,r.height);
 if(!k)return null;
 const u=(cx-r.left-ox)/k,v=(cy-r.top-oy)/k;
 const [x,y]=portrait?[v,E.H-u]:[u,v];
 return x>=0&&x<=E.W&&y>=0&&y<=E.H?{x,y}:null;
}
function path(points,color,width=1,dash=[]){
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
 points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
}
function ring(x,y,r,color,width=1,fill=null){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}
 if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
}
const tracks=PZ&&window.CircuitTracks;
function track(from,to,mid,color,width,dash=[],progress=1){
 if(!mid){
  path([[from.x,from.y],[from.x+(to.x-from.x)*progress,from.y+(to.y-from.y)*progress]],color,width,dash);
  return;
 }
 const {point,control}=tracks.sample(from,mid,to,progress);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
 ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.quadraticCurveTo(control.x,control.y,point.x,point.y);
 ctx.stroke();ctx.setLineDash([]);
}
const midFor=(from,to)=>tracks&&to.links?.includes(from.id)?tracks.lane(from,to,true):null;
let portraitLabels=false;
function label(str,x,y,color=C.text,backed=false){
 ctx.save();ctx.translate(x,y);
 if(portraitLabels)ctx.rotate(-Math.PI/2);
 ctx.fillStyle=color;ctx.font='bold 12px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 if(backed){ctx.lineWidth=3;ctx.lineJoin='round';ctx.strokeStyle=C.bed;ctx.strokeText(str,0,0);}
 ctx.fillText(str,0,0);ctx.restore();
}
function drawNode(n,timing,hot,feed,threat){
 const x=n.x,y=n.y, starter=state.round===1&&n.kind==='relay', color=n.status==='live'?(hot||starter?C.pulse:C.text):C.dead;
 if(n.kind==='breaker'){
  const k=n.status==='burnt'?C.pulse:C.danger;
  ctx.strokeStyle=k;ctx.lineWidth=2;ctx.strokeRect(x-7,y-7,14,14);
  path([[x-3,y+2],[x+3,y-2]],k,2);
  label(n.status==='burnt'?'OPEN':'FUSE',x,y+22,k);
 }else if(n.status==='burnt'){
  path([[x-5,y-5],[x+5,y+5]],C.dead,2);path([[x-5,y+5],[x+5,y-5]],C.dead,2);
 }else if(n.kind==='relay'){
  path([[x,y-10],[x+10,y],[x,y+10],[x-10,y],[x,y-10]],color,hot?3:2);
  ring(x,y,starter?3:2,null,1,color);
  if(starter&&n.status==='live')label('START',x,y-23,C.pulse);
 }else{
  ring(x,y,n.status==='live'?6:4,n.status==='live'?null:color,1,n.status==='live'?color:null);
 }
 if(timing>=0&&timing<145&&!motion.matches)ring(x,y,10+timing*.09,C.pulse,2-timing/145);
 if(feed!==undefined){
  const clock=state.boss?.timing||state.stage.clock;
  const a=clock?timingLabel(clock).toUpperCase():feed===0?'A':'B';
  const w=14;
  path([[x-9,y-w],[x-w,y-w],[x-w,y+w],[x-9,y+w]],C.pulse,2);
  path([[x+9,y-w],[x+w,y-w],[x+w,y+w],[x+9,y+w]],C.pulse,2);
  label(a,x,y-23,C.pulse);
 }
 if(threat)path([[x,y-15],[x+15,y+10],[x-15,y+10],[x,y-15]],C.danger,2);
}
function frame(now){
 if(!playing)return;
 const r=field.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);
 const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
 if(w!==field.width||h!==field.height){field.width=w;field.height=h;}
 const {portrait,k,ox,oy}=boardGeometry(w,h);portraitLabels=portrait;
 ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=C.bed;ctx.fillRect(0,0,w,h);
 if(portrait)ctx.setTransform(0,k,-k,0,ox+k*E.H,oy);else ctx.setTransform(k,0,0,k,ox,oy);ctx.save();ctx.beginPath();ctx.rect(0,0,E.W,E.H);ctx.clip();
 for(let x=20;x<E.W;x+=20)for(let y=20;y<E.H;y+=20){ctx.fillStyle='#262923';ctx.fillRect(x,y,1,1);}
 const a=anim,p=draft(aim),elapsed=a?now-a.start:0;
 const mark=new Map(),burnedNow=new Set(a?.result.fired?.map(t=>t.target)??[]);
 const burnStart=a?Math.max(0,(a.result.waves.length-1)*a.step+60):0;
 if(a)a.result.waves.forEach((wave,i)=>wave.forEach(n=>mark.set(n,i*a.step)));
 const before=new Map((a?.before||state.nodes).map(n=>[n.id,n]));
 const live=state.nodes,byId=new Map(live.map(n=>[n.id,n]));
 const selected=new Set(PZ?[]:p?.popped??[]);
 const threatened=new Set(state.threats.map(t=>t.source));
 const feeds=new Map((state.boss?.feeds||state.stage.pair||(state.stage.clock?[state.stage.clock.id]:[])).map((id,i)=>[id,i]));
 for(const n of live)for(const id of n.links||[]){
  const q=byId.get(id);if(!q)continue;
  const active=selected.has(n.id)&&selected.has(q.id),hot=active&&n.status==='live'&&q.status==='live';
  const gate=state.stage.gate, gateEdge=gate&&gate.from===n.id&&gate.to===q.id;
  const closed=gateEdge&&byId.get(gate.key)?.status!=='burnt';
  const ink=closed?'#a27d4b':hot?'#659987':gateEdge?C.pulse:C.track;
  const mid=midFor(n,q), width=gateEdge||hot?2:1;
  track(n,q,mid,ink,width,closed?[4,5]:[]);
  const tip=mid?tracks.sample(n,mid,q,.62):{point:{x:n.x+(q.x-n.x)*.63,y:n.y+(q.y-n.y)*.63},angle:Math.atan2(q.y-n.y,q.x-n.x)};
  const {point:{x,y},angle}=tip, size=mid?8:6;
  path([[x-size*Math.cos(angle-.55),y-size*Math.sin(angle-.55)],[x,y],[x-size*Math.cos(angle+.55),y-size*Math.sin(angle+.55)]],mid&&!gateEdge?'#929c87':ink,mid?1.55:hot?2:1);
 }
 for(const t of state.threats){
  const n=byId.get(t.source),q=byId.get(t.target);
  if(n&&q){const ink=selected.has(n.id)?'#7c683e':state.stage.gate&&!t.opens?'#f48169':C.danger;path([[n.x,n.y],[q.x,q.y]],ink,1.5,[4,5]);}
 }
 const gate=state.stage.gate, start=gate&&byId.get(gate.from), end=gate&&byId.get(gate.to);
 if(start&&end){
  const locked=byId.get(gate.key)?.status!=='burnt';
  label(locked?'BYPASS LOCKED':'BYPASS OPEN',(start.x+end.x)/2,(start.y+end.y)/2+20,locked?'#a27d4b':C.pulse,!!tracks);
 }
 if(state.boss){
  const {x,y,hp,max}=state.boss;
  ring(x,y,22,hp?C.pulse:C.dead,2,C.bed);
  if(state.boss.timing){
   ring(x,y,13,hp?C.pulse:C.dead,1);
   path([[x,y-8],[x,y],[x+6,y+4]],hp?C.pulse:C.dead,2);
  }else
  path([[x-10,y],[x-5,y-7],[x+5,y-7],[x+10,y],[x+5,y+7],[x-5,y+7],[x-10,y]],hp?C.pulse:C.dead,2);
  for(let i=0;i<max;i++)ring(x+(i-(max-1)/2)*9,y+33,2.4,null,1,i<hp?C.pulse:C.dead);
 }
 if(p&&aim){
  const root=byId.get(p.roots[0]);
  if(root){
   ring(root.x,root.y,20,C.pulse,1.6);
   if(root.x!==aim.x||root.y!==aim.y)path([[aim.x,aim.y],[root.x,root.y]],'#548075',1,[2,3]);
  }
  path([[aim.x-5,aim.y],[aim.x+5,aim.y]],root?C.pulse:C.track,1.6);
  path([[aim.x,aim.y-5],[aim.x,aim.y+5]],root?C.pulse:C.track,1.6);
 }
 if(a){
  const root=byId.get(a.result.roots[0])??a.result;
  ring(root.x,root.y,5,null,1,C.pulse);
  for(const edge of a.result.links){
   const got=byId.get(edge.to),from=byId.get(edge.from),ms=mark.get(edge.to);if(!got||!from||elapsed<ms)continue;
   const t=motion.matches?1:Math.min(1,(elapsed-ms)/65);
   track(from,got,midFor(from,got),C.pulse,1.9,[],t);
  }
  if(PZ&&elapsed>=burnStart)for(const burn of a.result.fired){
   const from=byId.get(burn.source),to=byId.get(burn.target);if(!from||!to)continue;
   const t=motion.matches?1:Math.min(1,(elapsed-burnStart)/100);
   ctx.globalAlpha=Math.max(.22,1-(elapsed-burnStart)/360);
   path([[from.x,from.y],[from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t]],C.danger,2.2,[4,3]);
   if(t===1)ring(to.x,to.y,10,C.danger,1.5);
   ctx.globalAlpha=1;
  }
 }
 for(const n of live){
  const ms=mark.get(n.id),age=ms===undefined?-1:elapsed-ms;
  drawNode(a&&(elapsed<(ms??0)||(PZ&&burnedNow.has(n.id)&&elapsed<burnStart))?before.get(n.id):n,age,selected.has(n.id),feeds.get(n.id),threatened.has(n.id));
  if(state.stage.gate&&threatened.has(n.id)){
   const threat=state.threats.find(t=>t.source===n.id);
   const isRelay=byId.get(threat.target)?.kind==='relay';
   if(threat.opens||!PZ||isRelay)label(threat.opens?'OPENS FUSE':'BURNS RELAY',n.x,n.y+24,threat.opens?C.danger:'#f48169');
  }
 }
 ctx.restore();
 if(a){
  const beat=Math.floor(elapsed/a.step);
  if(beat!==a.beat&&beat>0&&beat<a.result.waves.length){a.beat=beat;sound(392+Math.min(beat,6)*52);}
  if(elapsed>=Math.min(1400,(a.result.waves.length+1)*a.step+230)){
   anim=null;aim=null;render();if(state.phase!=='aim'&&document.activeElement===field)$('actions').querySelector('button')?.focus();
  }
 }
 frameRequest=requestAnimationFrame(frame);
}
field.addEventListener('pointerdown',e=>{sourceType=e.pointerType;});
field.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')updateAim(xy(e.clientX,e.clientY));});
field.addEventListener('pointerleave',()=>{if(sourceType!=='touch')updateAim(null);});
field.addEventListener('click',e=>{
 const at=xy(e.clientX,e.clientY);if(!at)return;focusBoard();
 if(sourceType==='touch'){
  if(aim&&Math.hypot(aim.x-at.x,aim.y-at.y)<23)fire(aim);
  else{updateAim(at);render();updateAim(at);}
 }else fire(at);
});
field.addEventListener('keydown',e=>{
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(d){e.preventDefault();const p=aim||{x:E.W/2,y:E.H/2};const [dx,dy]=portraitLabels?[d[1],-d[0]]:d;updateAim({x:Math.min(E.W,Math.max(0,p.x+dx*12)),y:Math.min(E.H,Math.max(0,p.y+dy*12))});}
 if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)fire(aim||{x:E.W/2,y:E.H/2});}
});
if($('fire'))$('fire').onclick=()=>{focusBoard();fire(aim);};
if(PZ&&$('continueCircuit')){
 $('continueCircuit').onclick=()=>enterCircuit(circuitTarget().id);
 $('exitCircuit').onclick=()=>exitCircuit();
 document.addEventListener('fullscreenchange',()=>{if(playing&&!document.fullscreenElement)exitCircuit(false);});
 document.addEventListener('keydown',e=>{
  if(!playing)return;
  if(e.key==='Escape'&&!document.fullscreenElement)exitCircuit(false);
  if(e.key.toLowerCase()==='r'&&state.shots&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
   e.preventDefault();if(!e.repeat)restart();
  }
 });
}
if($('reset'))$('reset').onclick=()=>{if(PZ||state.phase==='won'||state.phase==='lost'||confirm('Start a new fault test?'))restart();};
if($('sound'))$('sound').onclick=()=>{audioOn=!audioOn;$('sound').setAttribute('aria-pressed',String(audioOn));set('sound',audioOn?'Sound on':'Sound off');};
render();if(playing)frameRequest=requestAnimationFrame(frame);
