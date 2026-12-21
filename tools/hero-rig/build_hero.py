import numpy as np, cv2, json, os
from PIL import Image
from scipy import ndimage as ndi
from seg import classes as classes_path

def disk(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def dil(m,r): return cv2.dilate(m.astype(np.uint8),disk(r)).astype(bool)
def close(m,r): return cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,disk(r)).astype(bool)
fill=ndi.binary_fill_holes

def load(path):
    a=np.array(Image.open(path).convert('RGBA'))
    m=a[:,:,3]>=40; lab,n=ndi.label(dil(m,3)); 
    if n>1:
        sizes=ndi.sum(np.ones_like(lab),lab,range(1,n+1)); keep=lab==(np.argmax(sizes)+1); a[~keep]=0
    Image.fromarray(a).save('/tmp/_c.png'); A,L=classes_path('/tmp/_c.png'); return A.astype(np.uint8),L

def comps(m,minA=0):
    lab,n=ndi.label(m); out=[]
    for i,sl in enumerate(ndi.find_objects(lab)):
        c=lab==i+1; s=c.sum()
        if s>=minA: out.append(c)
    return out

def extract(A,L):
    al=A[:,:,3]; H,W=al.shape; yy,xx=np.mgrid[0:H,0:W]
    def ring(core,r=7,limit=None):
        m=core|(dil(core,r)&L['outline'])
        if limit is not None: m&=limit
        return fill(close(m,2))
    lay={}
    top=np.where(al>=128)[0].min()
    # helmet: (white|green|lens) component containing the top-most such pixel
    hw=(L['white']|L['green']|L['lens'])&(yy<top+260)
    hcs=[c for c in comps(hw,3000)]
    t0=min(np.where(c)[0].min() for c in hcs)
    helm=max([c for c in hcs if np.where(c)[0].min()<=t0+40],key=lambda c:c.sum())
    for c in hcs:
        if c is not helm and np.where(c)[0].min()<=t0+40 and np.where(c)[0].max()<np.where(helm)[0].max()+10: helm=helm|c
    hb=np.where(helm)[0].max()
    # goggles: lens pixels just below/at the brim not in helmet
    gl=(L['lens']|L['white'])&~helm&(yy>hb-60)&(yy<hb+70)&(xx>np.where(helm)[1].mean())
    gc=[c for c in comps(gl,150)]
    gog=None
    if gc:
        gog=max(gc,key=lambda c:c.sum()); gog=fill(close(gog,4))
        gbox=dil(gog,9); lay['goggles']=ring(gog,8,gbox)
    lay['helmet']=ring(fill(close(helm|(L['green']&dil(helm,6)),3)),8,(yy<hb+8))
    if gog is not None: lay['helmet']&=~lay['goggles']
    red=L['red']&(yy<hb+90)
    rc=comps(red,300)
    if rc:
        r=max(rc,key=lambda c:c.sum()); lay['earmuffs']=ring(fill(close(r,4)),9,dil(r,12))
    # vest: yellow comps in torso band, closed + filled
    vy=L['yellow']&(yy>hb)
    vc=comps(close(vy,3),1500)
    if vc:
        v=np.zeros_like(vy)
        for c in vc: v|=c
        reg=fill(close(v,14))&(al>=40)
        reg|=fill(close(reg|(L['white']&dil(reg,3)),4))&(al>=40)
        lay['vest']=ring(reg,5)&~((L['navy'])&~dil(v,6))
    # gloves: gold comps with real height (belt strip excluded)
    bot=np.where(al>=128)[0].max()
    vz=dil(lay['vest'],4) if 'vest' in lay else np.zeros_like(al,bool)
    gcands=[c for c in comps(L['gold']&(yy>hb+80)&(yy<bot-150)&~vz,600) if (np.ptp(np.where(c)[0])>28)]
    lay['gloves']=[ring(fill(close(c,5)),7) for c in gcands]
    return lay

def head_region(A,L):
    al=A[:,:,3]; top=np.where(al>=128)[0].min(); return top

def score_shift(pts,base_lab,dx,dy,s,cx,cy):
    x=((pts[:,0]-cx)*s+cx+dx).round().astype(int); y=((pts[:,1]-cy)*s+cy+dy).round().astype(int)
    H,W=base_lab.shape; ok=(x>=0)&(x<W)&(y>=0)&(y<H)
    v=np.full(len(x),0); v[ok]=base_lab[y[ok],x[ok]]
    return (v==2).sum()-1.5*(v==1).sum()-1.0*(v==0).sum()

