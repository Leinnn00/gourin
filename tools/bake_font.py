# 使う文字だけを1ビットの点に焼いて src/ui/font.json にまとめる   npm install のあと  npm run font
import glob,re,json,base64,io,os,sys
from fontTools.ttLib import TTFont
from PIL import Image,ImageDraw,ImageFont
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));N=R+'/node_modules/'
src=''.join(open(f,encoding='utf8').read() for f in glob.glob(R+'/src/**/*.*',recursive=True) if f.endswith(('.js','.html')))
base=[chr(c) for c in range(32,127)]+list('、。・ー「」『』（）％＋－×÷！？：／…→←↑↓▲▼◀▶●○■□★☆♪〜')+[chr(c) for c in range(0x3041,0x3097)]+[chr(c) for c in range(0x30a1,0x30fb)]
chars=sorted(set(base)|{c for c in src if ord(c)>0x2000 and c not in '\ufeff\u2028\u2029'})
big=sorted(set(open(R+'/tools/big_chars.txt',encoding='utf8').read())-set('\n'))
def load(files):
    out=[]
    for f in files:
        t=TTFont(f);cm=set(t.getBestCmap());t.flavor=None;b=io.BytesIO();t.save(b);out.append((cm,b.getvalue()))
    return out
def bake(fonts,size,cs,thr=None,ys=0):
    G={};bits=bytearray();fs=[(cm,ImageFont.truetype(io.BytesIO(b),size)) for cm,b in fonts];miss=[]
    asc=size
    for ch in cs:
        f=next((f for cm,f in fs if ord(ch) in cm),None)
        if not f:miss.append(ch);continue
        W=size*2+8;im=Image.new('L',(W,W),0);d=ImageDraw.Draw(im)
        if thr is None:d.fontmode='1'
        d.text((4,4),ch,fill=255,font=f);im=im.point(lambda v:255 if v>=(thr or 128) else 0);bb=im.getbbox();adv=round(f.getlength(ch))
        if not bb:G[ch]=[0,0,0,0,0,adv];continue
        x0,y0,x1,y1=bb;w,h=x1-x0,y1-y0;off=len(bits);row=(w+7)//8;px=im.load()
        for y in range(y0,y1):
            for bx in range(row):
                v=0
                for k in range(8):
                    x=x0+bx*8+k
                    if x<x1 and px[x,y]:v|=128>>k
                bits.append(v)
        G[ch]=[off,w,h,x0-4,y0-4,adv]
    print(size,len(G),'glyphs',len(bits),'bytes','missing',''.join(miss));return {'s':size,'g':G,'b':base64.b64encode(bytes(bits)).decode()}
P=N+'@vp-tw/cjk-web-fonts-fusion-pixel-font/dist/'
fp=lambda n:load(sorted(glob.glob(P+f'{n}px/proportional/ja/**/*.woff2',recursive=True))+sorted(glob.glob(P+f'{n}px/proportional/latin/**/*.woff2',recursive=True)))
dot=load(sorted(glob.glob(N+'@fontsource/dotgothic16/files/*.woff2')));reg=load(sorted(glob.glob(N+'@fontsource/reggae-one/files/*.woff2')));ps2=load(sorted(glob.glob(N+'@fontsource/press-start-2p/files/*latin-4*.woff2')))
json.dump({'s':bake(fp(8),8,[c for c in chars if ord(c)<127 or c in '％×→←↑↓▲▼']),'m':bake(fp(12),12,chars),'l':bake(dot,16,chars),'x':bake(reg,44,big,118),'y':bake(reg,64,list('轟輪'),110),'n':bake(ps2,8,[chr(c) for c in range(32,127)])},open(R+'/src/ui/font.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize(R+'/src/ui/font.json'))
