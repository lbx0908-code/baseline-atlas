const sharp=require("sharp");
const path=require("node:path");
const [firstSheet,lastSheet,destination,view]=process.argv.slice(2);
const size=168;
async function main(){
  const sheets=await Promise.all([firstSheet,lastSheet].map(async name=>{
    const {data,info}=await sharp(name).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    return {data,info};
  }));
  const atlas=[];
  for(let player=0;player<36;player++){
    const sheet=sheets[player<24?0:1], {width,height}=sheet.info;
    const row=Math.floor(player/6),column=player%6;
    const firstBounds=view==="back"?[0,234/1254,470/1254,698/1254,908/1254]:[0,.201,.394,.574,.750];
    const bounds=player<24?firstBounds:[0,.5,1];
    const localRow=player<24?row:row-4;
    const top=Math.round(height*bounds[localRow]),bottom=Math.round(height*bounds[localRow+1]);
    const left=Math.round(width*column/6),right=Math.round(width*(column+1)/6);
    const tile=await sharp(sheet.data,{raw:sheet.info}).extract({left,top,width:right-left,height:bottom-top})
      .resize(size,size,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}}).raw().toBuffer();
    for(let edition=0;edition<4;edition++){
      const pixels=Buffer.from(tile);
      for(let pixel=0;pixel<pixels.length;pixel+=4){
        const y=Math.floor(pixel/4/size)/size;
        if(pixels[pixel+3]<48||y<.18||y>.78)continue;
        const [red,green,blue]=pixels.subarray(pixel,pixel+3);
        const skin=red>green*1.16&&green>blue*1.16&&red>82;
        if(skin)continue;
        const luminance=red*.24+green*.58+blue*.18;
        const pale=edition%2===1;
        if(!edition)continue;
        const contrast=Math.max(red,green,blue)-Math.min(red,green,blue);
        const pattern=Math.min(1,Math.max(0,(contrast-30)/77));
        const shades=edition===1?[215,225,235]:edition===3?[242,225,190]:[33,75,117];
        for(let channel=0;channel<3;channel++){
          const original=pixels[pixel+channel];
          const fabric=pale?shades[channel]+(luminance-73)*.47:shades[channel]+(luminance-53)*.85;
          const accent=pale?pattern*.53:pattern*.80;
          pixels[pixel+channel]=Math.max(0,Math.min(255,fabric*(1-accent)+original*accent));
        }
      }
      const slot=edition*36+player;
      atlas.push({input:await sharp(pixels,{raw:{width:size,height:size,channels:4}}).png().toBuffer(),left:slot%12*size,top:Math.floor(slot/12)*size});
    }
  }
  await sharp({create:{width:12*size,height:12*size,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
    .composite(atlas).png({palette:true,colours:256,dither:0}).toFile(path.resolve(destination));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
