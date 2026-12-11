from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import math

OUT=Path(__file__).resolve().parent
FACE=OUT.parent/"assets/AtlasSC.ttf"
dark="#0b1934"
green="#16346b"
mint="#497ed7"
ball="#b6e5ff"
ivory="#f3f7ff"
def label(draw,xy,content,size,color):
    face=ImageFont.truetype(str(FACE),size)
    try:face.set_variation_by_axes([760])
    except (AttributeError,OSError):pass
    draw.text(xy,content,font=face,fill=color,anchor="lt")
def tennis(draw,cx,cy,r):
    draw.ellipse((cx-r,cy-r,cx+r,cy+r),fill=ball)
    for side in (-1,1):
        points=[]
        for step in range(81):
            angle=-1.15+step*2.30/80
            points.append((cx+side*r*(1.15-.81*math.cos(angle)),cy+r*.99*math.sin(angle)))
        draw.line(points,fill=green,width=max(3,int(r*.055)))
def save_art():
    icon=Image.new("RGB",(512,512),green)
    draw=ImageDraw.Draw(icon)
    draw.polygon(((0,450),(440,0),(512,0),(512,512),(0,512)),fill=mint)
    for index in range(3):
        draw.line((40+index*40,502,260+index*40,214),fill=ivory,width=11)
    tennis(draw,304,209,141)
    icon.save(OUT/"icon.png")
    width,height=1600,900
    from PIL import ImageOps
    cover=ImageOps.fit(Image.open(OUT.parent/"assets/opening.jpg"),(width,height),centering=(.5,.30))
    draw=ImageDraw.Draw(cover)
    draw.line((79,108,385,108),fill=ball,width=6)
    label(draw,(78,149),"BASELINE",114,ivory)
    label(draw,(78,294),"ATLAS",138,ball)
    label(draw,(82,509),"网球世界巡回",77,ivory)
    cover.save(OUT/"cover.png")
if __name__=="__main__":save_art()
