import sys;from PIL import Image
f,o,x,y,w,h,k=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:8]);Image.open(f).convert('RGB').crop((x,y,x+w,y+h)).resize((w*k,h*k),0).save(o)
