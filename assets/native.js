// Generated from spec/ by web/scripts/spec.mjs. Do not edit.
const BUTTONS = 16;
const TARGETS = ["up","down","left","right","a","b","x","y","l1","r1","l2","r2","select","start","l3","r3","left_stick_up","left_stick_down","left_stick_left","left_stick_right","right_stick_up","right_stick_down","right_stick_left","right_stick_right"];
const KEYS = ["KeyA","KeyB","KeyC","KeyD","KeyE","KeyF","KeyG","KeyH","KeyI","KeyJ","KeyK","KeyL","KeyM","KeyN","KeyO","KeyP","KeyQ","KeyR","KeyS","KeyT","KeyU","KeyV","KeyW","KeyX","KeyY","KeyZ","Digit0","Digit1","Digit2","Digit3","Digit4","Digit5","Digit6","Digit7","Digit8","Digit9","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Enter","Space","Escape","Backspace","Tab","Minus","Equal","BracketLeft","BracketRight","Backslash","Semicolon","Quote","Backquote","Comma","Period","Slash","ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight","MetaLeft","MetaRight","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12"];
const POSITIONS = ["south","east","west","north","back","guide","start","left_stick","right_stick","left_shoulder","right_shoulder","dpad_up","dpad_down","dpad_left","dpad_right","left_trigger","right_trigger"];
const DEFAULT = {"version":1,"keyboard":{"up":["ArrowUp","KeyW"],"down":["ArrowDown","KeyS"],"left":["ArrowLeft","KeyA"],"right":["ArrowRight","KeyD"],"a":["Space","Enter","KeyK"],"b":["Backspace","KeyJ"],"x":["KeyI"],"y":["KeyU"],"l1":["KeyQ"],"r1":["KeyE"],"l2":["KeyZ"],"r2":["KeyC"],"select":["KeyO"],"start":["KeyP"],"l3":[],"r3":[],"left_stick_up":[],"left_stick_down":[],"left_stick_left":[],"left_stick_right":[],"right_stick_up":["KeyR"],"right_stick_down":["KeyF"],"right_stick_left":[],"right_stick_right":[]},"gamepad":{"up":["dpad_up"],"down":["dpad_down"],"left":["dpad_left"],"right":["dpad_right"],"a":["east"],"b":["south"],"x":["north"],"y":["west"],"l1":["left_shoulder"],"r1":["right_shoulder"],"l2":["left_trigger"],"r2":["right_trigger"],"select":["back"],"start":["start"],"l3":["left_stick"],"r3":["right_stick"]},"sticks":{"left":{"deadzone":0.2},"right":{"deadzone":0.18}}};
const RESERVED = ["Escape","Tab","F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12","ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight","MetaLeft","MetaRight"];

// The mapping rules, the same as the Rust crate's: spec/ defines them and
// spec/cases.json tests both.

const DEFAULT_DEADZONE = [DEFAULT.sticks.left.deadzone, DEFAULT.sticks.right.deadzone];
const LEFT_TRIGGER = POSITIONS.indexOf("left_trigger");
const SOUTH = POSITIONS.indexOf("south");
const EAST = POSITIONS.indexOf("east");
const reserved = new Set(RESERVED);

const keyIndex = (name) => { const i = KEYS.indexOf(name); return i < 0 ? undefined : i; };
const positionIndex = (name) => { const i = POSITIONS.indexOf(name); return i < 0 ? undefined : i; };
const isReserved = (code) => reserved.has(code);

function indexes(names, index) {
  const out = [];
  for (const name of names) {
    const i = typeof name === "string" ? index(name) : undefined;
    if (i !== undefined && !out.includes(i)) out.push(i);
  }
  return out;
}

function listed(section, target) {
  const value = section?.[target];
  return Array.isArray(value) ? value : undefined;
}

/** The mapping with nothing changed. */
function defaultConfig() {
  return {
    keyboard: TARGETS.map((t) => indexes(DEFAULT.keyboard[t] ?? [], keyIndex)),
    gamepad: TARGETS.slice(0, BUTTONS).map((t) => indexes(DEFAULT.gamepad[t] ?? [], positionIndex)),
    deadzone: [...DEFAULT_DEADZONE],
    fromFile: false,
  };
}

/**
 * A configuration's mapping: the defaults with each target it lists replaced.
 * Takes a file's text or its parsed JSON. Reserved keys are dropped; a target
 * whose listed keys were all reserved keeps its defaults. Anything that is
 * not a version 1 configuration gives the defaults; the result counts as
 * coming from a file either way, so the A/B swap does not apply.
 */
function parseConfig(source) {
  const config = { ...defaultConfig(), fromFile: true };
  let root = source;
  if (typeof source === "string") {
    try { root = JSON.parse(source); } catch { return config; }
  }
  if (!root || typeof root !== "object" || Array.isArray(root) || root.version !== 1) return config;
  if (root.keyboard && typeof root.keyboard === "object") {
    TARGETS.forEach((target, t) => {
      const names = listed(root.keyboard, target);
      if (!names) return;
      const known = indexes(names, keyIndex);
      const allowed = known.filter((k) => !reserved.has(KEYS[k]));
      if (allowed.length === 0 && known.length > 0) return;
      config.keyboard[t] = allowed;
    });
  }
  if (root.gamepad && typeof root.gamepad === "object") {
    TARGETS.slice(0, BUTTONS).forEach((target, t) => {
      const names = listed(root.gamepad, target);
      if (names) config.gamepad[t] = indexes(names, positionIndex);
    });
  }
  ["left", "right"].forEach((side, s) => {
    const dead = root.sticks?.[side]?.deadzone;
    if (typeof dead === "number" && Number.isFinite(dead)) config.deadzone[s] = Math.min(0.9, Math.max(0, dead));
  });
  return config;
}

/** Gizlet OS's A/B setting: the controllers' right and bottom face buttons trade places, unless a file decides them. */
function swapAB(config, swap) {
  if (!swap || config.fromFile) return config;
  return {
    ...config,
    gamepad: config.gamepad.map((list) => list.map((p) => (p === EAST ? SOUTH : p === SOUTH ? EAST : p))),
  };
}

/** The configuration as an input.json, listing every target and both dead zones. */
function toFile(config) {
  const keyboard = {};
  const gamepad = {};
  TARGETS.forEach((t, i) => { keyboard[t] = config.keyboard[i].map((k) => KEYS[k]); });
  TARGETS.slice(0, BUTTONS).forEach((t, i) => { gamepad[t] = config.gamepad[i].map((p) => POSITIONS[p]); });
  return {
    version: 1, keyboard, gamepad,
    sticks: { left: { deadzone: config.deadzone[0] }, right: { deadzone: config.deadzone[1] } },
  };
}

