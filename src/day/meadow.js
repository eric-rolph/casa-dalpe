import * as T from 'three'
import {ground,limits} from '../site.js'
import {birches,brook,carBirch,clearing,firstBirch,hoses,oldBeech,path,spots,wood,wooded} from '../places.js'
import {found} from '../foundState.js'
import {sunny} from './trees.js'
import {blade,CARD,dice,heap,LAYER,paint,phone,plants,read,SKIN,stone,tube} from './skins.js'

// The meadow in October, a year too long uncut: straw and brown green, laid
// over by the rain, with the dead stalks of the summer in it. A path that feet
// have made, stones that were always there, and what is left of a wall.
const {abs,cos,exp,floor,hypot,max,min,PI,round,sin}=Math,{clamp,smoothstep}=T.MathUtils
const mix=(a,b,t)=>a+(b-a)*t
// ── Where what grows ─────────────────────────────────────────────────
const table=(()=>{const r=dice(31);return Float32Array.from({length:4096},()=>r())})()
export function noise(x,z){
 const i=floor(x),j=floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g),at=(a,b)=>table[(Math.imul(a,73)+Math.imul(b,1571)&4095)]
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)
}
const cloud=(x,z)=>.6*noise(x,z)+.4*noise(x*2.3+7,z*2.3+3)
// The way down as it is walked, a point for each step, with how far it is from
// the car.
const line=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal')
export const LONG=line.getLength(),way=(()=>{const n=round(LONG/.12),out=[],p=new T.Vector3(),d=new T.Vector3();for(let i=0;i<=n;i++){line.getPointAt(i/n,p);line.getTangentAt(i/n,d);out.push([p.x,p.z,d.x,d.z,i/n*LONG])}return out})()
export const step=s=>way[clamp(round(s/LONG*(way.length-1)),0,way.length-1)]
// How far a place lies from the way, up to three metres, and after how many.
const NET=.25,N=544,OFF=216,near=new Float32Array(2*N*N).fill(3),cell=(x,z)=>(clamp(round(x/NET)+OFF,1,N-2)*N+clamp(round(z/NET)+OFF,1,N-2))
for(const w of way)for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++){const x=round(w[0]/NET)*NET+i*NET,z=round(w[1]/NET)*NET+j*NET,d=hypot(x-w[0],z-w[1]);if(d>3)continue;const k=2*cell(x,z);if(d<near[k]){near[k]=d;near[k+1]=w[4]}}
export function toWay(x,z,out=[0,0]){
 const i=floor(x/NET),j=floor(z/NET),f=x/NET-i,g=z/NET-j;if(i<1-OFF||j<1-OFF||i>N-OFF-3||j>N-OFF-3){out[0]=3;out[1]=0;return out}
 const a=2*((i+OFF)*N+j+OFF),b=a+2*N,c=a+2,d=b+2,k=near[a]<3?a:near[b]<3?b:near[c]<3?c:d
 out[0]=mix(mix(near[a],near[b],f),mix(near[c],near[d],f),g);out[1]=near[k]<3?near[k+1]:0;return out
}
const boxes=[found.faggio.box,found.sole.box],apart=(b,x,z)=>hypot(max(b[0]-x,x-b[2],0),max(b[1]-z,z-b[3],0))
const [f,s]=boxes,passage=[f[2]-.05,min(f[1],s[1])-.4,s[0]+.05,max(f[3],s[3])+.3]
const inside=(b,x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]
// Where no tuft may stand: on what is looked at, sat on or walked over.
export const bare=[[spots.flatStone,.75],[spots.cornerSole,.7],[spots.cornerFaggio,.7],[spots.secondStone,.75],[[spots.bench[0],spots.bench[1]],1.5],[spots.tub,1],[spots.spring,1],[spots.deadTap,.5]]
export const moles=(()=>{const r=dice(8),out=[];for(const [cx,cz,n] of [[17.5,34.6,6],[27,30,7],[12,12.5,6],[30,8,8],[5,-19,6],[40,20,6],[20,-8,5]])for(let i=0;i<n;i++){const a=r()*6.3,d=.6+3.4*r(),x=cx+d*cos(a),z=cz+d*sin(a);if(toWay(x,z)[0]>1.1&&out.every(m=>hypot(m[0]-x,m[1]-z)>.7))out.push([x,z,.13+.13*r()])}return out})()
const hills=new Uint8Array(N*N);moles.forEach((m,i)=>{hills[cell(m[0],m[1])]=i+1})
const brookX=brook[0][0],pair=[0,0]
export const GATE=17.6,DAM=11.4,BASIN=12.95
const boulders=[[15.2,33.2,.95,.55,.7,.4],[25.6,37.2,.6,.34,.8,1.2],[5.4,17.4,1.25,.8,.95,2.2],[28.5,18.6,.8,.5,.65,.9],[15.5,-13.5,1.1,.7,.8,.2],[31,2,.7,.45,.9,2],[-9.6,27.5,1.3,.85,1,.7]]
const heaps=[[34.5,33.5,1.5,34],[-11.6,21.8,1.3,30],[22.5,-19,1.4,26]]
const [gateX,gateZ,gateU,gateV]=step(GATE)
const gateAt=(e,g=0)=>[gateX-gateV*e+gateU*g,gateZ+gateU*e+gateV*g]
const walls=[[gateAt(1.55,.05),gateAt(4.3,.55)],[gateAt(-1.6,.02),gateAt(-3.5,-.2)]]

