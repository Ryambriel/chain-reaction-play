(function () {
  'use strict';
  const E=window.Exposure,$=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg';
  const board=$('board'), circuit=$('circuit'), root=$('lab');
  const KEY='chain-reaction-lab-run-v1', RECORD='chain-reaction-lab-best-v1';
  const short=window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=window.matchMedia('(max-width: 600px) and (orientation: portrait)');
  let run,record=0,playing=false,anim=null,timer=null,focused=null,rot=false;
  const rng=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  function read(key) { try{return JSON.parse(localStorage.getItem(key));}catch{return null;} }
  function put(key,v) {try{localStorage.setItem(key,JSON.stringify(v));}catch{}}
  const saved=read(KEY);if(saved?.version===E.VERSION&&saved?.stage?.id&&saved.nodes?.length)run=saved;
  record=Number(read(RECORD))||0;
  function remember() {
    if(!run)return;
    if(run.passed>record){record=run.passed;put(RECORD,record);}
    put(KEY,run);
  }
  function station() {
    $('resume').textContent=!run?'Start run':run.phase==='lost'?'Start another run':'Resume round '+run.round;
    $('newRun').hidden=!run||run.phase==='lost';
    $('best').textContent=record?'Best: '+record+' '+(record===1?'round':'rounds')+' cleared':'Best: no rounds cleared';
  }
  function enter() {
    if(playing)return;
    if(!run||run.phase==='lost')run=E.fresh(rng());
    playing=true;
    $('station').hidden=true;$('field').hidden=false;
    if(document.fullscreenEnabled&&root.requestFullscreen&&!document.fullscreenElement)try{root.requestFullscreen().catch(()=>{});}catch{}
    remember();display();announceRound();focusPlay();
  }
  function leave(unfullscreen=true) {
    if(!playing)return;
    playing=false;anim=null;clearTimeout(timer);timer=null;remember();
    $('field').hidden=true;$('station').hidden=false;station();$('resume').focus();
    if(unfullscreen&&document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
  }
  function focusFirst(onBoard=false) {
    const target=circuit.querySelector('[data-key="'+(focused||'')+'"]');
    if(!onBoard&&!document.activeElement?.hasAttribute('data-key'))return;
    (target||circuit.querySelector('.contact.live'))?.focus({preventScroll:true});
  }
  function focusPlay() {
    if(run.phase==='aim')focusFirst(true);
    else $('choices').querySelector('button')?.focus({preventScroll:true});
  }
  function svg(tag,attrs={},into=circuit) {
    const node=document.createElementNS(NS,tag);
    for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val);
    into.append(node);return node;
  }
  function line(from,to,style,opts={}) {
    if(!from||!to)return;
    const path=svg('path',{d:'M'+from.x+' '+from.y+' L'+to.x+' '+to.y,class:style,...opts});
    return path;
  }
  function arrow(from,to,paint) {
    if(!from||!to)return;
    const ang=Math.atan2(to.y-from.y,to.x-from.x),x=from.x+(to.x-from.x)*.62,y=from.y+(to.y-from.y)*.62;
    const a=[x-6*Math.cos(ang-.56),y-6*Math.sin(ang-.56)],b=[x-6*Math.cos(ang+.56),y-6*Math.sin(ang+.56)];
    svg('path',{d:'M'+a.join(' ')+' L'+x+' '+y+' L'+b.join(' '),class:'tip',stroke:paint});
  }
  function tag(str,x,y,type) {
    const row=svg('text',{x,y,class:'tag '+type});
    if(rot)row.setAttribute('transform','rotate(-90 '+x+' '+y+')');
    row.textContent=str;
  }
  const labelFor=timing=>timing.max==null?timing.min+'+ ARROWS':timing.min+'–'+timing.max+' ARROWS';
  function drawBoard(){
    rot=narrow.matches;
    board.classList.toggle('portrait',rot);board.setAttribute('viewBox',rot?'0 0 400 640':'0 0 640 400');
    circuit.setAttribute('transform',rot?'translate(400 0) rotate(90)':'');
    const prevFocus=document.activeElement?.getAttribute('data-key');
    circuit.replaceChildren();
    svg('rect',{x:0,y:0,width:E.W,height:E.H,fill:'url(#pin-grid)'});
    const s=anim?anim.before:run;
    const map=new Map(s.nodes.map(v=>[v.id,v])), gate=s.stage.gate;
    const isGateOpen=gate&&map.get(gate.key)?.status==='burnt';
    for(const v of s.nodes)for(const id of v.links){
      const dst=map.get(id),isGate=gate?.from===v.id&&gate?.to===id;
      if(!dst)continue;
      const open=isGate&&isGateOpen;
      line(v,dst,isGate?'wire wire-gate'+(open?'':' closed'):'wire');
      arrow(v,dst,open?'#88ddd1':isGate?'#eda54c':'#727b6d');
      if(isGate)tag(open?'BYPASS OPEN':'BYPASS LOCKED',(v.x+dst.x)/2,(v.y+dst.y)/2+18,open?'feed':'warning');
    }
    const warnings=new Map(s.threats.map(v=>[v.source,v]));
    for(const t of s.threats){
      const a=map.get(t.source),b=map.get(t.target),red=!!gate&&!t.opens;
      line(a,b,'wire-burn'+(red?' red':''));
      arrow(a,b,red?'#ee8065':'#eda54c');
      if(a&&gate)tag(t.opens?'OPENS FUSE':'BURNS',a.x,a.y+25,'warning');
      else if(a&&t.heat>1)tag('+'+t.heat+' HEAT',a.x,a.y+25,'warning');
    }
    if(s.boss){
      const {x,y,hp,max,timing}=s.boss,g=svg('g',{class:'core'});
      svg('circle',{cx:x,cy:y,r:18,fill:'#151716',stroke:'currentColor','stroke-width':2},g);
      if(timing){
        svg('circle',{cx:x,cy:y,r:11,fill:'none',stroke:'currentColor'},g);
        svg('path',{d:'M'+x+' '+(y-8)+' V'+y+' L'+(x+5)+' '+(y+3),fill:'none',stroke:'currentColor'},g);
      }else svg('path',{d:'M'+(x-8)+' '+y+' L'+(x-4)+' '+(y-6)+' H'+(x+4)+' L'+(x+8)+' '+y+' L'+(x+4)+' '+(y+6)+' H'+(x-4)+' Z',fill:'none',stroke:'currentColor'},g);
      for(let i=0;i<max;i++)svg('circle',{cx:x+(i-(max-1)/2)*9,cy:y+26,r:2.7,fill:i<hp?'#88ddd1':'#5b5f4f'},g);
    }
    const feeds=s.boss?.feeds||[];
    const marked=map.has(focused)?focused:null;
    for(const v of s.nodes){
      const {x,y,status,id,kind}=v,g=svg('g',{class:'contact '+(status==='burnt'?'ash':status==='popped'?'spent':'live')+(markFor(v)?' start':'')+(id===marked?' current':'')});
      if (status==='live'&&!anim&&run.phase==='aim'&&kind!=='breaker') {
        g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('data-key',id);
        g.setAttribute('aria-label',(kind==='relay'?'Relay':feeds.includes(id)?'Feed':'Dot')+' '+id+(warnings.has(id)?', burn source':''));
        g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();take(v.x,v.y);}});
      }
      if(kind==='breaker'){
        svg('rect',{x:x-7,y:y-7,width:14,height:14,fill:'#151716',stroke:isGateOpen?'#88ddd1':'#eda54c','stroke-width':2},g);
        tag(isGateOpen?'OPEN':'FUSE',x,y+20,isGateOpen?'feed':'warning');
      }else if(status==='burnt'){
        svg('path',{d:'M'+(x-5)+' '+(y-5)+' L'+(x+5)+' '+(y+5)+' M'+(x-5)+' '+(y+5)+' L'+(x+5)+' '+(y-5),fill:'none',stroke:'currentColor','stroke-width':2},g);
      }else if(kind==='relay'){
        svg('path',{d:'M'+x+' '+(y-9)+' L'+(x+9)+' '+y+' L'+x+' '+(y+9)+' L'+(x-9)+' '+y+' Z',class:'rim'},g);
        svg('circle',{cx:x,cy:y,r:2.2,class:'fill'},g);
        if(markFor(v))tag('START',x,y-20,'feed');
      }else svg('circle',{cx:x,cy:y,r:status==='live'?5.7:3.4,class:status==='live'?'fill':'rim'},g);
      if(status==='live'&&kind!=='breaker'){
        svg('circle',{cx:x,cy:y,r:16,fill:'none',stroke:'#88ddd1','stroke-width':1.35,class:'focus-ring'},g);
        // This transparent pad receives pointer/focus events; gameplay uses nearest distance.
        svg('circle',{cx:x,cy:y,r:20,fill:'transparent'},g);
      }
      if(warnings.has(id)){const red=!!gate&&!warnings.get(id).opens;svg('path',{d:'M'+x+' '+(y-15)+' L'+(x+14)+' '+(y+10)+' H'+(x-14)+' Z',class:'burn-source'+(red?' red':'')},g);}
      if(feeds.includes(id)&&s.boss.hp){
        svg('path',{d:'M'+(x-8)+' '+(y-13)+' H'+(x-13)+' V'+(y+13)+' H'+(x-8)+' M'+(x+8)+' '+(y-13)+' H'+(x+13)+' V'+(y+13)+' H'+(x+8),class:'feed-mark'},g);
        tag(s.boss.timing?labelFor(s.boss.timing):['FEED A','FEED B'][feeds.indexOf(id)],x,y-23,'feed');
      }
    }
    if(anim){
      const {res}=anim, byBeat=new Map();
      res.waves.forEach((wave,i)=>wave.forEach(id=>byBeat.set(id,i)));
      for(const edge of res.links)line(map.get(edge.from),map.get(edge.to),'trail',{pathLength:1,style:'--delay:'+Math.max(0,(byBeat.get(edge.to)-1)*70)+'ms'});
      for(const t of res.fired)line(map.get(t.source),map.get(t.target),'trail burnt',{pathLength:1,style:'--delay:'+((res.waves.length-1)*70+75)+'ms'});
    }
    if(prevFocus&&marked)focusFirst(true);
    function markFor(v){return s.round===1&&v.kind==='relay'&&v.status==='live';}
  }
  function display() {
    if(!playing)return;
    const stage=run.stage, shown=anim?anim.before:run;
    $('round').textContent='Round '+run.round+' / '+stage.type;
    $('name').textContent=stage.name;
    $('hull').textContent=run.hull+' / '+E.HULL_MAX;
    $('heat').textContent=shown.heat+' / '+E.HEAT_LIMIT;$('heat').dataset.hot=String(shown.heat>=E.HEAT_LIMIT-1);
    $('sparks').textContent=run.moves;
    $('shield').hidden=!shown.buffer;
    $('goalLabel').textContent=run.boss?'CORE HITS':'DOT TARGET';
    $('goal').textContent=run.boss?(shown.boss.max-shown.boss.hp)+' / '+shown.boss.max:shown.cleared+' / '+stage.goal;
    $('brief').textContent=stage.brief;
    $('legend').replaceChildren();
    const help=[['Diamond',' relay'],['Triangle',' burn source'],['Dash',' burn path']].concat(run.boss?[['Brackets',' boss feeds']]:[]);
    for(const [icon,word]of help){const row=document.createElement('span'),s=document.createElement('b');s.textContent=icon;row.append(s,word);$('legend').append(row);}
    panel();drawBoard();
  }
  function announceRound(){ $('announce').textContent='Round '+run.round+', '+run.stage.name+'.'; }
  function panel() {
    const p=$('panel'), target=$('choices'), cooling=$('cooling');p.hidden=!!anim||run.phase==='aim';target.replaceChildren();
    p.classList.toggle('supply-panel',run.phase==='reward');cooling.hidden=true;cooling.textContent='';
    if(p.hidden)return;
    const title=$('resolution'),sub=$('recap');
    function action(name,detail,fn,primary=false){
      const b=document.createElement('button');b.type='button';b.textContent=name;if(primary)b.className='prime';
      if(detail){const s=document.createElement('span');s.textContent=detail;b.append(s);}
      b.onclick=fn;target.append(b);
    }
    function toPlay(){focused=null;remember();display();announceRound();focusFirst(true);}
    const failure=E.failureView(run);
    if(run.phase==='retry'){
      title.textContent=run.round===1?'First Spark · try again':'Round '+run.round+' · try again';
      sub.textContent=failure.cause+' '+failure.outcome;
      action('Retry round',failure.retry,()=>{E.retry(run);toPlay();},true);
    } else if(run.phase==='lost'){
      title.textContent='Run over';
      sub.textContent=failure.cause+' '+failure.outcome+' '+run.score+' dots scored.';
      action('New run','A different seed.',()=>{run=E.fresh(rng());toPlay();},true);
      action('Retry same run','Same boards from round one.',()=>{run=E.fresh(run.seed);toPlay();});
    } else {
      const supply=E.supplyView(run);
      title.textContent='Pick one supply';
      sub.textContent='Next: '+supply.next+' · '+supply.outlook;
      cooling.textContent=supply.cooling;cooling.hidden=!supply.cooling;
      for(const card of supply.cards)action(card.label,card.detail,()=>{if(E.advance(run,card.id))toPlay();});
    }
  }
  function nearest(e) {
    const mat=circuit.getScreenCTM();if(!mat)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse());
    if(p.x<0||p.x>E.W||p.y<0||p.y>E.H)return;
    return p;
  }
  function take(x,y){
    if(!playing||anim||run.phase!=='aim')return;
    const before={...run,nodes:run.nodes.map(v=>({...v})),boss:run.boss&&{...run.boss},threats:[...run.threats]};
    const res=E.fire(run,x,y);
    if(!res.roots.length){
      $('announce').textContent=before.boss&&Math.hypot(x-before.boss.x,y-before.boss.y)<30?'Core is shielded. No spark spent.':'No contact in range. No spark spent.';
      return;
    }
    focused=null;remember();anim={before,res};display();
    const finish=()=>{
      timer=null;anim=null;if(!playing)return;
      display();
      const failure=E.failureView(run);
      $('announce').textContent=run.phase==='aim'?run.moves+(run.moves===1?' spark left':' sparks left'):
        failure?failure.cause+' '+failure.outcome:$('resolution').textContent;
      focusPlay();
    };
    timer=setTimeout(finish,short.matches?30:Math.min(770,res.waves.length*70+(res.fired.length?220:115)));
  }
  $('resume').onclick=enter;
  $('newRun').onclick=()=>{if(window.confirm('Start over and replace this attempt?')){run=E.fresh(rng());remember();enter();}};
  $('exit').onclick=()=>leave();
  document.addEventListener('fullscreenchange',()=>{if(playing&&!document.fullscreenElement)leave(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playing&&!document.fullscreenElement)leave(false);});
  narrow.addEventListener('change',()=>{if(playing)drawBoard();});
  board.addEventListener('click',e=>{const p=nearest(e);if(p)take(p.x,p.y);});
  board.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||!playing||anim||run.phase!=='aim')return;
    const p=nearest(e),key=p&&E.preview(run,p.x,p.y).roots[0];
    if(key===focused)return;
    focused=key;for(const v of circuit.querySelectorAll('[data-key]'))v.classList.toggle('current',v.getAttribute('data-key')===key);
  });
  board.addEventListener('pointerleave',()=>{focused=null;for(const v of circuit.querySelectorAll('.current'))v.classList.remove('current');});
  station();
})();
