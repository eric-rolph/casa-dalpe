"""Draws public/assets/lariceto.webp, the cut-out sheet of trees and herbs.
Run from the repository root when a plant changes: python tests/bakeFoliage.py

The upper half holds eight narrow cells: three sprays of a branch in reach
(spruce, larch, the same larch bare), a beech spray, and four whole trees for
the distance (spruce, larch, the same larch bare, beech). The lower half holds
four square cells: meadow grass, fern, and two mixes of flowers. Everything
that is tinted in the game is drawn in grey. Each cell keeps an empty margin on
every side but the foot, and the clear texels take the colour of the nearest
leaf so that no light rim appears when the sheet is reduced."""
import math,random,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
SS=4;TAU=math.tau
sin,cos,pi=math.sin,math.cos,math.pi

class Cell:
    def __init__(s,w,h,seed):
        s.w,s.h=w,h;s.im=Image.new('RGBA',(w*SS,h*SS),(0,0,0,0));s.d=ImageDraw.Draw(s.im);s.r=random.Random(seed);s.ops=[]
    # y grows upward from the foot. z orders the strokes from back to front.
    def p(s,x,y):return ((x+s.w/2)*SS,(s.h-y)*SS)
    def line(s,z,pts,w0,w1,c):s.ops.append((z,'l',pts,w0,w1,c))
    def poly(s,z,pts,c):s.ops.append((z,'p',pts,0,0,c))
    def dot(s,z,x,y,rx,ry,c):s.ops.append((z,'o',(x,y),rx,ry,c))
    def flush(s):
        s.ops.sort(key=lambda o:o[0])
        for z,k,pts,a,b,c in s.ops:
            c=tuple(max(0,min(255,round(v))) for v in (c if isinstance(c,tuple) else (c,c,c)))+(255,)
            if k=='p':s.d.polygon([s.p(*q) for q in pts],fill=c)
            elif k=='o':
                x,y=s.p(*pts);s.d.ellipse((x-a*SS,y-b*SS,x+a*SS,y+b*SS),fill=c)
            else:
                # A tapered stroke is one quad per step with a round joint.
                n=len(pts)-1;q=[s.p(*v) for v in pts]
                for i in range(n):
                    wa=(a+(b-a)*i/n)*SS/2;wb=(a+(b-a)*(i+1)/n)*SS/2;(x0,y0),(x1,y1)=q[i],q[i+1];L=math.hypot(x1-x0,y1-y0) or 1;nx,ny=-(y1-y0)/L,(x1-x0)/L
                    s.d.polygon([(x0+nx*wa,y0+ny*wa),(x1+nx*wb,y1+ny*wb),(x1-nx*wb,y1-ny*wb),(x0-nx*wa,y0-ny*wa)],fill=c)
                    if wb>1.4:s.d.ellipse((x1-wb,y1-wb,x1+wb,y1+wb),fill=c)
        s.ops=[]
    def done(s):
        s.flush();a=np.asarray(s.im,np.float32)/255;a[...,:3]=a[...,:3]*a[...,3:]
        a=a.reshape(s.h,SS,s.w,SS,4).mean((1,3));return a
def curve(p,q,sag,n=6):
    """A stroke from p to q that bows by sag, at right angles to it."""
    dx,dy=q[0]-p[0],q[1]-p[1]
    return [(p[0]+dx*t-dy*sag*4*t*(1-t),p[1]+dy*t+dx*sag*4*t*(1-t)) for t in [i/n for i in range(n+1)]]
def at(pts,t):
    f=max(0,min(.99999,t))*(len(pts)-1);i=int(f);f-=i;a,b=pts[i],pts[i+1]
    return (a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f),math.atan2(b[1]-a[1],b[0]-a[0])