/** A pad with nothing pressed: buttons by POSITIONS, axes left x, y, right x, y, left and right trigger. */
const emptyPad = () => ({ buttons: new Array(POSITIONS.length).fill(false), axes: [0, 0, 0, 0, 0, 0] });

function mergePads(pads) {
  const pad = emptyPad();
  for (const each of pads) {
    each.buttons.forEach((down, i) => { if (down) pad.buttons[i] = true; });
    each.axes.forEach((v, i) => { if (Math.abs(v) > Math.abs(pad.axes[i])) pad.axes[i] = v; });
  }
  return pad;
}

/** A stick past a round dead zone. */
function deadzone([x, y], dead) {
  const magnitude = Math.hypot(x, y);
  if (magnitude <= dead || magnitude === 0) return [0, 0];
  const scale = Math.min((magnitude - dead) / (1 - dead), 1) / magnitude;
  return [x * scale, y * scale];
}

/**
 * The Gizlet buttons, sticks and triggers for a frame. `raw.keys` is a Set
 * of KeyboardEvent.code names held, `raw.pads` a list of pads.
 */
function resolve(config, raw) {
  const keys = raw.keys ?? new Set();
  const held = (t) => config.keyboard[t].some((k) => keys.has(KEYS[k]));
  const pad = mergePads(raw.pads ?? []);
  const value = (p) => (p >= LEFT_TRIGGER ? pad.axes[4 + p - LEFT_TRIGGER] : pad.buttons[p] ? 1 : 0);
  const buttons = new Array(BUTTONS).fill(false);
  const triggers = [0, 0];
  const L2 = TARGETS.indexOf("l2");
  for (let b = 0; b < BUTTONS; b++) {
    const pressed = config.gamepad[b].reduce((m, p) => Math.max(m, value(p)), held(b) ? 1 : 0);
    buttons[b] = pressed >= 0.5;
    if (b === L2 || b === L2 + 1) triggers[b - L2] = pressed;
  }
  const rawSticks = [];
  const sticks = [];
  for (let s = 0; s < 2; s++) {
    const d = (i) => (held(BUTTONS + 4 * s + i) ? 1 : 0);
    const k = [d(3) - d(2), d(1) - d(0)];
    if (k[0] !== 0 || k[1] !== 0) {
      rawSticks.push(k); sticks.push(k);
    } else {
      const r = [pad.axes[2 * s], pad.axes[2 * s + 1]];
      rawSticks.push(r); sticks.push(deadzone(r, config.deadzone[s]));
    }
  }
  return { buttons, raw: rawSticks, sticks, triggers };
}

/** Buttons as bits, bit n for TARGETS[n]. */
const bits = (buttons) => buttons.reduce((acc, down, i) => (down ? acc | (1 << i) : acc), 0);
const fromBits = (value) => Array.from({ length: BUTTONS }, (_, i) => (value >>> i & 1) === 1);

