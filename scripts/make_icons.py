from PIL import Image, ImageDraw
import os, colorsys
os.makedirs('icons', exist_ok=True)
def hsl(h,s,l): r,g,b=colorsys.hls_to_rgb(h/360,l/100,s/100); return (int(r*255),int(g*255),int(b*255))
TEAL=hsl(187,62,23); AMBER=hsl(38,96,52); WHITE=(255,255,255)
def draw(size, maskable=False):
    S=size*4; im=Image.new('RGBA',(S,S),(0,0,0,0)); d=ImageDraw.Draw(im)
    if maskable: d.rectangle([0,0,S,S],fill=TEAL)
    else: d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*.22),fill=TEAL)
    # Morse mark: dot, dash, dot (đèn tín hiệu hổ phách ở giữa) — nằm trong vùng an toàn 60%
    safe=.62 if maskable else .72; w=S*safe; x0=(S-w)/2; cy=S*.58; h=S*.115
    unit=w/ (1+0.5+3+0.5+1+0.5+3); 
    def bar(x,l,col): d.rounded_rectangle([x,cy-h/2,x+l,cy+h/2],radius=h/2,fill=col); return x+l
    x=x0; gap=unit*0.6; dot=h*1.0
    # ba ký hiệu: chấm – vạch – chấm
    d.ellipse([x,cy-h/2,x+h,cy+h/2],fill=WHITE); x+=h+gap*1.2
    x=bar(x,w*.42,WHITE)+gap*1.2
    d.ellipse([x,cy-h/2,x+h,cy+h/2],fill=AMBER)
    # vòng sóng phía trên
    r=S*.15
    for i,rad in enumerate((S*.14,S*.215)):
        d.arc([S/2-rad,cy-S*.07-rad,S/2+rad,cy-S*.07+rad],start=212,end=328,fill=WHITE if i==0 else (255,255,255,150),width=int(S*.026))
    return im.resize((size,size),Image.LANCZOS)
draw(192).save('icons/icon-192.png'); draw(512).save('icons/icon-512.png'); draw(512,True).save('icons/icon-512-maskable.png')
a=draw(180); bg=Image.new('RGB',(180,180),TEAL); bg.paste(a,(0,0),a); bg.save('icons/apple-touch-icon.png')
draw(32).save('icons/favicon-32.png'); print('icons ok', '#%02x%02x%02x'%TEAL)