// The mower goes round these. Close to the stone, wet soil and shadow.
// A little further out, a lip of longer grass, usually on the downhill side.
// Only visit the few neighbours of a sample, including at map bake time.
const edges=new Map(),bin=(x,z)=>floor(x/4)+256*floor(z/4)
function shelter(x,z,w,d,turn=0){
 const reach=max(w,d)+1.5,r=min(w,d),bed={x,z,r,u:w-r,v:d-r,c:cos(turn),s:sin(turn)}
 for(let i=floor((x-reach)/4);i<=floor((x+reach)/4);i++)for(let j=floor((z-reach)/4);j<=floor((z+reach)/4);j++){
  const k=i+256*j
  if(!edges.has(k))edges.set(k,[])
  edges.get(k).push(bed)
 }
}
for(const [x,z,w,,d,t] of boulders)shelter(x,z,w,d,t)
for(const [x,z,w] of heaps)shelter(x,z,w*1.2,w*.85)
for(const [p,q] of walls){
 const u=q[0]-p[0],v=q[1]-p[1]
 shelter((p[0]+q[0])*.5,(p[1]+q[1])*.5,hypot(u,v)*.5+.22,.22,-Math.atan2(v,u))
}
for(const p of [firstBirch,carBirch,oldBeech])shelter(...p,.23,.22)