const atlasPlayers = [
  ["CHN","中国","Lin Qiao","林乔","成都","练完球，带球友去茶馆复盘。",0],
  ["ESP","西班牙","Inés Sol","伊内丝","瓦伦西亚","在橙树林旁的球场练上旋。",1],
  ["JPN","日本","Rei Mori","森玲","大阪","用手帐记下每一拍的落点。",2],
  ["USA","美国","June Ellis","琼","芝加哥","从公园的免费球场起步。",3],
  ["FRA","法国","Noé Vidal","诺埃","里昂","每到一站就画一张球场速写。",4],
  ["AUS","澳大利亚","Kit Lane","基特","珀斯","总在海风起来前练完发球。",5],
  ["GBR","英国","Iris Hale","艾里斯","布里斯托","喜欢在社区草场做义工。",2],
  ["BRA","巴西","Caio Luz","卡约","累西腓","用打击乐节拍练分腿垫步。",1],
  ["ARG","阿根廷","Lola Paz","洛拉","科尔多瓦","和姐姐一起给红土场扫线。",4],
  ["CAN","加拿大","Eli North","伊莱","蒙特利尔","每年开春都去修社区的球网。",0],
  ["ITA","意大利","Ada Riva","阿达","都灵","出征前会给社区球童寄明信片。",3],
  ["DEU","德国","Jan Wiese","扬","汉堡","对穿线磅数有一本实验笔记。",5],
  ["TUN","突尼斯","Rim Nour","里姆","苏塞","在海港等船时练手抛球。",4],
  ["KEN","肯尼亚","Amani Kito","阿马尼","内罗毕","和田径朋友共用一条训练跑道。",1],
  ["IND","印度","Tara Sen","塔拉","浦那","把第一次俱乐部赛的票根留到现在。",2],
  ["KOR","韩国","Han Bom","韩春","釜山","训练后在海边记下当日球感。",0],
  ["MEX","墨西哥","Paz Luna","帕斯","梅里达","亲手给旧球拍缠彩色手胶。",3],
  ["SRB","塞尔维亚","Mila Vuk","米拉","诺维萨德","在多瑙河边的墙前练反手。",5],
  ["CZE","捷克","Ema Hruba","埃玛","布尔诺","冬天借室内馆练接发。",2],
  ["POL","波兰","Ola Lis","奥拉","格但斯克","在港口边跑步，喜欢逆风训练。",4],
  ["NLD","荷兰","Sem Vos","塞姆","乌得勒支","把球拍绑在自行车后架去比赛。",0],
  ["SWE","瑞典","Liv Ny","丽芙","马尔默","在很长的夏日黄昏练切削。",1],
  ["NOR","挪威","Even Dahl","埃文","卑尔根","雨天在车库研究截击。",5],
  ["CHE","瑞士","Lina Wyss","莉娜","洛桑","沿湖跑完步才开始发球训练。",3],
  ["BEL","比利时","Lou Maes","卢","根特","每周和双打搭档交换训练日记。",2],
  ["GRC","希腊","Iona Petri","约娜","雅典","把街区夜场当作第二个家。",4],
  ["TUR","土耳其","Deniz Aral","德尼兹","伊兹密尔","喜欢坐渡轮去周末的比赛。",0],
  ["EGY","埃及","Salma Ali","萨尔玛","亚历山大","天刚亮就开始练落点。",1],
  ["ZAF","南非","Lebo Moko","莱博","德班","下场后留下来给小球员喂球。",3],
  ["NGA","尼日利亚","Tomi Ade","托米","拉各斯","为街坊的小比赛手绘签表。",5],
  ["NZL","新西兰","Maia King","玛雅","惠灵顿","从侧风里学会了给边线留余量。",4],
  ["THA","泰国","Dao Arun","道","清迈","每天傍晚陪母亲打一篮球。",2],
  ["IDN","印度尼西亚","Ayu Sari","阿尤","万隆","用彩色粉笔在练习墙上画靶。",1],
  ["PHL","菲律宾","Nico Cruz","尼科","宿务","第一次用木拍在院子里对墙练球。",0],
  ["CHL","智利","Alma Soto","阿尔玛","瓦尔帕莱索","把爬坡回家也当作体能训练。",5],
  ["COL","哥伦比亚","Luz Rios","卢斯","卡利","为每场比赛挑一首热身曲。",3]
].map(([code,country,name,cn,city,bio,style],index)=>{
  const base=[[69,84,76,72,80],[64,75,91,88,64],[73,89,68,69,84],[91,68,68,73,82],[69,86,79,77,67],[83,70,75,78,84]][style];
  return {code,country,name,cn,city,bio,style,stats:base.map((n,k)=>n+(index*(7+k*2)+k)%9-4+(k===1?Math.floor(index/9):0))};
});
const atlasStyles=["全场均衡","底线磨攻","抢点反击","强力发球","旋转控场","主动进攻"];
const atlasStats=["力量","控球","步法","耐力","发球"];
const signatureNames=["赤电","日冕","霓波","紫砂","三色弧","南风","烈锋","潮声","金羽","夜航","雾紫","松石","星轨","金缕","蓝棋","绯弦","孔雀石","橙弧","青穗","鸢尾","赤影","暮潮","冰脊","琥珀","斜阳","浪尖","棱镜","朱羽","青柠","熔岩","紫绶","蓝绸","薄荷点阵","荧光拉链","夕照","洋红笔触"];
const kitEditions=["签名主场","冰白客场","深海配色","香槟客场"];
const upgrades=[
  {name:"碳纤球拍",detail:"每级力量 +3，控球 +1",base:30,add:[3,1,0,0,0]},
  {name:"巡回球鞋",detail:"每级步法 +4",base:26,add:[0,0,4,0,0]},
  {name:"技术训练",detail:"每级控球 +3，发球 +3",base:22,add:[0,3,0,0,3]},
  {name:"体能训练",detail:"每级耐力 +4，步法 +1",base:22,add:[0,0,1,4,0]}
];
const atlasSurfaces=[
  {name:"硬地",en:"HARD",speed:1,bounce:1,color:"#3267b7",apron:"#24487c",tip:"球速和弹高居中。先回深球，等对手让出空当。"},
  {name:"草地",en:"GRASS",speed:1.15,bounce:.72,color:"#568a64",apron:"#316c57",tip:"球落地后滑得快、弹得低。提前蓄力，切削能压低回球。"},
  {name:"红土",en:"CLAY",speed:.83,bounce:1.29,color:"#bd6849",apron:"#9e563e",tip:"球落地后更慢、弹得更高。用上旋拉开角度，留意耐力。"}
];
const atlasEvents=[
  {city:"墨尔本",en:"MELBOURNE",cup:"南十字杯",need:60,surface:0,accent:"#81deef",place:"河畔球场 · 夏日遮阳棚与蓝色硬地",mark:"01"},
  {city:"巴黎",en:"PARIS",cup:"陶土玫瑰杯",need:120,surface:2,accent:"#f5a584",place:"花园球场 · 红土刷痕与拱廊看台",mark:"02"},
  {city:"伦敦",en:"LONDON",cup:"草坪银盏",need:180,surface:1,accent:"#b1d79b",place:"花园俱乐部 · 修剪草纹与紫色花台",mark:"03"},
  {city:"纽约",en:"NEW YORK",cup:"都会夜光杯",need:240,surface:0,accent:"#c0b3ff",place:"都会夜场 · 砖墙、灯塔与城市天际线",mark:"04"}
];
const atlasLessons=[
  ["发球的第一步","球员从底线后发球，斜线落入对角发球区。每分从右区、左区轮流开始。一发失误还有二发，连续两次失误丢一分。"],
  ["看懂记分牌","一局依次记 0、15、30、40。本巡回采用无占先，40 平的下一分决定这一局。每局结束交换发球权。"],
  ["把上旋打深","上旋让球在飞行中下坠，落地后向上弹跳。红土上可尝试从高处回球，拉开对手再打空当。"],
  ["低球用切削","切削的弹跳较低，能让对手弯膝击球。在草地上尤其要提前准备，避免等球升到腰部。"],
  ["步法与体能","对手触球前做分腿垫步，落地后再向来球启动。本作自动追球，步法决定追球速度，耐力影响连续强攻的消耗。"],
  ["线路与力量","大角度能拉开对手，也会缩小落点余量。按住蓄力，松手出拍。力量条过满时，控球较弱的选手容易打长。"],
  ["计时短赛","本作先赢两局取胜，1 比 1 打抢七，先到 7 且领先 2 分。第 9 分钟按局数、局内分、累计得分判胜，全平加赛限时一分。暂停不计时。"],
  ["看台的礼节","发球前和回合中保持安静，让球员听见触球。赢局后可以喝彩，比赛结束后向双方球员致意。"],
  ["签表与资格","本作积分是生涯入场门槛。资格赛胜得 60 分、负得 15 分。世界站从八强开始，连赢八强、半决赛和决赛才能捧杯。"]
];
const atlasShots=["平击","上旋","切削"];
const shotColors=["#ffcb5a","#71e2ff","#ffa9cf"];
const tourKits=[
  {name:"午夜斜纹",en:"MIDNIGHT SASH",top:"#203459",trim:"#eff5ff",bottom:"#111e39"},
  {name:"白线俱乐部",en:"CLUB WHITES",top:"#edf2ff",trim:"#3554bd",bottom:"#d6e0ee"},
  {name:"钴蓝竞速",en:"COBALT SPRINT",top:"#315ee2",trim:"#9cdbff",bottom:"#182646"},
  {name:"珊瑚暮光",en:"CORAL DUSK",top:"#f27382",trim:"#c53578",bottom:"#543050"}
];
const atlasRounds=["八强赛","半决赛","决赛"];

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

