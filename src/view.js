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