// The short crossing from the mouth of the passage to the corner slab.
// Feet flatten the sward and carry a little mud with them until it wears off.
const [ax,az]=spots.passageHead,[bx,bz]=spots.cornerSole,dx=bx-ax,dz=bz-az
const [kx,kz]=hoses.gable[1]
// out: bare earth, fallen leaves, how green, how light.
export function cover(x,z,out=[0,0,0,1]){
 const a=cloud(x*.16,z*.16),b=noise(x*.9+5,z*.9),c=noise(x*2.7,z*2.7+9)
 const y=ground(clamp(x,...limits.x),clamp(z,...limits.z)),home=min(apart(f,x,z),apart(s,x,z)),[d,far]=toWay(x,z,pair)
 // Long folds along the contour with shorter, torn edges. Lodged grass
 // shows the pale backs of the blades, the swales keep their green.
 const fold=noise(.32*x+.21*z+1.2*b,.85*y+.29*z+.46*a),mat=smoothstep(.65*fold+.23*b+.12*c,.28,.72)
 let earth=0,leaf=0,green=.21+.46*smoothstep(a,.30,.74)+.19*(1-mat)+.075*(b-.5)
 let light=.88+.10*mat+.065*(b-.5)+.038*(c-.5)
 // Two wheel ruts become a foot's width below the stone. The shoulder
 // stays short even where the middle has grown over between the steps.
 if(d<2){
  const [px,pz,u,v,s0]=step(far),along=s0+(x-px)*u+(z-pz)*v,side=(z-pz)*u-(x-px)*v
  const one=smoothstep(along,9,15),track=abs(side+.08*(b-.5)+.04*(c-.5))
  const wheel=exp(-(((track-.69+.055*(c-.5))/.215)**2))*(.72+.34*b)*smoothstep(along,-1,3)
  const old=noise(along*.29,8),narrow=noise(along*.57,3)
  const wide=.105+.17*narrow+.065*b+.105*(c-.5),toe=abs(side+.13*(b-.5)+.07*(c-.5))
  const grown=(1-smoothstep(old,.22,.44))*smoothstep(along,GATE+1,GATE+6)*(1-smoothstep(along,LONG-22,LONG-17))
  const foot=(1-smoothstep(toe,wide*.41,wide+.26+.08*old))*(.46+.49*old+.16*c)*(1-.52*grown)
  const rim=1-smoothstep(mix(abs(track-.69),toe,one),.10,wide+.46+.38*b)
  const press=(1-smoothstep(d,1.24,1.68))*smoothstep(along,-.85,.12)*(1-smoothstep(along,LONG,LONG+.5))
  const scuff=press*rim
  earth=max(press*mix(wheel,foot,one),scuff*(.29+.17*c+.095*old))
  green=mix(green,.76+.09*b,scuff*.78)
  light*=1-scuff*(.055+.10*b)
 }
 // The projecting end of the long roof keeps a dry skirt. Below the
 // drip the thrown mud runs into the grass in tongues.
 if(home<7){
  const hood=x>s[0]-.35&&x<s[2]+.35&&z>=s[3]?(1-smoothstep(z-s[3],.2,found.sole.over.hill+.38))*(1-smoothstep(apart(s,x,s[3]),.03,.35)):0
  const drip=1-smoothstep(home,.105,.53+.33*b+.25*c)
  earth=max(earth,home<.1?1:.96*drip,hood*(.59+.23*c))
  green=mix(green,.86-.12*mat,(1-smoothstep(home,1,6))*.76)
  light*=1-.22*(1-smoothstep(home,.04,1.15))-.13*hood
 }
 const alley=apart(passage,x,z)
 if(alley<.65){
  const e=1-smoothstep(alley,0,.34+.30*b)
  earth=max(earth,(.57+.35*b+.05*c)*e);green=mix(green,.94,e);light*=1-.19*e
 }
 if(x>bx-1&&x<ax+1&&z>az-1&&z<bz+1){
  const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1)
  const crossing=hypot(x-ax-dx*t+.16*(c-.5),z-az-dz*t+.13*(b-.5))
  const wear=1-smoothstep(crossing,.075,.52+.21*b)
  earth=max(earth,wear*(.63-.31*t+.13*c));green=mix(green,.73,wear*.65);light*=1-.08*wear
 }
 // Going for water brushes down grass above the slab. The dark,
 // shorter patches die away well before the bend in the spring hose.
 if(x<bx&&x>kx&&z>bz-1.4&&z<kz+1.4){
  const t=(x-bx)/(kx-bx),side=z-mix(bz,kz,t)+.49*(b-.5)+.27*(a-.5)
  const edge=1-smoothstep(abs(side),.09,.48+.56*b)
  const wear=edge*(1-smoothstep(t,.28,.93))*smoothstep(t,0,.14)
  earth=max(earth,wear*(.19+.14*b+.15*c));green=mix(green,.80,wear*.81);light*=1-.10*wear
 }
 for(const [p,r] of bare){
  const u=x-p[0],v=z-p[1]
  if(abs(u)>r+.65||abs(v)>r+.65)continue
  const corner=p===spots.cornerSole||p===spots.cornerFaggio
  const e=corner?hypot(u,v*1.32)+.12*(b-.5)+.14*(c-.5):hypot(u,v)
  const rim=1-smoothstep(e,r*.55,corner?r*.93+.19*b:r+.45*b)
  earth=max(earth,(.8+.25*(c-.5))*rim)
 }
 const list=edges.get(bin(x,z))
 if(list)for(const stone of list){
  const u=x-stone.x,v=z-stone.z,l=u*stone.c-v*stone.s,h=u*stone.s+v*stone.c
  const dist=hypot(max(0,abs(l)-stone.u),max(0,abs(h)-stone.v))-stone.r+.12*(c-.5)
  if(dist>1.25)continue
  const foot=1-smoothstep(dist,-.12,.19+.18*c),lip=1-smoothstep(dist,.04,.48+.47*b-.18*clamp(v,-1,1))
  earth=max(earth,foot*(.63+.17*b));green=mix(green,.43+.20*c,.75*lip)
  light*=1-.19*foot-.11*lip
 }
 // The wood and what blows out of it.
 if(x<wood[2]+6){
  const clearingEdge=min(x-clearing[0],clearing[2]-x,z-clearing[1],clearing[3]-z)
  const edge=max(x-wood[2],wood[1]-z,z-wood[3],clearingEdge)+1.7*(b-.5)+.55*(c-.5)
  const under=x<limits.x[0]&&!sunny(x,z)&&z>-40?1:1-smoothstep(edge,-2.1,2.2)
  const brush=1-smoothstep(edge,0,4.9)
  leaf=max(under*(.76+.41*b),brush*(.09+.43*b+.12*c))
  if(clearingEdge>0)leaf=max(leaf,.30*smoothstep(b,.45,.8))
  light*=1-.14*brush-.12*under;green=mix(green,.8,.6*under)
 }
 const trunk=hypot(x-firstBirch[0],z-firstBirch[1])
 if(trunk<3.4)leaf=max(leaf,(1-smoothstep(trunk,.25,2.6+.65*b))*(.15+.24*c))
 const o=hypot(x-oldBeech[0],z-oldBeech[1]);if(o<6.5)leaf=max(leaf,(1-smoothstep(o,1.6,6.2))*(.55+.6*b))
 for(const [cx,cz] of birches){const e=hypot(x-cx,z-cz);if(e<6)leaf=max(leaf,.42*(1-smoothstep(e,2,6))*smoothstep(c,.35,.8))}
 const w=abs(x-brookX);if(w<4&&z<13){green=mix(green,1,1-smoothstep(w,1,3.6));earth=max(earth,.8*(1-smoothstep(w,.3,.75)));leaf*=smoothstep(w,.2,.9)}
 {const k=cell(x,z);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const m=moles[hills[k+i*N+j]-1];if(m)earth=max(earth,1-smoothstep(hypot(x-m[0],z-m[1]),m[2],m[2]+.3))}}
 out[0]=clamp(earth,0,1);out[1]=clamp(leaf*(1-.6*earth),0,1);out[2]=clamp(green,0,1);out[3]=clamp(light,0,1);return out
}