def leaf(c,z,x,y,a,L,W,tone,veins=5,point=1.5,mid=1.16):
    """A folded blade: two halves that take the light differently, a rib, side veins."""
    ca,sa=cos(a),sin(a);n=9;pt=lambda u,v:(x+ca*u*L-sa*v,y+sa*u*L+ca*v)
    wide=lambda t:W*sin(pi*t**.86)**.78*(1-.35*t**point)
    up=[pt(i/n,wide(i/n)) for i in range(n+1)];dn=[pt(i/n,-wide(i/n)) for i in range(n+1)];rib=[pt(i/n,0) for i in range(n+1)]
    lit=1.1 if ca>0 else .9
    k=lambda f:tuple(v*f for v in tone) if isinstance(tone,tuple) else tone*f
    c.poly(z,up+rib[::-1],k(lit));c.poly(z,dn+rib[::-1],k(2-lit-.06))
    for i in range(1,veins+1):
        t=.1+.72*i/veins
        for q in(1,-1):c.line(z,[pt(t,0),pt(min(1,t+.17),q*wide(min(1,t+.17))*.88)],.55,.3,k(lit*1.13 if q>0 else .82))
    c.line(z,rib,.95,.35,k(mid*1.06))

# ── Sprays a visitor can walk up to ─────────────────────────────────────
def spruce(c):
    """Flat, hanging side shoots, needles all round, pale young tips."""
    r=c.r;axis=curve((0,2),(5,c.h*.945),.03,14);shoots=[(axis,1,3.4,.9,.0)]
    for i in range(34):
        t=.055+.885*i/34;(x,y),a=at(axis,t);q=1 if i%2 else -1
        L=(118*(1-t)**.74+15)*(.74+.38*r.random())*min(1,.5+t*3.4);b=a+q*(1.08-.42*t+r.uniform(-.1,.1));e=(x+cos(b)*L,y+sin(b)*L-L*.1)
        e=(max(-c.w*.42,min(c.w*.42,e[0])),e[1]);s=curve((x,y),e,q*.07,8);shoots.append((s,.55+.45*r.random(),1.9,.75,r.random()))
        for j in range(int(L/9.5)):
            u=.16+.78*j/max(1,int(L/9.5));(X,Y),A=at(s,u);k=1 if j%2 else -1;l=L*(.46-.27*u)*(.7+.6*r.random());B=A+k*r.uniform(.72,1.02)
            if l>6:shoots.append((curve((X,Y),(max(-c.w*.43,min(c.w*.43,X+cos(B)*l)),Y+sin(B)*l-l*.12),k*.06,5),.45+.55*r.random(),1.1,.6,r.random()))
    for s,lit,w0,w1,z in shoots:
        L=sum(math.dist(s[i],s[i+1]) for i in range(len(s)-1));base=132+74*lit
        c.line(z,s,w0,w1,base*.52)
        for i in range(int(L*1.35)):
            t=(i+r.random())/(L*1.35);(x,y),a=at(s,t);q=1 if i%2 else -1;young=max(0,(t-.68)/.32)
            n=(6.4+2.6*r.random())*(1-.42*t**6);b=a+q*r.uniform(.28,1.02);k=base*(.72+.34*r.random()+.36*young)
            c.line(z+.001+.02*r.random(),[(x,y),(x+cos(b)*n,y+sin(b)*n)],1.55,.6,k)
