(function (root, build) {
  if (typeof module === 'object' && module.exports) module.exports=build(require('./engine.js'));
  else root.FaultPuzzles=build(root.Pressure);
})(typeof globalThis!=='undefined'?globalThis:this, function (P) {
  'use strict';
  const n=(id,x,y,links='',kind='spark')=>({id,x,y,kind,links:links.split(' ').filter(Boolean)});
  const burn=(source,target,heat=1)=>({source,target,heat});
  const bypass=source=>({source,target:'K',heat:1,opens:'bypass'});
  const levels=[
    {id:'switchyard',name:'Switchyard',brief:'Start at a diamond. A spark follows the arrows from that dot. Clear both banks.',par:2,pass:5,
      nodes:[n('A',105,117,'a b','relay'),n('a',218,67),n('b',216,166),n('B',356,253,'c d e','relay'),n('c',464,137),n('d',542,240),n('e',476,337)]},
    {id:'one-bad-wire',name:'One Bad Wire',brief:'A marked dot burns its neighbor after your shot, unless your chain hits the source.',par:2,pass:7,
      nodes:[n('A',107,235,'a b','relay'),n('a',174,326),n('b',228,194),n('B',413,143,'c d e f','relay'),n('c',336,71),n('d',471,61),n('e',548,139),n('f',486,244)],
      threats:[burn('A','a')]},
    {id:'two-red-tags',name:'Two Red Tags',brief:'Both dashed burns fire after the first spark. A chain only stops the sources it reaches.',par:2,pass:8,
      nodes:[n('A',112,192,'B C x','relay'),n('B',214,92),n('C',215,283),n('x',294,195),
        n('D',434,195,'d e f g h','relay'),n('d',433,65),n('e',542,112),n('f',564,210),n('g',525,303),n('h',411,328)],
      threats:[burn('B','x'),burn('C','g')]},
    {id:'break-the-glass',name:'Break the Glass',brief:'The amber burn opens the bypass. The red burn destroys a relay. Both fire after your first shot.',par:2,pass:7,
      gate:{from:'R',to:'T',key:'K'},nodes:[n('A',95,97,'a'),n('a',187,61),n('K',237,286,'','breaker'),
        n('R',298,152,'r s T','relay'),n('r',292,57),n('s',389,68),n('T',454,238,'t u B','relay'),
        n('t',556,199),n('u',550,310),n('B',113,302)],
      threats:[burn('A','R',3),bypass('B')]},
    {id:'slow-lantern',name:'Slow Lantern',brief:'For three stars, reach the bracketed lamp across at least three arrows. A shortcut gets there too early.',par:2,pass:8,
      clock:{id:'F',min:3,max:null},nodes:[n('A',90,100,'B','relay'),n('B',185,95,'C'),n('C',294,91,'F'),
        n('F',485,88,'','feed'),n('S',334,235,'F d e f g','relay'),n('d',172,247),n('e',254,335),n('f',455,340),n('g',533,253)]},
    {id:'twin-lamps',name:'Twin Lamps',brief:'For three stars, both bracketed lamps must light in the same chain. One is on a burn path.',par:2,pass:9,
      pair:['x','y'],nodes:[n('D',107,203,'A B','relay'),n('A',207,104,'x'),n('B',212,300,'y'),
        n('x',321,66,'','feed'),n('y',346,315,'','feed'),n('C',450,178,'f g h i j','relay'),
        n('f',424,69),n('g',526,84),n('h',568,159),n('i',559,241),n('j',447,276)],
      threats:[burn('B','y')]},
    {id:'second-warning',name:'Second Warning',brief:'A different warning appears after the first spark. Check it before spending spark two.',par:3,pass:10,
      nodes:[n('A',108,109,'a b','relay'),n('a',192,66),n('b',221,151),n('B',165,256,'c d e','relay'),
        n('c',76,303),n('d',201,340),n('e',274,274),n('C',428,193,'f g h i','relay'),
        n('f',404,70),n('g',514,108),n('h',549,221),n('i',470,307)],
      threats:[burn('A','a')],after:{1:[burn('B','d')]}},
    {id:'night-circuit',name:'Night Circuit',brief:'Three stars: light both bracketed lamps in the same chain and clear every dot. The amber burn opens the bypass.',par:2,pass:8,
      pair:['F','G'],gate:{from:'R',to:'T',key:'K'},nodes:[n('A',104,91,'a'),n('a',187,58),n('K',240,296,'','breaker'),
        n('R',301,166,'r s F T','relay'),n('r',287,77),n('s',385,84),n('F',376,221,'','feed'),
        n('T',469,250,'t u G B','relay'),n('t',550,197),n('u',545,315),n('G',403,339,'','feed'),n('B',112,316)],
      threats:[burn('A','R',3),bypass('B')]},
    {id:'rolling-blackout',name:'Rolling Blackout',brief:'Burns follow the chain. If the middle relay is still live after spark one, the lower relay arms.',par:3,pass:12,
      nodes:[n('A',109,87,'a b','relay'),n('a',56,142),n('b',173,52),
        n('B',297,155,'c d e f','relay'),n('c',213,138),n('d',294,63),n('e',388,94),n('f',388,176),
        n('C',399,283,'f g h i j k','relay'),n('g',244,302),n('h',315,347),n('i',453,343),n('j',531,292),n('k',551,203)],
      threats:[burn('A','c')],after:{1:[burn('A','a'),{...burn('C','h'),whenLive:'B'}],2:[burn('B','e'),burn('C','j')]}},
    {id:'afterimage',name:'Afterimage',brief:'Three stars need one diamond relay to light both lamps. The amber burn opens the bypass. Red warnings move after spark one.',par:3,pass:13,
      pair:['F','G'],pairRelay:true,gate:{from:'T',to:'r',key:'K'},
      nodes:[n('A',102,88,'a b','relay'),n('a',48,164),n('b',185,52),
        n('D',209,226,'d e B','relay'),n('d',139,284),n('e',159,149),
        n('R',327,118,'F T','relay'),n('F',408,54,'r','feed'),n('r',461,108,'R'),
        n('T',493,205,'G t u r','relay'),n('G',548,117,'','feed'),n('t',582,218),n('u',548,312),
        n('B',327,304,'v'),n('v',434,342),n('K',342,228,'','breaker')],
      threats:[burn('A','e'),bypass('B')],after:{1:[burn('D','d'),burn('A','a')]}},
    {id:'short-circuit',name:'Short Circuit',brief:'Three stars: reach the lamp in exactly three arrows. If the amber fuse burns, it opens a one-arrow shortcut.',par:2,pass:11,
      clock:{id:'F',min:3,max:3},gate:{from:'A',to:'F',key:'K'},
      nodes:[n('A',110,178,'p F B','relay'),n('p',155,91,'q'),n('q',226,75,'F'),
        n('F',305,110,'','feed'),n('K',211,290,'','breaker'),n('B',85,288,''),
        n('D',455,213,'d e g h j k l','relay'),n('d',369,139),n('e',435,82),
        n('g',525,103),n('h',570,185),n('j',554,263),n('k',479,334),n('l',367,294)],
      threats:[bypass('B')]},
    {id:'staggered',name:'Staggered',brief:'Three stars: light both lamps from one diamond, exactly two arrows apart, in either order. The amber burn opens the bypass.',par:3,pass:13,
      pair:['F','G'],pairGap:2,pairRelay:true,gate:{from:'R',to:'T',key:'K'},
      nodes:[n('A',97,95,'a b','relay'),n('a',52,49),n('b',174,70),
        n('D',155,255,'d e j B','relay'),n('d',70,256),n('e',95,333),n('j',232,350),n('B',247,258),n('K',296,334,'','breaker'),
        n('R',325,111,'F p T','relay'),n('F',306,49,'','feed'),n('p',430,73,'T C'),n('C',544,127,'R T'),
        n('T',505,234,'G q','relay'),n('G',548,310,'','feed'),n('q',336,239,'R')],
      threats:[burn('A','d'),bypass('B')],after:{1:[burn('D','d'),{...burn('F','G'),whenLive:'A'}]}},
    {id:'split-shift',name:'Split Shift',brief:'Three stars: light the two lamps on separate sparks. The amber burn opens the bypass.',par:3,pass:12,
      pair:['F','G'],pairSplit:true,gate:{from:'R',to:'T',key:'K'},
      nodes:[n('P',93,135,'p q','relay'),n('p',47,75),n('q',172,84),n('K',199,286,'','breaker'),
        n('R',246,171,'r F s T','relay'),n('r',219,62),n('F',331,82,'','feed'),n('s',315,266),
        n('T',454,201,'G B t u v','relay'),n('G',468,104,'','feed'),n('B',346,333),n('t',559,152),
        n('u',581,243),n('v',508,320)],
      threats:[burn('P','p'),bypass('B')],after:{1:[burn('R','G'),burn('R','u')]}},
    {id:'interlock',name:'Interlock',brief:'Three stars: send a spark from a diamond to the lamp in exactly two arrows. The amber burn opens a shortcut. Red warnings change after each spark.',par:4,pass:17,
      clock:{id:'F',min:2,max:2,relayOnly:true},gate:{from:'R',to:'F',key:'K'},
      nodes:[n('A',102,103,'a b','relay'),n('a',47,66),n('b',165,54),
        n('D',129,240,'d e B','relay'),n('d',50,260),n('e',80,333),n('B',217,285),n('K',271,345,'','breaker'),
        n('U',469,274,'u v w x y z','relay'),n('u',339,284),n('v',381,350),n('w',467,360),n('x',544,327),n('y',585,260),n('z',549,202),
        n('R',301,137,'i k F','relay'),n('i',260,57,'F'),n('F',406,61,'','feed'),n('k',403,176,'T'),n('T',495,107,'R','relay')],
      threats:[burn('A','d'),burn('D','a'),bypass('B')],
      after:{1:[{...burn('U','u'),whenLive:'D'},{...burn('R','F'),whenLive:'A'}],2:[burn('D','d'),burn('A','a')]}},
    {id:'phase-match',name:'Phase Match',brief:'Three stars: reach both lamps from one diamond in the same number of arrows. The amber burn opens a shorter route.',par:3,pass:13,
      pair:['F','G'],pairGap:0,pairRelay:true,gate:{from:'R',to:'F',key:'K'},
      nodes:[n('A',93,89,'a b','relay'),n('a',48,150),n('b',177,61),
        n('D',94,281,'d e B','relay'),n('d',48,335),n('e',157,344),n('B',184,262),n('K',247,324,'','breaker'),
        n('R',298,150,'p q T F','relay'),n('p',366,70,'F'),n('F',527,77,'','feed'),n('q',376,222,'G'),
        n('T',494,173,'R h','relay'),n('h',553,272,'G'),n('G',466,329,'','feed')],
      threats:[burn('A','d'),burn('D','a'),bypass('B')],
      after:{1:[{...burn('D','F'),whenLive:'D'},{...burn('R','q'),whenLive:'A'}]}},
    {id:'last-light',name:'Last Light',brief:'Three stars: light the lamps on separate sparks. Which warning comes next depends on which relay is still live.',par:3,pass:13,
      pair:['F','G'],pairSplit:true,
      nodes:[n('R',127,100,'F D','relay'),n('F',59,53,'','feed'),n('D',235,78,'d e','relay'),n('d',324,58),n('e',306,130),
        n('T',122,302,'G A','relay'),n('G',53,331,'','feed'),n('A',226,314,'a b','relay'),n('a',305,267),n('b',314,354),
        n('J',451,199,'j k l m n','relay'),n('j',398,112),n('k',502,72),n('l',558,137),n('m',563,241),n('n',475,321)],
      threats:[burn('A','F'),burn('D','G')],
      after:{1:[{...burn('T','G'),whenLive:'A'},{...burn('J','j'),whenLive:'R'}]}},
    {id:'crosswind',name:'Crosswind',brief:'Three stars: light both lamps from one diamond, exactly one arrow apart. The amber burn changes which diamond can do it.',par:4,pass:18,
      pair:['F','G'],pairGap:1,pairRelay:true,gate:{from:'R',to:'F',key:'K'},
      nodes:[n('A',91,98,'a b H','relay'),n('a',46,43),n('b',187,54),n('H',186,141),n('K',258,54,'','breaker'),
        n('D',87,285,'d e','relay'),n('d',48,339),n('e',166,311),
        n('U',269,303,'u v w x y','relay'),n('u',229,219),n('v',214,366),n('w',312,358),n('x',372,342),n('y',348,270),
        n('R',337,125,'p q T F','relay'),n('p',453,49,'F'),n('q',421,207,'G'),n('F',449,125,'','feed'),
        n('T',548,157,'h R','relay'),n('h',583,222,'G'),n('G',513,286,'','feed')],
      threats:[burn('A','d'),burn('D','a'),bypass('H')],
      after:{1:[burn('A','F'),burn('D','G')],2:[burn('U','v')]}}
  ].map(x=>({...x,goal:999,total:x.nodes.filter(v=>v.kind!=='breaker').length,sparks:x.par,threats:x.threats||[]}));
  const get=id=>levels.find(l=>l.id===id);
  const cloneThreats=a=>a.map(v=>({...v}));
  function fresh(id=levels[0].id){
    const stage=get(id);if(!stage)throw new Error('Unknown circuit puzzle');
    return {puzzle:id,stage,seed:0,round:levels.indexOf(stage)+1,score:0,cleared:0,heat:0,buffer:0,hull:99,
      nodes:stage.nodes.map(v=>({...v,links:v.links.slice(),status:'live'})),boss:null,threats:cloneThreats(stage.threats),
      moves:stage.sparks,shots:0,lampResult:null,special:!stage.clock&&!stage.pair,phase:'aim',offer:[],last:null};
  }
  function preview(s,x,y){
    const p=P.preview(s,x,y), {clock,pair}=s.stage;
    if(clock){
      let a=p.waves.findIndex(w=>w.includes(clock.id));
      p.arrival=a<0?null:a;
      p.ruleHit=a>=clock.min&&(clock.max===null||a<=clock.max)&&(!clock.relayOnly||s.nodes.some(n=>n.id===p.roots[0]&&n.kind==='relay'));
    }
    if(pair){
      p.feedCount=pair.filter(v=>p.popped.includes(v)).length;
      if(s.stage.pairSplit){
        p.ruleHit=p.feedCount===1&&s.nodes.some(n=>pair.includes(n.id)&&n.status==='popped');
      }else{
        const gap=s.stage.pairGap;
        const arrivals=gap!=null?pair.map(id=>p.waves.findIndex(w=>w.includes(id))):null;
        p.ruleHit=p.feedCount===pair.length&&
          (!s.stage.pairRelay||s.nodes.some(n=>n.id===p.roots[0]&&n.kind==='relay'))&&
          (!arrivals||Math.abs(arrivals[0]-arrivals[1])===gap);
      }
    }
    return p;
  }
  function finish(s){
    if(s.cleared===s.stage.total&&s.special&&s.shots<=s.stage.par)s.stars=3;
    else if(s.cleared===s.stage.total)s.stars=2;
    else if(s.cleared>=s.stage.pass)s.stars=1;
    else s.stars=0;
    s.phase=s.stars?'won':'lost';
    return s;
  }
  const arrows=n=>n+' arrow'+(n===1?'':'s');
  function resultNote(s){
    if(s.phase!=='won'||s.stars!==2)return '';
    const {clock,pair,pairSplit,pairRelay,pairGap}=s.stage, lamp=s.lampResult;
    const start=' from a diamond';
    if(s.shots>s.stage.par&&s.special)return 'Three stars need a clear in '+s.stage.par+' sparks or fewer.';
    if(clock){
      const target=(clock.max===null?'at least '+arrows(clock.min):clock.min===clock.max?'exactly '+arrows(clock.min):clock.min+' to '+arrows(clock.max));
      const goal='Three stars need '+target+(clock.relayOnly?start:'')+'.';
      if(!lamp)return goal;
      const actual=lamp.depth===0?'You started on the lamp.':'Your spark reached the lamp in '+arrows(lamp.depth)+'.';
      return actual+' '+goal;
    }
    if(pair){
      if(pairSplit)return (lamp?'Both lamps lit on one spark. ':'')+'Three stars need them on separate sparks.';
      const timing=pairGap===0?' in the same number of arrows':pairGap!=null?' exactly '+arrows(pairGap)+' apart':'';
      const goal='Both lamps must light on one spark'+(pairRelay?start:'')+timing+'.';
      if(!lamp)return (lamp===null?'Your lamps lit on separate sparks. ':'')+goal;
      if(pairRelay&&!lamp.relay)return 'Both lamps lit, but that spark didn’t start on a diamond. '+goal;
      if(pairGap!=null)return (lamp.gap===0?'Your lamps lit at the same distance.':'Your lamps lit '+arrows(lamp.gap)+' apart.')+' '+goal;
      return goal;
    }
    return 'Three stars need a clear in '+s.stage.par+' sparks or fewer.';
  }
  function fire(s,x,y){
    const p=preview(s,x,y);
    if(!p.roots.length)return p;
    const {clock,pair}=s.stage;
    const relay=s.nodes.some(n=>n.id===p.roots[0]&&n.kind==='relay');
    if(clock&&p.arrival!==null)s.lampResult={depth:p.arrival};
    if(pair&&p.feedCount===pair.length){
      const [a,b]=pair.map(id=>p.waves.findIndex(w=>w.includes(id)));
      s.lampResult={gap:Math.abs(a-b),relay};
    }
    const result=P.fire(s,x,y);
    Object.assign(result,p);s.last=result;s.shots++;
    if(p.ruleHit)s.special=true;
    if(!s.moves||s.cleared===s.stage.total||!s.nodes.some(v=>v.status==='live'&&v.kind!=='breaker'))finish(s);
    else {
      s.phase='aim';
      const q=s.stage.after?.[s.shots]||[];
      const live=new Set(s.nodes.filter(v=>v.status==='live').map(v=>v.id));
      s.threats=cloneThreats(q).filter(t=>live.has(t.source)&&(!t.whenLive||live.has(t.whenLive)));
    }
    return result;
  }
  return {levels,get,fresh,preview,fire,finish,resultNote};
});
