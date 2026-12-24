import math,urllib.request,io,json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont
LA0,LO0=36.9352,37.2625
KX=111320*math.cos(math.radians(LA0));KZ=110980
def ll(x,z): return LA0-z/KZ,LO0+x/KX
def xy(la,lo,z):
  n=2**z;return (lo+180)/360*n*256,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256
Z=18
a=ll(-1250,-880);b=ll(1650,950)
px0,py0=xy(*a,Z);px1,py1=xy(*b,Z)
X0,Y0,X1,Y1=int(px0//256),int(py0//256),int(px1//256),int(py1//256)
im=Image.new('RGB',((X1-X0+1)*256,(Y1-Y0+1)*256))
def g(t):
  x,y=t
  for k in range(3):
    try: return x,y,Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{Z}/{y}/{x}',headers={'User-Agent':'map-research/1.0'}),timeout=30).read())).convert('RGB')
    except Exception as e: err=e
  return x,y,Image.new('RGB',(256,256))
with ThreadPoolExecutor(6) as ex:
  for x,y,t in ex.map(g,[(x,y) for x in range(X0,X1+1) for y in range(Y0,Y1+1)]): im.paste(t,((x-X0)*256,(y-Y0)*256))
im.save('core.png');json.dump([X0,Y0,Z],open('core.json','w'));print(im.size)