def larchSpray(c,bare):
    """Thin hanging twigs. Needles stand in rosettes on short spurs."""
    r=c.r;axis=curve((0,2),(-4,c.h*.94),-.028,14);twigs=[(axis,3.1,.8)]
    for i in range(27):
        t=.06+.88*i/27;(x,y),a=at(axis,t);q=1 if i%2 else -1
        L=(112*(1-t)**.75+15)*(.72+.42*r.random())*min(1,.5+t*3);b=a+q*(1.12-.45*t+r.uniform(-.16,.16));e=(max(-c.w*.45,min(c.w*.45,x+cos(b)*L)),y+sin(b)*L-L*.13)
        s=curve((x,y),e,q*.09,8);twigs.append((s,1.7,.65))
        for j in range(int(L/19)):
            u=.24+.66*j/max(1,int(L/19));(X,Y),A=at(s,u);k=1 if (i+j)%2 else -1;l=L*r.uniform(.2,.42)*(1.1-u*.5);B=A+k*r.uniform(.6,1.1)
            if l>9:twigs.append((curve((X,Y),(max(-c.w*.455,min(c.w*.455,X+cos(B)*l)),Y+sin(B)*l-l*.2),k*.1,5),1,.5))
    # The same twigs, so a tree keeps its shape when the needles go.
    n=0
    for s,w0,w1 in twigs:
        L=sum(math.dist(s[i],s[i+1]) for i in range(len(s)-1));tone=170+50*r.random();c.line(.3,s,w0*1.5+.7 if bare else max(1.25,w0),1.5 if bare else max(.95,w1),tone*(1 if bare else .5))
        step=7.4
        for i in range(max(1,int(L/step))):
            (x,y),a=at(s,(i+.6)/max(1,L/step));n+=1;q=1 if n%2 else -1;x+=cos(a+q*1.57)*1.1;y+=sin(a+q*1.57)*1.1;k0=r.random();k1=r.random();k2=r.random()
            if bare:
                c.dot(.4,x,y,1.6,1.6,tone*.74)
                if k0<.055 and w0<2:c.dot(.5,x+cos(a+q)*2.6,y+sin(a+q)*2.6,2.5,3.1,118);c.dot(.51,x+cos(a+q)*2.6-.7,y+sin(a+q)*2.6+.8,1.1,1.3,176)
                continue
            m=11;R=(6.6+2.4*k0)*(1-.2*(i/max(1,L/step)));k=140+84*k1
            for j in range(m):
                b=a+q*.9+(j/(m-1)-.5)*3.9+.18*sin(j*7+n);l=R*(.74+.3*abs(sin(j*3.7+n)))
                c.line(.4+.5*k2,[(x,y),(x+cos(b)*l,y+sin(b)*l)],1.15,.5,k*(.8+.3*abs(sin(j*2.3+n*1.7))))
def beechSpray(c):
    """Alternate leaves in one plane along a zigzag twig, with parallel veins."""
    r=c.r;axis=curve((0,2),(4,c.h*.86),.05,16);L0=c.h*.86
    c.line(.2,axis,4,1.2,96);shoots=[(axis,L0,.95,.5)]
    for i in range(17):
        t=.1+.77*i/17;(x,y),a=at(axis,t);q=1 if i%2 else -1;L=(88*(1-t)**.62+20)*(.82+.3*r.random())*min(1,.55+t*2.6);b=a+q*(1.02-.3*t+r.uniform(-.12,.12))
        e=(max(-c.w*.37,min(c.w*.37,x+cos(b)*L)),y+sin(b)*L);s=curve((x,y),e,-q*.06,8);c.line(.2,s,1.9,.8,104);shoots.append((s,L,.7+.3*r.random(),r.random()))
    for s,L,lit,z in shoots:
        n=max(3,int(L/9))
        for i in range(n):
            t=(i+.75)/n;(x,y),a=at(s,min(.999,t));q=1 if i%2 else -1;l=r.uniform(21,30)*(1-.16*t);b=a+q*(.98-.34*t)*r.uniform(.85,1.12)
            if i==n-1:b=a
            x1,y1=x+cos(b)*2.4,y+sin(b)*2.4
            if abs(x1+cos(b)*l)>c.w*.468:l=max(9,(c.w*.468-abs(x1))/max(.2,abs(cos(b))))
            c.line(z,[(x,y),(x1,y1)],.9,.7,120);leaf(c,z+.004*i,x1,y1,b,l,l*.29,(150+70*lit)*r.uniform(.78,1.13))

# ── Whole trees for the distance ────────────────────────────────────────
def farSpruce(c):
    r=c.r;H=c.h*.945;R=c.w*.462;c.line(0,[(0,2),(0,H*.5),(0,H*.93)],7.5,1.5,74);c.line(5,[(0,H*.85),(1,H)],2.2,1.1,150)
    lv=46
    for i in range(lv):
        t=(i+.5+r.uniform(-.3,.3))/lv;y=H*(.075+.9*t);reach=R*((1-t)**.8*.98+.014)
        for q in(-1,1,-1,1):
            L=reach*r.uniform(.42,1.04);drop=L*(.4-.52*t)+r.uniform(-3,3);e=(q*L,max(8,y-drop));s=curve((0,y),e,q*-r.uniform(.05,.17),9);z=1+t*3+r.random()*.9;lit=r.uniform(.8,1.16)
            c.line(z,s,2.1,.9,96*lit)
            m=int(L*1.5)+4
            for j in range(m):
                u=(j+r.random())/m;(x,Y),a=at(s,u);hang=(4+11*(1-t)*(1-.55*u))*r.uniform(.45,1.25);lean=q*(.2+.6*u)+r.uniform(-.5,.5);k=(104+74*u+40*t)*lit*r.uniform(.78,1.2)
                c.line(z+.01,[(x,Y+.8),(x+lean*hang*.6,max(4,Y-hang))],2.3,.7,k)
                if j%2:c.line(z+.02,[(x,Y),(x+q*3*r.random(),Y+3*r.random()+.6)],1.7,.7,k*1.2)
