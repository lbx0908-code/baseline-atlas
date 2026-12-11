const input=guest();
if(input.hosted)document.documentElement.classList.add("hosted");
await input.ready;
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
const media=__MEDIA__;
const pictures=await Promise.all(["players.jpg","opening.jpg","stadium.jpg","signatures.png","signatures-back.png"].map(async name=>{
  const image=new Image();image.src=media[name];await image.decode();return image;
}));
const buffers={},playing=new Set();
let audio=null,audioReady=null,cueEpoch=0,resuming=null;
const enableAudio=document.querySelector("#audio-access");
function pcm(name){
  const raw=Uint8Array.from(atob(media[name+".wav"].split(",")[1]),letter=>letter.charCodeAt(0));
  const header=new DataView(raw.buffer);
  const samples=(raw.length-44)/2,buffer=audio.createBuffer(1,samples,header.getUint32(24,true));
  const channel=buffer.getChannelData(0);
  for(let index=0;index<samples;index++)channel[index]=header.getInt16(44+index*2,true)/32768;
  return buffer;
}
function unlockAudio(){try{
  if(!audio||audio.state==="closed"){
    audio=new (window.AudioContext||window.webkitAudioContext)({latencyHint:"interactive"});
    buffers.hit=pcm("impact");buffers.bounce=pcm("bounce");
    audio.onstatechange=()=>{enableAudio.hidden=audio.state==="running";};
  }
  if(audio.state!=="running"&&!resuming){
    enableAudio.hidden=false;
    resuming=audio.resume().catch(()=>{}).finally(()=>{resuming=null;enableAudio.hidden=audio.state==="running";});
  }
  audioReady??=Promise.all(["entrance","applause","game","match"].map(async name=>{
    const bytes=Uint8Array.from(atob(media[name+".wav"].split(",")[1]),letter=>letter.charCodeAt(0));
    buffers[name]=await audio.decodeAudioData(bytes.buffer);
  })).catch(()=>{});
}catch{}}
window.addEventListener("pointerdown",unlockAudio);window.addEventListener("keydown",unlockAudio);
window.addEventListener("pageshow",()=>{if(audio)unlockAudio();});
enableAudio.addEventListener("click",unlockAudio);
function effect(name,power=1,spin=0){
  if(name==="quiet"){cueEpoch++;for(const item of playing){try{item.stop();}catch{}}playing.clear();return;}
  if(!audio||audio.state!=="running")unlockAudio();
  if(!audio)return;
  if(name!=="hit"&&name!=="bounce"){
    const ticket=cueEpoch;
    Promise.resolve(audioReady).then(()=>{if(!buffers[name]||ticket!==cueEpoch)return;
      const source=audio.createBufferSource();source.buffer=buffers[name];source.connect(audio.destination);
      playing.add(source);source.onended=()=>{playing.delete(source);source.disconnect();};source.start();});return;
  }
  const requested=performance.now();
  const play=()=>{
    if(audio.state!=="running"||performance.now()-requested>280)return;
    const source=audio.createBufferSource(),gain=audio.createGain();source.buffer=buffers[name];
    gain.gain.value=name==="hit"?.66+.29*power:.38;
    source.playbackRate.value=name==="hit"?[1.03,1.14,.87][spin]:1;
    source.connect(gain);gain.connect(audio.destination);
    source.onended=()=>{source.disconnect();gain.disconnect();};source.start();
  };
  if(audio.state==="running")play();else resuming?.then(play);
}
const storageKey="baseline-atlas-career-v1";
const game=new AtlasGame({load:()=>input.storage.getItem(storageKey),save:value=>{input.storage.setItem(storageKey,value);return input.storage.getItem(storageKey)===value;},sound:effect});
const actions=[];
canvas.addEventListener("pointerup",event=>{
  const bounds=canvas.getBoundingClientRect(),scale=Math.min(bounds.width/640,bounds.height/480);
  const x=(event.clientX-bounds.left-(bounds.width-640*scale)/2)/scale;
  const y=(event.clientY-bounds.top-(bounds.height-480*scale)/2)/scale;
  const hit=actions.findLast(area=>area.screen===game.screen&&x>=area.x&&x<area.x+area.w&&y>=area.y&&y<area.y+area.h);
  if(hit){hit.activate();return;}
  if(game.screen!=="roster")return;
  if(x>=18&&x<330&&y>=79&&y<415)game.roster=Math.floor((y-79)/56)*6+Math.floor((x-18)/52);
  if(x>=350&&x<=611&&y>=389&&y<=425)game.choosePlayer();
});
const painter={
  action(x,y,w,h,activate){actions.push({screen:game.screen,x,y,w,h,activate});},
  image(id,sx,sy,sw,sh,x,y,w,h){const image=pictures[id];ctx.drawImage(image,sx*image.width,sy*image.height,sw*image.width,sh*image.height,x,y,w,h);},
  rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);},
  line(x,y,x2,y2,w,c){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();},
  oval(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();},
  poly(points,c){ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],index)=>index?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();},
  text(x,y,value,size,c,weight){ctx.fillStyle=c;ctx.textBaseline="top";ctx.font=`${weight} ${size}px Arial,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;ctx.fillText(value,x,y);}
};
for(const button of document.querySelectorAll("[data-key]")){
  button.addEventListener("pointerdown",event=>{event.preventDefault();button.setPointerCapture(event.pointerId);input.press(event.pointerId,button.dataset.key);});
  for(const type of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(type,event=>input.release(event.pointerId));
}
let last=null,live=false,priorBits=0;
function frame(now){
  const bounds=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);
  const width=Math.max(1,Math.round(bounds.width*ratio)),height=Math.max(1,Math.round(bounds.height*ratio));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  const state=input.poll(),active=input.active(),dt=last!==null&&live&&active?(now-last)/1000:0;
  if(active){if((state.pressBits||state.bits)&&(!audio||audio.state!=="running"))unlockAudio();
    const axes=state.left,stick=(axes[0]<-.5?4:axes[0]>.5?8:0)|(axes[1]<-.5?1:axes[1]>.5?2:0);
    game.tick(dt,state.bits|stick,state.pressBits&~priorBits);priorBits=state.bits;
  }else if(live&&game.screen==="court"){game.go("pause");effect("quiet");}
  live=active;last=now;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=night;ctx.fillRect(0,0,width,height);
  const scale=Math.min(width/640,height/480);ctx.setTransform(scale,0,0,scale,(width-640*scale)/2,(height-480*scale)/2);
  actions.length=0;atlasView(game,painter);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
