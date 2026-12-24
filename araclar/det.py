import numpy as np,json,math
from PIL import Image,ImageFilter
from geo import *
X0,Y0,Z=json.load(open('core.json'))
im=Image.open('core.png').filter(ImageFilter.GaussianBlur(1.2))
mpp=1/((xy(*ll(1,0),Z)[0]-xy(*ll(0,0),Z)[0]))
ox,oy=xy(*ll(0,0),Z);ox-=X0*256;oy-=Y0*256
f=1/mpp # px per metre; resample to 1 m
W,H=2800,1600
sm=im.transform((W,H),Image.AFFINE,(f,0,ox-1250*f,0,f,oy-650*f),Image.BILINEAR)
a=np.array(sm).astype(float);R,G,B=a[...,0],a[...,1],a[...,2]
m=(R>150)&(R-G>30)&((R-G)>(G-B)*.92)&(G/R>.6)
lum=(R+G+B)/3;dark=lum<62
def dil(m,k):
  for _ in range(k):
    n=m.copy();n[1:]|=m[:-1];n[:-1]|=m[1:];n[:,1:]|=m[:,:-1];n[:,:-1]|=m[:,1:];m=n
  return m
def ero(m,k): return ~dil(~m,k)
m=ero(dil(m,2),2)&~dark; m=dil(ero(m,4),4)
Image.fromarray((m*255).astype('uint8')).save('mask.png')
lab=np.zeros(m.shape,int);k=0;out=[]
for sy,sx in zip(*np.nonzero(m)):
  if lab[sy,sx]: continue
  k+=1;st=[(sy,sx)];lab[sy,sx]=k;pts=[]
  while st:
    y,x=st.pop();pts.append((x,y))
    for y2,x2 in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
      if 0<=y2<H and 0<=x2<W and m[y2,x2] and not lab[y2,x2]: lab[y2,x2]=k;st.append((y2,x2))
  p=np.array(pts,float)
  if len(p)<180: continue
  cx,cy=p.mean(0);top=int(p[:,1].min());x0=int(max(0,cx-10));sh=dark[max(0,top-16):top+3,x0:x0+16].mean()
  if sh<.3: continue
  best=None
  for d in range(0,90,2):
    t=math.radians(d);u=p@[math.cos(t),math.sin(t)];v=p@[-math.sin(t),math.cos(t)]
    lo,hi=np.percentile(u,[1,99]);l2,h2=np.percentile(v,[1,99]);A=(hi-lo)*(h2-l2)
    if best is None or A<best[0]: best=(A,(lo+hi)/2,(l2+h2)/2,hi-lo,h2-l2,t)
  A,u,v,w,d,t=best
  x=u*math.cos(t)-v*math.sin(t)-1250;z=u*math.sin(t)+v*math.cos(t)-650
  if w<d: w,d=d,w;t+=math.pi/2
  out.append([round(x,1),round(z,1),round(w+2,1),round(d+2,1),round(t,3),len(p),round(len(p)/A,2)])
json.dump(out,open('det.json','w'));print(len(out))
import collections
print(sorted([o[5] for o in out]))
