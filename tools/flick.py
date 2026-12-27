import cv2,numpy as np,sys
for n in ['ring','mid','shop','deck']:
    M=[cv2.imread(f'shots/f_{n}{i}.jpg') for i in range(10)];g=[cv2.resize(m,(640,360),interpolation=cv2.INTER_AREA).astype(np.int16) for m in M];osc=np.zeros(g[0].shape[:2])
    for i in range(8):
        a=(g[i+1]-g[i]).mean(2);b=(g[i+2]-g[i+1]).mean(2);osc+=((np.abs(a)>40)&(np.abs(b)>40)&(a*b<0))
    osc[:45]=0;osc[290:]=0
    # 孤立した黒点
    blk=0
    for m in g:
        y=m.mean(2);bl=cv2.blur(y.astype(np.float32),(7,7));blk+=((y<6)&(bl>70)).sum()
    print(n,'3回以上往復する画素 %.2f%%'%((osc>=3).mean()*100),'孤立黒点',blk);cv2.imwrite(f'shots/fo_{n}.png',np.clip(osc*50,0,255).astype(np.uint8))
