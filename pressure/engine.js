(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports = build();
  else root.Pressure = build();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const W = 640, H = 400, R = 68, HEAT_LIMIT = 4;
  const n = (id, x, y, links = '', kind = 'spark') => ({id, x, y, kind, links: links.split(' ').filter(Boolean)});
  const t = (source, target, heat = 1) => ({source, target, heat});
  const bypass = source => ({source, target:'K', heat:1, opens:'bypass'});
  const offers = [
    {id:'coolant',name:'Coolant',brief:'Vent two heat now.'},
    {id:'buffer',name:'Buffer',brief:'Absorb the heat from one future burn, but not the damage.'}
  ];
  const boards = [
    {name:'First Spark',brief:'Clear all seven dots. Start at a cyan junction to follow its arrows.',goal:7,sparks:2,
      nodes:[n('A',120,144,'a b','relay'),n('a',245,84),n('b',242,194),
        n('C',390,252,'c d e','relay'),n('c',516,165),n('d',530,251),n('e',512,334)],
      threats:[]},
    {name:'Bridge Toll',brief:'Clear eight to pass. The long route can score a ninth dot, but runs hotter.',goal:8,sparks:2,
      nodes:[n('A',111,103,'a D'),n('a',204,55),n('B',172,255,'b c j'),n('b',73,303),n('c',276,306),n('j',82,366),n('C',396,167,'d e f g','relay'),n('d',462,60),n('e',539,117),n('f',533,220),n('g',452,282),n('D',370,336)],
      threats:[t('A','C',1), t('B','D',2)]},
    {name:'The Split',brief:'One upstream junction can save both threatened pieces. Raw chain size is a poor guide.',goal:10,sparks:2,
      nodes:[n('A',110,202,'B C','relay'),n('B',218,108,'a'),n('C',231,284),n('a',320,72),n('D',415,201,'d e f g h'),n('d',424,76),n('e',522,99),n('f',553,190),n('g',530,280),n('h',429,326)],
      threats:[t('B','a',2),t('C','g',1)]},
    {name:'Twin Feed',brief:'One connected chain must reach both marked feeds. The center cannot be hit directly.',goal:0,sparks:2,
      boss:{x:320,y:200,hp:2,max:2,feeds:['L','R']},nextFeeds:['U','V'],
      nodes:[n('A',94,111,'B C','relay'),n('B',181,65,'L T'),n('L',264,67,'','feed'),n('C',183,160,'D'),n('D',277,121,'R L'),n('R',408,93,'','feed'),
        n('E',100,308,'F','relay'),n('F',208,319,'U G'),n('U',290,348,'','feed'),n('G',298,285,'H'),n('H',406,310,'V'),n('V',509,285,'','feed'),n('T',516,149)],
      threats:[t('T','U',1)], nextThreats:[t('F','V',2)]},
    {name:'Last Transmission',brief:'Choose a route that defuses both charges, then finish the far bank. You only get two sparks.',goal:10,sparks:2,
      nodes:[n('A',90,187,'B C Z','relay'),n('B',176,99,'b'),n('b',281,59),n('C',176,288,'c'),n('c',290,337),n('Z',255,191),n('D',432,204,'d e f g h'),n('d',418,81),n('e',528,102),n('f',565,198),n('g',531,295),n('h',423,331)],
      threats:[t('B','D',2),t('C','g',2)]},
    {name:'Cutover',brief:'Save the main relay from the red burn. Let the amber fuse open the bypass.',goal:8,sparks:2,
      gate:{from:'R',to:'T',key:'K'},
      nodes:[n('A',104,113,'a'),n('a',213,58),n('B',100,269,'A'),n('K',246,265,'','breaker'),
        n('R',310,176,'r s T','relay'),n('r',312,70),n('s',370,85),
        n('T',461,211,'t u','relay'),n('t',554,165),n('u',557,273)],
      threats:[t('A','R',3),bypass('B')]},
    {name:'Clock Splitter',brief:'The core has a timing lock. Count the arrows your wave crosses before it reaches the marked feed.',goal:0,sparks:2,
      boss:{x:317,y:210,hp:2,max:2,feeds:['F'],timing:{min:3,max:null}},
      nextFeeds:['G'],nextTiming:{min:1,max:2},nextThreats:[],threats:[],
      nodes:[n('D',88,87,'A','relay'),n('A',176,72,'B'),n('B',284,72,'F'),n('F',461,77,'','feed'),
        n('S',357,135,'F'),n('P',191,261,'J','relay'),n('J',328,292,'G'),n('G',505,324,'','feed'),
        n('Q',85,335,'q'),n('q',203,346,'J')]}
  ];
  function open(s) {
    const stage = boards[s.round - 1];
    const mirror = s.round > 1 && (s.seed >>> ((s.round - 1) % 16)) & 1;
    s.stage = stage;
    s.nodes = stage.nodes.map(v => ({...v, x:mirror ? W-v.x : v.x, links:v.links.slice(),status:'live'}));
    s.boss = stage.boss ? {...stage.boss, x:mirror ? W-stage.boss.x : stage.boss.x, feeds:stage.boss.feeds.slice()} : null;
    s.threats = stage.threats.map(v=>({...v}));
    s.moves = stage.sparks;
    s.cleared = 0;
    s.phase = 'aim';
    s.offer = [];
    s.last = null;
    s.checkpoint = {score:s.score};
    return s;
  }
  function fresh(seed=1) {
    return open({seed:Number(seed)>>>0,round:1,score:0,heat:0,hull:2,buffer:0});
  }
  function preview(s,x,y) {
    const res = {x,y,roots:[],waves:[],links:[],popped:[],bossHit:false,arrival:null,prevented:[],fired:[],heatAfter:s.heat};
    if(s.phase!=='aim' || !Number.isFinite(x) || !Number.isFinite(y)) return res;
    if(s.boss && Math.hypot(x-s.boss.x,y-s.boss.y)<30) return res;
    const live = new Map(s.nodes.filter(v=>v.status==='live'&&v.kind!=='breaker').map(v=>[v.id,v]));
    const gate=s.stage.gate, gateOpen=gate&&s.nodes.some(v=>v.id===gate.key&&v.status==='burnt');
    let best, dist=Infinity;
    for(const v of live.values()){
      const d=Math.hypot(x-v.x,y-v.y);
      if(d<=R && d<dist){dist=d;best=v.id;}
    }
    if(!best) return res;
    res.roots=[best];
    const visited=new Set(res.roots);
    res.waves.push(res.roots);
    for(let i=0;i<res.waves.length;i++){
      const wave=[];
      for(const id of res.waves[i]) for(const next of live.get(id).links) {
        if(!live.has(next) || visited.has(next) || (gate && !gateOpen && gate.from===id && gate.to===next)) continue;
        visited.add(next);
        res.links.push({from:id,to:next});
        wave.push(next);
      }
      if(wave.length) res.waves.push(wave);
    }
    res.popped=[...visited];
    res.bossHit=!!s.boss && s.boss.feeds.every(id=>visited.has(id));
    if(s.boss?.timing){
      const index=res.waves.findIndex(ids=>ids.includes(s.boss.feeds[0]));
      res.arrival=index<0?null:index;
      const {min,max}=s.boss.timing;
      res.bossHit=index>=min&&(max===null||index<=max);
    }
    let buffer=s.buffer;
    for(const threat of s.threats){
      if(visited.has(threat.source)) res.prevented.push(threat);
      else if(live.has(threat.source)){
        res.fired.push(threat);
        if(buffer) buffer--;
        else res.heatAfter+=threat.heat;
      }
    }
    res.bufferAfter=buffer;
    return res;
  }
  function fire(s,x,y) {
    const res=preview(s,x,y);
    if(!res.roots.length) return res;
    s.last=res;
    s.moves--;
    const hit=new Set(res.popped), burnt=new Set(res.fired.map(v=>v.target));
    for(const v of s.nodes) {
      if(hit.has(v.id)) v.status='popped';
      else if(burnt.has(v.id) && v.status==='live') v.status='burnt';
    }
    s.heat=res.heatAfter;
    s.buffer=res.bufferAfter;
    s.cleared+=hit.size;
    s.score+=hit.size;
    s.threats=[];
    if(res.bossHit) {
      s.boss.hp--;
      if(s.boss.hp) {
        s.boss.feeds=s.stage.nextFeeds.slice();
        if(s.stage.nextTiming)s.boss.timing={...s.stage.nextTiming};
        s.threats=s.stage.nextThreats.map(v=>({...v}));
      }
    }
    const goal=s.boss ? s.boss.hp===0 : s.cleared>=s.stage.goal;
    if(s.heat>=HEAT_LIMIT || (!s.moves&&!goal)) {
      if(s.round!==1)s.hull--;
      s.phase=s.hull>0?'retry':'lost';
    } else if(goal) {
      s.phase=s.round===boards.length?'won':'reward';
      s.offer=s.phase==='reward'?offers.slice():[];
    }
    return res;
  }
  function advance(s,key='coolant') {
    if(s.phase!=='reward'||!offers.some(v=>v.id===key)) return s;
    if(key==='coolant') s.heat=Math.max(0,s.heat-2);
    if(key==='buffer') s.buffer=1;
    s.round++;
    return open(s);
  }
  function retry(s) {
    if(s.phase==='lost'||s.phase==='won') {
      Object.assign(s,fresh(s.seed));
    } else if(s.phase==='retry') {
      s.score=s.checkpoint.score;
      s.buffer=0;
      s.heat=0;
      open(s);
    }
    return s;
  }
  return {W,H,R,HEAT_LIMIT,boards,fresh,preview,fire,advance,retry};
});
