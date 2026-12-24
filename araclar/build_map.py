import json,math,base64,numpy as np
from PIL import Image,ImageFilter
from geo import *
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','map.json')
def rect(b):
  x,z,w,d,r=b[:5];return x,z,w,d,r
det=json.load(open('det.json'));T=[]
for x,z,w,d,r,n,f in det:
  if 1000<x<1140 and -230<z<-80 and w>40: T.append([x,z,w,min(d,16),r,'okul']);continue
  if 1165<x<1195 and -120<z<-80: continue
  if w>40 and d>16:
    for s in(-1,1): T.append([x+s*w/4*math.cos(r),z+s*w/4*math.sin(r),w/2-.5,min(max(d,17),22),r,'blok'])
  elif d<17 and w>30 and x<-540 and z<-390: T.append([x,z,w,13,r,'uzun'])
  else: T.append([x,z,min(max(w,24),30),min(max(d,17),20),r,'blok'])
M=[]
def add(l,r=None):
  for t in l:
    M.append([t[0],t[1],26,18,t[2] if r is None else r,'blok'])
add([(-430,-504),(-389,-504),(-335,-504),(-296,-504),(-255,-504),(-434,-456),(-394,-455),(-304,-449),(-265,-445),(-443,-413),(-408,-412),(-370,-410),(-338,-409),(-305,-406),(-271,-405),(-441,-363),(-401,-361),(-359,-359)],0)
add([(-192,-245,0),(-143,-245,0),(-92,-240,.1),(-41,-232,.15),(1,-218,.35),(43,-195,.45),(80,-178,.45),(-194,-180,-.4),(-156,-194,-.35),(-116,-201,-.1),(-73,-203,0),(-167,-143,-.35),(-120,-159,-.2),(-73,-160,0),(-22,-157,.1),(24,-134,.4),
(130,-22,-.25),(167,-32,-.3),(212,-30,.5),(252,-54,.5),(299,-74,.5),(337,-59,.4),(291,-35,.5),(331,-15,.5),(243,-14,.5),(279,3,.5),(155,18,.3),(195,24,.2),(236,33,.1),(279,39,.2),(317,19,.4),
(-233,-36,1.57),(-231,-1,1.5),(-223,35,1.3),(-207,74,1.05),(-183,110,.85),(-153,134,.65),(-123,155,.4),(-274,-43,1.5),(-273,-8,1.5),(-266,33,1.35),(-255,72,1.2),(-229,122,.95),(-200,154,.75),(-168,183,.55),(-127,196,.15),
(-320,-43,1.57),(-317,-13,1.5),(-311,27,1.5),(-303,65,1.3),(-287,101,1.1),(-269,135,1),(-245,168,.8),(-222,196,.7),(-186,223,.5),(-152,235,.15),
(117,132,.5),(156,148,.3),(197,162,.4),(236,182,-1),(215,220,-1),(91,155,.7),(58,168,.7),(27,183,.7),(125,183,.7),(155,216,.7),(188,241,.7),(88,197,.7),(117,225,.7),(148,251,.7),(176,278,.7),(54,213,.7),(83,240,.7),(113,269,.7),(143,288,.6),
(33,271,.7),(65,302,.6),(104,328,.5),(141,346,.3),(-7,288,-.6),(-42,315,-.6),(-10,328,-.6),(24,318,.9),(46,348,.9),(82,371,.4),(120,385,.4),
(130,503,.45),(163,519,.45),(195,536,.45),(228,551,.45),(253,526,.45),(92,533,.45),(126,549,.45),(161,564,.45),(195,582,.45),(53,563,.45),(85,582,.45),(122,600,.45),(157,617,.45),(818,-215,-.9),(625,-557,1.2),(1050,-70,-.8),(1272,45,.1),(1430,45,1.5)])
for x in(-740,-713,-647,-618,-554): 
  for z in(-495,-448): M.append([x,z,30,13,1.57,'uzun'])
