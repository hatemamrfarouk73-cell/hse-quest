import numpy as np, json, os, cv2
from PIL import Image
from build_hero import build
OUT='out'; os.makedirs(OUT,exist_ok=True)
SC=0.32
def bbox(m):
    ys,xs=np.where(m); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
sets={'idle':[('noppe_%02d.png'%i,'idle_%02d.png'%i,'silhouette') for i in range(1,5)],
      }
R={k:[build(b,p,m) for b,p,m in v] for k,v in sets.items()}
from make_walk import walk_frame
R['walk']=[walk_frame(i)[0] for i in range(1,9)]

# earmuffs for walk frames: copy from idle frame 1, positioned relative to the helmet
ref=R['idle'][0]
def hb(img): return bbox(img[:,:,3]>=128)
hx0,hy0,hx1,hy1=hb(ref['helmet']); ex0,ey0,ex1,ey1=hb(ref['earmuffs'])
ear=ref['earmuffs'][ey0:ey1,ex0:ex1]
for r in R['walk']:
    if 'earmuffs' in r: continue
    x0,y0,x1,y1=hb(r['helmet']); s=(x1-x0)/(hx1-hx0)
    e=cv2.resize(ear,(round(ear.shape[1]*s),round(ear.shape[0]*s)),interpolation=cv2.INTER_AREA)
    ox=round(x0+(ex0-hx0)*s); oy=round(y1+(ey0-hy1)*s)
    H,W=r['base'].shape[:2]; c=np.zeros((H,W,4),np.uint8)
    c[oy:oy+e.shape[0],ox:ox+e.shape[1]]=e[:max(0,min(e.shape[0],H-oy)),:max(0,min(e.shape[1],W-ox))]
    r['earmuffs']=c
# head size per set (for consistent scale): width of the helmet as placed
def fullh(r):
    g=np.where(r['base'][:,:,3]>=128)[0].max(); t=np.where(r['base_hat'][:,:,3]>=128)[0].min() if 'global' not in r and r['helmet'].max()==0 else np.where(r['helmet'][:,:,3]>=128)[0].min(); return g-t
hw={k:np.median([fullh(r) for r in v]) for k,v in R.items()}
print('full heights',hw)
man={'scale':SC,'states':{}}
for k,v in R.items():
    norm=hw[k]/hw[k] if k=='idle' else hw['idle']/hw[k]
    frames=[]
    for i,r in enumerate(v):
        B=r['base']; al=B[:,:,3]>=128; ys,xs=np.where(al); ground=ys.max()
        top=ys.min(); band=al.copy(); band[:top+250]=False; band[top+420:]=False
        hipx=float(np.where(band)[1].mean())
        layers={'base':B,'base_hat':r['base_hat'],'helmet':r['helmet'],'goggles':r.get('goggles'),'earmuffs':r['earmuffs'],'vest':r['vest'],'gloves':r['gloves']}
        u=np.zeros_like(al)
        for L in layers.values():
            if L is not None: u|=L[:,:,3]>0
        x0,y0,x1,y1=bbox(u); x0=max(0,x0-2);y0=max(0,y0-2);x1+=2;y1+=2
        s=SC*norm; fr={'anchor':[round((hipx-x0)*s,1),round((ground+1-y0)*s,1)],'layers':{}}
        for name,L in layers.items():
            if L is None or L[:,:,3].max()==0: continue
            c=L[y0:y1,x0:x1]; w=max(1,round(c.shape[1]*s)); h=max(1,round(c.shape[0]*s))
            c=cv2.resize(c,(w,h),interpolation=cv2.INTER_AREA)
            f='%s_%d_%s.png'%(k,i+1,name); Image.fromarray(c).quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(os.path.join(OUT,f),optimize=True); fr['layers'][name]=f
        fr['size']=[w,h]; frames.append(fr)
    man['states'][k]=frames
json.dump(man,open(os.path.join(OUT,'manifest.json'),'w'),indent=1)
fr=R['walk'][3]['base']; al=fr[:,:,3]>=128; ys,xs=np.where(al); low=ys>ys.max()-0.12*(ys.max()-ys.min()); print('walk4 feet spread px',xs[low].max()-xs[low].min(),'height',ys.max()-ys.min())
print('files',len(os.listdir(OUT)),'bytes',sum(os.path.getsize(os.path.join(OUT,f)) for f in os.listdir(OUT)))