const ink="#11203d",night="#09162f",pine="#25457d",lime="#86d7ff",paper="#edf2fa",chalk="#fcfdff",muted="#adc3e3",rust="#e59475";
function atlasView(game,d){
  const {rect,line,oval,poly,text,image}=d;
  const portrait=(index,x,y,w,h=w)=>image(0,(index%6+.016)/6,(Math.floor(index/6)+.016)/6,.968/6,.968/6,x,y,w,h);
  const uniform=(player,edition,x,y,w,h=w,back=false)=>{
    const cell=edition*36+player;
    image(back?4:3,(cell%12)/12,Math.floor(cell/12)/12,1/12,1/12,x,y,w,h);
  };
  const txt=(x,y,value,size=16,color=chalk,weight=600)=>text(x,y,String(value),size,color,weight);
  const rule=(x,y,w,color=muted)=>rect(x,y,w,1,color);
  const stripes=(x,y,w,h,color)=>{for(let offset=0;offset<w;offset+=9)line(x+offset,y,x+Math.min(offset+8,w),y+h,1,color);};
  const badge=(x,y,label,w=100,bg=lime,fg=ink)=>{rect(x,y,w,23,bg);txt(x+7,y+3,label,12,fg,800);};
  const wrapText=(x,y,content,units,size=16,color=ink,lineHeight=25)=>{
    let width=0,part="";for(const char of content){const next=char.charCodeAt(0)>255?1:.54;
      if(width+next>units&&part){txt(x,y,part,size,color);y+=lineHeight;part="";width=0;}part+=char;width+=next;}
    if(part)txt(x,y,part,size,color);return y+lineHeight;
  };
  const footer=(left,right="B 返回")=>{rect(0,443,640,37,night);rule(20,443,600,pine);txt(22,451,left,15,lime,700);txt(520,451,right,14,muted);};
  const head=(name,en)=>{
    rect(0,0,640,480,paper);rect(0,0,640,57,night);txt(21,12,name,25,chalk,800);
    txt(399,20,en,14,lime,800);rect(0,57,640,3,lime);
  };
  const ballMark=(cx,cy,r)=>{
    oval(cx,cy,r,r,lime);
    for(const sign of [-1,1]){
      const points=[];for(let n=0;n<=20;n++){const angle=-1.14+n*.114;points.push([cx+sign*(r*1.16-r*.78*Math.cos(angle)),cy+r*.99*Math.sin(angle)]);}
      for(let n=1;n<points.length;n++)line(...points[n-1],...points[n],Math.max(1,r*.055),pine);
    }
  };
  const trophy=(cx,cy,k=1,color=lime)=>{
    const at=pts=>pts.map(([x,y])=>[cx+x*k,cy+y*k]);
    poly(at([[-24,-23],[24,-23],[18,0],[6,12],[-6,12],[-18,0]]),color);
    for(const sign of [-1,1]){line(cx+sign*21*k,cy-17*k,cx+sign*33*k,cy-17*k,4*k,color);line(cx+sign*33*k,cy-17*k,cx+sign*27*k,cy-2*k,4*k,color);line(cx+sign*27*k,cy-2*k,cx+sign*15*k,cy+2*k,4*k,color);}
    rect(cx-3*k,cy+8*k,6*k,11*k,color);rect(cx-13*k,cy+19*k,26*k,4*k,color);
  };
  const profile=(player,x,y,w)=>{
    const colors=["#326ada","#2b83c8","#6354c5","#5375ad","#405eb9"];
    for(let index=0;index<5;index++){const yy=y+index*23;txt(x,yy,atlasStats[index],14,ink);rect(x+51,yy+8,w-89,5,"#ccd9eb");rect(x+51,yy+8,(w-89)*player.stats[index]/100,5,colors[index]);txt(x+w-30,yy-1,player.stats[index],15,ink,800);}
  };
  const playerGlyph=(cx,cy,scale,index,back,kitId,step=0,impact=null)=>{
    const sign=back?1:-1;
    const height=(45+Math.sin(step)*.7)*scale;
    const width=height*(.88+.015*Math.cos(step));
    const hand=[cx+sign*(back?.32:.38)*width,cy-height*(back?.49:.57)];
    const tip=impact??[hand[0]+sign*10*scale,hand[1]-7*scale];
    oval(cx,cy+1,width*.33,2*scale,"#263d60");
    uniform(index,kitId,cx-width/2,cy-height,width,height,back);
    line(...hand,...tip,1.45*scale,chalk);
    oval(...tip,3.6*scale,5.4*scale,chalk);oval(...tip,2.75*scale,4.55*scale,pine);
    for(const fraction of [-.46,0,.46]){
      line(tip[0]-2.1*scale,tip[1]+fraction*6*scale,tip[0]+2.1*scale,tip[1]+fraction*6*scale,.46*scale,lime);
      line(tip[0]+fraction*4*scale,tip[1]-3.35*scale,tip[0]+fraction*4*scale,tip[1]+3.35*scale,.46*scale,lime);
    }
  };
  const cityArt=(city,x,y,w,h)=>{
    const ev=atlasEvents[city],bg=["#447c89","#9a634d","#587353","#444667"][city];
    rect(x,y,w,h,bg);
    const bottom=y+h;
    for(let n=0;n<20;n++){const xx=x+n*w/20,hh=h*(.20+((n*13+city*5)%9)/28);
      rect(xx,bottom-hh,w/20-1,hh,night);
      if(city===3&&n%2===0)rect(xx+3,bottom-hh-h*.12,2,h*.12,night);}
    if(city===0){for(let n=0;n<5;n++){const xx=x+w*.12+n*w*.14;poly([[xx,bottom-h*.18],[xx+w*.17,bottom-h*.18],[xx+w*.15,bottom-h*(.52+(n%2)*.15)]],ev.accent);}}
    if(city===1){const xx=x+w*.55;poly([[xx,bottom-h*.91],[xx+w*.031,bottom-h*.46],[xx+w*.12,bottom],[xx+w*.045,bottom],[xx,bottom-h*.27],[xx-w*.045,bottom],[xx-w*.12,bottom],[xx-w*.03,bottom-h*.46]],ev.accent);}
    if(city===2){for(let n=0;n<8;n++){const xx=x+w*.07+n*w*.12;oval(xx,bottom-h*.33,w*.054,h*(.24+n%3*.04),"#9dbb89");rect(xx-1,bottom-h*.34,2,h*.31,night);}}
    if(city===3){for(let n=0;n<3;n++)for(let j=0;j<9;j++)rect(x+j*w*.10+w*.03,bottom-h*(.12+n*.09),2,2,ev.accent);}
  };
  const notice=()=>{if(game.message||game.saveWarning){rect(0,413,640,30,"#d4e6ff");txt(23,419,game.saveWarning?"存档写入失败，请检查存储空间。":game.message,15,ink);}};
  const selected=game.player,slot=game.slot,scr=game.screen;
  if(scr==="title"){
    image(1,0,0,1,1,0,0,640,480);
    txt(25,24,"BASELINE  /  ATLAS",15,chalk,800);rule(26,53,218,"#6984a9");
    txt(22,89,"网球",53,chalk,800);txt(22,147,"世界巡回",45,chalk,800);
    txt(27,211,"36 位球员   ·   四站世界大赛",14,muted);
    rect(25,359,149,41,"#386bee");txt(39,369,"进入巡回赛   →",16,chalk,800);
    footer("A / 空格   开始",game.host.exit?"B 离开":"单人生涯");return;
  }
  if(scr==="roster"){
    head("选择球员","PLAYER PASSPORT");const p=atlasPlayers[game.roster];
    rect(14,74,322,353,night);
    for(let index=0;index<36;index++){const xx=20+index%6*52,yy=81+Math.floor(index/6)*56,on=index===game.roster;
      rect(xx-2,yy-2,51,55,on?lime:night);portrait(index,xx,yy,47,46);
      rect(xx,yy+37,47,15,on?"#336be1":"#182a48");txt(xx+3,yy+38,atlasPlayers[index].code,11,chalk,800);}
    portrait(game.roster,350,77,100);txt(463,83,p.code,23,pine,800);txt(463,116,p.cn,22,ink,800);
    txt(463,149,p.country+" · "+p.city,13,pine);
    txt(350,190,p.name,24,ink,800);txt(350,225,atlasStyles[p.style],16,pine,800);profile({...p,stats:game.careerStats(game.roster)},350,255,259);
    rect(350,389,261,36,"#2450ba");txt(365,398,"使用这位球员   →",16,chalk,800);
    footer("点头像或按方向键预览    A / 空格 确认");return;
  }
  if(scr==="hub"){
    head("生涯会馆","TOUR CLUBHOUSE");
    rect(20,76,222,353,night);portrait(game.id,42,76,179);
    txt(34,269,selected.name,22,chalk,800);txt(35,303,selected.code+"   /   "+atlasStyles[selected.style],15,muted);
    rule(34,336,191,pine);txt(35,350,slot.points+"  PTS",24,lime,800);txt(36,395,slot.coins+" 金币    "+slot.wins+" 胜 "+slot.losses+" 负",14,chalk);
    const shopFocus=game.cursor===8;
    rect(258,71,362,65,shopFocus?"#254fc0":night);
    rect(258,71,4,65,shopFocus?lime:"#518ae9");
    txt(272,78,"装备与训练",21,chalk,800);txt(552,84,"进入 →",14,lime,800);
    txt(272,111,"买球拍、球鞋   ·   升级技术、体能",14,muted);
    d.action?.(258,71,362,65,()=>game.openHubItem(8));
    const labels=["入门训练","巡回资格赛","世界大赛","荣誉与战绩","网球手册","时装秀","自由试打","赛场声音"];
    const subs=["已完成 "+slot.trained+"/3","胜场 +60 分","四站 · 八强签表",slot.trophies.reduce((a,b)=>a+b,0)+" 座奖杯","规则与战术","个人签名球衣","比较三次落点",game.book.sound?"开启":"关闭"];
    labels.forEach((label,index)=>{const yy=145+index*36,on=game.cursor===index;rect(258,yy,362,32,on?"#254fc0":"#dce7f7");if(on)rect(258,yy,4,32,lime);
      txt(271,yy+6,label,16,on?chalk:ink,800);txt(486,yy+9,subs[index],13,on?chalk:pine);
      d.action?.(258,yy,362,32,()=>game.openHubItem(index));});
    notice();footer("↑ ↓ 选择    A 进入","B 换球员");return;
  }
  if(scr==="fashion"){
    head("时装秀","TOUR COLLECTION");
    rect(20,82,278,278,"#b5cade");uniform(game.id,game.look,20,82,278);
    rect(20,360,278,53,night);txt(32,375,signatureNames[game.id]+"  /  "+selected.code,19,chalk,800);
    portrait(game.id,319,83,57);txt(388,86,selected.name,19,ink,800);txt(388,114,selected.code+"  /  "+selected.cn,14,pine);
    txt(319,167,kitEditions[game.look],28,ink,800);txt(319,211,game.look===game.kit(game.id)?"已穿着":"可试穿",15,pine);
    for(let index=0;index<4;index++){const xx=319+index*74;rect(xx-2,259,68,70,index===game.look?"#6293cd":"#d6e2f3");uniform(game.id,index,xx,261,64);}
    wrapText(319,353,"确认后，球员会穿着这套比赛服走秀和上场。",18,15,pine,23);
    footer("← → 换装    A 穿上并走秀");return;
  }
  if(scr==="runway"||scr==="entrance"){
    const runway=scr==="runway",age=game.entryTime,walk=Math.min(1,age/2.4);
    image(2,0,.18,1,.74,0,0,640,306);
    for(let light=0;light<6;light++){
      const phase=(age*1.3+light*.37)%1;
      if(phase<.11){const xx=63+light*93,yy=104+(light*17)%64,glow=1-phase/.11;
        line(xx-6*glow,yy,xx+6*glow,yy,1.3,chalk);line(xx,yy-5*glow,xx,yy+5*glow,1.3,chalk);}
    }
    poly([[0,304],[640,304],[640,480],[0,480]],"#152c58");
    poly([[298,280],[387,280],[586,442],[191,442]],"#4666a8");
    line(299,280,191,442,2,lime);line(388,280,587,442,2,lime);
    const height=233-walk*50,feet=428-walk*55,center=388-walk*26;
    oval(center,feet-2,27-walk*5,3.8,"#203459");
    uniform(game.id,game.kit(game.id),center-height/2+Math.sin(age*3)*2,feet-height+Math.sin(age*7)*1.8,height,height);
    rect(14,21,244,45,night);txt(26,32,runway?"时装秀  /  RUNWAY":game.matchName(),19,chalk,800);
    portrait(game.id,21,153,112);rect(21,265,209,96,night);txt(32,277,selected.name,24,chalk,800);
    txt(32,313,selected.code+"   "+selected.cn,16,lime);txt(32,338,signatureNames[game.id]+" · "+kitEditions[game.kit(game.id)],14,muted);
    if(!runway){portrait(game.opponent,555,27,60);rect(528,89,100,25,night);txt(535,94,"对手  "+atlasPlayers[game.opponent].code,13,chalk);}
    rect(0,440,640*limit(age/4.2,0,1),3,lime);
    footer(age<1.35?"球员登场":runway?"比赛服展示":"球员就位","A 跳过");return;
  }
  if(scr==="events"||scr==="qual"){
    const world=scr==="events",ev=atlasEvents[game.event],s=atlasSurfaces[world?ev.surface:game.lab];
    head(world?"世界大赛":"巡回资格赛",world?"WORLD TOUR":"QUALIFYING");
    if(world)cityArt(game.event,20,76,600,112);else {rect(20,76,600,112,s.color);stripes(25,79,588,32,s.apron);}
    rect(20,158,600,30,night);txt(31,162,world?ev.en:"QUALIFYING  /  "+s.en,17,lime,800);
    txt(25,205,world?ev.cup:s.name+"资格赛",31,ink,800);txt(25,254,world?ev.place:s.tip,16,pine);
    rule(25,294,588,"#b7bfac");
    txt(25,310,world?"门槛  "+ev.need+" 分    /    当前  "+slot.points+" 分":"获胜 +60 分     完赛落败 +15 分",20,ink,800);
    txt(25,349,world?(slot.draw?.event===game.event?"签表进度 · "+atlasRounds[slot.draw.round]:"八人单淘汰 · 八强 → 半决赛 → 决赛"):"每局四分无占先 · 先赢两局 · 1 比 1 抢七",16,pine);
    txt(25,389,world?("‹   "+(game.event+1)+" / 4   ›       "+s.name):("‹   硬地  /  草地  /  红土   ›"),15,ink);
    notice();footer(world?"← → 选站    A 查看对阵":"← → 选场地    A 查看对阵");return;
  }
  if(scr==="brief"){
    head(game.matchName(),"MATCH NOTES");const opponent=atlasPlayers[game.opponent],training=game.kind==="train";
    badge(20,75,atlasSurfaces[game.surface].en+"  /  "+atlasSurfaces[game.surface].name,137,pine,chalk);
    for(const [idx,p] of [selected,opponent].entries()){const xx=20+idx*308;rect(xx,113,291,193,"#dce7f7");
      portrait(idx?game.opponent:game.id,xx+9,120,55);txt(xx+74,123,(idx?(training?"陪练":"对手"):"你")+"  /  "+p.code,13,pine,800);
      txt(xx+74,146,p.name,20,ink,800);profile({...p,stats:game.stats(idx?game.opponent:game.id)},xx+12,181,266);}
    const tip=["用深球压住底线，再突然改线。","缩短相持，斜线拉开后主动加力。","避免浅球，给边线多留余量。","接发先求稳，借对手来球的力量。","准备屈膝接低球，用上旋拉开角度。","稳住第一拍，把球打到对方身后。"][opponent.style];
    wrapText(22,315,game.kind==="studio"?"固定喂球。左右瞄准，按空格蓄力，J 换打法。比较最近三拍的弹地印记。":training?"训练目标 · 发球落区、斜线回球、上旋回球。步法自动，你负责落点和挥拍时机。":"对阵建议 · "+tip,35,16,ink,23);
    wrapText(22,369,atlasSurfaces[game.surface].tip,36,15,pine,22);footer(game.kind==="studio"?"← → 选场地    A 上场":"A 上场    按住蓄力，松开挥拍");return;
  }
  if(scr==="honours"){
    head("荣誉与战绩","TROPHY CABINET");
    atlasEvents.forEach((ev,index)=>{const xx=20+index*151,owned=slot.trophies[index];rect(xx,79,143,134,owned?pine:"#d9e3f2");
      trophy(xx+71,126,1,owned?"#f8cc69":"#8ba0c0");txt(xx+10,158,ev.city+"  ×"+owned,17,owned?chalk:ink,800);txt(xx+10,185,ev.cup,13,owned?muted:pine);});
    txt(22,231,selected.name+"    "+slot.wins+" 胜 / "+slot.losses+" 负",20,ink,800);
    if(!slot.history.length)txt(22,292,"打完第一场资格赛，这里会留下你的成绩。",16,pine);
    slot.history.slice(game.cursor,game.cursor+3).forEach((row,index)=>{const yy=279+index*48;rule(22,yy-8,594,"#bdc6b7");
      if(index===0)rect(20,yy-5,598,35,"#d6e5f8");
      txt(25,yy,row.win?"胜":"负",18,row.win?pine:rust,800);txt(64,yy,row.label,18,ink);txt(347,yy,row.score+"   "+row.why,15,pine);});
    notice();footer("↑ ↓ 选择比赛    A 查看复盘");return;
  }
  if(scr==="shop"){
    head("装备与训练","PLAYER DEVELOPMENT");
    txt(22,78,selected.name,22,ink,800);txt(411,82,"余额   "+slot.coins+" 金币",17,pine,800);
    upgrades.forEach((item,index)=>{
      const yy=123+index*59,on=index===game.cursor,level=slot.levels[index];
      rect(20,yy,600,52,on?pine:"#dce7f7");txt(32,yy+6,item.name+"   "+level+"/3",16,on?chalk:ink,800);
      txt(32,yy+30,item.detail,13,on?muted:pine);
      d.action?.(20,yy,600,52,()=>{game.cursor=index;game.message="";});
      const cost=item.base*(level+1),verb=index<2&&level===0?"购买":"升级";
      rect(437,yy+5,174,42,level===3?"#ccd9e9":"#2450ba");
      txt(449,yy+17,level===3?"已满级":verb+" · "+cost+" 金币",15,level===3?ink:chalk,800);
      d.action?.(437,yy+5,174,42,()=>{game.cursor=index;game.buy(index);});
    });
    txt(23,371,"实战能力    "+game.stats(game.id).map((v,i)=>atlasStats[i]+v).join("   "),15,ink);
    if(!slot.coins&&!game.message)txt(23,411,"金币可在资格赛赚取，每场胜得 36、负得 18。",14,pine);
    notice();footer("↑ ↓ 选项目   A 购买或升级","B 返回会馆");
    d.action?.(505,443,135,37,()=>game.go("hub",8));return;
  }
  if(scr==="library"){
    const lesson=atlasLessons[game.lesson];head("网球手册","COURTSIDE NOTES");
    rect(20,83,600,323,"#dce7f7");badge(36,102,"课程 "+(game.lesson+1)+" / "+atlasLessons.length,105,pine,chalk);
    txt(36,158,lesson[0],33,ink,800);wrapText(36,229,lesson[1],25,20,ink,33);
    footer("← → 翻页");return;
  }
  if(scr==="pause"){
    head("暂停","CHANGEOVER");txt(35,106,"比赛计时已暂停",25,ink,800);
    ["继续比赛",["train","studio"].includes(game.kind)?"离开练习":"退赛 · 本场记负，积分 +0"].forEach((item,index)=>{rect(35,192+index*64,565,53,game.cursor===index?pine:"#dce7f7");txt(52,203+index*64,item,21,game.cursor===index?chalk:ink);});
    footer("↑ ↓ 选择    A 确认","B 继续");return;
  }
  if(scr==="result"||scr==="review"){
    const result=game.result;rect(0,0,640,480,night);
    if(game.reportPage>0){
      const report=result.report,page=game.reportPage,stat=report.counters;
      head(page===1?"发球与关键分":"底线与体能",page===1?"SERVE REPORT":"RALLY REPORT");
      const rows=page===1?[
        ["总得分",...report.total],["一发进球率",...stat.map(c=>rate(c.firstIn,c.firstAttempts))],
        ["二发进球率",...stat.map(c=>rate(c.secondIn,c.secondAttempts))],
        ["ACE / 双误",...stat.map(c=>c.aces+" / "+c.doubleFaults)],
        ["发球分胜率",...stat.map(c=>rate(c.serveWon,c.servePoints))],
        ["破发点兑现率",...stat.map(c=>rate(c.breakWon,c.breakChances))]
      ]:[
        ["平击 / 上旋 / 切削",...stat.map(c=>c.strokes.join(" / "))],
        ["回球出界",...stat.map(c=>c.outs)],["深区回球占比",...stat.map(c=>rate(c.deep,c.returnsIn))],
        ["最低体力",...stat.map(c=>Math.round(c.minimumEnergy)+"%")],
        ["最长回合",report.longest+" 拍","全场"],
        ["平均回合",report.total[0]+report.total[1]?(report.rallySum/(report.total[0]+report.total[1])).toFixed(1)+" 拍":"—","含发球"]
      ];
      txt(24,76,atlasSurfaces[report.surface].name+"  ·  "+report.time+" 秒",15,pine);
      report.players.forEach((id,index)=>txt(273+index*175,73,atlasPlayers[id].cn+(index?"":"（你）"),17,ink,800));
      rows.forEach(([label,first,second],index)=>{const yy=108+index*38;rect(20,yy,600,34,index%2?"#e7eef9":"#d9e6f5");
        txt(30,yy+7,label,15,ink);txt(274,yy+7,first,15,pine,800);txt(451,yy+7,second,15,ink,800);});
      const mine=stat[0];
      const tip=page===1?(mine.doubleFaults?`你有 ${mine.doubleFaults} 次双误。二发少蓄一点力，把准星留在发球区内。`:mine.firstAttempts?`一发 ${mine.firstIn}/${mine.firstAttempts}。对照发球分胜率，看看发进之后能否拿下这一分。`:"本场还没有你的发球样本。破发点是接发方再得一分就能赢下常规局的机会。"):
        mine.outs?`你有 ${mine.outs} 拍回球出界。下次拉开角度时，用七成力量给边线留余量。`:
        mine.returnsIn?`你的 ${mine.returnsIn} 拍界内回球中有 ${mine.deep} 拍落在底线前约三米内。试着用深球把对手压后，再变线。`:"打进界内的回球才计入深区占比。自由试打里可以用球印比较轻重两拍。";
      wrapText(26,352,tip,34,16,pine,23);
      footer(page===1?"← 奖励   → / A 底线与体能":"← 发球统计    A 完成","B 返回");return;
    }
    if(result.win)for(let n=0;n<46;n++){const xx=(n*107+Math.sin(n+result.age)*12)%640,yy=(n*51+result.age*(25+n%13))%400;rect(xx,yy,3+n%4,5,[lime,rust,muted][n%3]);}
    txt(30,26,result.label,19,muted,800);portrait(game.id,66,94,112);trophy(320,128,1.7,result.win?"#f8cc69":muted);
    txt(193,183,result.cup?"世界站冠军":result.win?"赢得比赛":"比赛结束",43,chalk,800);
    txt(210,260,"局分   "+result.games,28,lime,800);txt(150,312,"积分 +"+result.award+"      金币 +"+result.coins,22,chalk);
    txt(150,361,result.why+"   /   金币余额 "+slot.coins,16,muted);footer("→ / A 查看数据与教练点评","B 返回");return;
  }
  if(scr!=="court")return;
  const match=game.match,surf=atlasSurfaces[game.surface],eventIndex=game.kind==="world"?game.event:[0,2,1][game.surface];
  rect(0,0,640,480,night);image(2,0,.42,1,.42,0,0,640,76);
  rect(0,67,640,22,night);
  ["LINE & LOOM","COURT RADIO",atlasEvents[eventIndex].en,"ATLAS SPORT","COURT RADIO"].forEach((label,idx)=>txt(idx*131+5,72,label,10,idx%2?muted:lime,800));
  rect(0,89,640,277,surf.apron);
  const xy=(x,y)=>{const depth=(y+1)/2;return [320+x*(150+depth*89),113+depth*234];};
  const plane=(x1,y1,x2,y2,color)=>poly([xy(x1,y1),xy(x2,y1),xy(x2,y2),xy(x1,y2)],color);
  const mark=(x1,y1,x2,y2,w=1.6,col=chalk)=>line(...xy(x1,y1),...xy(x2,y2),w,col);
  plane(-1.18,-1,1.18,1,surf.color);
  for(let n=0;n<8;n+=2)plane(-1.18,-1+n*.25,1.18,-.75+n*.25,["#376ec0","#629569","#c46e4f"][game.surface]);
  [-1.18,-1,1,1.18].forEach(value=>mark(value,-1,value,1));[-1,1].forEach(value=>mark(-1.18,value,1.18,value,2.2));
  [-.54,.54].forEach(value=>mark(-1,value,1,value));mark(0,-.54,0,.54);mark(0,.97,0,1);mark(0,-.97,0,-1);
  const screenPos=point=>{const [x,y]=xy(point.x,point.y);return [x,y-point.z*(68+(point.y+1)*13)];};
  const actor=side=>{
    const pos=xy(match.legs[side],match.feet[side]),index=side===0?game.id:game.opponent;
    const scale=.77+(match.feet[side]+1)*.26,swing=match.swing;
    let contact=null;
    if(swing&&swing.from===side&&swing.age<.25){
      contact=screenPos(swing.origin);const stroke=swing.age/.25;
      contact[0]+=Math.sin(stroke*1.6)*14;contact[1]+=(swing.shot===2?7:-15)*stroke;
    }else if(match.ball?.from===1-side&&["flight","drillshot"].includes(match.phase)&&match.ball.bounced){
      const desired=screenPos(game.ballPos());
      if(Math.hypot(desired[0]-pos[0],desired[1]-(pos[1]-20*scale))<28*scale)contact=desired;
    }
    const walk=match.phase==="flight"?game.time*10+index:0;
    playerGlyph(pos[0],pos[1],scale,index,side===0,game.matchKit(side),walk,contact);
  };
  for(let index=match.marks.length-1;index>=0;index--){
    const entry=match.marks[index],pos=xy(entry.x,entry.y),size=index===0?5.3:3.5;
    oval(...pos,size,2.1,shotColors[entry.shot]);oval(...pos,size*.48,1,surf.color);
  }
  actor(1);
  for(let mesh=0;mesh<4;mesh++)line(...xy(-1.23,0).map((v,i)=>i?v-mesh*3:v),...xy(1.23,0).map((v,i)=>i?v-mesh*3:v),.7,"#78958e");
  for(let n=0;n<61;n++){const pos=xy(-1.23+n*.041,0);line(pos[0],pos[1],pos[0],pos[1]-10,.7,"#81978c");}
  for(const sign of [-1,1]){const pos=xy(sign*1.23,0);rect(pos[0]-2,pos[1]-14,4,17,night);}
  const net=xy(1.23,0);line(640-net[0],net[1]-11,net[0],net[1]-11,2,chalk);
  if((match.phase==="ready"&&match.server===0)||(match.phase==="flight"&&match.ball?.from===1)||(["flight","drillshot"].includes(match.phase)&&match.ball?.from===0&&!match.ball.bounced)){
    const plan=match.ball?.from===0?match.ball:game.previewShot(),goal=xy(plan.x,plan.y),color=plan.out?"#ff816e":shotColors[plan.spin];
    oval(...goal,8.5,3.2,color);oval(...goal,5.5,1.7,surf.color);
    line(goal[0]-13,goal[1],goal[0]-9,goal[1],1.5,color);line(goal[0]+9,goal[1],goal[0]+13,goal[1],1.5,color);
  }
  actor(0);
  if(match.ball&&["flight","drillshot"].includes(match.phase)){
    const pos=game.ballPos(),floor=xy(pos.x,pos.y),spot=screenPos(pos),ball=match.ball;
    for(let index=4;index>0;index--){const moment=ball.t-index*.018;if(moment>=0){
      const a=screenPos(game.ballPos(moment)),b=screenPos(game.ballPos(moment+.018));line(...a,...b,(5-index)*.7,shotColors[ball.spin]);}}
    oval(...floor,4.3,1.5,ink);oval(...spot,4.8,4.8,night);oval(...spot,3.9,3.9,"#f1ff72");
  }else if(match.phase==="ready"){const pos=screenPos({x:match.legs[match.server]+.075,y:(match.server?-1:1)*.98,z:.45});oval(...pos,3.6,3.6,"#efff71");}
  rect(8,8,206,57,night);txt(16,13,selected.code+"  "+selected.cn,14,chalk,800);txt(16,38,atlasPlayers[game.opponent].code+"  "+atlasPlayers[game.opponent].cn,14,muted);
  [0,1].forEach(side=>{txt(153,12+side*25,match.games[side],16,lime,800);txt(177,12+side*25,match.tie?match.points[side]:pointsText[Math.min(3,match.points[side])],16,chalk,800);
    if(match.server===side)oval(143,21+side*25,2.5,2.5,lime);});
  rect(451,9,180,43,night);txt(460,14,game.kind==="studio"?"自由试打":game.kind==="train"?"训练  "+(match.drill+1)+" / 3":(match.tie?"抢七":"计时短赛")+"   "+Math.floor(match.clock/60)+":"+String(Math.floor(match.clock)%60).padStart(2,"0"),15,lime,800);
  txt(460,34,surf.name+"  /  "+surf.en,11,muted,700);
  const shown=match.charging?limit(match.charge,.18,1):(match.intent?.power??match.lastHit?.power??0);
  rect(0,366,640,77,night);txt(18,372,"力量",14,chalk);rect(64,379,115,7,pine);rect(64+.40*115,379,.51*115,7,"#4c75a2");rect(64,378,shown*115,9,lime);
  txt(183,372,Math.round(shown*100)+"%",13,lime);
  txt(241,372,"J / B  "+atlasShots[match.shot],15,shotColors[match.shot],800);txt(365,372,"瞄准 "+(match.aim<-.15?"左侧":match.aim>.15?"右侧":"中路"),14,muted);
  txt(491,372,"体力 "+Math.round(match.energy[0])+"%",14,muted);
  const hint=match.phase==="ready"?(game.kind==="train"?match.note:match.server===0?(match.serveTry===2?"二发":"你发球")+" · 按住 A，力量进入亮区后松开":"对手发球 · 球过网后蓄力，弹起时松 A"):match.phase==="point"?match.note:match.phase==="gold"?match.note:match.phase==="retry"?match.note:match.phase==="flight"&&match.ball.from===1?(match.intent?"已准备挥拍":"来球 · 左右瞄准，落地前后松 A"):game.kind==="train"?match.note:"回球后回位，观察对手留下的空当。";
  const lastMark=match.marks[0];
  if(game.kind==="studio"&&lastMark){
    txt(18,406,match.feedback>0?match.note:"上拍  "+atlasShots[lastMark.shot]+"  "+Math.round(lastMark.power*100)+"%    首跳距网 "+(Math.abs(lastMark.y)*11.89).toFixed(1)+" 米",15,shotColors[lastMark.shot]);
  }else txt(18,406,match.feedback>0||match.phase==="fault"?match.note:game.kind==="studio"&&match.phase==="ready"?"固定喂球 · 松手后看球印，J 切换打法":hint,15,chalk);
  if(match.phase==="game"||match.phase==="lessonwin"){rect(128,177,384,68,night);rect(128,177,5,68,lime);
    txt(158,184,match.phase==="game"?(match.fxWinner?"对手赢下此局":"你赢下此局"):"训练完成",25,lime,800);
    txt(159,219,match.phase==="game"?"GAME  /  交换发球":"A 继续",13,chalk);}
  footer("← → 瞄准   ↑ ↓ 站位   A 蓄力 / 松手击球","P 暂停");
}

