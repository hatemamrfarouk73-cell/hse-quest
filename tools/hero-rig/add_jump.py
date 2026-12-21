# add the jump set to ../in3/out (manifest + layer PNGs); scale matched on the standing frames 1 and 8
import numpy as np, json, os, cv2
from PIL import Image
from make_jump import jump_frame
OUT='out'; man=json.load(open(OUT+'/manifest.json')); SC=man['scale']; IDLE_H=700.5
R=[jump_frame(i)[0] for i in range(1,9)]
def fullh(r):
    a=r['base_hat'][:,:,3]>=128; ys=np.where(a)[0]; return ys.max()-ys.min()
norm=IDLE_H/np.mean([fullh(R[0]),fullh(R[7])]); print('norm',norm)
frames=[]
for i,r in enumerate(R):
    B=r['base']; al=B[:,:,3]>=128; ground=np.where(al)[0].max(); hipx=400.0   # cell centre = figure centre in the sheet
    layers={k:r[k] for k in ('base','base_hat','goggles','earmuffs','vest','gloves','boots')}
    u=np.zeros_like(al)
    for L in layers.values():
        if L is not None: u|=L[:,:,3]>0
    ys,xs=np.where(u); x0,y0,x1,y1=max(0,xs.min()-2),max(0,ys.min()-2),xs.max()+3,ys.max()+3
    s=SC*norm; fr={'anchor':[round((hipx-x0)*s,1),round((ground+1-y0)*s,1)],'layers':{}}
    for name,L in layers.items():
        if L is None or L[:,:,3].max()==0: continue
        c=L[y0:y1,x0:x1]; w=max(1,round(c.shape[1]*s)); h=max(1,round(c.shape[0]*s))
        c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA)
        f='jump_%d_%s.png'%(i+1,name); Image.fromarray(c).quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(os.path.join(OUT,f),optimize=True); fr['layers'][name]=f
    fr['size']=[w,h]; frames.append(fr)
man['states']['jump']=frames
json.dump(man,open(OUT+'/manifest.json','w'),indent=1)
print([f['anchor'] for f in frames]); print('files',len(os.listdir(OUT)))