M.append([-791,-478,26,13,1.57,'uzun'])
NW=[(-1096,-363),(-1131,-349),(-988,-363),(-1026,-347),(-1056,-332),(-1089,-316),(-1110,-300),(-939,-342),(-974,-325),(-1004,-307),(-1061,-265),(-1035,-283),(-1161,-283),(-1131,-269),(-1100,-253),(-1163,-328)]
add(NW,-.55)
add([(-1209,-151),(-1162,-174),(-1101,-183),(-1059,-165),(-1013,-153),(-964,-127),(-1134,-151),(-1153,-113),(-1088,-85),(-1050,-76),(-1050,-127),(-1011,-99),(-971,-71),(-930,-94),(-1008,-43),(-966,-15),(-924,-34)],.5)
add([(-55,-724,0),(-13,-723,0),(27,-717,.1),(66,-720,.1),(104,-706,.5),(134,-685,.7),(-53,-668,0),(-13,-662,.1),(31,-650,.15),(74,-638,.2),(121,-636,.2)])
add([(-301,-736),(-226,-733),(-268,-705),(-231,-680),(-296,-664),(-231,-636),(-228,-604),(-296,-706),(-264,-594),(-425,-667),(-425,-628),(-420,-707),(-373,-706),(-370,-626),(-370,-665),(-330,-628),(-328,-590),(-380,-593)],0)
S=[(-671,147,24,22,.45,5),(-641,168,24,22,.45,5),(-613,184,24,22,.45,6),(-584,205,24,22,.45,4),(-552,223,22,20,.45,3),(-774,87,26,24,.45,6),(-735,113,26,24,.45,6),(-706,127,24,22,.45,5),(-697,-80,58,24,1.45,5),(-610,-41,56,20,1.4,3),
(-6,-341,28,20,.35,8),(27,-328,28,20,.35,8),(64,-315,28,20,.35,7),(94,-299,26,18,.35,7),(270,-232,34,20,.35,4),(224,-255,32,18,.35,2),(229,-213,36,20,.35,5),(319,-206,30,20,.35,9),(275,-183,34,20,.35,6),(243,-169,34,18,.35,2),(289,-141,28,20,.35,6),(396,-234,32,18,.35,2),(431,-220,32,18,.35,2),(363,-250,28,16,.35,1),(454,-266,38,22,.35,1),
(-140,-415,22,36,0,6),(-137,-452,20,24,0,8),(-86,-370,28,24,0,3)]
B=[t for t in T if all(math.hypot(t[0]-m[0],t[1]-m[1])>17 for m in M)]+M
# kaldır: çakışan çiftler
K=[]
for b in B:
  if all(math.hypot(b[0]-k[0],b[1]-k[1])>15 for k in K): K.append(b)
B=K
print('bloklar',len(B))
# kat tahmini: kuzeydeki gölge uzunluğu
X0,Y0,Z=json.load(open('core.json'));im=Image.open('core.png').filter(ImageFilter.GaussianBlur(1.5))
mpp=1/((xy(*ll(1,0),Z)[0]-xy(*ll(0,0),Z)[0]));f=1/mpp
ox,oy=xy(*ll(0,0),Z);ox-=X0*256;oy-=Y0*256
XA,ZA,XB,ZB=-1250,-880,1650,950;W,H=XB-XA,ZB-ZA
sm=np.array(im.transform((W,H),Image.AFFINE,(f,0,ox+XA*f,0,f,oy+ZA*f),Image.BILINEAR)).astype(float)
lum=sm.mean(2);fl=[]
for b in B:
  x,z,w,d,r,k=b;half=abs(w/2*math.sin(r))+abs(d/2*math.cos(r));best=0
  for off in(-5,0,5):
    n=0;miss=0
    for s in range(2,60):
      px=int(x+off-.22*(half+s)-XA);pz=int(z-half-s-ZA)
      if not(0<=px<W and 0<=pz<H):break
      if lum[pz,px]<66:n=s;miss=0
      else:
        miss+=1
        if miss>5:break
    best=max(best,n)
  fl.append(best)