def place(m, A, dx,dy,s,cx,cy,shape):
    """warp layer pixels of A under mask m by scale s about (cx,cy) then shift (dx,dy)"""
    rgba=A.copy(); rgba[:,:,3]=np.where(m,A[:,:,3],0)
    M=np.float32([[s,0,(1-s)*cx+dx],[0,s,(1-s)*cy+dy]])
    return cv2.warpAffine(rgba.astype(np.uint8),M,(shape[1],shape[0]),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))

GSR=np.arange(0.92,1.22,0.02); GR=50; HS=(0.94,0.97,1.0,1.03,1.06,1.09,1.12)
def build(base_path, ppe_path, vest_mode='class', glove_range=50, head_scales=None):
    global GR; GR=glove_range
    hsc=head_scales or HS
    B,LB=load(base_path); P,LP=load(ppe_path); H,W=B.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
    if P.shape[1]!=W:  # pad ppe cell to base width, centred
        pad=np.zeros((H,W,4),np.uint8); o=(W-P.shape[1])//2
        if o>=0: pad[:,o:o+P.shape[1]]=P
        else: pad=P[:,-o:-o+W]
        Image.fromarray(pad).save('/tmp/_p.png'); P,LP=load('/tmp/_p.png')
    res={}
    # global scale/shift so the legs (unchanged by PPE) coincide
    alB0=B[:,:,3]>=128; ysB=np.where(alB0)[0]; gB=ysB.max(); hB=gB-ysB.min()
    leg=np.zeros((H,W),bool); leg[int(gB-hB*0.42):]=True
    bm=alB0&leg; best=None
    for s in GSR:
        for dx in range(-40,41,3):
            M=np.float32([[s,0,dx+(1-s)*W/2],[0,s,(1-s)*gB]])
            pa=cv2.warpAffine((P[:,:,3]>=128).astype(np.uint8),M,(W,H))>0
            pm=pa&leg; i=(pm&bm).sum(); u=(pm|bm).sum()
            if best is None or i/u>best[0]: best=(i/u,s,dx)
    _,gs,gdx=best; res['global']=(round(float(gs),2),gdx,round(best[0],3))
    M=np.float32([[gs,0,gdx+(1-gs)*W/2],[0,gs,(1-gs)*gB]])
    P=cv2.warpAffine(P,M,(W,H),flags=cv2.INTER_LINEAR,borderValue=(0,0,0,0))
    Image.fromarray(P).save('/tmp/_p.png'); P,LP=classes_path('/tmp/_p.png'); P=P.astype(np.uint8)
    lay=extract(P,LP); res={'global':res['global']}
    alB=B[:,:,3]; topB=np.where(alB>=128)[0].min()
    # --- head group: align ppe visible face skin into base face skin
    hb=np.where(lay['helmet'])[0].max()
    pskin=LP['skin']&(yy<hb+120)&(yy>hb-40)
    bl=np.zeros((H,W),np.int8); bl[alB>=40]=1; bl[LB['skin']&(yy<topB+300)]=2
    pts=np.column_stack(np.where(pskin)[::-1])[::3]
    cx,cy=pts[:,0].mean(),pts[:,1].mean(); best=None
    for s in hsc:
        for dx in range(-60,61,3):
            for dy in range(-60,61,3):
                sc=score_shift(pts,bl,dx,dy,s,cx,cy)
                if best is None or sc>best[0]: best=(sc,dx,dy,s)
    _,dx,dy,s=best
    for dx2 in range(dx-3,dx+4):
        for dy2 in range(dy-3,dy+4):
            sc=score_shift(pts,bl,dx2,dy2,s,cx,cy)
            if sc>best[0]: best=(sc,dx2,dy2,s)
    _,hdx,hdy,hs=best; res['head_xform']=(hdx,hdy,hs,cx,cy)
    for k in ('helmet','goggles','earmuffs'):
        if k in lay: res[k]=place(lay[k],P,hdx,hdy,hs,cx,cy,(H,W))
    # --- vest: class-map agreement on the upper body (arms must line up so they stay in front of the vest)
    if 'vest' in lay and vest_mode=='class':
        vy,vx=np.where(lay['vest']); y0,y1=vy.min()-20,vy.max()+40
        def cmap(L,ppe):
            c=np.zeros((H,W),np.int8)
            c[L['navy']]=1; c[L['white']]=2; c[L['outline']]=3; c[L['skin']]=4
            if ppe: c[L['yellow']]=1; c[L['gold']]=4
            return c
        cp=cmap(LP,True); cb=cmap(LB,False)
        sel=np.zeros((H,W),bool); sel[y0:y1]=True; sel&=cp>0
        py,px=np.where(sel); pv=cp[py,px]; py=py[::2];px=px[::2];pv=pv[::2]
        best=None
        for dx in range(-50,51,2):
            for dy in range(-50,51,2):
                x=px+dx;y=py+dy; ok=(x>=0)&(x<W)&(y>=0)&(y<H)
                sc=(cb[y[ok],x[ok]]==pv[ok]).sum()
                if best is None or sc>best[0]: best=(sc,dx,dy)
        _,bdx,bdy=best
        for dx in range(bdx-2,bdx+3):
            for dy in range(bdy-2,bdy+3):
                x=px+dx;y=py+dy; ok=(x>=0)&(x<W)&(y>=0)&(y<H); sc=(cb[y[ok],x[ok]]==pv[ok]).sum()
                if sc>best[0]: best=(sc,dx,dy)
        res['vest_shift']=best[1:]; res['vest']=place(lay['vest'],P,best[1],best[2],1,0,0,(H,W))
    if 'vest' in lay and vest_mode=='silhouette':
        vy,vx=np.where(lay['vest']); y0,y1=vy.min(),vy.max()
        band=(yy>=y0)&(yy<=y1); pm=(P[:,:,3]>=128)&band; bm=(alB>=128); best=None
        for dx in range(-40,41,2):
            for dy in range(-40,41,2):
                sh=np.roll(np.roll(pm,dy,0),dx,1); i=(sh&bm).sum(); u=(sh|(bm&np.roll(np.roll(band,dy,0),dx,1))).sum()
                if best is None or i/u>best[0]: best=(i/u,dx,dy)
        res['vest_shift']=best[1:]; res['vest']=place(lay['vest'],P,best[1],best[2],1,0,0,(H,W))
    # --- gloves: each glove covers the nearest base fist
    fists=[c for c in comps(LB['skin']&(yy>topB+300),300)]
    g_out=np.zeros((H,W,4),np.uint8); gs=[]
    for g in lay['gloves']:
        gy,gx=np.where(g); gc=(gx.mean(),gy.mean())
        if not fists: break
        f=min(fists,key=lambda c:(np.where(c)[1].mean()-gc[0])**2+(np.where(c)[0].mean()-gc[1])**2)
        fy,fx=np.where(f); best=None
        gpts=np.column_stack([gx,gy])[::2]
        for dx in range(-GR,GR+1,2):
            for dy in range(-GR,GR+1,2):
                x=gpts[:,0]+dx; y=gpts[:,1]+dy; ok=(x>=0)&(x<W)&(y>=0)&(y<H)
                cover=dil(f,0)[np.clip(y,0,H-1),np.clip(x,0,W-1)]&ok
                fcov=0
                sc=cover.sum()*3 - (alB[np.clip(y,0,H-1),np.clip(x,0,W-1)]<40).sum()
                if best is None or sc>best[0]: best=(sc,dx,dy)
        # ensure the fist is fully covered: check fraction
        gl=place(g,P,best[1],best[2],1,0,0,(H,W)); gs.append((best[1],best[2],round(((gl[:,:,3]>=128)&f).sum()/f.sum(),2)))
        g_out=np.where(gl[:,:,3:]>g_out[:,:,3:],gl,g_out)
    res['gloves']=g_out; res['glove_fit']=gs
    # --- base variant with the hair hidden where the helmet sits
    if 'helmet' in res:
        hm=res['helmet'][:,:,3]>=40; cols=np.where(hm.any(0))[0]
        brim=np.full(W,-1); 
        for x in cols: brim[x]=np.where(hm[:,x])[0].max()
        hbot=brim[cols].max(); hide=np.zeros((H,W),bool)
        for x in range(W):
            lim=brim[x]-6 if brim[x]>=0 else hbot-40
            hide[:max(0,lim),x]=True
        hide&=(yy<hbot)&~(LB['skin'])
        Bh=B.copy(); Bh[hide]=0; res['base_hat']=Bh
    res['base']=B; res['ppe']=P; res['lay']=lay
    return res

if __name__=='__main__':
    import sys
    r=build(sys.argv[1],sys.argv[2])
    print('global',r['global'],'head',r['head_xform'][:3],'vest',r.get('vest_shift'),'gloves',r['glove_fit'])
    H,W=r['base'].shape[:2]; o=Image.new('RGBA',(W*3,H),(200,230,255,255))
    o.alpha_composite(Image.fromarray(r['ppe']),(0,0))
    o.alpha_composite(Image.fromarray(r['base']),(W,0))
    comp=Image.fromarray(r.get('base_hat',r['base']))
    for k in ('vest','gloves','helmet','goggles','earmuffs'):
        if k in r: comp.alpha_composite(Image.fromarray(r[k]))
    o.alpha_composite(comp,(2*W,0)); o.save(sys.argv[3])
