# Walk layers from the 4 aligned PPE stages: body=stage1, body+helmet=stage2,
# goggles+vest from stage3 (fitted on stage2), earmuffs+gloves from stage4 (fitted on stage3).
import numpy as np, cv2
from PIL import Image
import build_hero
from build_hero import build, load
import numpy as _np
build_hero.GSR=_np.arange(0.96,1.045,0.01)
def reg_to(base_path, src_path, out_path):
    """globally register src onto base (scale+shift on the legs) and save"""
    r=build(base_path, src_path, 'class', 16, (1.0,))
    # build() warps the ppe frame internally; redo the same warp for the whole image
    B=np.array(Image.open(base_path)); P=np.array(Image.open(src_path)); H,W=B.shape[:2]
    gs,gdx,_=r['global']; gB=np.where(B[:,:,3]>=128)[0].max()
    M=np.float32([[gs,0,gdx+(1-gs)*W/2],[0,gs,(1-gs)*gB]])
    Image.fromarray(cv2.warpAffine(P,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))).save(out_path)
    return r['global']
from seg import classes
from scipy import ndimage as ndi
from build_hero import dil, fill, close, comps
def gloves_from(i):
    """gloves = yellow/gold of the full stage where the vest stage shows a bare fist"""
    V,LV=classes('reg_v_%d.png'%i); P,LP=classes('reg_p_%d.png'%i); P=P.astype(np.uint8)
    H,W=V.shape[:2]; yy=np.mgrid[0:H,0:W][0]; top=np.where(V[:,:,3]>=128)[0].min()
    fists=[c for c in comps(LV['skin']&(yy>top+0.45*(H-top)),400)]
    out=np.zeros_like(P)
    for f in fists:
        zone=dil(f,30); core=(LP['yellow']|LP['gold'])&zone
        if core.sum()<200: continue
        best=None; fy,fx=np.where(f)
        for dx in range(-14,15,2):
            for dy in range(-14,15,2):
                sh=np.roll(np.roll(core,dy,0),dx,1); sc=(sh&f).sum()-0.5*(sh&~dil(f,6)).sum()
                if best is None or sc>best[0]: best=(sc,dx,dy)
        _,dx,dy=best
        m=core|(dil(core,7)&LP['outline']&zone); m=fill(close(m,3))
        layer=P.copy(); layer[:,:,3]=np.where(m,P[:,:,3],0)
        layer=np.roll(np.roll(layer,dy,0),dx,1)
        out=np.where(layer[:,:,3:]>out[:,:,3:],layer,out)
    return out
def walk_frame(i):
    b='w8b_%d.png'%i
    g2=reg_to(b,'w8h_%d.png'%i,'reg_h_%d.png'%i); g3=reg_to(b,'w8v_%d.png'%i,'reg_v_%d.png'%i); g4=reg_to(b,'w8p_%d.png'%i,'reg_p_%d.png'%i)
    r3=build('reg_h_%d.png'%i,'reg_v_%d.png'%i,'class',16,(0.98,1.0,1.02))   # goggles + vest onto helmet stage
    r4=build('reg_v_%d.png'%i,'reg_p_%d.png'%i,'class',16,(0.98,1.0,1.02))   # earmuffs + gloves onto vest stage
    B=np.array(Image.open(b)); Hh=np.array(Image.open('reg_h_%d.png'%i))
    gloves=gloves_from(i)
    out={'base':B,'base_hat':Hh,'helmet':np.zeros_like(B),'goggles':r3.get('goggles'),'vest':r3.get('vest'),'earmuffs':r4.get('earmuffs'),'gloves':gloves}
    info={'g':(g2,g3,g4),'head3':r3['head_xform'][:3],'vest3':r3.get('vest_shift'),'head4':r4['head_xform'][:3],'gloves4':r4['glove_fit']}
    return out,info
if __name__=='__main__':
    o=Image.new('RGBA',(740*8,814*4),(205,232,255,255))
    for i in range(1,9):
        out,info=walk_frame(i); print(i,info)
        for row,ppe in enumerate([set(),{'helmet'},{'helmet','vest'},{'helmet','vest','goggles','earmuffs','gloves'}]):
            c=Image.fromarray(out['base_hat'] if 'helmet' in ppe else out['base'])
            for k in ('vest','gloves','earmuffs','goggles'):
                if k in ppe and out[k] is not None: c.alpha_composite(Image.fromarray(out[k]))
            o.alpha_composite(c,((i-1)*740,row*814))
    o.resize((1600,880)).save('walk_chain.png')