// ── Grass ────────────────────────────────────────────────────────────
// Three squares of tufts, one in the other, each larger and thinner than the
// one before. [side, how far before the eyes, how many, from where it grows
// short, where it ends]
const RINGS=phone?[[9,2.6,900,4.5,7],[24,8,1500,11,19],[60,22,1300,24,46]]:[[12,3.6,2600,6.5,9.5],[30,10,4600,14,23],[74,27,5200,30,58]]
const BLADES=phone?[5.5,1.6,700,2,4]:[7.4,2.2,2300,3.2,5.6]
// A folded run of straw may cross the seam of any of the three squares.
// Wrap its lattice, so the short and tall sides meet as the walker turns.
function swath(x,z,side){
 const cols=round(side/2.7),rows=round(side/1.55)
 const a=x*cols/side,b=z*rows/side+.34*sin(2*PI*x/side*round(side/6))+1
 const i=floor(a),j=floor(b),u=smoothstep(a-i,0,1),v=smoothstep(b-j,0,1)
 const at=(p,q)=>table[(73*(p%cols)+1571*(q%rows)+side*67)&4095]
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)
}
function lawn(r){
 const blades=[],tufts=[]
 const cards=(list,[side,off,n,a,b],share)=>{
  const first=list.length,m=Math.ceil(Math.sqrt(n))
  for(let i=0;i<n;i++){
   // One in each field of a net and not anywhere, or there would be holes.
   const x=((i%m)+r())/m*side,z=((i/m|0)+r())/m*side,q=r()
   let p,w,h,k,bend=1
   if(q<share){k=2;p=plants.stalk[[0,1,2,1,2,4,5,6,6,3,7][r()*11|0]];h=(.55+.45*r())*(p===plants.stalk[6]?.75:p===plants.stalk[0]?1.25:.95);bend=.35}
   else if(q<.36){k=1;p=plants.tuft[[1,1,7][r()*3|0]];h=p===plants.tuft[7]?.40:.25}
   else{k=0;const t=[0,2,5,3,4,6,3][r()*7|0];p=plants.tuft[t];h=t===0||t===2||t===5?.40+.14*r():.24+.08*r()}
   // Keep both seeds and every root in place. The photographs
   // with arching tips carry the high edge of a run. Flatten the rest
   // across the slope, with a few separate stems above them.
   const turn=r(),phase=r()
   w=h*p[2]/p[3]
   if(k<2){
    const stand=smoothstep(swath(x,z,side)+.21*(turn-.5),.18,.79)
    if(k===1&&p===plants.tuft[1]&&phase<.22+.32*stand){
     p=plants.tuft[7];h=.34;w=h*p[2]/p[3]
    }
    h*=(.32+.76*stand)*(.77+.40*turn)
    w*=(.74+.36*stand)*(.88+.23*phase)
    bend=1.14-.34*stand+.15*turn
   }
   list.push([[x,z,turn,phase],p,[w,h,k,bend],[side,off,a,b]])
  }
  // Exposed heads break off sooner. A pair can stand higher. The
  // jittered squares give us the neighbours for free, even at a seam.
  if(side>12)for(let i=0;i<n;i++){
   const [[x,z],,shape]=list[first+i]
   if(shape[2]===2)continue
   const col=i%m,row=floor(i/m)
   let company=0
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const j=((row+b+m)%m)*m+(col+a+m)%m
    if(j===i||j>=n)continue
    const [[u,v],,other]=list[first+j]
    if(other[2]===2)continue
    const du=abs(u-x),dv=abs(v-z),d2=min(du,side-du)**2+min(dv,side-dv)**2
    company=max(company,(1-smoothstep(d2,.12,.61))*(shape[2]===other[2]?1:.68))
   }
   shape[1]*=.53+.57*company
  }
 }
 for(const o of RINGS)cards(tufts,o,.05)
 {const [side,off,n,a,b]=BLADES,m=Math.ceil(Math.sqrt(n));for(let i=0;i<n;i++)blades.push([[((i%m)+r())/m*side,((i/m|0)+r())/m*side,r(),r()],[1240,1845,30,40],[.17+.1*r(),.17+.13*r()*(1+r()),3,1.35],[side,off,a,b]])}
 const form=(list,g)=>{
  const o=new T.InstancedBufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);o.instanceCount=list.length
  ;['spot','rect','kind','ring'].forEach((k,j)=>o.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(list.flatMap(e=>j===1?[e[1][0]/2048,e[1][1]/2048,e[1][2]/2048,e[1][3]/2048]:e[j])),4)));return o
 }
 // Two pictures through each other, in two halves so that they bend.
 const pair={position:3,normal:3,uv:2},card=heap(pair),ix=[]
 // A narrow, buried heel opens to a bent fan. The second spray is
 // lower and turns the other way, so the tips do not make a level rim.
 for(const [t,hand] of [[.2,1],[1.75,-1]]){
  const n=card.count
  for(let i=0;i<3;i++)for(const e of [-.5,.5]){
   const u=i/2,a=t+hand*u*.19,across=e*[.31,.94,1.02][i]+hand*.095*u*u
   const up=i?u*((hand>0?.97:.84)+hand*e*.18):-.105
   card.add(across*cos(a),up,across*sin(a),-sin(t),0,cos(t),e+.5,1-u)
  }
  for(let i=0;i<2;i++){const a=n+2*i;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
 }
 // Nine blades out of one root.
 const tuft=heap(pair),iy=[];for(let k=0;k<(phone?6:9);k++){const t=r()*6.3,d=.12+.5*r(),out=.35+.9*r(),x=d*cos(t),z=d*sin(t),h=.5+.5*r(),side=t+1.57+(r()-.5),n=tuft.count;for(let i=0;i<4;i++){const u=i/3;for(const e of i<3?[0,1]:[.5])tuft.add(x+out*cos(t)*u*u*.8,h*(u-.22*u*u*out),z+out*sin(t)*u*u*.8,cos(side),0,sin(side),e,0)}for(let i=0;i<2;i++){const a=n+2*i;iy.push(a,a+1,a+2,a+1,a+3,a+2)}iy.push(n+4,n+5,n+6)
  // From every third tip hangs a drop, as long as there is fog. The second
  // number of its place in the picture says which corner of it this is.
  if(k%3===0){const n=tuft.count;for(const [e,v] of [[.5,3],[0,2],[1,2],[.5,1]])tuft.add(x+out*cos(t)*.8,h*(1-.22*out),z+out*sin(t)*.8,cos(side),0,sin(side),e,v);iy.push(n,n+1,n+2,n+1,n+3,n+2)}}
 return [form(tufts,card.done(ix)),form(blades,tuft.done(iy))]
}

