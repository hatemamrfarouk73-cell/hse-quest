import numpy as np, cv2
from PIL import Image
def classes(path):
    a=np.array(Image.open(path).convert('RGBA')).astype(int); r,g,b,al=[a[:,:,i] for i in range(4)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); lum=(r*3+g*6+b)/10; sat=mx-mn
    L={}
    L['outline']=(al>=40)&(mx<70)&(b-r<30)
    L['navy']=(al>=40)&(b>r+25)&(lum<150)&~L['outline']
    L['lens']=(al>=40)&(b>r+12)&(lum>=150)
    L['white']=(al>=40)&(sat<35)&(lum>=110)&~L['lens']
    L['red']=(al>=40)&(r>140)&(g<100)&(b<100)
    L['yellow']=(al>=40)&(r>170)&(g>=r*0.76)&(b<150)&(sat>=60)
    L['gold']=(al>=40)&(r>170)&(g<r*0.76)&(g>=r*0.5)&(b<100)&~L['red']
    L['green']=(al>=40)&(g>r+30)&(g>b+20)
    L['skin']=(al>=40)&(r>180)&(g>=120)&(b>=90)&(r-b>40)&~L['yellow']&~L['gold']
    L['brown']=(al>=40)&(r>=70)&(r>g+20)&(g>b)&~L['red']&~L['gold']&~L['skin']&~L['yellow']
    return a,L
COLORS={'outline':(0,0,0),'navy':(40,60,160),'lens':(120,220,255),'white':(230,230,230),'red':(255,0,0),'yellow':(255,255,0),'gold':(255,150,0),'green':(0,200,0),'skin':(255,200,170),'brown':(140,80,30)}
if __name__=='__main__':
    import sys
    for p in sys.argv[1:]:
        a,L=classes(p); out=np.full(a.shape[:2]+(3,),255,np.uint8); un=(a[:,:,3]>=40)
        for k,m in L.items(): out[m]=COLORS[k]; un&=~m
        out[un]=(255,0,255)
        Image.fromarray(out).save('cls_'+p); print(p,'unclassified',un.sum())