def farLarch(c,bare):
    r=c.r;H=c.h*.945;R=c.w*.455;lean=lambda y:3.4*sin(y/H*2.6);trunk=[(lean(H*i/14),max(2,H*i/14)) for i in range(15)]
    c.line(2.4 if bare else 0,trunk,7.5,1.1,128 if bare else 78);lv=50
    for i in range(lv):
        t=(i+.5)/lv;y=H*(.17+.81*t);k3=r.random();reach=R*((1-t)**.72*1.0+.02)*(.5+.56*k3)
        for q in(-1,1):
            L=reach*r.uniform(.62,1.05);sag=r.uniform(.02,.16);e=(lean(y)+q*L,y-L*.12+L*(.34*t));s=curve((lean(y),y),e,-q*sag,9);z=1+t*2+r.random()*.8;tone=r.uniform(.8,1.2)
            c.line(z,s,1.9 if bare else 1.6,1.0,(158 if bare else 92)*tone)
            m=int(L/(4.6 if bare else 2.5))+2
            for j in range(m):
                u=(j+.5)/m;(x,Y),a=at(s,u);h=r.uniform(4,13)*(1-.55*t)*(1.1-.4*u);d=q*r.uniform(-.1,.55);k1=r.random();up=r.random()<.25;e2=(x+d*h,Y+(.6 if up else -1)*h)
                if bare:
                    if j%1==0:c.line(z+.01,[(x,Y),e2],1.05,.75,150*tone*(.8+.4*k1))
                    continue
                n=max(2,int(h/2.7))
                for v in range(n):
                    f=(v+.5)/n;X=x+(e2[0]-x)*f+r.uniform(-1.1,1.1);YY=Y+(e2[1]-Y)*f+r.uniform(-.8,.8);R2=r.uniform(1.25,2.5);k=(140+62*u+26*t)*(.72+.52*k1)*(1.12-.3*f)
                    c.dot(z+.02+.1*r.random(),X,YY,R2,R2*.78,k)
def farBeech(c):
    """Drawn twice as tall as it is wide, because its cell is stretched in the
    game. The trunk is left out, a modelled one in its own colour stands there."""
    r=c.r;H=c.h*.93;R=c.w*.44
    limbs=[]
    for i in range(22):
        t=.24+.6*i/22;q=1 if i%2 else -1;a=q*r.uniform(.5,1.05)*(1.25-t);L=R*r.uniform(.66,.95)*(1.12-.62*t);e=(sin(a)*L*1.02,min(H*.95,H*t+cos(a)*L*1.75));s=curve((0,H*t),e,q*.08,8);limbs.append(s);c.line(1,s,2.1,.7,84)
        for k in range(3):(u,v),b=at(s,.35+.22*k);l=L*r.uniform(.2,.34);c.line(1,[(u,v),(u+cos(b+(k%2-.5)*1.5)*l,v+sin(b+(k%2-.5)*1.5)*l)],1.1,.5,92)
    # Leaves lie in flat tiers along the limbs, light from above, with gaps between.
    for i in range(430):
        a=r.uniform(0,TAU);d=math.sqrt(r.random());x=cos(a)*d*R*.9;y=H*.635+sin(a)*d*H*.32;lobe=1+.12*sin(a*5+1)+.07*sin(a*11);x*=lobe;y=H*.635+(y-H*.635)*lobe
        if abs(x)>R:continue
        y=min(y,H*.985);lit=.5+.5*max(-1,min(1,(y-H*.55)/(H*.36)+x/R*.18));z=1.2+r.random()*2;base=(98+92*lit)*r.uniform(.76,1.17);w=r.uniform(7,13);slope=x/R*-.55+r.uniform(-.5,.5)
        for j in range(44):
            u=r.uniform(-1,1);v=r.gauss(0,.46);X=x+u*w*1.25;Y=y+u*w*slope*1.6+v*w*1.15
            if abs(X)>c.w*.452 or Y>c.h*.948:continue
            b=r.uniform(-1.3,1.3);l=r.uniform(1.2,2.2);k=base*r.uniform(.78,1.24)*(1.12 if v>0 else .84)
            c.poly(z+.01*j/44,[(X-cos(b)*l,Y-sin(b)*l*1.9),(X-sin(b)*l*.55,Y+cos(b)*l*1.1),(X+cos(b)*l,Y+sin(b)*l*1.9),(X+sin(b)*l*.55,Y-cos(b)*l*1.1)],k)

