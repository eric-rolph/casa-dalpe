"""Draws public/assets/corteccia.webp, the relief of the bark on near trunks.
Run from the repository root when it changes: python tests/bakeBark.py

One tile is one turn of a trunk of about a metre round. It repeats on all
sides. Red is an old larch with thick, layered plates between deep furrows,
green the thin round scales of a spruce, blue the smooth skin of a beech with
its lenticels, wrinkles, lichen and the brows over lost branches. Light is
high, dark is low. landscape.js reads it for both colour and relief."""
from pathlib import Path
import numpy as np
from PIL import Image
N=1024
rnd=np.random.default_rng(41)
Y,X=np.mgrid[0:N,0:N].astype(np.float32)

def noise(sx,sy,seed,octaves=1):
    """Smooth noise that repeats. sx and sy are the size of its spots in pixels."""
    r=np.random.default_rng(seed);out=np.zeros((N,N));fy=np.fft.fftfreq(N)[:,None];fx=np.fft.fftfreq(N)[None]
    for o in range(octaves):
        f=np.fft.fft2(r.standard_normal((N,N)));k=2.**-o
        a=np.real(np.fft.ifft2(f*np.exp(-2*((fx*sx*k)**2+(fy*sy*k)**2)*np.pi)));out+=a/a.std()*.55**o
    return (out/out.std()).astype(np.float32)
def step(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def cells(w,h,jitter,wx,wy,seed):
    """The nearest and second nearest of a jittered brick of points, on a warped sheet."""
    r=np.random.default_rng(seed);cols=round(N/w);rows=round(N/h);w=N/cols;h=N/rows
    one=np.full((N,N),9.,np.float32);two=one.copy();who=np.zeros((N,N),np.int32);px,py=X+wx,Y+wy;at=[]
    for j in range(rows):
        for i in range(cols):
            cx=(i+.5+.5*(j%2)+r.uniform(-jitter,jitter))*w;cy=(j+.5+r.uniform(-jitter,jitter))*h;k=len(at);at.append((cx,cy))
            # Only the sheet around the point can belong to it.
            m=np.ix_(np.arange(int(cy-2.6*h),int(cy+2.6*h)+1)%N,np.arange(int(cx-2.6*w),int(cx+2.6*w)+1)%N)
            dx=(px[m]-cx+N/2)%N-N/2;dy=(py[m]-cy+N/2)%N-N/2;d=np.sqrt((dx/w)**2+(dy/h)**2);o=one[m]
            near=d<o;two[m]=np.where(near,o,np.minimum(two[m],d));one[m]=np.where(near,d,o);who[m]=np.where(near,k,who[m])
    return one,two,who,np.array(at),w,h

def larch():
    # Long furrows wander up the stem and join, short cracks cross the ridges.
    f1=abs(noise(46,210,1)+.34*noise(20,46,2)+.13*noise(7,14,3));f2=abs(noise(34,130,4)+.36*noise(16,40,5)+.14*noise(6,12,6));f3=abs(noise(120,56,7)+.4*noise(26,22,8)+.12*noise(7,6,9))
    ridge=step(.03,.4,f1)*(.35+.65*step(.02,.26,f2))*(.62+.38*step(.0,.1,f3))
    # The plates are built of thin sheets that broke off at different depths.
    depth=.5+.3*noise(26,62,10,2)+.12*noise(9,17,11);sheets=6;d=np.clip(depth,0,.999)*sheets;f=d-np.floor(d)
    layer=(np.floor(d)+step(.0,.12,f))/sheets
    lip=np.exp(-((f-.05)/.05)**2)*.1
    return .05+.92*ridge*(.36+.62*layer-lip)+(noise(1.8,20,12)*.026+noise(1.5,6,13)*.024+noise(5,5,14)*.02)*(.35+.65*ridge)
def spruce():
    one,two,who,at,w,h=cells(30,38,.42,noise(26,26,21,2)*6,noise(26,26,22,2)*7,23)
    edge=two-one;r=np.random.default_rng(24);tilt=r.uniform(-1,1,(len(at),2));top=r.uniform(.3,1,len(at))**.8
    dx=((X-at[who,0]+N/2)%N-N/2)/w;dy=((Y-at[who,1]+N/2)%N-N/2)/h
    # Every scale is loose at its lower rim, a few have fallen.
    scale=top[who]*(.66+.24*(dx*tilt[who,0]*.6+dy*.85))
    gap=step(.0,.2,edge+.045*noise(5,5,25))
    flakes=.06*np.round(noise(10,13,26)*1.1)
    return .1+.8*gap*np.clip(scale+flakes,.12,1)+.09*noise(70,130,27,2)+.028*noise(2.4,2.4,28)
def beech():
    h=.56+.035*noise(160,190,31,2)+.016*noise(18,5,32)+.012*noise(3,2,33)
    # Fine cross wrinkles gather in bands.
    lines=np.sin((Y+noise(90,40,34)*9+noise(24,10,35)*2.2)*2*np.pi*64/N);h-=.035*step(.82,1,lines)*step(.4,1.7,noise(110,46,36))
    r=np.random.default_rng(37)
    for _ in range(330):
        cx,cy=r.uniform(0,N,2);a=r.uniform(3,11);b=r.uniform(1,2);dx=(X-cx+N/2)%N-N/2;dy=(Y-cy+N/2)%N-N/2
        m=abs(dx)<a*3
        q=np.exp(-((dx/a)**2+(dy/b)**2)*1.4);h+=np.where(m,q*.1-.09*np.exp(-((dx/a)**2+((dy-b*1.3)/b)**2)*1.6),0)
    # Pale crusts of lichen with a sharp, frilled rim.
    crust=noise(52,60,38,3)+.35*noise(9,9,39);h+=.15*step(1.05,1.2,crust)*(1+.12*noise(3,3,40))-.05*np.exp(-((crust-1.02)/.06)**2)
    crust=noise(30,34,41,3)+.3*noise(6,6,42);h+=.1*step(1.6,1.72,crust)
    # Where a branch was shed: an eye under a drooping brow.
    for cx,cy,s in [(250,300,46),(760,690,60),(560,120,30)]:
        dx=(X-cx+N/2)%N-N/2;dy=(Y-cy+N/2)%N-N/2;e=np.hypot(dx/s,dy/(s*.62));wob=.04*noise(14,14,43)
        h-=.2*np.exp(-((e+wob-.62)/.09)**2)+.1*np.exp(-((e+wob-.34)/.06)**2)
        for k in (1.15,1.42,1.72):h-=.13*np.exp(-((dy+s*1.1*k-.34*s*k*(abs(dx)/s)**1.5*1.25)/3.2)**2)*step(1.9*k*s,.5*s,abs(dx)*1.0)
    return h
out=np.stack([np.clip(f(),0,1) for f in (larch,spruce,beech)],-1)
for k,name in enumerate(('larch','spruce','beech')):print(name,'mean %.3f'%out[...,k].mean(),'spread %.3f'%out[...,k].std())
path=Path('public/assets/corteccia.webp');Image.fromarray((out*255+.5).astype(np.uint8)).save(path,quality=84,method=6)
print(path.stat().st_size//1024,'KB')