const mapping=swapAB(configText?parseConfig(configText):defaultConfig(),shouldSwap);
const liveGame=new AtlasGame({load:()=>readSave(),save:value=>writeSave(value),sound:(...args)=>nativeSound(...args),exit:()=>quitGame()});
const nativePainter={
  image:(...args)=>primitive(5,...args,"#ffffff"),
  rect:(...args)=>primitive(0,...args),
  line:(...args)=>primitive(1,...args),
  oval:(...args)=>primitive(2,...args),
  poly:(points,color)=>primitive(3,...points.flat(),color),
  text:(x,y,value,size,color,weight)=>primitive(4,x,y,size,weight,value,color)
};
globalThis.playFrame=(dt,keyCodes,positions,axisX,axisY)=>{
  const pad=emptyPad();pad.buttons=pad.buttons.map((_,index)=>!!(positions&(1<<index)));
  pad.axes[0]=axisX;pad.axes[1]=axisY;
  const state=resolve(mapping,{keys:new Set(keyCodes.split(" ")),pads:[pad]});
  const [horizontal,vertical]=state.sticks[0];
  liveGame.tick(dt,bits(state.buttons)|(horizontal<-.5?4:horizontal>.5?8:0)|(vertical<-.5?1:vertical>.5?2:0));
  atlasView(liveGame,nativePainter);
};