# ── Herbs ───────────────────────────────────────────────────────────────
def blade(c,z,x,h,lean,w,tone,tip=1.12,foot=6,fold=True):
    """One arching blade from the crown, darker at the foot, with a fold of light."""
    n=12;e=(x+lean,h);s=[]
    for i in range(n+1):t=i/n;s.append((x+lean*t**1.9,foot+(h-foot)*(t*1.32-.32*t*t*(1+.0*t)) if abs(lean)<h*.7 else foot+(h-foot)*sin(t*pi*.5)**.9))
    k=lambda f:tuple(v*f for v in tone) if isinstance(tone,tuple) else tone*f
    for i in range(n):
        t=i/n;a=w*(1-t**1.7)*(.62+.38*min(1,t*4));b=w*(1-((i+1)/n)**1.7);g=.5+.62*t**.7;g*=1+(tip-1)*t
        c.line(z,[s[i],s[i+1]],max(.7,a),max(.55,b),k(g))
        if fold and w>2.4:c.line(z+.0005,[(s[i][0]-a*.22,s[i][1]),(s[i+1][0]-b*.22,s[i+1][1])],max(.5,a*.3),max(.4,b*.3),k(g*1.2))
    return s
def crown(c,n,lo,hi,spread,w,tone,z0=0,narrow=118):
    r=c.r
    for i in range(n):
        f=(i+.5)/n*2-1;f=f*.75+r.uniform(-.25,.25);h=r.uniform(lo,hi)*(1-.34*abs(f)**1.6);lean=f*spread*r.uniform(.5,1.15)
        x=f*narrow*.62+r.uniform(-6,6)
        if abs(x+lean)>c.w*.455:lean=math.copysign(c.w*.455-abs(x),lean)
        blade(c,z0+r.random(),x,h,lean,r.uniform(.7,1.25)*w,tuple(v*r.uniform(.8,1.12) for v in tone) if isinstance(tone,tuple) else tone*r.uniform(.72,1.12),foot=r.uniform(4,15))
