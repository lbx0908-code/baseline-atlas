#include "quickjs.h"
#include "raylib.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <sys/stat.h>
#ifdef _WIN32
#include <direct.h>
__declspec(dllimport) int __stdcall MoveFileExA(const char *,const char *,unsigned long);
#define make_dir(path) _mkdir(path)
#else
#include <unistd.h>
#define make_dir(path) mkdir(path,0700)
#endif
#if defined(__linux__)
#include <fcntl.h>
#include <linux/input.h>
#include <sys/ioctl.h>
#endif

static float zoom,offsetX,offsetY;
static Font face;
static char saveFile[2048];
static Sound sounds[6];
static Texture2D pictures[5];
static Sound hitPool[4];
static unsigned int hitVoice;
static bool audioOn;
static bool quitRequested;
static JSValue quit_game(JSContext *ctx,JSValueConst self,int count,JSValueConst *args){
    quitRequested=true;
    return JS_UNDEFINED;
}

static char *read_text(const char *path){
    if(!path||!*path)return NULL;
    FILE *file=fopen(path,"rb");
    if(!file)return NULL;
    fseek(file,0,SEEK_END);
    long size=ftell(file);
    rewind(file);
    if(size<0||size>2000000){fclose(file);return NULL;}
    char *text=calloc((size_t)size+1,1);
    if(text)fread(text,1,(size_t)size,file);
    fclose(file);
    return text;
}
static JSValue read_save(JSContext *ctx,JSValueConst self,int count,JSValueConst *args){
    char *data=read_text(saveFile);
    JSValue value=JS_NewString(ctx,data?data:"");
    free(data);
    return value;
}
static JSValue write_save(JSContext *ctx,JSValueConst self,int count,JSValueConst *args){
    const char *data=JS_ToCString(ctx,args[0]);
    char temporary[2100];
    snprintf(temporary,sizeof temporary,"%s.part",saveFile);
    FILE *file=fopen(temporary,"wb");
    bool okay=false;
    if(file){
        size_t length=strlen(data);
        okay=fwrite(data,1,length,file)==length;
        if(fclose(file)!=0)okay=false;
#ifdef _WIN32
        if(okay)okay=MoveFileExA(temporary,saveFile,9)!=0;
#else
        if(okay)okay=rename(temporary,saveFile)==0;
#endif
    }
    JS_FreeCString(ctx,data);
    return JS_NewBool(ctx,okay);
}
static Color parse_color(const char *value){
    uint32_t rgb=(uint32_t)strtoul(value+1,NULL,16);
    return (Color){rgb>>16,rgb>>8,rgb,255};
}
static Vector2 vertex(double x,double y){return (Vector2){offsetX+(float)x*zoom,offsetY+(float)y*zoom};}
static JSValue primitive(JSContext *ctx,JSValueConst self,int count,JSValueConst *args){
    int mode;JS_ToInt32(ctx,&mode,args[0]);
    double values[32]={0};
    const char *hex=JS_ToCString(ctx,args[count-1]);
    Color color=parse_color(hex);JS_FreeCString(ctx,hex);
    int nums=mode==4?4:count-2;
    if(nums>32)return JS_UNDEFINED;
    for(int index=0;index<nums;index++)JS_ToFloat64(ctx,&values[index],args[index+1]);
    Vector2 start=vertex(values[0],values[1]);
    if(mode==0)DrawRectangleRec((Rectangle){start.x,start.y,values[2]*zoom,values[3]*zoom},color);
    if(mode==1)DrawLineEx(start,vertex(values[2],values[3]),fmaxf(.65f,values[4]*zoom),color);
    if(mode==2)DrawEllipseV(start,values[2]*zoom,values[3]*zoom,color);
    if(mode==3){
        for(int index=2;index+3<nums;index+=2){
            Vector2 second=vertex(values[index],values[index+1]),third=vertex(values[index+2],values[index+3]);
            float cross=(second.x-start.x)*(third.y-start.y)-(second.y-start.y)*(third.x-start.x);
            if(cross>0)DrawTriangle(start,third,second,color);else DrawTriangle(start,second,third,color);
        }
    }
    if(mode==4){
        const char *text=JS_ToCString(ctx,args[5]);float size=values[2]*zoom;
        DrawTextEx(face,text,start,size,0,color);
        if(values[3]>=800)DrawTextEx(face,text,(Vector2){start.x+.48f*zoom,start.y},size,0,color);
        JS_FreeCString(ctx,text);
    }
    if(mode==5){
        int id=(int)values[0];
        if(id>=0&&id<5){
            Texture2D picture=pictures[id];
            Rectangle source={values[1]*picture.width,values[2]*picture.height,values[3]*picture.width,values[4]*picture.height};
            Vector2 corner=vertex(values[5],values[6]);
            DrawTexturePro(picture,source,(Rectangle){corner.x,corner.y,values[7]*zoom,values[8]*zoom},(Vector2){0,0},0,WHITE);
        }
    }
    return JS_UNDEFINED;
}
static Sound synth(int type){
    const int rate=22050;
    const float duration=type<2?.09f:type==2?1.0f:1.8f;
    const int frames=(int)(duration*rate);
    short *data=calloc(frames,sizeof(short));
    unsigned random=4413;
    float smooth=0;
    for(int index=0;index<frames;index++){
        const float t=(float)index/rate;
        random=random*1664525u+1013904223u;
        smooth=.80f*smooth+.20f*((float)(random>>9)/4194304.0f-1);
        float value=type<2?sinf(6.283f*t*((type==0?492:245)-t*1350))*expf(-t*52)*.2f:
            smooth*fminf(t*12,1)*expf(-t*2/duration)*(.36f+.40f*fabsf(sinf(t*31)));
        data[index]=(short)(30000*value);
    }
    Wave wave={(unsigned)frames,rate,16,1,data};Sound sound=LoadSoundFromWave(wave);free(data);return sound;
}
static JSValue native_sound(JSContext *ctx,JSValueConst self,int count,JSValueConst *args){
    if(!audioOn)return JS_UNDEFINED;
    const char *name=JS_ToCString(ctx,args[0]);
    const char *names[]={"hit","bounce","game","match","entrance","applause"};
    if(strcmp(name,"quiet")==0){for(int index=2;index<6;index++)StopSound(sounds[index]);}
    else if(!strcmp(name,"hit")){
        double power=1;int spin=0;
        if(count>1)JS_ToFloat64(ctx,&power,args[1]);
        if(count>2)JS_ToInt32(ctx,&spin,args[2]);
        Sound voice=hitPool[hitVoice++%4];
        SetSoundVolume(voice,(float)(.66+.29*power));
        SetSoundPitch(voice,spin==2?.87f:spin==1?1.14f:1.03f);PlaySound(voice);
    }else for(int index=1;index<6;index++)if(!strcmp(name,names[index]))PlaySound(sounds[index]);
    JS_FreeCString(ctx,name);
    return JS_UNDEFINED;
}
static void append_key(char *list,const char *name){strcat(list,name);strcat(list," ");}
static void keyboard(char *list){
    list[0]=0;
    if(IsKeyDown(KEY_LEFT_SUPER)||IsKeyDown(KEY_RIGHT_SUPER)||IsKeyDown(KEY_LEFT_ALT)||IsKeyDown(KEY_RIGHT_ALT)||IsKeyDown(KEY_LEFT_CONTROL)||IsKeyDown(KEY_RIGHT_CONTROL))return;
    for(int index=0;index<26;index++)if(IsKeyDown(KEY_A+index)){char key[]="KeyA";key[3]=(char)('A'+index);append_key(list,key);}
    for(int index=0;index<10;index++)if(IsKeyDown(KEY_ZERO+index)){char key[]="Digit0";key[5]=(char)('0'+index);append_key(list,key);}
    const int codes[]={KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN,KEY_SPACE,KEY_ENTER,KEY_BACKSPACE,KEY_MINUS,KEY_EQUAL,KEY_LEFT_BRACKET,KEY_RIGHT_BRACKET,KEY_BACKSLASH,KEY_SEMICOLON,KEY_APOSTROPHE,KEY_GRAVE,KEY_COMMA,KEY_PERIOD,KEY_SLASH};
    const char *names[]={"ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space","Enter","Backspace","Minus","Equal","BracketLeft","BracketRight","Backslash","Semicolon","Quote","Backquote","Comma","Period","Slash"};
    for(size_t index=0;index<sizeof codes/sizeof *codes;index++)if(IsKeyDown(codes[index]))append_key(list,names[index]);
}
static int physical_pad(float *axisX,float *axisY){
    int positions=0;
#ifdef __linux__
    static int fds[32],used;
    static double nextScan;
    if(GetTime()>=nextScan){
        for(int index=0;index<used;index++)close(fds[index]);used=0;
        for(int index=0;index<32;index++){char path[80];snprintf(path,sizeof path,"/dev/input/event%d",index);
            int fd=open(path,O_RDONLY|O_NONBLOCK);if(fd<0)continue;unsigned char capabilities[96]={0};
            if(ioctl(fd,EVIOCGBIT(EV_KEY,sizeof capabilities),capabilities)>=0&&(capabilities[BTN_SOUTH/8]&(1<<(BTN_SOUTH%8))))fds[used++]=fd;else close(fd);}
        nextScan=GetTime()+2;
    }
    const int codes[]={BTN_SOUTH,BTN_EAST,BTN_WEST,BTN_NORTH,BTN_SELECT,BTN_MODE,BTN_START,BTN_THUMBL,BTN_THUMBR,BTN_TL,BTN_TR,BTN_DPAD_UP,BTN_DPAD_DOWN,BTN_DPAD_LEFT,BTN_DPAD_RIGHT};
    for(int index=0;index<used;index++){
        unsigned char keys[96]={0};if(ioctl(fds[index],EVIOCGKEY(sizeof keys),keys)<0)continue;
        for(int pos=0;pos<15;pos++)if(keys[codes[pos]/8]&(1<<(codes[pos]%8)))positions|=1<<pos;
        struct input_absinfo abs;
        if(ioctl(fds[index],EVIOCGABS(ABS_HAT0X),&abs)==0)positions|=abs.value<0?1<<13:abs.value>0?1<<14:0;
        if(ioctl(fds[index],EVIOCGABS(ABS_HAT0Y),&abs)==0)positions|=abs.value<0?1<<11:abs.value>0?1<<12:0;
        for(int axis=0;axis<2;axis++)if(ioctl(fds[index],EVIOCGABS(axis?ABS_Y:ABS_X),&abs)==0&&abs.maximum>abs.minimum){
            float v=2.f*(abs.value-abs.minimum)/(abs.maximum-abs.minimum)-1.f;if(axis)*axisY=v;else *axisX=v;}
    }
#else
    const int indices[]={GAMEPAD_BUTTON_RIGHT_FACE_DOWN,GAMEPAD_BUTTON_RIGHT_FACE_RIGHT,GAMEPAD_BUTTON_RIGHT_FACE_LEFT,GAMEPAD_BUTTON_RIGHT_FACE_UP,GAMEPAD_BUTTON_MIDDLE_LEFT,GAMEPAD_BUTTON_MIDDLE,GAMEPAD_BUTTON_MIDDLE_RIGHT,GAMEPAD_BUTTON_LEFT_THUMB,GAMEPAD_BUTTON_RIGHT_THUMB,GAMEPAD_BUTTON_LEFT_TRIGGER_1,GAMEPAD_BUTTON_RIGHT_TRIGGER_1,GAMEPAD_BUTTON_LEFT_FACE_UP,GAMEPAD_BUTTON_LEFT_FACE_DOWN,GAMEPAD_BUTTON_LEFT_FACE_LEFT,GAMEPAD_BUTTON_LEFT_FACE_RIGHT};
    if(IsGamepadAvailable(0)){for(int pos=0;pos<15;pos++)if(IsGamepadButtonDown(0,indices[pos]))positions|=1<<pos;
        *axisX=GetGamepadAxisMovement(0,GAMEPAD_AXIS_LEFT_X);*axisY=GetGamepadAxisMovement(0,GAMEPAD_AXIS_LEFT_Y);}
#endif
    return positions;
}
static void show_error(JSContext *ctx){
    JSValue error=JS_GetException(ctx);const char *msg=JS_ToCString(ctx,error);
    fprintf(stderr,"Baseline Atlas: %s\n",msg?msg:"Script failed");JS_FreeCString(ctx,msg);JS_FreeValue(ctx,error);
}
int main(int argc,char **argv){
    const char *app=getenv("GIZLET_APP_DIR");
    if(app&&*app)ChangeDirectory(app);
    const char *dir=getenv("GIZLET_SAVE_DIR");
    char fallback[1800];
    if(!dir||!*dir){
        const char *user=getenv("HOME");
#ifdef _WIN32
        user=getenv("LOCALAPPDATA");
#endif
        snprintf(fallback,sizeof fallback,"%s/%s",user?user:".",".baseline-atlas");dir=fallback;
    }
    make_dir(dir);snprintf(saveFile,sizeof saveFile,"%s/career-v1.json",dir);
    char *script=read_text("assets/native.js");
    if(!script){fprintf(stderr,"Game assets are missing.\n");return 1;}
    JSRuntime *runtime=JS_NewRuntime();JS_SetMaxStackSize(runtime,2*1024*1024);
    JSContext *ctx=JS_NewContext(runtime);JSValue global=JS_GetGlobalObject(ctx);
#define FUNCTION(name,fn,len) JS_SetPropertyStr(ctx,global,name,JS_NewCFunction(ctx,fn,name,len))
    FUNCTION("primitive",primitive,1);FUNCTION("readSave",read_save,0);FUNCTION("writeSave",write_save,1);FUNCTION("nativeSound",native_sound,1);FUNCTION("quitGame",quit_game,0);
    char *config=read_text(getenv("GIZLET_INPUT_CONFIG"));
    JS_SetPropertyStr(ctx,global,"configText",JS_NewString(ctx,config?config:""));free(config);
    JS_SetPropertyStr(ctx,global,"shouldSwap",JS_NewBool(ctx,getenv("GIZLET_SWAP_AB")&&!strcmp(getenv("GIZLET_SWAP_AB"),"1")));
    JSValue result=JS_Eval(ctx,script,strlen(script),"atlas.js",JS_EVAL_TYPE_GLOBAL);free(script);
    if(JS_IsException(result)){show_error(ctx);return 1;}JS_FreeValue(ctx,result);
    if(argc>1&&!strcmp(argv[1],"--self-test")){
        const char *check="liveGame.preview('train');liveGame.start();liveGame.tick(0.016,16);liveGame.tick(0.016,0);if(!liveGame.match.ball)throw Error('No serve');";
        JSValue test=JS_Eval(ctx,check,strlen(check),"test",JS_EVAL_TYPE_GLOBAL);
        if(JS_IsException(test)){show_error(ctx);return 1;}puts("Native core: serve OK");return 0;
    }
#ifdef __linux__
    InitWindow(0,0,"Baseline Atlas");
#else
    SetConfigFlags(FLAG_WINDOW_RESIZABLE|FLAG_WINDOW_HIGHDPI|FLAG_MSAA_4X_HINT);
    InitWindow(880,660,"Baseline Atlas");
#endif
    if(!IsWindowReady())return 1;
    const char *imagePaths[]={"assets/players.png","assets/opening.png","assets/stadium.png","assets/signatures.png","assets/signatures-back.png"};
    for(int index=0;index<5;index++){pictures[index]=LoadTexture(imagePaths[index]);SetTextureFilter(pictures[index],TEXTURE_FILTER_BILINEAR);}
    InitAudioDevice();audioOn=IsAudioDeviceReady();
    if(audioOn){
        const char *paths[]={"assets/impact.wav","assets/bounce.wav","assets/game.wav","assets/match.wav","assets/entrance.wav","assets/applause.wav"};
        for(int index=0;index<6;index++)sounds[index]=LoadSound(paths[index]);
        for(int index=0;index<4;index++)hitPool[index]=LoadSoundAlias(sounds[0]);
        SetSoundVolume(sounds[1],.38f);
    }
    char *glyphs=read_text("assets/glyphs.txt");if(!glyphs)return 1;
    int total;int *codes=LoadCodepoints(glyphs,&total);free(glyphs);
    char shared[1500];snprintf(shared,sizeof shared,"%s/GizletSans-Regular.ttf",getenv("GIZLET_FONT_DIR")?getenv("GIZLET_FONT_DIR"):"");
    face=LoadFontEx(FileExists(shared)?shared:"assets/AtlasSC.ttf",36,codes,total);UnloadCodepoints(codes);SetTextureFilter(face.texture,TEXTURE_FILTER_BILINEAR);
    SetTargetFPS(60);SetExitKey(0);JSValue frame=JS_GetPropertyStr(ctx,global,"playFrame");int status=0;
    while(!quitRequested&&!WindowShouldClose()){
        zoom=fminf(GetScreenWidth()/640.f,GetScreenHeight()/480.f);offsetX=(GetScreenWidth()-640*zoom)/2;offsetY=(GetScreenHeight()-480*zoom)/2;
        char keys[1024];keyboard(keys);float axisX=0,axisY=0;int pad=physical_pad(&axisX,&axisY);
        BeginDrawing();ClearBackground((Color){16,43,49,255});
        JSValue args[]={JS_NewFloat64(ctx,GetFrameTime()),JS_NewString(ctx,keys),JS_NewInt32(ctx,pad),JS_NewFloat64(ctx,axisX),JS_NewFloat64(ctx,axisY)};
        JSValue value=JS_Call(ctx,frame,JS_UNDEFINED,5,args);
        for(int index=0;index<5;index++)JS_FreeValue(ctx,args[index]);
        if(JS_IsException(value)){show_error(ctx);status=1;}JS_FreeValue(ctx,value);EndDrawing();if(status)break;
    }
    for(int index=0;index<5;index++)UnloadTexture(pictures[index]);
    if(audioOn){for(int index=0;index<4;index++)UnloadSoundAlias(hitPool[index]);for(int index=0;index<6;index++)UnloadSound(sounds[index]);CloseAudioDevice();}
    UnloadFont(face);CloseWindow();JS_FreeValue(ctx,frame);JS_FreeValue(ctx,global);JS_FreeContext(ctx);JS_FreeRuntime(runtime);return status;
}