print('gölge',np.percentile(fl,[5,25,50,75,95]))
def D(x,z):
  C=[('Batı Taraçası',-690,-480),('Gazi Konut Batı',-930,-270),('Gazi Konut Batı',-1060,-310),('Gazi Konut Batı',-1050,-110),('6. Etap',-340,-450),('6. Etap',-440,-290),('3. Etap 912 Konut',-60,-190),('3. Etap 912 Konut',-150,-240),('Halka Batı Yayı',-250,60),('Halka Batı Yayı',-200,190),('5. Etap',230,-10),('5. Etap',130,220),('5. Etap',50,320),('Güney Yamacı',150,550),('2. Bölge 2. Etap',-330,-650),('2. Bölge 2. Etap',40,-680),('Kuzey Adası',300,-470),('Kuzey Adası',540,-540),('Bulvar Boyu',700,-260),('Doğu Kapısı',950,-350),('Doğu Kapısı',1100,-400),('Doğu Kapısı',940,-100),('1. Etap 719 Konut',1150,30),('1. Etap 719 Konut',1330,40)]
  return min(C,key=lambda c:math.hypot(c[1]-x,c[2]-z))[0]
Zs=['3. Etap 912 Konut','5. Etap','Halka Batı Yayı','6. Etap','Batı Taraçası','Gazi Konut Batı','2. Bölge 2. Etap','Kuzey Adası','Bulvar Boyu','Doğu Kapısı','1. Etap 719 Konut','Güney Yamacı']
Ek={tuple(m[:2]) for m in M if m[1]<-580 or m[0]<-900}
ref=np.median([l for b,l in zip(B,fl) if 1050<b[0]<1330 and b[1]<-280]);print('doğu gölge medyanı',ref)
out=[]
for b,l in zip(B,fl):
  x,z,w,d,r,k=b;n=4 if k=='okul' else (6 if tuple(b[:2]) in Ek or l<=8 else min(7,max(5,round(l/ref*5.2))))
  if k=='uzun': n=min(n,6)
  out.append([round(x,1),round(z,1),round(w,1),round(d,1),round(r,3),n,{'blok':0,'uzun':1,'okul':2}[k],Zs.index(D(x,z))])
# yollar
R=[];wid={'tertiary':9,'tertiary_link':6,'residential':7,'unclassified':6,'track':3.6,'service':4.5};far=[];vil=[]
for e in json.load(open('osm/all.json'))['elements']:
  t=e.get('tags',{})
  if e['type']!='way' or 'geometry' not in e: continue
  p=[((g['lon']-LO0)*KX,(LA0-g['lat'])*KZ) for g in e['geometry']]
  if 'highway' in t:
    h=t['highway']
    if any(XA<x<XB and ZA<z<ZB for x,z in p):
      R.append([h,wid.get(h,4),1 if t.get('oneway')=='yes' else 0,[[round(x,1),round(z,1)] for x,z in p]])
  elif 'building' in t:
    c=np.mean(p[:-1],0)
    if not(XA<c[0]<XB and ZA<c[1]<ZB) : 
      q=np.array(p);vil.append([round(c[0]),round(c[1]),round(max(4,np.ptp(q[:,0])),0),round(max(4,np.ptp(q[:,1])),0)])
mos=[[694,-433],[1192,-255]]
# yükseklik
dm=np.array(Image.open('dem.png')).astype(float);dh=dm[...,0]*256+dm[...,1]+dm[...,2]/256-32768
DX,DY,DZ=json.load(open('dem.json'))
def gauss(a,s):
  n=int(3*s);k=np.exp(-.5*(np.arange(-n,n+1)/s)**2);k/=k.sum()
  for ax in(0,1):
    p=np.pad(a,[(n,n) if i==ax else(0,0) for i in(0,1)],'edge');a=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),ax,p)
  return a
ds=gauss(dh,2.6)
def bil(a,x,y):
  x=np.clip(x,0,a.shape[1]-1.001);y=np.clip(y,0,a.shape[0]-1.001);i=x.astype(int);j=y.astype(int);u=x-i;v=y-j
  return a[j,i]*(1-u)*(1-v)+a[j,i+1]*u*(1-v)+a[j+1,i]*(1-u)*v+a[j+1,i+1]*u*v