def panicle(c,z,s,kind,tone):
    """Seed heads of three common grasses: fescue, quaking grass and cat's-tail."""
    r=c.r
    if kind==0:
        for i in range(26):
            t=.66+.33*i/26;(x,y),a=at(s,t);q=1 if i%2 else -1;l=17*(1.12-(t-.62)*2.3)*r.uniform(.6,1.1);b=a+q*r.uniform(.4,.7);e=(x+cos(b)*l,y+sin(b)*l);c.line(z,[(x,y),e],.75,.6,tone*.8)
            for j in range(3):f=.45+.27*j;X,Y=x+(e[0]-x)*f,y+(e[1]-y)*f;c.poly(z+.001,[(X,Y),(X+cos(b+.35)*3.4,Y+sin(b+.35)*3.4),(X+cos(b)*7.6,Y+sin(b)*7.6),(X+cos(b-.35)*3.4,Y+sin(b-.35)*3.4)],tone*r.uniform(.85,1.2))
    elif kind==1:
        for i in range(17):
            t=.62+.36*i/17;(x,y),a=at(s,t);q=1 if i%2 else -1;l=25*(1.25-(t-.62)*2.2)*r.uniform(.6,1.05);b=a+q*r.uniform(.5,.95);e=(x+cos(b)*l,y+sin(b)*l-3);c.line(z,curve((x,y),e,-q*.12,4),.7,.55,tone*.78)
            c.poly(z+.001,[(e[0],e[1]+2),(e[0]-3.1,e[1]-2.4),(e[0]-2,e[1]-7),(e[0],e[1]-9),(e[0]+2,e[1]-7),(e[0]+3.1,e[1]-2.4)],tone*r.uniform(.9,1.2));c.line(z+.002,[(e[0]-2.6,e[1]-3.4),(e[0]+2.6,e[1]-3.4)],.6,.6,tone*.74)
    else:
        for i in range(120):
            t=.8+.19*i/120;(x,y),a=at(s,t);q=1 if i%2 else -1;b=a+q*r.uniform(.3,1);c.line(z+.001*r.random(),[(x,y),(x+cos(b)*4.6,y+sin(b)*4.6)],1.3,.55,tone*r.uniform(.72,1.16))
def grass(c):
    r=c.r;crown(c,104,130,345,150,4.6,206);crown(c,70,60,200,190,3.4,182,-.5,150)
    for i,(x,h,l,k) in enumerate([(-52,430,-86,0),(6,472,34,2),(55,418,98,1),(-18,392,-32,1),(36,452,62,0),(-74,340,-128,2),(73,352,136,0),(1,404,-58,2),(-30,310,-40,0),(28,336,20,2)]):
        s=blade(c,.4+.07*i,x,h,l,1.75,214,1,fold=False);panicle(c,.45+.07*i,s,k,212)
def pinna(c,z,x,y,a,L,tone,r):
    """One feather of a frond: a rib with small rounded lobes down both sides."""
    n=max(4,int(L/2.9));c.line(z+.002,[(x,y),(x+cos(a)*L,y+sin(a)*L)],1,.5,tone*.86)
    for i in range(n):
        t=(i+.4)/n;w=L*.2*(1-t)**.75+1.2;X,Y=x+cos(a)*L*t,y+sin(a)*L*t
        for q in(1,-1):b=a+q*1.08;e=(X+cos(b)*w,Y+sin(b)*w);d=(cos(a)*1.45,sin(a)*1.45);c.poly(z+(.001 if q>0 else 0),[(X-d[0],Y-d[1]),(e[0]-d[0]*.7,e[1]-d[1]*.7),(e[0]+d[0]*.8,e[1]+d[1]*.8),(X+d[0],Y+d[1])],tone*(1.08 if q>0 else .88)*r.uniform(.93,1.07))
def fern(c):
    """A shuttlecock of male fern seen from the side."""
    r=c.r
    for i,(a,L,z) in enumerate([(-1.12,262,.1),(1.08,270,.15),(-.62,352,.3),(.66,344,.35),(-.2,404,.2),(.25,398,.25),(-.93,232,.6),(.9,240,.65),(-.42,300,.8),(.36,290,.85),(-.02,330,.9)]):
        s=[];x,y,b=6*sin(a),6,a*.42;n=30;tone=(120+88*z)*r.uniform(.92,1.08)
        for k in range(n+1):
            s.append((x,y));b+=(a*1.5+math.copysign(.55,a or 1)*(k/n)**1.4-a*.42)/n*1.25;x+=sin(b)*L/n;y+=cos(b)*L/n
        c.line(z,s,3,.8,tone*.66)
        m=30
        for k in range(m):
            t=.16+.83*k/m;(X,Y),d=at(s,t);l=L*.215*sin(pi*min(1,(t-.06)*.98))**.72*(1.12-.62*t)+2
            for q in(1,-1):
                b=d+q*1.18
                # Foreshortened feathers on the fronds that come towards you.
                f=1-.42*max(0,.5-abs(a))*2
                pinna(c,z+.01+.0006*k,X,Y,b,l*f,tone*(.86+.3*t),r)
