(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports = build(require('../engine.js'));
  else root.Exposure = build(root.Pressure);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (P) {
  'use strict';
  const {W, H, R} = P;
  const HEAT_LIMIT = 5, HULL_MAX = 3, VERSION = 1;
  const n = (id, x, y, links='', kind='spark') => ({id,x,y,kind,links:links.split(' ').filter(Boolean)});
  const t = (source,target,heat=1) => ({source,target,heat});
  const upgrade = {
    vent:{id:'vent',name:'Heat Sink',brief:'Vent two extra heat now.'},
    spark:{id:'spark',name:'Spare Wick',brief:'One extra spark next round.'},
    jacket:{id:'jacket',name:'Ceramic Sleeve',brief:'Absorb the heat from the next burn next round. The burn can still remove a dot.'},
    patch:{id:'patch',name:'Hull Plate',brief:'Repair one hull after the boss.'}
  };
  const transfer = {
    name:'Second Shift', type:'Rush', brief:'Warnings change after each spark. A fuse still makes heat if its target is gone.',
    sparks:3, goal:13,
    nodes:[n('A',103,120,'a b','relay'),n('a',60,61),n('b',182,72),
      n('B',289,240,'c d x','relay'),n('c',183,223),n('d',228,327),n('x',370,326),
      n('C',458,145,'e f g h y','relay'),n('e',399,65),n('f',529,62),n('g',567,175),n('h',510,268),n('y',406,220)],
    threats:[t('A','d')], after:{1:[t('B','g',2)],2:[t('C','y')]} 
  };
  const shunt = {
    id:'shunt',name:'Shunt Core',type:'Boss',sparks:3,goal:0,
    brief:'Open the bypass with the amber burn. Stop the red burn from cutting the feed route. Then chain to both marked feeds for each hit.',
    boss:{x:320,y:200,hp:2,max:2,feeds:['L','R']},nextFeeds:['U','V'],nextThreats:[],
    gate:{from:'J',to:'L',key:'K'},
    nodes:[n('A',85,100,'a','relay'),n('a',160,74),n('B',85,260,'b','relay'),n('b',166,293),
      n('F',88,183,'x y z'),n('x',145,132),n('y',162,185),n('z',145,237),
      n('K',256,111,'','breaker'),n('J',294,53,'L R','relay'),n('L',464,58,'','feed'),n('R',553,128,'','feed'),
      n('C',305,331,'D','relay'),n('D',399,295,'U V'),n('U',510,245,'','feed'),n('V',538,344,'','feed')],
    threats:[t('A','J',3),{...t('F','K'),opens:'bypass'}]
  };
  const exchange = {
    id:'exchange',name:'Fuse Exchange',type:'Rush',sparks:3,goal:13,
    brief:'Another fuse arms after the first shot. Watch the heat on each burn before choosing a bank.',
    nodes:[n('A',139,106,'a b c','relay'),n('a',61,62),n('b',68,149),n('c',214,57),
      n('B',160,281,'d e f j','relay'),n('d',244,217),n('e',77,258),n('f',96,338),n('j',238,347),
      n('C',437,198,'g h i k m','relay'),n('g',386,77),n('h',505,62),n('i',555,142),n('k',558,265),n('m',456,327)],
    threats:[t('A','g',2),t('B','a')],after:{1:[t('C','d')]}
  };
  const crossfire = {
    id:'crossfire',name:'Crossfire',type:'Rush',sparks:3,goal:14,
    brief:'Two banks threaten each other. After one spark, the surviving fuses turn on the third bank.',
    nodes:[n('A',126,103,'a b c','relay'),n('a',69,53),n('b',64,116),n('c',217,67),
      n('B',490,106,'d e f j m','relay'),n('d',558,56),n('e',587,121),n('f',552,191),n('j',408,63),n('m',407,155),
      n('C',307,294,'g h i k','relay'),n('g',219,266),n('h',231,346),n('i',396,280),n('k',389,352)]
  };
  const bases = {
    first:{...P.boards[0], id:'first',type:'Warm-up',brief:'Start from a diamond. A spark follows the arrows. Clear both banks; retries are free here.'},
    toll:{...P.boards[1], id:'toll',type:'Toll',threats:[t('A','C'),t('B','D')],brief:'Dashed lines show what burns after this spark. Hit a fuse to stop it, or take the heat.'},
    split:{...P.boards[2], id:'split',type:'Guard',brief:'Two fuses arm at once. Trace the arrows before you strike.'},
    feeds:{...P.boards[3], id:'feeds',type:'Boss',brief:'Each core hit needs one chain to reach both bracketed feeds. The center is shielded.'},
    signal:{...P.boards[4],id:'signal',type:'Guard',brief:'Two marked fuses fire after the first spark. You have two chances to reach quota.'},
    bypass:{...P.boards[5],id:'bypass',type:'Switch',brief:'Amber burns open the bypass. Red burns cut a route. Shooting a fuse stops its burn.'},
    clock:{...P.boards[6],id:'clock',type:'Boss',brief:'The arrival at the marked feed must cross the number of arrows shown. The starting contact counts as zero.'},
    rush:{...transfer,id:'rush'},shunt,exchange,crossfire
  };
  const DECK = ['toll','split','signal','bypass','rush','exchange'];
  function mix(x) {
    x ^= x >>> 16; x = Math.imul(x, 0x7feb352d);
    x ^= x >>> 15; x = Math.imul(x, 0x846ca68b);
    return (x ^ (x >>> 16)) >>> 0;
  }
  function hash(seed,round,tag=0) {
    return mix((Number(seed)>>>0)^Math.imul(round,0x9e3779b1)^Math.imul(tag,0x85ebca6b));
  }
  function pattern(seed,round) {
    if (round<=4) return ['first','toll','split','feeds'][round-1];
    if (round%4===0) {
      if (round===8) return 'clock';
      if (round===12) return 'shunt';
      // Rotate three bosses per block without back-to-back repeats. Seed sets direction.
      const bosses=['shunt','feeds','clock'];
      const offset=round/4-3;
      return bosses[(hash(seed,12,4)&1)?offset%3:(3-offset%3)%3];
    }
    if(round===25)return 'crossfire';
    const deckKeys=round>25?[...DECK,'crossfire']:DECK;
    const offset=round-Math.floor(round/4)-(round>25?20:4);
    const block=Math.floor(offset/deckKeys.length);
    const shuffle=k=>{
      const deck=deckKeys.slice();
      for(let i=deck.length-1;i>0;i--){
        const j=hash(seed,k+1,i)%(i+1);
        [deck[i],deck[j]]=[deck[j],deck[i]];
      }
      return deck;
    };
    const deck=shuffle(block);
    const previous=block>0?shuffle(block-1).at(-1):round>25?'crossfire':null;
    if(deck[0]===previous)[deck[0],deck[1]]=[deck[1],deck[0]];
    return deck[offset%deckKeys.length];
  }
  function blueprint(seed,round) {
    const id=pattern(seed,round), base=bases[id], salt=hash(seed,round,2);
    const tier=round<5?0:round<13?1:round<25?2:3;
    const flipX=round>4&&!!(salt&1),flipY=round>4&&!!(salt&2);
    const place=(v,i)=> {
      const dx=round>4?((hash(seed,round,29+i*2)%17)-8):0;
      const dy=round>4?((hash(seed,round,31+i*2)%13)-6):0;
      return {...v,x:(flipX?W-v.x:v.x)+dx,y:(flipY?H-v.y:v.y)+dy};
    };
    function threats(arr=[]) {
      return arr.map(v=>{
        let target=v.target;
        // Sibling leaves stay on the same branch, but the hazard crosses a different wire.
        if (round>4 && (salt&8) && id==='split' && target==='g') target='e';
        if (round>4 && (salt&8) && id==='signal' && target==='g') target='f';
        if (round>4 && (salt&8) && id==='rush' && target==='g') target='h';
        return {...v,target,heat:v.opens?v.heat:Math.min(3,v.heat+(tier>=2&&id!=='toll'&&id!=='exchange'&&id!=='crossfire'?1:0))};
      });
    }
    const alternate=round>4&&!!(salt&16);
    const alternateToll=alternate&&id==='toll';
    const alternateCutover=alternate&&id==='bypass';
    const banks=['A','B','C'];
    const third=banks[salt%banks.length], traded=banks.filter(id=>id!==third);
    const leaves={A:'a',B:'d',C:'g'};
    let firstWarnings=base.threats;
    if(id==='crossfire')firstWarnings=traded.map((id,i)=>t(id,leaves[traded[1-i]]));
    if(id==='rush')firstWarnings=[t(alternate?'B':'A','g',2)];
    if(id==='signal'&&alternate)firstWarnings=[t('d','B',2),t('f','C',2)];
    if(id==='shunt'&&alternate)firstWarnings=[{...shunt.threats[0],source:'B'},shunt.threats[1]];
    if(alternateToll)firstWarnings=[t('B','C'),t('A','D')];
    if(alternateCutover)firstWarnings=base.threats.map(v=>({...v,source:v.opens?'A':'B'}));
    if(id==='exchange'&&alternate)firstWarnings=[t('A','g'),t('B','a',2)];
    const lateWarnings=id==='rush'?{1:[t(alternate?'A':'B','h',2)],2:[t('C','y')]}:id==='crossfire'?{1:traded.map(id=>t(id,third,2))}:base.after||{};
    let goal=base.goal;
    if (id==='signal') goal+=Math.min(tier,2);
    if (id==='rush') goal-=tier<2?1:0;
    if (id==='exchange'&&tier>=2) goal++;
    return {...base,goal,tier,threats:threats(firstWarnings),nextThreats:threats(base.nextThreats),
      after:Object.fromEntries(Object.entries(lateWarnings).map(([i,v])=>[i,threats(v)])),
      nodes:base.nodes.map((v,i)=>({...place(v,i),links:alternateCutover&&v.id==='A'?['a','B']:
        alternateCutover&&v.id==='B'?['a']:[...v.links]})),
      boss:base.boss&&place({...base.boss,feeds:[...base.boss.feeds]},99)};
  }
  function open(s,perk=null,stage=blueprint(s.seed,s.round)) {
    s.stage=stage;
    s.nodes=stage.nodes.map(v=>({...v,links:[...v.links],status:'live'}));
    s.boss=stage.boss&&{...stage.boss,feeds:[...stage.boss.feeds]};
    s.threats=stage.threats.slice();
    s.perk=perk;
    s.moves=stage.sparks+(perk==='spark'?1:0);
    s.buffer=perk==='jacket'?1:0;
    s.shots=0;s.cleared=0;s.phase='aim';s.offer=[];s.last=null;delete s.reason;
    s.checkpoint=s.score;
    return s;
  }
  function fresh(seed=1) {
    return open({version:VERSION,seed:Number(seed)>>>0,round:1,hull:HULL_MAX,heat:0,score:0,passed:0});
  }
  function preview(s,x,y) { return P.preview(s,x,y); }
  function getOffers(s) {
    const choices=[upgrade.spark,upgrade.jacket];
    if (s.heat>=2) choices.push(upgrade.vent);
    if (s.stage.boss&&s.hull<HULL_MAX) choices.push(upgrade.patch);
    return choices;
  }
  function fire(s,x,y) {
    const res=preview(s,x,y);
    if (!res.roots.length) return res;
    res.heatBefore=s.heat;
    const popped=new Set(res.popped), burnt=new Set(res.fired.map(v=>v.target));
    s.last=res;s.shots++;s.moves--;s.heat=res.heatAfter;s.buffer=res.bufferAfter;
    for (const v of s.nodes) {
      if (popped.has(v.id)) v.status='popped';
      else if (v.status==='live'&&burnt.has(v.id)) v.status='burnt';
    }
    s.cleared+=popped.size;s.score+=popped.size;
    s.threats=[];
    if (s.boss&&res.bossHit) {
      s.boss.hp--;
      if (s.boss.hp) {
        s.boss.feeds=[...s.stage.nextFeeds];
        if (s.stage.nextTiming) s.boss.timing={...s.stage.nextTiming};
        s.threats=s.stage.nextThreats.filter(t=>s.nodes.some(v=>v.id===t.source&&v.status==='live'));
      }
    } else if (!s.boss) {
      s.threats=(s.stage.after[s.shots]||[]).filter(t=>s.nodes.some(v=>v.id===t.source&&v.status==='live'));
    }
    const won=s.boss?s.boss.hp===0:s.cleared>=s.stage.goal;
    const hot=s.heat>=HEAT_LIMIT;
    if (hot||(!s.moves&&!won)||(!won&&!s.nodes.some(v=>v.status==='live'&&v.kind!=='breaker'))) {
      if (s.round>1) s.hull--;
      s.phase=s.hull?'retry':'lost';
      s.reason=hot?'overheat':s.boss?'core':'quota';
      s.score=s.checkpoint;
    } else if (won) {
      s.passed=s.round;s.phase='reward';s.offer=getOffers(s);
    }
    return res;
  }
  function retry(s) {
    if (s.phase!=='retry') return false;
    s.heat=0;
    return open(s,s.perk,s.stage);
  }
  function heatAfter(s,id) { return Math.max(0,s.heat-1-(id==='vent'?2:0)); }
  function hullAfter(s,id) { return id==='patch'?Math.min(HULL_MAX,s.hull+1):s.hull; }
  function failureView(s) {
    if(s.phase!=='retry'&&s.phase!=='lost')return null;
    let cause;
    if(s.reason==='overheat'){
      const before=s.last?.heatBefore;
      const heat=Number.isFinite(before)&&before<s.heat?'Burns raised heat from '+before+' to '+s.heat+'.':'Heat reached '+s.heat+'.';
      cause=heat+' The limit is '+HEAT_LIMIT+'.';
    } else if(s.boss) {
      const made=s.boss.max-s.boss.hp;
      cause=made+' of '+s.boss.max+' core hits. The core survived.';
    } else {
      cause='Cleared '+s.cleared+(s.cleared===1?' dot.':' dots.')+' Target: '+s.stage.goal+'. '+(s.moves===0?'No sparks left.':'No live dots left.');
    }
    const outcome=s.phase==='lost'?'Cleared '+s.passed+(s.passed===1?' round.':' rounds.'):
      s.round===1?'Warm-up retries are free.':'Lost 1 hull. '+s.hull+' left.';
    return {cause,outcome,retry:s.round===1?'Same board, fresh sparks.':'Same board, fresh sparks, heat resets to 0.'};
  }
  function supplyView(s) {
    if(s.phase!=='reward')return null;
    const next=blueprint(s.seed,s.round+1), normalHeat=heatAfter(s), coolerHeat=heatAfter(s,'vent');
    const cards={
      spark:{label:'1 extra shot', detail:'Next round: '+next.sparks+' → '+(next.sparks+1)+' shots.'},
      jacket:{label:'Heat shield', detail:'The first burn next round adds no heat. A dot can still burn.'},
      vent:{label:'Remove '+(normalHeat-coolerHeat)+' extra heat', detail:'Start at '+coolerHeat+'/'+HEAT_LIMIT+' heat instead of '+normalHeat+'/'+HEAT_LIMIT+'.'},
      patch:{label:'Repair 1 hull', detail:s.hull+'/'+HULL_MAX+' → '+hullAfter(s,'patch')+'/'+HULL_MAX+' hull.'}
    };
    const openingHeat=next.threats.reduce((total,burn)=>total+burn.heat,0);
    const outlook=openingHeat?'Opening burns: up to +'+openingHeat+' heat.':'No burns on the first shot.';
    return {next:next.name,outlook,cooling:s.heat>normalHeat?'Automatic cooldown: '+s.heat+'/'+HEAT_LIMIT+' → '+normalHeat+'/'+HEAT_LIMIT+' heat.':'',
      cards:s.offer.filter(entry=>cards[entry.id]).map(({id})=>({id,...cards[id]}))};
  }
  function advance(s,id) {
    if (s.phase!=='reward'||!s.offer.some(v=>v.id===id)) return false;
    s.heat=heatAfter(s,id);
    s.hull=hullAfter(s,id);
    s.round++;
    return open(s,id);
  }
  return {W,H,R,HEAT_LIMIT,HULL_MAX,VERSION,blueprint,fresh,preview,fire,retry,failureView,supplyView,advance};
});
