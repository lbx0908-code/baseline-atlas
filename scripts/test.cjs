const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../src");
const source=["data.js","game.js","view.js"].map(name=>fs.readFileSync(path.join(root,name),"utf8")).join("\n");
const {AtlasGame,atlasPlayers,atlasSurfaces,atlasView}=vm.runInNewContext(source+"\n;({AtlasGame,atlasPlayers,atlasSurfaces,atlasView})");
function fixture(seed=23){
  const store={data:""};
  const host={seed,load:()=>store.data,save:data=>{store.data=data;return true;},sound:()=>{}};
  return {game:new AtlasGame(host),host,store};
}
const tap=(game,bits)=>{game.tick(1/60,bits);game.tick(1/60,0);};
function train(game){
  game.preview("train");game.start();
  for(let step=0;step<3;step++){
    const match=game.match;
    for(let frame=0;frame<600&&match.phase!=="lessonwin";frame++){
      let mask=0;
      if(step===0&&frame<30)mask=16;
      if(step>0){
        if(step===1&&frame<28)mask|=8;
        if(step===2&&frame===3)mask|=32;
        if(match.phase==="flight"&&match.ball.t<match.ball.flight*.91)mask|=16;
      }
      game.tick(1/60,mask);
    }
    assert.equal(match.phase,"lessonwin","drill "+step);tap(game,16);
  }
  assert.equal(game.slot.trained,3);
}
function playMatch(game){
  game.start();
  for(let frame=0;frame<34000&&game.screen==="court";frame++){
    const match=game.match;let mask=0;
    if(match.phase==="ready"&&match.server===0&&match.age<.57)mask=16;
    if(match.phase==="flight"&&match.ball.from===1){
      const direction=match.legs[1]>0?-1:1;
      if(match.aim*direction<.89)mask|=direction>0?8:4;
      if(match.ball.t>match.ball.flight*.48&&match.ball.t<match.ball.flight*1.04)mask|=16;
    }
    if(match.phase==="gold"&&match.age<.55)mask|=16;
    game.tick(1/60,mask);
  }
  assert.equal(game.screen,"result");assert.ok(game.match.clock<551);
}
test("36 distinct countries, profiles and isolated save slots",()=>{
  assert.equal(new Set(atlasPlayers.map(p=>p.code)).size,36);
  assert.equal(new Set(atlasPlayers.map(p=>p.stats.join(","))).size,36);
  const {game,host}=fixture();game.slot.points=60;game.save();game.roster=1;game.go("roster");tap(game,16);
  assert.equal(game.slot.points,0);const restored=new AtlasGame(host);restored.id=0;assert.equal(restored.slot.points,60);
});
test("three drills with actual timing, aim and spin",()=>train(fixture().game));
test("opening waits for selection and all 1260 possible opponents have a contrasting kit",()=>{
  const {game}=fixture();
  for(let frame=0;frame<180;frame++)game.tick(1/60,0);
  assert.equal(game.screen,"roster");
  for(let home=0;home<36;home++)for(let away=0;away<36;away++){
    if(home===away)continue;
    game.id=home;game.opponent=away;
    for(const edition of [0,1,2,3]){
      game.slot.kit=edition;assert.equal(game.matchKit(0),edition);
      assert.notEqual(game.matchKit(1)%2,edition%2);
    }
  }
});
test("serve, break and rally reports reflect the contacts and points actually played",()=>{
  const {game}=fixture();game.preview("qual");game.start();
  const match=game.match;
  const land=()=>{match.ball.t=match.ball.flight;game.land(match.ball);};
  game.shoot(0,.63,0,0,true);land();game.point(0,"对手未能回球");
  game.ready();game.shoot(0,1,0,0,true);land();game.ready();game.shoot(0,1,0,0,true);land();
  game.ready();match.points=[1,3];game.shoot(0,.6,0,0,true);land();
  game.shoot(1,.72,1,.2);land();game.shoot(0,1,1,1);land();
  const [me,them]=match.counters;
  assert.deepEqual([me.firstAttempts,me.firstIn,me.secondAttempts,me.doubleFaults,me.aces],[3,2,1,1,1]);
  assert.deepEqual([me.servePoints,me.serveWon,them.breakChances,them.breakWon],[3,1,1,1]);
  assert.deepEqual([me.outs,them.deep,match.longest,them.strokes[1]],[1,1,3,1]);
});
test("all four upgrades cost coins, change the chosen career and survive resume",()=>{
  const {game,host,store}=fixture();game.preview("qual");playMatch(game);
  assert.equal(game.result.coins,36);assert.equal(game.slot.coins,36);
  game.finish(0,"repeat");assert.equal(game.slot.coins,36);
  const before=game.shotPlan(0,.7,0,0).flight;game.buy(0);
  assert.equal(game.slot.coins,6);assert.ok(game.shotPlan(0,.7,0,0).flight<before);
  const saved=new AtlasGame(host);assert.equal(saved.slot.levels[0],1);
  assert.deepEqual([...saved.slot.history[0].report.total],[...game.match.total]);
  saved.buy(1);assert.equal(saved.slot.coins,6);assert.equal(saved.slot.levels[1],0);
  saved.slot.coins=500;
  for(const [index,attribute] of [[1,2],[2,1],[3,3]]){
    const prior=saved.stats(0)[attribute];saved.buy(index);assert.ok(saved.stats(0)[attribute]>prior);
  }
  saved.id=1;assert.equal(saved.slot.coins,0);assert.equal(saved.slot.levels[0],0);
  saved.preview("qual");saved.start();saved.finish(1,"退赛");assert.equal(saved.slot.coins,0);
  saved.start();saved.finish(1,"限时结算");assert.equal(saved.slot.coins,18);
  const old=JSON.parse(store.data);delete old.slots[0].levels;delete old.slots[0].coins;store.data=JSON.stringify(old);
  const migrated=new AtlasGame(host);migrated.id=0;assert.equal(migrated.slot.coins,0);assert.equal(migrated.slot.points,60);
});
test("qualification gates and full knockout trophy via live rallies",()=>{
  const {game,host}=fixture();game.go("events");tap(game,16);assert.equal(game.screen,"events");
  train(game);game.preview("qual");playMatch(game);assert.equal(game.result.win,true);assert.equal(game.slot.points,60);
  game.go("events");tap(game,16);assert.equal(game.screen,"brief");
  for(let round=0;round<3;round++){
    assert.equal(game.slot.draw.field.length,8>>round);assert.equal(new Set(game.slot.draw.field).size,8>>round);
    game.preview("world");playMatch(game);assert.equal(game.result.win,true);
    const restored=new AtlasGame(host);assert.equal(restored.slot.history.length,round+2);
  }
  assert.equal(game.slot.draw,null);assert.equal(game.slot.trophies[0],1);
});
test("no-ad, tie-break service sequence and two-point advantage",()=>{
  const {game}=fixture();game.preview("qual");game.start();
  for(let step=0;step<3;step++){game.point(0,"");game.point(1,"");}
  game.point(0,"");assert.equal(game.match.games[0],1);assert.equal(game.match.server,1);
  for(let step=0;step<4;step++)game.point(1,"");
  const match=game.match;assert.ok(match.tie);const first=match.server;
  game.point(0,"");assert.equal(match.server,1-first);game.point(1,"");assert.equal(match.server,1-first);
  for(let step=0;step<5;step++){game.point(0,"");game.point(1,"");}
  game.point(0,"");assert.equal(game.screen,"court");game.point(0,"");assert.equal(game.result.win,true);
});
test("surface physics, double fault, pause and absolute match clock",()=>{
  const {game}=fixture();game.preview("qual");game.start();
  const bounces=atlasSurfaces.map((s,index)=>{game.surface=index;game.ready();game.shoot(0,.55,1,.6);return game.match.ball.after;});
  assert.ok(bounces[2]>bounces[0]&&bounces[0]>bounces[1]);
  game.ready();game.match.charge=1;game.release();assert.equal(game.match.serveTry,1);
  for(let frame=0;frame<240&&game.match.phase!=="ready";frame++)game.tick(1/60,0);
  assert.equal(game.match.serveTry,2);
  game.match.charge=1;game.release();
  for(let frame=0;frame<240&&!game.match.points[1];frame++)game.tick(1/60,0);
  assert.equal(game.match.points[1],1);
  tap(game,8192);const clock=game.match.clock;game.tick(900,0);assert.equal(game.match.clock,clock);
  tap(game,16);game.tick(540,0);assert.equal(game.result.win,false);
  game.start();game.tick(540,0);assert.ok(game.match.gold);game.tick(10,0);assert.equal(game.screen,"result");
});
test("view draws all primary screens without invalid coordinates",()=>{
  const {game}=fixture();const check=value=>{if(typeof value==="number")assert.ok(Number.isFinite(value));else if(Array.isArray(value))value.forEach(check);};
  const draw=new Proxy({},{get:()=> (...args)=>args.forEach(check)});
  game.preview("qual");game.start();
  for(const screen of ["title","roster","hub","qual","events","brief","library","honours","pause","court"]){game.screen=screen;atlasView(game,draw);}
});
test("target, flight and first bounce agree for every stroke, surface, aim and power",()=>{
  const {game}=fixture();game.preview("qual");game.start();
  for(const surface of [0,1,2])for(const serve of [false,true])for(const aim of [-.9,0,.9]){
    game.surface=surface;const endpoints=[];
    for(const spin of [0,1,2])for(const charge of [.18,.55,.85]){
      game.ready();const match=game.match;
      Object.assign(match,{phase:serve?"ready":"flight",charging:true,aim,charge,shot:spin});
      const predicted=game.previewShot();game.shoot(0,charge,spin,aim,serve);
      const point=game.ballPos(match.ball.flight);
      assert.ok(Math.abs(predicted.x-point.x)<1e-8&&Math.abs(predicted.y-point.y)<1e-8&&Math.abs(point.z)<1e-8);
      endpoints.push(predicted.y);
    }
    assert.ok(Math.abs(endpoints[2]-endpoints[0])>(serve?.24:.40));
    assert.ok(Math.abs(endpoints[4]-endpoints[7])>(serve?.06:.23));
  }
});
test("kit belongs to the player and ceremony audio ends at first serve",()=>{
  const {game,host}=fixture(),sounds=[];host.sound=name=>sounds.push(name);
  game.go("hub",5);tap(game,16);tap(game,8);tap(game,16);
  assert.equal(game.screen,"runway");assert.equal(game.slot.kit,1);
  assert.equal(new AtlasGame(host).kit(0),1);
  for(let step=0;step<260;step++)game.tick(1/60,0);
  assert.equal(game.screen,"fashion");assert.deepEqual(sounds,["entrance","applause","quiet"]);
  game.preview("studio");tap(game,16);assert.equal(game.screen,"entrance");tap(game,16);
  assert.equal(game.screen,"court");assert.equal(sounds.at(-1),"quiet");
  tap(game,8192);tap(game,2);tap(game,16);assert.equal(game.slot.losses,0);
});