// ── Stones, steps, molehills ─────────────────────────────────────────
const free=(x,z,d)=>toWay(x,z)[0]>d&&boxes.every(b=>apart(b,x,z)>.6)&&!inside(passage,x,z)&&bare.every(([p,r])=>hypot(p[0]-x,p[1]-z)>r+d*.6)&&abs(x-brookX)>1
function rocks(put,ix,block){
 const r=dice(19),far=[]
 // Large ones that came down once and that everybody mows round.
 for(const [x,z,a,b,c,t] of boulders){stone(put,ix,[x,ground(x,z)+b*.28,z],[a,b,c],r,{turn:t,tilt:[(r()-.5)*.3,.12],fine:2,moss:.52,flat:.8,tone:.95});block(x,z,max(a,c)*.75,b);far.push([x,z,1.2])}
 const n=phone?170:330
 for(let i=0;i<n;i++){const x=mix(-13,56,r()),z=mix(-32,60,r()),q=r();if(!free(x,z,.75)||far.some(e=>hypot(e[0]-x,e[1]-z)<e[2]))continue
  const a=q<.7?.1+.12*r():.2+.26*r();stone(put,ix,[x,ground(x,z)+a*.10,z],[a,a*(.42+.3*r()),a*(.6+.4*r())],r,{tilt:[(r()-.5)*.5,(r()-.5)*.5],fine:a>(phone?.38:.24)?1:0,moss:r()*.75,tone:.8+.35*r(),flat:.7})}
 // In the wood they lie under moss for good.
 for(let i=0;i<(phone?26:64);i++){const x=mix(-33,-14,r()),z=mix(-18,34,r());if(!wooded(x,z)||!free(x,z,.8)||abs(x-brookX)<1.2)continue;const a=.12+.42*r()**2.2;stone(put,ix,[x,ground(x,z)+a*.12,z],[a,a*(.45+.3*r()),a*(.6+.4*r())],r,{tilt:[(r()-.5)*.5,(r()-.5)*.5],fine:a>.25?1:0,moss:.45+.5*r(),tone:.75+.3*r()})}
 // Chips and small stones beside the way, and slabs in it as steps.
 for(let s=1;s<LONG-14;s+=.11+.19*r()){const [x,z,u,v]=step(s),side=(r()<.5?-1:1)*(s<12?.6+.7*r()*r():.03+.62*r()),a=.012+.045*r()**3+(r()<.07?.05:0),p=[x-v*side,z+u*side];if(bare.some(([q,e])=>hypot(q[0]-p[0],q[1]-p[1])<e))continue
  stone(put,ix,[p[0],ground(...p)+a*.12,p[1]],[a,a*.5,a*(.6+.5*r())],r,{fine:0,tone:.8+.4*r(),moss:0})}
 for(let s=9.2;s<LONG-11;s+=.62+.75*r()){
  if(noise(s*.22,5)<.36||abs(s-GATE)<.4)continue
  // The step with the rain in it (landscape.js) needs its place for itself.
  const [x,z,u,v]=step(s),side=(r()-.5)*.24,w=.24+.16*r(),[to,list]=abs(s-BASIN)<.62?[heap(SKIN),[]]:[put,ix],px=x-v*side,pz=z+u*side,y=ground(px,pz);if(hypot(px-spots.flatStone[0],pz-spots.flatStone[1])<.9)continue
  stone(to,list,[px,y-.018,pz],[w,.05,.15+.09*r()],r,{turn:Math.atan2(u,v)+(r()-.5)*.35,tilt:[(ground(px+.3,pz)-ground(px-.3,pz))*1.0,(ground(px,pz+.3)-ground(px,pz-.3))*.75],fine:1,flat:.8,tone:.98,moss:.12*r()})
 }
 // Two slabs on edge across the way, so that the rain leaves it. Behind the
 // upper one there is always some water.
 for(const s of [DAM,24.5,46,59]){const [x,z,u,v]=step(s),n=5;for(let i=0;i<n;i++){const e=(i-(n-1)/2)*.36+(r()-.5)*.05,px=x-v*e,pz=z+u*e;stone(put,ix,[px,ground(px,pz)+.015,pz],[.19+.03*r(),.085,.045+.02*r()],r,{turn:Math.atan2(u,v)+(r()-.5)*.12,fine:1,flat:.85,tone:.9,moss:.25*r()})}}
 for(const [x,z,a] of moles){stone(put,ix,[x,ground(x,z)-.01,z],[a*1.05,a*.62,a],r,{fine:1,layer:LAYER.earth,tone:.95,flat:.95});for(let i=0;i<5;i++){const t=r()*6.3,d=a*(.9+.7*r()),e=.018+.02*r();stone(put,ix,[x+d*cos(t),ground(x+d*cos(t),z+d*sin(t))+e*.4,z+d*sin(t)],[e,e*.8,e],r,{fine:0,layer:LAYER.earth,tone:.95})}}
 // What was taken out of the meadow lies in heaps at its edge, under moss.
 for(const [cx,cz,w,m] of heaps)for(let i=0;i<m;i++){const t=r()*6.3,q=Math.sqrt(r()),d=w*q,x=cx+d*cos(t)*1.4,z=cz+d*sin(t),a=.13+.17*r();stone(put,ix,[x,ground(x,z)+(1-q)*.55*r()+a*.2,z],[a,a*.5,a*.75],r,{tilt:[(r()-.5)*.7,(r()-.5)*.7],fine:0,moss:.3+.5*r(),tone:.85+.25*r()})}
}

