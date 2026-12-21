# Cut the walk sheets into frames, strip baked-in ground shadows. Writes walkb_i.png / walkp_i.png (cells 420x724).
import numpy as np
from PIL import Image
def cells(path, segs, prefix, strip_shadow):
    a=np.array(Image.open(path).convert('RGBA'))
    for i,(x0,x1) in enumerate(segs):
        cx=(x0+x1)//2; c=np.zeros((724,420,4),np.uint8)
        lo=max(0,cx-210); hi=min(a.shape[1],cx+210); c[:,lo-(cx-210):lo-(cx-210)+hi-lo]=a[:,lo:hi]
        if strip_shadow:
            r,g,b,al=[c[:,:,k].astype(int) for k in range(4)]; lum=(r*3+g*6+b)/10
            sh=(al<225)&(lum>55)&(lum<150)&(b>=r)&(np.arange(724)[:,None]>560)
            c[sh]=0
        Image.fromarray(c).save('%s_%d.png'%(prefix,i+1))
cells('walk_base.png',[(14, 311), (370, 715), (761, 1073), (1132, 1422), (1477, 1811), (1868, 2156)],'walkb',True)
cells('walk_ppe.png',[(56, 296), (363, 722), (752, 1050), (1152, 1396), (1456, 1789), (1882, 2125)],'walkp',True)
