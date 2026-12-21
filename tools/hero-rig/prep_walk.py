# Prepare the aligned walk frames (assets/hero/source/walk8) for make_walk.py:
# drop the sheet haze and baked-in ground shadow, bottom-align on a 200×220 cell (feet at y=210), upscale ×3.7,
# and trim the number labels above the helmet.  Usage: python3 prep_walk.py <walk8 folder>
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
W=sys.argv[1].rstrip('/')+'/'
F=3.7
for tag,src in (('w8b','01_Base_No_PPE'),('w8p','04_Full_PPE'),('w8h','02_Helmet'),('w8v','03_Helmet_Goggles_Vest')):
    for i in range(8):
        a=np.array(Image.open(W+'%s_walk_%02d.png'%(src,i+1)).convert('RGBA'))
        a[a[:,:,3]<70]=0
        m=a[:,:,3]>=128; lab,n=ndi.label(m)
        if n>1:
            s=ndi.sum(np.ones_like(lab),lab,range(1,n+1)); keep=ndi.binary_dilation(lab==np.argmax(s)+1,iterations=2); a[~keep]=0
        r,g,b,al=[a[:,:,k].astype(int) for k in range(4)]; lum=(r*3+g*6+b)/10
        ys=np.where(al>=128)[0]; bot=ys.max()
        sh=(al<225)&(lum>55)&(lum<170)&(abs(r-b)<40)&(np.arange(a.shape[0])[:,None]>bot-10)
        a[sh]=0
        ys,xs=np.where(a[:,:,3]>=128); c=np.zeros((220,200,4),np.uint8); dy=210-(ys.max()+1)
        for y in range(a.shape[0]):
            ty=y+dy
            if 0<=ty<220: c[ty,:min(200,a.shape[1])]=a[y,:200]
        a=np.array(Image.fromarray(c).resize((round(200*F),round(220*F)),Image.LANCZOS))
        if tag!='w8b':   # number label: everything well above the helmet
            r,g,b,al=[a[:,:,k].astype(int) for k in range(4)]
            white=(al>200)&(r>200)&(g>200)&(b>200)
            lab,n=ndi.label(white); s=ndi.sum(np.ones_like(lab),lab,range(1,n+1)); hel=lab==np.argmax(s)+1
            a[:max(0,np.where(hel)[0].min()-int(3.5*F))]=0
        Image.fromarray(a).save('%s_%d.png'%(tag,i+1))
