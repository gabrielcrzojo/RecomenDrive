"""Generate reusable, brand-free rubber color and normal textures, no image source."""
from pathlib import Path
import sys
import numpy as np
from PIL import Image
destination=Path(sys.argv[1]);destination.mkdir(exist_ok=True)
w,h=1024,1024
u=(np.arange(w)+0.5)/w
v=1-(np.arange(h)+0.5)/h
U,V=np.meshgrid(u,v)
dist=np.abs(V-.5)
# Longitudinal tread grooves plus restrained angled sipes across tread shoulders.
def band(center,width):
 return np.exp(-((V-center)/width)**2)
tread=np.clip((.18-dist)*35,0,1)
circum=band(.435,.007)+band(.50,.006)+band(.565,.007)
sipes=(0.5+0.5*np.cos(2*np.pi*(58*U+7.5*np.abs(V-.5))))**18
shoulder=(0.5+0.5*np.cos(2*np.pi*(58*U-5.5*np.abs(V-.5))))**24
side=np.exp(-((dist-.26)/.088)**2)
rings=sum(band(.5+x,.0024)+band(.5-x,.0024) for x in (.215,.275,.315))
flutes=(0.5+0.5*np.cos(2*np.pi*112*U))**6
height=-.00062*tread*np.clip(circum+.72*sipes+.22*shoulder,0,1)-.00020*rings-.00016*flutes*side
# Derivatives in meters over the rolling circumference and tire cross-section.
# Tangent-space normal is standard (+Y up for glTF); image rows run from V=1 down.
du=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))*(w/2/1.95)
dv=(np.roll(height,1,axis=0)-np.roll(height,-1,axis=0))*(h/2/.47)
n=np.dstack((-du,-dv,np.ones_like(du)));n/=np.linalg.norm(n,axis=-1,keepdims=True)
normal=np.uint8(np.clip((n*.5+.5)*255+0.5,0,255))
rng=np.random.default_rng(20261226)
noise=rng.normal(0,.85,(h,w)); dark=tread*np.clip(circum+.48*sipes,0,1)+.50*rings+.28*flutes*side
shade=np.clip(39-15*dark+noise,21,45)
rgb=np.uint8(np.stack([shade,shade+1,shade+2],axis=-1))
Image.fromarray(rgb).save(destination/'borracha-basica-color.png',optimize=True)
Image.fromarray(normal).save(destination/'borracha-basica-normal.png',optimize=True)
