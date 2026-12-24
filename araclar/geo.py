import math,urllib.request,io,json
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont
LA0,LO0=36.9352,37.2625
KX=111320*math.cos(math.radians(LA0));KZ=110980
def ll(x,z): return LA0-z/KZ,LO0+x/KX
def xy(la,lo,z):
  n=2**z;return (lo+180)/360*n*256,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256
