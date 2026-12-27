import sys;from PIL import Image
o=sys.argv[1];cols=int(sys.argv[2]);fs=sys.argv[3:];im=[Image.open(f).convert('RGB') for f in fs];w,h=im[0].size;r=(len(im)+cols-1)//cols;c=Image.new('RGB',(w*cols,h*r))
for i,m in enumerate(im):c.paste(m.resize((w,h)),((i%cols)*w,(i//cols)*h))
c.save(o)