def rosetteLeaves(c,n,h,w,tone,spread):
    r=c.r
    for i in range(n):
        q=1 if i%2 else -1;x=q*r.uniform(2,70);l=h*r.uniform(.6,1.1);a=pi/2-q*r.uniform(.2,spread);leaf(c,.5+.4*r.random(),x,7,a,l,w*r.uniform(.8,1.2),tuple(v*r.uniform(.85,1.12) for v in tone),4,2,1.12)
def disk(c,z,x,y,R,tilt,n,col,heart,petal=.27,notch=0,face=1):
    """A flower head seen from the side and a little above."""
    r=c.r;e=.38+.5*tilt;lean=r.uniform(-.25,.25)
    for j in sorted(range(n),key=lambda j:-sin(j*TAU/n)):
        a=j*TAU/n+r.uniform(-.06,.06);l=R*r.uniform(.88,1.06);f=lambda u,v:(x+cos(a)*u*l-sin(a)*v*R,y+(sin(a)*u*l+cos(a)*v*R)*e+u*lean*3)
        sh=(.8+.24*(sin(a)*.5+.5))*r.uniform(.94,1.05);w=petal;pts=[f(.1,-.05),f(.5,-w*.9),f(.86,-w),f(1.0,-w*.45),f(1.0-.1*notch,0),f(1.0,w*.45),f(.86,w),f(.5,w*.9),f(.1,.05)]
        c.poly(z,pts,tuple(v*sh for v in col));c.line(z+.0001,[f(.25,0),f(.82,0)],.5,.35,tuple(v*sh*.88 for v in col))
    if heart:
        c.dot(z+.0002,x,y+R*.05,R*.3,R*.3*(e*.72+.25),tuple(v*.8 for v in heart));c.dot(z+.0003,x-R*.03,y+R*.1,R*.24,R*.22*(e*.72+.25),heart)
GREEN=(118,142,52);DEEP=(84,116,46)
def stalk(c,z,x,h,lean,w=1.7,col=(112,130,58)):return blade(c,z,x,h,lean,w,col,1.1,foot=8,fold=False)
def meadowWhite(c):
    """Ox-eye daisies, arnica and hawkbit over fine grass."""
    r=c.r;crown(c,92,80,265,150,4.2,GREEN);crown(c,60,40,170,190,3.2,DEEP,-.4,150);rosetteLeaves(c,16,92,9,DEEP,.95)
    for i,(x,h,l,k,R,t) in enumerate([(-12,452,-34,0,25,.35),(10,402,62,0,24,.7),(-26,362,-112,0,22,.5),(24,330,136,0,21,.8),(4,296,-14,0,20,.9),(-18,414,-88,1,17,.5),(20,366,18,1,18,.6),(-30,262,-164,1,15,.7),(30,254,176,1,15,.5),(0,232,66,1,15,.85),(-8,340,-70,2,0,0),(14,300,104,2,0,0)]):
        z=1+.04*i;s=stalk(c,z,x,h,l);(X,Y),a=at(s,1)
        if k==0:
            disk(c,z+.01,X,Y+3,R,t,21,(246,243,232),(232,176,38),.115)
            for j in range(3):(u,v),b=at(s,.25+.17*j);leaf(c,z,u,v,b+(1 if j%2 else -1)*.6,24-4*j,2.6,DEEP,0)
        elif k==1:disk(c,z+.01,X,Y+2,R,t,17,(238,172,28),(196,118,20),.15)
        else:c.dot(z,X,Y,5.5,7,(96,118,52));c.line(z+.01,[(X,Y+4),(X,Y+11)],4.5,2,(238,226,196))
