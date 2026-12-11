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