def Hs(x,z,a=ds):
  x=np.asarray(x,float);z=np.asarray(z,float);la=LA0-z/KZ;lo=LO0+x/KX;n=2**DZ
  return bil(a,((lo+180)/360*n-DX)*256-.5,((1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*n-DY)*256-.5)
ST=5;NX,NZ=W//ST+1,H//ST+1
gx,gz=np.meshgrid(XA+np.arange(NX)*ST,ZA+np.arange(NZ)*ST);h=Hs(gx,gz)
rd=np.full(h.shape,1e9);rh=h.copy()
for t,w,o,p in R:
  for (x0,z0),(x1,z1) in zip(p,p[1:]):
    L=math.hypot(x1-x0,z1-z0)
    if L<.1: continue
    a=np.clip(((gx-x0)*(x1-x0)+(gz-z0)*(z1-z0))/L**2,0,1);qx=x0+a*(x1-x0);qz=z0+a*(z1-z0)
    dd=np.hypot(gx-qx,gz-qz)-w/2;s=dd<rd;rd=np.where(s,dd,rd);rh=np.where(s&(dd<16),Hs(qx,qz),rh)
def sst(e0,e1,v): t=np.clip((v-e0)/(e1-e0),0,1);return t*t*(3-2*t)
allb=[o[:5] for o in out]+[list(s[:5]) for s in S]+[[26,35,70,56,.45]]+[[m[0],m[1],26,26,0] for m in mos]
bd=np.full(h.shape,1e9);bh=h.copy()
for x,z,w,d,r in allb:
  u=(gx-x)*math.cos(r)+(gz-z)*math.sin(r);v=-(gx-x)*math.sin(r)+(gz-z)*math.cos(r)
  dd=np.hypot(np.maximum(abs(u)-w/2,0),np.maximum(abs(v)-d/2,0));s=dd<bd;bd=np.where(s,dd,bd);bh=np.where(s,float(Hs(x,z)),bh)
hh=h+(bh-h)*(1-sst(5,14,bd));hh=hh+(rh-hh)*(1-sst(3,13,rd))
print('yükseklik',hh.min(),hh.max())
base=float(math.floor(hh.min()));enc=lambda a:base64.b64encode(np.round(a).astype('<u2').tobytes()).decode()
# uzak arazi 60 m
FS=60;fx=np.arange(-2400,2881,FS);fz=np.arange(-2160,3001,FS);ax,az=np.meshgrid(fx,fz);fh=Hs(ax,az)
fb=float(math.floor(fh.min()))
# zemin sınıfı 10 m
C=10;cw,ch=W//C,H//C;c=sm[:ch*C,:cw*C].reshape(ch,C,cw,C,3).mean((1,3));c=np.stack([gauss(c[...,i],1.) for i in range(3)],2)
r,g,b=c[...,0],c[...,1],c[...,2];l=c.mean(2)
k=np.where((r-g>30)&(l<140),1,np.where(l>158,2,np.where(g>=r-6,3,0)))
json.dump(dict(origin=[LA0,LO0],ext=[XA,ZA,XB,ZB],step=ST,nx=NX,nz=NZ,base=base,h=enc((hh-base)*100),
 far=dict(x=-2400,z=-2160,step=FS,nx=len(fx),nz=len(fz),base=fb,h=enc((fh-fb)*100)),zones=Zs,buildings=out,skeletons=[list(s) for s in S],roads=R,villages=vil,mosques=mos,
 cls=dict(step=C,nx=cw,nz=ch,d=''.join(map(str,k.ravel())))),open(OUT,'w'),separators=(',',':'))
import collections,os;print(os.path.getsize(OUT),collections.Counter(o[7] for o in out),collections.Counter(o[5] for o in out),collections.Counter(k.ravel().tolist()),len(vil),len(R))
json.dump(B,open('final.json','w'))
