const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
const wrap=(value,len)=>(value%len+len)%len;
const buttons={up:1,down:2,left:4,right:8,a:16,b:32,x:64,start:8192};
const pointsText=[0,15,30,40];
const blankCareer=()=>({points:0,trained:0,wins:0,losses:0,trophies:[0,0,0,0],history:[],draw:null,kit:0});
const matchCounters=()=>({firstAttempts:0,firstIn:0,secondAttempts:0,secondIn:0,aces:0,doubleFaults:0,
  servePoints:0,serveWon:0,breakChances:0,breakWon:0,strokes:[0,0,0],returnsIn:0,deep:0,outs:0,minimumEnergy:100});
const rate=(count,total)=>total?`${Math.round(count*100/total)}% (${count}/${total})`:"—";
class AtlasGame {
  constructor(host){
    this.host=host;
    let loaded={};
    try {loaded=JSON.parse(host.load()||"{}")||{};} catch {}
    this.book=loaded.version===1?loaded:{version:1,selected:0,slots:{},sound:true};
    this.id=limit(this.book.selected||0,0,35);
    this.roster=this.id; this.event=0; this.lesson=0; this.lab=0;
    this.screen="roster"; this.cursor=0; this.previous=0; this.time=0; this.message="";
    this.seed=(host.seed||Date.now())>>>0; this.trail=[]; this.saveWarning=false;
  }
  get player(){return atlasPlayers[this.id];}
  get slot(){
    const slot=this.book.slots[this.id]??=blankCareer();
    slot.coins??=0;slot.levels??=[0,0,0,0];
    return slot;
  }
  kit(index){return this.book.slots[index]?.kit??(index===this.id?0:index%4);}
  choosePlayer(){
    this.id=this.roster;this.save();this.go("hub",this.slot.trained===3?1:0);
  }
  openHubItem(index){
    this.cursor=index;
    this.message="";
    switch(index){
      case 0:this.preview("train");break;
      case 1:
        if(this.slot.trained<3)this.message="完成三项入门训练即可报名。";
        else this.go("qual");
        break;
      case 2:this.go("events");break;
      case 3:this.go("honours");break;
      case 4:this.go("library");break;
      case 5:this.look=this.kit(this.id);this.go("fashion");break;
      case 6:this.preview("studio");break;
      case 7:this.book.sound=!this.book.sound;this.save();this.sound(this.book.sound?"applause":"quiet");break;
      case 8:this.go("shop");break;
    }
  }
  matchKit(side){
    const mine=this.kit(this.id),other=this.kit(this.opponent);
    return side===0?mine:other%2===mine%2?other^1:other;
  }
  careerStats(index){
    const base=atlasPlayers[index].stats;
    const levels=this.book.slots[index]?.levels;
    if(!levels)return base;
    return base.map((value,stat)=>Math.min(99,value+upgrades.reduce((bonus,item,level)=>bonus+levels[level]*item.add[stat],0)));
  }
  stats(index){
    return index===this.id?this.careerStats(index):atlasPlayers[index].stats;
  }
  buy(index){
    const slot=this.slot,level=slot.levels[index],cost=upgrades[index].base*(level+1);
    if(level>=3){this.message="已达到最高等级。";return;}
    if(cost>slot.coins){this.message=`还差 ${cost-slot.coins} 金币，可参加资格赛赚取。`;return;}
    slot.coins-=cost;slot.levels[index]++;this.save();
    this.message=upgrades[index].name+"已生效，当前等级 "+slot.levels[index];
  }
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
  save(){this.book.selected=this.id;try{this.saveWarning=this.host.save(JSON.stringify(this.book))===false;}catch{this.saveWarning=true;}}
  sound(name,power=1,spin=0){if(this.book.sound||name==="quiet")this.host.sound(name,power,spin);}
  go(screen,cursor=0){this.screen=screen;this.cursor=cursor;this.message="";}
  newDraw(){
    const pool=atlasPlayers.map((_,index)=>index).filter(index=>index!==this.id);
    for(let index=pool.length-1;index>0;index--){const other=Math.floor(this.random()*(index+1));[pool[index],pool[other]]=[pool[other],pool[index]];}
    this.slot.draw={event:this.event,round:0,field:[this.id,...pool.slice(0,7)]};this.save();
  }
  preview(kind){
    this.kind=kind;
    if(kind==="world"){
      const draw=this.slot.draw; this.event=draw.event;this.opponent=draw.field[1];this.surface=atlasEvents[this.event].surface;
    }else{
      this.opponent=(this.id+1+Math.floor(this.random()*35))%36;
      this.surface=kind==="train"?this.slot.trained%3:this.lab;
    }
    this.go("brief");
  }
  matchName(){
    if(this.kind==="studio")return "自由试打";
    if(this.kind==="train")return "基础训练";
    if(this.kind==="qual")return "巡回资格赛";
    return atlasEvents[this.event].cup+" · "+atlasRounds[this.slot.draw?.round||0];
  }
  start(){
    this.match={games:[0,0],points:[0,0],total:[0,0],server:0,tie:false,clock:0,
      energy:[100,100],legs:[0,0],shot:0,aim:0,phase:"ready",age:0,charge:0,charging:false,
      serveTry:1,hits:0,depth:.72,ball:null,drill:this.slot.trained%3,note:"",
      feet:[1,-1],marks:[],swing:null,lastHit:null,counters:[matchCounters(),matchCounters()],rallySum:0,longest:0,settled:false};
    this.go("court");this.ready();
  }
  ready(){
    const match=this.match;
    match.phase="ready";match.age=0;match.ball=null;match.charge=0;match.charging=false;match.intent=null;
    match.hits=0;match.aim=0;this.trail=[];
    if(this.kind==="train"){match.server=match.drill===0?0:1;match.note=["按住 A 蓄力，在亮区松开，完成一次发球。","按左右瞄准，再在球弹起时松 A，打出斜线。","按 B 换成上旋，球弹起时松 A 回球。"][match.drill];}
    if(this.kind==="studio"){match.server=1;match.note="球机喂球 · 试不同力度，比较三个落点。";}
    match.legs=[match.server===0?this.side()*.27:0,match.server===1?-this.side()*.27:0];
    match.feet=[1,-1];match.swing=null;this.sound("quiet");
  }
  side(){return (this.match.total[0]+this.match.total[1])%2?-1:1;}
  shotPlan(from,power,shot,aim,serve=false){
    const side=from?-1:1,stats=this.stats(from?this.opponent:this.id);
    const surface=atlasSurfaces[this.surface],strength=limit(power,.18,1);
    const depthOffset=[0,.13,-.17][shot];
    const depth=serve?.11+strength*.41+depthOffset*.27:.22+strength*.73+depthOffset;
    const stretch=strength>.9?(strength-.9)*(100-stats[serve?4:1])/33:0;
    const y=-side*(depth+stretch);
    const x=serve?-side*this.side()*.50+aim*.41:aim*(.60+.44*strength+[0,.10,-.07][shot]);
    const speed=(.67+strength*.7+stats[0]/850)*[1.19,.95,.83][shot];
    return {from,x,y,spin:shot,power:strength,serve,flight:(serve?.97:1.15)/speed,
      height:[.32,.71,.24][shot]+strength*.12,bounce:surface.bounce*[.96,1.48,.52][shot],
      after:(.47+[0,.10,-.07][shot])*surface.bounce/surface.speed,
      runout:(.16+strength*.24)*surface.speed*[1,.89,1.17][shot],
      bend:shot===2?.085*(aim<0?-1:1):0,
      out:Math.abs(x)>1||Math.abs(y)>(serve?.54:1)};
  }
  previewShot(){
    const match=this.match,queued=match.intent;
    return this.shotPlan(0,queued?.power??(match.charging?limit(match.charge,.18,1):.48),queued?.shot??match.shot,queued?.aim??match.aim,match.phase==="ready"&&match.server===0);
  }
  shoot(from,power,shot,target,serve=false){
    const match=this.match,stats=this.stats(from?this.opponent:this.id);
    const sign=from?-1:1;
    const origin=match.ball?this.ballPos():{x:match.legs[from]+.075,y:sign*.98,z:.45};
    const plan=this.shotPlan(from,power,shot,target,serve);
    const counters=match.counters[from];
    if(serve)counters[match.serveTry===1?"firstAttempts":"secondAttempts"]++;
    else counters.strokes[shot]++;
    match.ball={...plan,start:origin,t:0,bounced:false};
    match.swing={from,origin,age:0,shot};
    if(from===0)match.lastHit=plan;
    match.phase="flight";match.hits++;match.intent=null;
    if(from===0){match.charging=false;match.charge=0;}
    match.energy[from]=limit(match.energy[from]-power*(2.5+(100-stats[3])*.06),20,100);
    counters.minimumEnergy=Math.min(counters.minimumEnergy,match.energy[from]);
    this.trail=[];this.sound("hit",power,shot);
  }
  ballPos(time=this.match.ball?.t){
    const ball=this.match.ball;if(!ball)return {x:0,y:0,z:0};
    const frac=Math.min(1,time/ball.flight),tail=Math.max(0,(time-ball.flight)/ball.after);
    return {x:ball.start.x+(ball.x-ball.start.x)*frac+Math.sin(frac*Math.PI)*ball.bend+(ball.x-ball.start.x)*tail*.10,
      y:ball.start.y+(ball.y-ball.start.y)*frac+(ball.from===0?-1:1)*tail*ball.runout,
      z:ball.start.z*(1-frac)+4*ball.height*frac*(1-frac)+ball.bounce*.29*4*tail*Math.max(0,1-tail)};
  }
  land(ball){
    if(ball.bounced||ball.t<ball.flight)return false;
    ball.bounced=true;this.sound("bounce");
    if(ball.from===0){this.match.marks.unshift({x:ball.x,y:ball.y,shot:ball.spin,power:ball.power});this.match.marks.length=Math.min(3,this.match.marks.length);}
    const match=this.match;
    const counters=match.counters[ball.from];
    if(!ball.out){
      if(ball.serve)counters[match.serveTry===1?"firstIn":"secondIn"]++;
      else{counters.returnsIn++;if(Math.abs(ball.y)>=.75)counters.deep++;}
      return false;
    }
    if(ball.serve&&match.serveTry===2)counters.doubleFaults++;
    if(!ball.serve)counters.outs++;
    if(ball.serve&&match.serveTry===1){
      match.serveTry=2;match.phase="fault";match.age=0;match.note="一发出界 · 准备二发";
    }else this.point(1-ball.from,ball.serve?"双误":"回球出界");
    return true;
  }
  drillDone(){
    const match=this.match;
    if(this.slot.trained<=match.drill)this.slot.trained=match.drill+1;
    this.save();this.sound("game");match.phase="lessonwin";match.age=0;match.ball=null;
  }
  playerHit(){
    const match=this.match,ball=match.ball,intent=match.intent;
    if(!intent||!ball||ball.from===0)return;
    const progress=(ball.t-ball.flight)/ball.after;
    const ideal=(match.depth-.48)*.68;
    if(progress<ideal)return;
    const pos=this.ballPos();
    if(Math.abs(match.legs[0]+.065-pos.x)>.145||Math.abs(match.feet[0]-.035-pos.y)>.19||progress>.96)return;
    if(this.kind==="train"&&((match.drill===1&&Math.abs(intent.aim)<.18)||(match.drill===2&&intent.shot!==1))){
      match.phase="retry";match.age=0;match.note=match.drill===1?"先按住左或右，看到准星离开中线再回球。":"先按 B 切换到上旋，再回球。";return;
    }
    this.shoot(0,intent.power,intent.shot,intent.aim);
    if(this.kind==="train"||this.kind==="studio"){match.phase="drillshot";match.age=0;}
  }
  point(winner,why){
    const match=this.match;
    if(this.kind==="studio"){match.phase="retry";match.age=0;match.note=why+" · 下一球继续";return;}
    if(this.kind==="train"){match.phase="retry";match.age=0;match.note="再试一次 · "+why;return;}
    const server=match.server,receiver=1-server;
    const serving=match.counters[server],receiving=match.counters[receiver];
    serving.servePoints++;if(winner===server)serving.serveWon++;
    if(!match.tie&&match.points[receiver]===3){receiving.breakChances++;if(winner===receiver)receiving.breakWon++;}
    if(winner===server&&match.hits===1&&match.ball?.serve&&match.ball.bounced&&!match.ball.out)serving.aces++;
    match.rallySum+=match.hits;match.longest=Math.max(match.longest,match.hits);
    match.total[winner]++;match.points[winner]++;match.note=why;
    match.energy=match.energy.map(value=>Math.min(100,value+5));match.serveTry=1;
    const other=1-winner;
    const game=match.tie?match.points[winner]>=7&&match.points[winner]-match.points[other]>=2:match.points[winner]>=4;
    if(game){
      match.games[winner]++;
      if(match.games[winner]===2){this.finish(winner,why);return;}
      match.server=1-match.server;match.points=[0,0];match.tie=match.games.every(value=>value===1);match.tieFirst=match.server;
      match.phase="game";match.age=0;match.fxWinner=winner;this.sound("game");
    }else{
      if(match.tie){const played=match.points[0]+match.points[1];match.server=(match.tieFirst+Math.floor((played+1)/2))%2;}
      match.phase="point";match.age=0;
    }
  }
  finish(winner,why){
    const match=this.match;
    if(match.settled)return;
    match.settled=true;
    const win=winner===0,slot=this.slot,isWorld=this.kind==="world",round=slot.draw?.round||0;
    const cup=isWorld&&win&&round===2,award=why==="退赛"?0:this.kind==="qual"?(win?60:15):(win?45*(round+1):15);
    const label=this.matchName();
    const coins=why==="退赛"?0:(win?36:18)+(isWorld?12*(round+1):0);
    const report={players:[this.id,this.opponent],surface:this.surface,total:[...match.total],time:Math.floor(match.clock),
      counters:match.counters,longest:match.longest,rallySum:match.rallySum};
    this.result={win,cup,award,coins,label,why,games:match.games.join(" : "),score:match.points.join(" : "),report};
    slot.coins+=coins;this.reportPage=0;
    slot.points+=award;if(win)slot.wins++;else slot.losses++;
    slot.history.unshift({label,win,score:this.result.games,why,report,award,coins});slot.history=slot.history.slice(0,30);
    if(isWorld){
      if(cup)slot.trophies[this.event]++;
      if(!win||cup)slot.draw=null;
      else{const field=slot.draw.field;slot.draw.field=[this.id];for(let pos=2;pos<field.length;pos+=2)slot.draw.field.push(field[pos+(this.random()<.5?0:1)]);slot.draw.round++;}
    }
    this.save();this.go("result");this.result.age=0;this.sound(win?"match":"quiet");
  }
  clockEnd(){
    const match=this.match;
    for(const pair of [match.games,match.points,match.total])if(pair[0]!==pair[1]){this.finish(pair[0]>pair[1]?0:1,"限时结算");return;}
    if(!match.gold){match.gold=true;match.note="决胜发球 · 10 秒内松开 A，停在亮区获胜";match.phase="gold";match.age=0;match.charging=false;match.charge=0;this.sound("quiet");}
  }
  release(){
    const match=this.match,power=limit(match.charge,.18,1);
    match.charging=false;
    if(match.phase==="gold"){this.finish(power>=.42&&power<=.87?0:1,"限时决胜分");return;}
    if(match.phase==="ready"&&match.server===0){
      this.shoot(0,power,match.shot,match.aim,true);
      if(this.kind==="train"){match.phase="drillshot";match.age=0;match.practiceMiss=power<.40||power>.91;}return;
    }
    if(match.phase==="flight"&&match.ball.from===1){
      if(match.ball.t<match.ball.flight*.53){match.note="挥拍太早 · 等球靠近再松 A";match.feedback=.70;return;}
      match.intent={aim:match.aim,power,shot:match.shot};this.playerHit();
    }
  }
  court(dt,elapsed,held,pressed,released){
    const match=this.match;
    if(pressed&buttons.start){this.go("pause");this.sound("quiet");return;}
    match.age+=dt;
    match.feedback=Math.max(0,(match.feedback||0)-dt);
    if(match.swing)match.swing.age+=dt;
    if(this.kind!=="train"&&this.kind!=="studio"){match.clock+=elapsed;if(match.clock>=540&&!match.gold){this.clockEnd();if(this.screen!=="court")return;}}
    if(match.phase==="lessonwin"){
      if(pressed&buttons.a){if(match.drill<2){this.surface=++match.drill;this.ready();}else this.go("hub",1);}return;
    }
    if(match.phase==="retry"){if(match.age>1.5||pressed&buttons.a)this.ready();return;}
    if(match.phase==="drillshot"){match.ball.t+=dt;if(this.land(match.ball))return;
      if(match.age>=match.ball.flight+match.ball.after){
        if(this.kind==="studio")this.ready();
        else if(match.practiceMiss){match.phase="retry";match.age=0;match.note="看准力量条的亮区再松手。";}
        else this.drillDone();
      }return;}
    if(["point","game","fault"].includes(match.phase)){if(match.age>(match.phase==="game"?1.65:.85))this.ready();return;}
    if(pressed&buttons.b)match.shot=(match.shot+1)%3;
    match.aim=limit(match.aim+dt*1.60*((!!(held&buttons.right))-(!!(held&buttons.left))),-.96,.96);
    match.depth=limit(match.depth+dt*.55*((!!(held&buttons.down))-(!!(held&buttons.up))),.48,.98);
    if((pressed&buttons.a)&&!match.charging){match.charging=true;match.charge=0;}
    if(match.charging)match.charge=Math.min(1,match.charge+dt*1.18);
    if(match.charging&&((released&buttons.a)||!(held&buttons.a))){this.release();if(this.screen!=="court")return;}
    if(match.phase==="gold"){if(match.clock>=550)this.finish(1,"限时决胜分");return;}
    if(match.phase==="ready"){
      if(match.server===1&&match.age>1.35){
        const practicing=["train","studio"].includes(this.kind);
        const quality=this.stats(this.opponent)[4]/100;
        const power=practicing?.60:match.serveTry===2?.42+this.random()*.39:.5+this.random()*(.6-.11*quality);
        const direction=practicing?0:this.random()*1.6-.8;
        this.shoot(1,power,0,direction,this.kind!=="studio");
      }
      else if(match.server===0&&match.age>6&&this.kind!=="train")this.shoot(0,.47,match.shot,match.aim,true);
      return;
    }
    if(match.phase!=="flight")return;
    const ball=match.ball;ball.t+=dt;
    if(this.land(ball))return;
    const receiver=1-ball.from,stats=this.stats(receiver?this.opponent:this.id);
    const contact=this.ballPos(ball.flight+ball.after*(receiver?.31:.14+(match.depth-.48)*.68));
    const target=contact.x-.065;
    const pace=(.42+stats[2]/110)*(match.energy[receiver]/250+.67)*(this.kind==="train"?1.6:1);
    const lag=receiver?Math.max(.09,.30-stats[1]/550):.04;
    if(ball.t>lag){
      match.legs[receiver]+=limit(target-match.legs[receiver],-pace*dt,pace*dt);
      const verticalTarget=contact.y+(receiver?-.035:.035);
      match.feet[receiver]+=limit(verticalTarget-match.feet[receiver],-pace*1.25*dt,pace*1.25*dt);
    }
    const hitter=ball.from;match.legs[hitter]+=limit(-match.legs[hitter],-.43*dt,.43*dt);
    match.feet[hitter]+=limit((hitter?-1:1)-match.feet[hitter],-.50*dt,.50*dt);
    if(receiver===0){this.playerHit();if(this.screen!=="court"||match.ball!==ball||match.phase!=="flight")return;}
    else if(ball.t>ball.flight+ball.after*.29&&!ball.decided){
      ball.decided=true;
      const distance=Math.abs(match.legs[1]-target);
      const pressure=ball.power*.15+Math.abs(ball.x)*.20+(ball.spin===2&&this.surface===1?.07:0);
      if(distance<.15&&Math.abs(match.feet[1]+.035-contact.y)<.19&&this.random()>.08+pressure*.64-(stats[1]-78)*.003){
        const direction=match.legs[0]>.08?-1:match.legs[0]<-.08?1:(this.random()<.5?-1:1);
        this.shoot(1,.43+this.random()*.49,Math.floor(this.random()*3),direction*(.16+this.random()*.78));return;
      }
    }
    if(ball.t>ball.flight+ball.after)this.point(ball.from,receiver===0?"二跳前未回球":"对手未能回球");
  }
  tick(elapsed,held,extra=0){
    const dt=limit(elapsed,0,.085),pressed=(held&~this.previous)|extra,released=this.previous&~held;
    this.previous=held;this.time+=dt;
    if(this.screen==="court"){this.court(dt,elapsed,held,pressed,released);return;}
    if(this.screen==="result")this.result.age+=dt;
    const horizontal=Number(!!(pressed&buttons.right))-Number(!!(pressed&buttons.left));
    const vertical=Number(!!(pressed&buttons.down))-Number(!!(pressed&buttons.up));
    const confirm=!!(pressed&buttons.a),back=!!(pressed&buttons.b);
    switch(this.screen){
      case "title":if(confirm)this.go("roster");else if(back)this.host.exit?.();break;
      case "roster":
        this.roster=wrap(this.roster+horizontal+vertical*6,36);
        if(back)this.go("title");
        if(confirm)this.choosePlayer();break;
      case "hub":
        this.cursor=wrap(this.cursor+vertical,9);
        if(back){this.roster=this.id;this.go("roster");}
        else if(confirm)this.openHubItem(this.cursor);
        break;
      case "shop":
        if(vertical){this.cursor=wrap(this.cursor+vertical,4);this.message="";}
        if(confirm)this.buy(this.cursor);
        if(back)this.go("hub",8);break;
      case "fashion":
        this.look=wrap(this.look+horizontal+vertical,4);
        if(confirm){this.slot.kit=this.look;this.save();this.entryTime=0;this.go("runway");this.sound("entrance");}
        if(back)this.go("hub",5);break;
      case "runway":case "entrance":
        this.entryTime+=dt;
        if(!this.clapped&&this.entryTime>=1.35){this.sound("applause");this.clapped=true;}
        if(this.entryTime>=4.2||confirm||back){this.clapped=false;this.sound("quiet");if(this.screen==="runway")this.go("fashion");else this.start();}
        break;
      case "qual":
        this.lab=wrap(this.lab+horizontal,3);if(confirm)this.preview("qual");if(back)this.go("hub",1);break;
      case "events":
        this.event=wrap(this.event+horizontal,4);if(horizontal)this.message="";
        if(back)this.go("hub",2);
        if(confirm){const draw=this.slot.draw;if(draw&&draw.event!==this.event){this.message="先完成当前签表 · "+atlasEvents[draw.event].cup;break;}
          if(this.slot.trained<3||this.slot.points<atlasEvents[this.event].need){this.message="尚未达标，先参加资格赛。";break;}
          if(!draw)this.newDraw();this.preview("world");}break;
      case "brief":
        if(this.kind==="studio")this.surface=wrap(this.surface+horizontal,3);
        if(back)this.go(this.kind==="world"?"events":this.kind==="qual"?"qual":"hub",this.kind==="studio"?6:0);
        if(confirm){this.entryTime=0;this.clapped=false;this.go("entrance");this.sound("entrance");}break;
      case "honours":
        this.cursor=limit(this.cursor+vertical,0,Math.max(0,this.slot.history.length-1));
        if(confirm&&this.slot.history[this.cursor]){
          const row=this.slot.history[this.cursor];
          if(row.report){this.historyIndex=this.cursor;this.result={...row,games:row.score,age:0};this.reportPage=1;this.go("review");}
          else this.message="这场旧版比赛只保存了比分。";
        }
        if(back)this.go("hub",3);break;
      case "library":this.lesson=wrap(this.lesson+horizontal+vertical,atlasLessons.length);if(back)this.go("hub",4);break;
      case "pause":
        this.cursor=wrap(this.cursor+vertical,2);if(back||(confirm&&this.cursor===0))this.go("court");
        else if(confirm){if(this.kind==="train"||this.kind==="studio")this.go("hub",this.kind==="studio"?6:0);else this.finish(1,"退赛");}break;
      case "result":case "review":
        this.reportPage=wrap(this.reportPage+horizontal,3);
        if(confirm&&this.reportPage<2){this.reportPage++;break;}
        if(confirm||back){if(this.screen==="review")this.go("honours",this.historyIndex);else if(this.kind==="world")this.go("events");else this.go("hub",this.slot.points>=60?2:1);}break;
    }
  }
}