// ── The gate ─────────────────────────────────────────────────────────
// Where the way leaves the flat ground there was a gate once. A stub of the dry
// wall stands beside it, two faces with small stones between, slabs on top.
function wall(put,ix,from,to,high,r,{ends=[1,1]}={}){
 const d=[to[0]-from[0],to[1]-from[1]],long=hypot(...d),u=[d[0]/long,d[1]/long],turn=-Math.atan2(u[1],u[0]),on=(e,out)=>[from[0]+u[0]*e-u[1]*out,from[1]+u[1]*e+u[0]*out];let y=0
 const top=e=>high*clamp(min(ends[0]?1:.25+e*1.1,ends[1]?1:.16+(long-e)*.62),0,1)*(.90+.2*noise(e*1.7,high*9))
 // Dark earth and rubble in its heart, so that a joint is a dark line.
 for(let e=.1;e<long-.15;e+=.22){const t=top(e),[x,z]=on(e,0);if(t>.2)stone(put,ix,[x,ground(x,z)-.05+t*.42,z],[.16,t*.46,.115],r,{turn,fine:0,flat:.9,tone:.16,layer:LAYER.earth})}
 for(let row=0;y<high-.05;row++){
  const h=.06+.075*r();for(const face of [-1,1])for(let e=-.12*r();e<long;){const w=.11+.25*r()*(.5+r()),m=e+w/2;e+=w+.012;if(y+h*.6>top(m)||m>long)continue
   const [x,z]=on(m,face*(.155-.05*y)+(r()-.5)*.07),k=.66+.85*r();stone(put,ix,[x,ground(x,z)-.05+y+h/2,z],[w*.525,h*.52,.125+.05*r()],r,{cut:24,turn:turn+(r()-.5)*.16,tilt:[(r()-.5)*.09,(r()-.5)*.09],fine:phone?0:1,flat:.62,tone:k,moss:max(0,.05+.30*(y/high)+.32*(r()-.35))})}
  y+=h
 }
 for(let e=.05;e<long-.1;){const w=.30+.22*r(),m=e+w/2;e+=w*.95;const t=top(m);if(t<high*.72)continue;const [x,z]=on(m,(r()-.5)*.05);stone(put,ix,[x,ground(x,z)-.05+t+.03,z],[w*.55,.036+.014*r(),.235+.04*r()],r,{cut:22,turn:turn+(r()-.5)*.2,tilt:[(r()-.5)*.13,(r()-.5)*.13],fine:1,flat:.8,moss:.22+.42*r(),tone:.8+.3*r()})}
}
const GRAIN=[4,.45]
const post=(put,ix,x,z,high,w,lean,r)=>{
 // Split larch, silver, with a pointed head where the rain runs off.
 const y=ground(x,z),n=7,line=[],wide=[];for(let i=0;i<=n;i++){const t=i/n;line.push([x+lean[0]*t+.012*sin(t*7),y-.2+(high+.2)*t,z+lean[1]*t+.01*sin(t*9)]);wide.push(w*(1.06-.1*t)*(i===n?.35:i===n-1?.92:1))}
 tube(put,line,wide,9,LAYER.larch,(i,t)=>{const k=1.15+.55*t;return [k*1.0,k*1.62,k*2.25,t<.2?.4:t>.95?.25:0]},ix,GRAIN)
}
function gate(put,ix,block){
 const r=dice(23),at=gateAt,A=at(1.28),B=at(-1.32)
 post(put,ix,...A,1.32,.088,[.03,-.05],r);post(put,ix,...B,1.18,.08,[-.10,.05],r);block(...A,.12,1.3,true);block(...B,.12,1.2,true)
 // The wall goes on from both posts and has fallen where nobody mended it.
 const [[a0,a1],[b0,b1]]=walls
 wall(put,ix,a0,a1,1.02,r,{ends:[1,0]});wall(put,ix,b0,b1,.82,r,{ends:[1,0]})
 for(const [p,q] of [[a0,a1],[b0,b1]])for(let t=.1;t<.9;t+=.16)block(mix(p[0],q[0],t),mix(p[1],q[1],t),.24,.85)
 for(let i=0;i<20;i++){const l=i<13?a1:b1,t=r()*6.3,d=.2+1.0*r(),a=.09+.13*r(),px=l[0]+d*cos(t),pz=l[1]+d*sin(t);if(toWay(px,pz)[0]<1)continue;stone(put,ix,[px,ground(px,pz)+a*.16,pz],[a,a*.45,a*.75],r,{tilt:[(r()-.5)*.8,(r()-.5)*.8],fine:1,moss:.2+.6*r(),tone:.85+.25*r()})}
 // A loop of wire over the post, that held the gate, and an end that hangs.
 const wire=(line,w,k=.42)=>tube(put,line,line.map(()=>w),5,LAYER.larch,()=>[k*1.25,k*.78,k*.6,0],ix),y=ground(...A),n=26,loop=[]
 for(let i=0;i<=n;i++){const t=i/n*2*PI*1.06,q=.115+.012*sin(3*t);loop.push([A[0]+.028+q*cos(t),y+1.03+.055*cos(t+.6)+.006*i/n,A[1]-.045+q*sin(t)])}
 wire(loop,.0028);const h=[];for(let i=0;i<=16;i++){const t=i/16;h.push([A[0]+.14+.10*sin(t*3.1)+.03*t,y+1.07-.62*t+.09*sin(t*6.5),A[1]-.05+.10*sin(t*4.4)*t])}wire(h,.0026)
 // One of the two poles still leans in the wall, the other lies in the grass.
 const pole=(p,q,w)=>{const l=[];for(let i=0;i<=6;i++){const t=i/6;l.push([mix(p[0],q[0],t),mix(p[1],q[1],t)-.05*sin(t*PI),mix(p[2],q[2],t)])}tube(put,l,l.map((_,i)=>w*(1-.05*i)),7,LAYER.larch,()=>[1.3,2.0,2.7,.12],ix,GRAIN)},c=at(1.42,.3),e=at(-.9,1.35),g=at(-3.4,1.7)
 pole([c[0],ground(...c)+.82,c[1]],[at(2.9,1.5)[0],ground(...at(2.9,1.5))+.02,at(2.9,1.5)[1]],.042);pole([e[0],ground(...e)+.05,e[1]],[g[0],ground(...g)+.09,g[1]],.045)
}