def meadowBlue(c):
    """Alpine aster, maiden pink, harebell and red clover."""
    r=c.r;crown(c,92,80,255,150,4.2,GREEN);crown(c,60,40,170,190,3.2,DEEP,-.4,150);rosetteLeaves(c,14,84,8,DEEP,.95)
    for i,(x,h,l,k,R,t) in enumerate([(-10,430,-44,0,23,.45),(16,396,70,0,22,.7),(-22,322,-128,0,20,.6),(6,300,8,0,20,.9),(26,356,132,1,15,.8),(-16,372,-86,1,15,.6),(30,268,178,1,14,.8),(-32,250,-170,1,14,.7),(2,452,26,2,0,0),(-26,404,-18,2,0,0),(20,282,96,3,0,0),(-10,246,-62,3,0,0),(12,218,40,3,0,0)]):
        z=1+.04*i;s=stalk(c,z,x,h,l,1.6 if k!=2 else 1.1);(X,Y),a=at(s,1)
        if k==0:disk(c,z+.01,X,Y+2,R,t,24,(148,120,204),(236,172,44),.1)
        elif k==1:
            disk(c,z+.01,X,Y+2,R,t,5,(216,66,132),None,.44,1.6);c.dot(z+.02,X,Y+2,3,2.4,(150,30,88));c.line(z,[(X,Y-11),(X,Y)],3.6,3.2,(110,88,66))
        elif k==2:
            for f,q in((1,1),(.9,-1),(.8,1)):
                (u,v),b=at(s,f);u+=q*8;c.line(z,[(u-q*8,v),(u,v+2),(u+q*2,v-3)],.9,.9,(116,124,72));u+=q*2;v-=4
                c.poly(z+.01,[(u-3,v),(u+3,v),(u+7.5,v-10),(u+9.5,v-17),(u+4.8,v-14.5),(u,v-18.5),(u-4.8,v-14.5),(u-9.5,v-17),(u-7.5,v-10)],(112,122,206));c.poly(z+.02,[(u-1,v-1),(u+3,v-1),(u+5.8,v-10),(u+1,v-14)],(142,152,226))
        else:
            for j in range(46):
                f=j/46;b=j*2.4;d=11*math.sqrt(1-f*.72)*sin(b);yy=Y+15*f-3;c.line(z+.01+f*.01,[(X+d*.45,yy-2),(X+d,yy+4)],2.6,1,(196*(.72+.4*f),82*(.72+.5*f),132*(.75+.45*f)))
            for q in(-1,1):leaf(c,z,X,Y-6,pi/2-q*1.25,17,5.6,DEEP,2)

def bleed(a):
    """Give clear texels the colour around them, taken from ever smaller copies."""
    lv=[a]
    while min(lv[-1].shape[:2])>1:m=lv[-1];lv.append((m[::2,::2]+m[1::2,::2]+m[::2,1::2]+m[1::2,1::2])/4)
    f=lv[-1][...,:3]/np.maximum(lv[-1][...,3:],1e-6)
    for m in lv[-2::-1]:
        f=f.repeat(2,0).repeat(2,1);w=np.clip(m[...,3:]*2.2,0,1);f=f*(1-w)+m[...,:3]/np.maximum(m[...,3:],1e-6)*w
    return f
def main():
    cells=[(256,spruce,11),(256,lambda c:larchSpray(c,False),23),(256,lambda c:larchSpray(c,True),23),(256,beechSpray,31),(256,farSpruce,47),(256,lambda c:farLarch(c,False),59),(256,lambda c:farLarch(c,True),59),(256,farBeech,67),(512,grass,71),(512,fern,83),(512,meadowWhite,97),(512,meadowBlue,101)]
    out=np.zeros((1024,2048,4),np.float32);x=0;y=0
    for w,fn,seed in cells:
        if x==2048:x=0;y=512
        c=Cell(w,512,seed);fn(c);a=c.done();rgb=bleed(np.pad(a,((0,0),((512-w)//2,)*2,(0,0))) if w<512 else a)
        if w<512:rgb=rgb[:,(512-w)//2:(512+w)//2]
        out[y:y+512,x:x+w,:3]=rgb;out[y:y+512,x:x+w,3]=a[...,3]
        m=a[...,3]>.02;ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0];print(getattr(fn,'__name__','?'),'clear: top %d left %d right %d'%(ys[0],xs[0],w-1-xs[-1]),'cover %.2f'%m.mean());assert ys[0]>=16 and xs[0]>=8 and w-1-xs[-1]>=8
        x+=w
    im=Image.fromarray(np.clip(out*255+.5,0,255).astype(np.uint8),'RGBA');im.save(sys.argv[1] if len(sys.argv)>1 else 'public/assets/lariceto.webp',quality=90,method=6,exact=True)
if __name__=='__main__':main()
