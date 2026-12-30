# Letreros, afiche y etiquetas de la tienda
from PIL import Image,ImageDraw,ImageFont
import json
F='/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat%s[wght].ttf'
def fu(z,it=0,w=900):f=ImageFont.truetype(F%('-Italic' if it else ''),z);f.set_variation_by_axes([w]);return f
S=1024;im=Image.new('RGB',(S,S),(255,255,255));d=ImageDraw.Draw(im);uv={}
def reg(k,x,y,w,h):uv[k]=[(x+1)/S,(y+1)/S,(x+w-1)/S,(y+h-1)/S]
def grad(x,y,w,h,a,b):
    for i in range(h):t=i/h;d.line([(x,y+i),(x+w-1,y+i)],fill=tuple(int(a[k]+(b[k]-a[k])*t) for k in range(3)))
def pega(p,x,y,w,h,m=.86):
    k=min(w*m/p.width,h*m/p.height);q=p.resize((int(p.width*k),int(p.height*k)),Image.LANCZOS);im.paste(q,(int(x+(w-q.width)/2),int(y+(h-q.height)/2)),q)
L=Image.open('../site/logo.png').convert('RGBA');L=L.crop(L.getbbox());I=Image.open('../site/tex/icom.webp').convert('RGBA');I=I.crop(I.getbbox())
# cabeceras de categoría 480x86
for n,t in enumerate(['MEDICAMENTOS','VITAMINAS','HIGIENE ORAL','CUIDADO PERSONAL','BOTIQUÍN','BIENESTAR']):
    x,y=(n%2)*500+2,(n//2)*92+2;grad(x,y,496,88,(24,100,236),(8,46,160));d.rectangle([x,y+80,x+495,y+87],fill=(255,255,255));z=58
    while fu(z,1).getlength(t)>440:z-=2
    d.text((x+248,y+40),t,font=fu(z,1),fill=(255,255,255),anchor='mm');reg('cab%d'%n,x,y,496,88)
reg('logo',2,282,496,200);pega(L,2,282,496,200,.9);reg('icom',502,282,496,200);pega(I,502,282,496,200,.8)
a=Image.open('/mnt/user-data/uploads/70446c0e-image.jpg').convert('RGB').resize((398,498),Image.LANCZOS);im.paste(a,(2,488));reg('afiche',2,488,398,498)
# riel de precios
x,y=404,488;grad(x,y,600,30,(20,84,214),(10,52,170))
for i in range(6):
    X=x+8+i*100;d.rounded_rectangle([X,y+3,X+62,y+26],3,fill=(255,255,255));d.text((X+31,y+15),'ICOM',font=fu(15,0,800),fill=(10,50,150),anchor='mm')
reg('riel',x,y,600,30)
# faldón de los exhibidores
grad(404,526,600,150,(30,110,240),(8,46,160));pega(Image.composite(Image.new('RGBA',I.size,(255,255,255,255)),I,I.split()[3]),404,526,600,150,.7);reg('faldon',404,526,600,150)
# pantalla del punto de pago
grad(404,684,240,150,(14,40,110),(30,110,230));d.rounded_rectangle([420,700,628,770],10,fill=(255,255,255));pega(L,420,700,208,70,.85);d.text((524,802),'Bienvenidos',font=fu(26,1,800),fill=(255,255,255),anchor='mm');reg('panta',404,684,240,150)
im.save('deco.png');json.dump(uv,open('deco.json','w'))