// ── What stands higher than the grass ────────────────────────────────
// Bracken along the wood, turned copper, and the dead stalks of the summer
// where one passes them close by.
function weeds(put,ix){
 const r=dice(41),fern=(x,z,size)=>{const y=ground(x,z),n=5+(r()*3|0),t0=r()*6.3;for(let i=0;i<n;i++){const t=t0+i/n*6.3+(r()-.5)*.5,up=.75+.6*r(),p=plants.fern[[0,1,0,3,1,2][r()*6|0]],l=size*(.7+.45*r()),k=.72+.4*r();blade(put,ix,[x,y-.03,z],[cos(t),up,sin(t)],[-sin(t),0,cos(t)],[l],p,{drop:.42+.3*r(),parts:4,tone:p===plants.fern[2]?[k*.8,k*.72,k*.8]:[k*.62,k*.80,k*.74],sway:.10,beat:r()})}}
 for(let i=0;i<(phone?70:170);i++){const q=r();let x,z;if(q<.45){x=mix(-15.2,-11.8,r());z=mix(-18,20,r())}else if(q<.7){x=mix(-18,-12,r());z=mix(33.4,36,r())}else if(q<.85){x=mix(-20.4,-18.6,r());z=mix(20,34,r())}else{x=mix(-14,-8,r());z=mix(15.5,20,r())}if(free(x,z,1.2)&&noise(x*.6,z*.6)>.35)fern(x,z,.75+.45*r())}
 for(const [x,z] of [[-9.4,28.6],[-8.6,26.7],[33.2,32.9],[35.8,34.6],[23.4,-18.2],[5.3,1.0]])for(let i=0;i<3;i++)fern(x+(r()-.5)*.8,z+(r()-.5)*.8,.7+.3*r())
 // [x, z, which, how high]
 const stalk=(x,z,k,h)=>{const y=ground(x,z)-.03,p=plants.stalk[k],t=r()*3.1,lean=[(r()-.5)*.16,1,(r()-.5)*.16-.04],c=.85+.25*r();for(const e of [0,1.45])blade(put,ix,[x,y,z],lean,[cos(t+e),0,sin(t+e)],[h],p,{parts:3,tone:k===4?[c*.5,c*.78,c*.7]:[c*.8,c*.8,c*.8],sway:.07*h,beat:r()})}
 const [gx,gz]=[21.6,38.4];for(const [x,z,k,h] of [[19.75,38.7,0,1.35],[19.4,38.15,1,1.15],[20.05,37.75,2,1.05],[18.95,37.5,0,1.5],[23.1,38.6,6,.95],[22.75,37.9,1,1.2],[23.6,37.7,3,1.1],[17.2,37.2,4,.95],[16.6,36.6,1,1.2],[21.1,34.9,7,1.05],[20.4,34.2,0,1.4],[24.6,39.6,2,1.1]])stalk(x,z,k,h)
 for(let i=0;i<26;i++){const t=r()*6.3,d=1.5+5*r(),x=gx+d*cos(t),z=gz+d*sin(t)*.9;if(free(x,z,.5))stalk(x,z,[6,6,1,2,5,4][r()*6|0],.7+.5*r())}
 // At the corners of the houses, where nobody mows, they stand close.
 for(const [cx,cz,n,w] of [[4.2,-.2,16,.9],[-6.9,1.2,14,1.1],[4.6,-7.6,12,.8],[-6.6,-9.4,10,.9],[10.4,-7.2,8,.7],[6.3,2.9,6,.5]])for(let i=0;i<n;i++){const x=cx+(r()-.5)*2*w,z=cz+(r()-.5)*2*w;if(boxes.every(b=>apart(b,x,z)>.25)&&toWay(x,z)[0]>.7&&!inside(passage,x,z)&&hypot(x-spots.bench[0],z-spots.bench[1])>1.6)stalk(x,z,[1,0,2,5,1,4,7][r()*7|0],.8+.75*r())}
 // Ferns and nettle stalks in the passage keep to the foot of the walls.
 for(let i=0;i<5;i++){const z=mix(f[1]+.8,f[3]-.6,r()),x=s[0]-.17;if(ground(x,z)>-9)fern(x,z,.17+.07*r())}
}

