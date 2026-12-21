# Cut the supplied jump sheet (assets/hero/source/jump_sheet.png: 6 PPE stages × 8 frames) into cells jb/jh/jg/je/jv/jp_1..8.png,
# removing the background, the ground shadows and the row lines (helmet tops that touch a line are closed).
# Usage: python3 prep_jump.py <jump_sheet.png>
import numpy as np, cv2, sys
from PIL import Image
from scipy import ndimage as ndi
a=np.array(Image.open(sys.argv[1]).convert('RGB'))
rows=[(0,171),(173,338),(340,512),(514,679),(680,846),(848,1024)]
cols=[283,428,592,764,925,1090,1254,1423]
names=['jb','jh','jg','je','jv','jp']
UP=5
for r,(y0,y1) in enumerate(rows):
    for c,cx in enumerate(cols):
        x0,x1=cx-80,cx+80
        cell=a[max(0,y0-4):y1-1,x0:x1].astype(int).copy()
        lum=cell.mean(2); sat=cell.max(2)-cell.min(2)
        line=(cell[:,:,2]-cell[:,:,0]>=8)&(lum>140)&(sat<70)
        bgl=((lum>140)&(sat<22))|line
        lab,n=ndi.label(bgl); border=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
        bg=np.isin(lab,list(border))
        fg=~bg; lab2,n2=ndi.label(fg)
        if n2>1:
            sz=ndi.sum(np.ones_like(lab2),lab2,range(1,n2+1)); fg=lab2==(np.argmax(sz)+1)
        fk=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)).astype(bool)
        fk=ndi.binary_fill_holes(fk); patch=fk&~fg&line; cell[patch]=(30,30,40); fg=fk
        rgba=np.dstack([cell.astype(np.uint8),(fg*255).astype(np.uint8)])
        big=cv2.resize(rgba,(rgba.shape[1]*UP,rgba.shape[0]*UP),interpolation=cv2.INTER_LANCZOS4)
        al=cv2.resize((fg*255).astype(np.uint8),(rgba.shape[1]*UP,rgba.shape[0]*UP),interpolation=cv2.INTER_LINEAR)
        big[:,:,3]=np.where(al>=128,255,0)
        # pad to a common canvas height (rows differ by a few px)
        can=np.zeros((180*UP,160*UP,4),np.uint8); can[:big.shape[0],:big.shape[1]]=big
        Image.fromarray(can).save('%s_%d.png'%(names[r],c+1))
print('ok')
