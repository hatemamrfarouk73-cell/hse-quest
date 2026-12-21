# Jump layers from the 6 PPE stages of the supplied jump sheet (8 frames):
# jb no PPE · jh helmet · jg helmet+goggles (not used: goggles missing in some frames) · je +ear · jv +vest · jp full (gloves, boots)
import numpy as np
from PIL import Image
import build_hero, make_walk
from build_hero import build, dil, fill, close, comps
from seg import classes
build_hero.GSR=np.arange(0.98,1.025,0.01)
reg_to=make_walk.reg_to
def layer_from(P,m):
    o=P.copy(); o[:,:,3]=np.where(m,P[:,:,3],0); return o
def jump_frame(i):
    b='jb_%d.png'%i
    for s in 'hevp': reg_to(b,'j%s_%d.png'%(s,i),'rj%s_%d.png'%(s,i))
    Pe,LE=build_hero.load('rje_%d.png'%i); le=build_hero.extract(Pe,LE)   # stages are aligned: cut goggles + earmuffs in place
    re={k:layer_from(Pe,le[k]) for k in ('goggles','earmuffs') if k in le}; re['head_xform']=(0,0,1)
    rv=build('rje_%d.png'%i,'rjv_%d.png'%i,'class',16,(1.0,))            # vest onto the ear stage
    B=np.array(Image.open(b)); Hh=np.array(Image.open('rjh_%d.png'%i))
    V,LV=classes('rjv_%d.png'%i); P,LP=classes('rjp_%d.png'%i); P=P.astype(np.uint8)
    H,W=B.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
    al=V[:,:,3]>=128; ys=np.where(al)[0]; top,bot=ys.min(),ys.max()
    # gloves: yellow/gold of the full stage over the bare fists of the vest stage (face = skin blob nearest the head)
    a=V.astype(int); r_,g_,b_=a[:,:,0],a[:,:,1],a[:,:,2]
    skinV=(a[:,:,3]>=40)&(r_>180)&(g_>=120)&(b_>=65)&(r_-b_>40)
    q=P.astype(int); gloveP=(q[:,:,3]>=40)&(q[:,:,0]>170)&(q[:,:,1]>=0.5*q[:,:,0])&(q[:,:,2]<60)
    sk=comps(skinV,1500)
    hy=top+120; hx=np.where(al[top:top+60].any(0))[0].mean()
    face=min(sk,key=lambda c:(np.where(c)[0].mean()-hy-40)**2+(np.where(c)[1].mean()-hx)**2) if sk else None
    gl=np.zeros_like(P); vestV=dil(LV['yellow'],3)
    for f in sk:
        if f is face: continue
        zone=dil(f,30); core=gloveP&zone&~vestV
        if core.sum()<800: continue
        m=fill(close(core|(dil(core,7)&LP['outline']&zone),3))
        gl=np.where(m[:,:,None]&(P[:,:,3:]>0),P,gl)
    # boots: brown/tan of the full stage over the shoes of the vest stage
    low=yy>bot-0.3*(bot-top)
    shoes=comps(LV['outline']&low,800)
    bz=np.zeros((H,W),bool)
    for c in shoes: bz|=dil(c,14)
    bz&=low
    core=(LP['brown']|LP['gold']|LP['yellow'])&bz
    bm=fill(close(core|(dil(core,6)&LP['outline']&bz),3))
    boots=layer_from(P,bm) if core.sum()>800 else None
    out={'base':B,'base_hat':Hh,'helmet':np.zeros_like(B),'goggles':re.get('goggles'),'earmuffs':re.get('earmuffs'),
         'vest':rv.get('vest'),'gloves':gl,'boots':boots}
    return out,{'head':re['head_xform'][:3],'vest':rv.get('vest_shift')}
if __name__=='__main__':
    o=Image.new('RGBA',(800*8,900*4),(205,232,255,255))
    for i in range(1,9):
        out,info=jump_frame(i); print(i,info,flush=True)
        for row,ppe in enumerate([set(),{'helmet'},{'helmet','vest','goggles'},{'helmet','vest','goggles','earmuffs','gloves','boots'}]):
            c=Image.fromarray(out['base_hat'] if 'helmet' in ppe else out['base'])
            for k in ('boots','vest','gloves','earmuffs','goggles'):
                if k in ppe and out[k] is not None: c.alpha_composite(Image.fromarray(out[k]))
            o.alpha_composite(c,((i-1)*800,row*900))
    o.resize((1600,900)).save('jump_chain.png')