export function make(game,skin){
 const own=[],body=(name,g,m,{solid=false,surface,cast=true}={})=>{const o=game.name(name,new T.Mesh(g,m));o.userData.solid=solid;if(surface)o.userData.surface=surface;o.castShadow=cast;o.receiveShadow=true;game.scene.add(o);own.push(o);return o}
 paint(cover)
 const [tufts,blades]=lawn(dice(3))
 for(const [n,g] of [['Tufts',tufts],['Blades',blades]]){const o=body(n+' of grass leaves',g,skin.grass,{cast:false});o.frustumCulled=false}
 const lay=(name,o,make)=>{const put=heap(SKIN),ix=[],stops=[];make(put,ix,(x,z,w,h,thin)=>stops.push([x,z,w,h]));const m=body(name,put.done(ix),skin.skin,o);for(const [x,z,w,h] of stops)game.block(x-w,z-w,x+w,z+w,0,m,-Infinity,ground(x,z)+h);return m}
 lay('Meadow stones',{surface:'stone'},rocks);lay('Old gate',{surface:'stone'},gate)
 {const put=heap(CARD),ix=[];weeds(put,ix);body('Stalks and fern leaves',put.done(ix),skin.leaf)}
 return {dispose(){for(const o of own){if(game.find(o.name)===o)game.name(o.name,null);o.removeFromParent();o.geometry.dispose()}},own}
}
export {read}
