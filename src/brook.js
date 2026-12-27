import * as T from 'three'
import {ground,pastureAt,path} from './landscape.js'
import {organ} from './flora.js'
import {V,dice,rock,merge,mesh,stuff,plant,weather} from './wildModels.js'

// Il Rivo at last has its water. It comes out from under two slabs above the
// trail, runs down the gully, crosses the tread between three flat stones and
// gathers in a small pool on the meadow before the gravel drinks it.
const {sin,cos,PI,min,max,abs}=Math,TAU=PI*2,{lerp,clamp,smoothstep}=T.MathUtils
const course=[[-29.9,11.5],[-29,11.05],[-28.1,10.7],[-27.2,10.15],[-26.2,9.82],[-25.2,9.9],[-24.1,9.96],[-23,9.86],[-21.9,10.02],[-21,9.92],[-20.5,9.9]]
export const pool={x:-19.86,z:9.84,a:1.12,b:.86,turn:.25}
const ellipse=(x,z,grow=0)=>{const c=cos(pool.turn),s=sin(pool.turn),u=(x-pool.x)*c+(z-pool.z)*s,w=(z-pool.z)*c-(x-pool.x)*s,a=Math.atan2(w,u),wob=1+.07*sin(3*a+1)+.05*sin(5*a);return Math.hypot(u/((pool.a+grow)*wob),w/((pool.b+grow)*wob))}
const line=[],spots=[]
let level=0
{
 const curve=new T.CatmullRomCurve3(course.map(([x,z])=>V(x,0,z))),n=170,len=curve.getLength()
 let y=99
 for(let i=0;i<=n;i++){
  const p=curve.getPointAt(i/n),d=curve.getTangentAt(i/n);y=min(y,ground(p.x,p.z)-.05)
  line.push({x:p.x,z:p.z,dx:d.x,dz:d.z,s:i/n*len,y,half:.2+.07*sin(i*.37)+.035*sin(i*.83+2)+.09*smoothstep(i/n,.55,1)})
 }
 // The steep reach falls from pool to pool rather than like a chute.
 const sills=[.5,1.02,1.9,2.36,3.1,3.95,4.35,5.3,6.1,7],at=s=>line[min(n,max(0,Math.round(s/len*n)))].y
 for(const o of line){
  const k=sills.findIndex(v=>v>o.s),a=k<0?len:sills[k],b=k<0?len:sills[k+1]??len,u=smoothstep(o.s,a-.2,a)
  o.stair=lerp(o.y,lerp(at(a),at(b),u),(.2+.22*abs(sin(k*2.3)))*(1-smoothstep(o.s/len,.62,.8)))
 }
 for(const [i,o] of line.entries()){const a=line[i-1];o.y=min(o.stair,a?.y??9);o.run=a?a.run+Math.hypot(o.s-a.s,a.y-o.y):0}
 for(const [i,o] of line.entries()){const a=line[max(0,i-1)],b=line[min(n,i+1)];o.fall=clamp((a.y-b.y)/max(.01,b.s-a.s),0,1.4)}
 // How long the water has been on its way, and how much white it still carries
 // from the last fall. What drifts on it is drawn in that time, so nothing
 // tears however long the water has been running.
 for(const [i,o] of line.entries()){
  const a=line[i-1],swift=o.swift=[-2,-1,0,1,2].reduce((v,k)=>v+line[clamp(i+k,0,n)].fall/5,0)
  o.time=a?a.time+(o.run-a.run)/(.42+1.1*swift):0
  o.froth=max(smoothstep(o.swift,.40,.92),a?a.froth*Math.exp((a.run-o.run)/.42):0)
 }
 let rim=99;for(let a=0;a<TAU;a+=.2)rim=min(rim,ground(pool.x+cos(a)*1.25,pool.z+sin(a)*1.05));level=rim-.035
 for(const o of line)o.y=max(o.y,level+.001)
}
const boxed=(x,z)=>x>-30.7&&x<-18.4&&z>8.5&&z<12.4
function nearest(x,z){let best=null,d=1e9;for(const o of line){const q=(o.x-x)**2+(o.z-z)**2;if(q<d){d=q;best=o}}return [best,Math.sqrt(d)]}
// Hollows of the tread where it runs level, worn by boots. Rain stands in them.
// On the slopes it only runs off.
const puddles=[[-19.6,5.95,.42,.3,.5],[-18.35,6.2,.5,.33,.2],[-13.2,6.45,.38,.27,-.4],[-13.8,30.8,.4,.26,-.3],[-11.6,30.6,.46,.29,.5],[-.4,24.3,.4,.27,1.2]].map(([x,z,a,b,turn])=>({x,z,a,b,turn}))
for(const o of puddles){o.low=99;const c=cos(o.turn),s=sin(o.turn);for(let a=0;a<TAU;a+=.3){const u=o.a*1.25*cos(a),w=o.b*1.25*sin(a);o.low=min(o.low,pastureAt(o.x+u*c-w*s,o.z+u*s+w*c))}}
const dish=(o,x,z)=>{const c=cos(o.turn),s=sin(o.turn),u=(x-o.x)*c+(z-o.z)*s,w=(z-o.z)*c-(x-o.x)*s,a=Math.atan2(w,u);return Math.hypot(u/o.a,w/o.b)/(1+.12*sin(3*a+o.x)+.07*sin(5*a))}
// The bed the terrain is lowered to. Undisturbed ground comes back unchanged.
export function bed(x,z,y=pastureAt(x,z)){
 if(boxed(x,z)){
  const e=ellipse(x,z)
  if(e<1.35){const h=e<1?level-.03-.2*(1-e*e):lerp(level-.03,y,smoothstep(e,1,1.35));y=min(y,h)}
  const [o,d]=nearest(x,z)
  if(d<o.half+.4){const h=d<o.half?o.y-.03-.085*(1-(d/o.half)**2):lerp(o.y-.03,y,smoothstep(d,o.half,o.half+.4));y=min(y,h)}
 }
 for(const o of puddles){if(abs(x-o.x)>.8||abs(z-o.z)>.8)continue;const e=dish(o,x,z);if(e<1.6)y=min(y,lerp(o.low-.045*(1-smoothstep(e,.1,1.1)),y,smoothstep(e,.8,1.6)))}
 return y
}
// The pasture is made of triangles. This is the height that is really seen.
const cell=16/72,nodes=new Map()
const node=(i,j)=>{const k=i*4096+j;let y=nodes.get(k);if(y===undefined)nodes.set(k,y=bed(i*cell,j*cell));return y}
function lying(x,z){
 const i=Math.floor(x/cell),j=Math.floor(z/cell),s=x/cell-i,t=z/cell-j
 return s+t<=1?(1-s-t)*node(i,j)+s*node(i+1,j)+t*node(i,j+1):(s+t-1)*node(i+1,j+1)+(1-s)*node(i,j+1)+(1-t)*node(i+1,j)
}
for(const o of puddles){o.floor=lying(o.x,o.z);o.rim=max(o.floor+.02,min(o.low-.004,o.floor+.05))}

export function brook({scene}){
 const pasture=scene.getObjectByName('Bocchetta · Upper pasture'),{x:px,z:pz}=pool
 const wetland=(x,z)=>boxed(x,z)?min((ellipse(x,z)-1)*.9,(([o,d])=>d-o.half)(nearest(x,z))):9
 // ── Bed ──
 pasture.traverse(m=>{
  if(m.name==='Piedmont pasture'){
   const g=m.geometry,{position:p,color:c,bank:b,normal:n,lean:l0}=g.attributes
   let any=false
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);if(x>2||x<-31||z<4||z>32)continue
    const near=wetland(x,z),damp=min(...puddles.map(o=>abs(x-o.x)<1&&abs(z-o.z)<1?dish(o,x,z):9))
    if(near>.62&&damp>1.7)continue
    any=true
    p.setY(i,bed(x,z,p.getY(i)))
    const e=.12,dx=bed(x+e,z)-bed(x-e,z),dz=bed(x,z+e)-bed(x,z-e),l=Math.hypot(dx,2*e,dz);n.setXYZ(i,-dx/l,2*e/l,-dz/l)
    // The snow thins toward the water, and leans that way as it does.
    const thin=(k,u=0,v=0)=>{const y=b.getY(i);l0.setXY(i,l0.getX(i)*k+y*u,l0.getY(i)*k+y*v);b.setY(i,y*k)}
    if(near<.62){const dry=(x,z)=>smoothstep(wetland(x,z),-.05,.34),k=1-smoothstep(near,-.05,.34);c.setX(i,max(c.getX(i),k));c.setZ(i,c.getZ(i)*(1-.56*k));thin(1-k,(dry(x+e,z)-dry(x-e,z))/(2*e),(dry(x,z+e)-dry(x,z-e))/(2*e));b.setZ(i,min(1,b.getZ(i)))}
    if(damp<1.4)thin(.4)
   }
   if(any)for(const a of [p,c,b,n,l0])a.needsUpdate=true
  }
  // Grass and leaves that stood where the water now runs.
  if(m.name==='Meadow · Canopy'){
   const {position:p,flex}=m.geometry.attributes,{index}=m.geometry;let last=0,any=false
   for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),x=p.getX(a),z=p.getZ(a)
    if(!boxed(x,z))continue
    let gone=false
    for(let k=0;k<3&&!gone;k++){const j=index.getX(i+k);if(flex.getX(j)===0&&p.getY(j)<ground(p.getX(j),p.getZ(j))+.12&&wetland(p.getX(j),p.getZ(j))<.07)gone=true}
    if(gone){const v=index.getX(i);index.setX(i+1,v);index.setX(i+2,v);any=true}
   }
   if(any)index.needsUpdate=true
  }
  if(['Lichened gneiss','Brook gravel','Hand-set schist'].includes(m.name)&&m.isInstancedMesh){
   const q=new T.Matrix4();let any=false
   for(let i=0;i<m.count;i++){m.getMatrixAt(i,q);const x=q.elements[12],z=q.elements[14];if(!boxed(x,z)||wetland(x,z)>.3)continue;q.elements[13]+=bed(x,z)-pastureAt(x,z);m.setMatrixAt(i,q);any=true}
   if(any)m.instanceMatrix.needsUpdate=true
  }
  if(m.name==='Beech leaf windrows'){
   // What falls in, floats. The rest of the drift keeps to the banks.
   const p=m.geometry.attributes.position
   for(let i=0;i<p.count;i+=7){const x=p.getX(i+6),z=p.getZ(i+6);if(!boxed(x,z)||wetland(x,z)>.02)continue;const y=ellipse(x,z)<.96?level+.002:-40,d=y-pastureAt(x,z);for(let k=0;k<7;k++)p.setY(i+k,p.getY(i+k)+d)}
   p.needsUpdate=true
  }
 })
 // ── Stones ──
 const r=dice(61),stones=[],moss=new T.Color(0x5c6b2a)
 const lay=(x,z,size,seed,o={},lift=.4)=>{
  const g=rock(seed,size,{detail:3,color:[0x6f6f69,0x7d776a,0x66696a,0x807b70][seed%4],...o}),h=g.boundingBox.max.y,y=bed(x,z)
  g.rotateY(o.yaw??r(0,TAU));g.translate(x,y-h*lift+(o.up||0),z)
  // Green on the shoulders, black where the water has licked it.
  const p=g.attributes.position,c=g.attributes.color,n=g.attributes.normal,[w]=nearest(x,z),top=ellipse(x,z)<1.4?level:w.y
  for(let i=0;i<p.count;i++){const wet=1-smoothstep(p.getY(i),top+.01,top+.055),green=smoothstep(n.getY(i)+.4*sin(p.getX(i)*31+p.getZ(i)*27),.5,1.1)*(o.bare?.12:.7)*(1-wet);c.setXYZ(i,lerp(c.getX(i),moss.r,green)*(1-.5*wet),lerp(c.getY(i),moss.g,green)*(1-.46*wet),lerp(c.getZ(i),moss.b,green)*(1-.42*wet))}
  stones.push(g)
 }
 lay(-29.98,11.28,[.44,.2,.34],1,{flat:.7,yaw:.4},.12);lay(-30.1,11.82,[.36,.26,.3],2,{},.25);lay(-29.72,11.62,[.3,.12,.24],3,{flat:.6},-.25)
 for(let i=6;i<line.length;i+=5){
  const o=line[i],k=o.fall>.3?1:.7
  for(const s of [-1,1])if(r()<.83){const d=o.half+r(.0,.13),e=r(.07,.17)*k;if(ellipse(o.x,o.z)<1.05||abs(path(o.x-o.dz*s*d,o.z+o.dx*s*d))<.42)continue;lay(o.x-o.dz*s*d,o.z+o.dx*s*d,[e,e*r(.5,.75),e*r(.7,1.1)],i+s+3,{},r(.25,.45))}
  if(o.fall>.36&&i%10<5)lay(o.x+o.dz*r(-.08,.08),o.z,[.13,.075,.09],i+40,{yaw:Math.atan2(o.dx,o.dz)},.2)
 }
 // Three worn steps in the tread, clean in the middle.
 const ford=line.reduce((a,o)=>path(o.x,o.z)<path(a.x,a.z)?o:a)
 for(const [k,j] of [[-.33,0],[.02,1],[.36,2]])lay(ford.x-ford.dz*k+.05*(j-1),ford.z+ford.dx*k,[.19,.075,.15],70+j,{flat:.55,bare:true,yaw:j*1.1+.4,color:0x85817a},j===1?-.35:.05)
 for(let a=0;a<TAU;a+=.36){const k=1.02+r(-.03,.13),c=cos(pool.turn),s=sin(pool.turn),u=pool.a*k*cos(a),w=pool.b*k*sin(a),x=px+u*c-w*s,z=pz+u*s+w*c,e=r(.07,.19);if(a>2.6&&a<3.5||r()<.2)continue;lay(x,z,[e,e*r(.45,.75),e*r(.7,1.1)],Math.round(a*30)+100,{},r(.3,.5))}
 const banks=mesh(merge(stones),stuff.ledge,'Brook stones');banks.userData.surface='stone';scene.add(banks)
 // Gravel, sorted by the current: coarse in the fall, fine in the pool.
 const base=pasture.children.find(o=>o.name==='Brook gravel'),fine=new T.InstancedMesh(base.geometry,base.material,430),h=new T.Object3D(),tone=new T.Color()
 for(let i=0;i<430;i++){
  let x,z,e
  if(i<250){const o=line[r(4,line.length-1)|0],k=r(-1.05,1.05)*o.half;x=o.x-o.dz*k+r(-.03,.03);z=o.z+o.dx*k;e=r(.014,.045)*(o.fall>.3?1.4:1)}
  else{const a=r(0,TAU),k=Math.sqrt(r())*1.12;x=px+cos(a)*pool.a*k;z=pz+sin(a)*pool.b*k;e=r(.012,.036)}
  h.position.set(x,bed(x,z)+e*.12,z);h.rotation.set(r(-.3,.3),r(0,TAU),r(-.3,.3));h.scale.set(e,e*r(.4,.7),e*r(.7,1.2));h.updateMatrix();fine.setMatrixAt(i,h.matrix)
  fine.setColorAt(i,tone.setHSL(r(.06,.13),r(.03,.2),r(.42,.8)))
 }
 fine.name='Washed gravel';fine.receiveShadow=true;fine.userData.soft=true;fine.computeBoundingSphere();scene.add(fine)
 // ── Sedge, brooklime and marsh marigold ──
 const banksward=organ(r),blooms=[],bloomed=[]
 for(let i=0;i<34;i++){
  let x,z
  if(i<20){const o=line[12+i*7|0],s=i%2?1:-1,d=o.half+r(.08,.2);x=o.x-o.dz*s*d;z=o.z+o.dx*s*d}else{const a=(i-20)/14*TAU+r(-.1,.1);x=px+cos(a)*pool.a*1.16;z=pz+sin(a)*pool.b*1.18}
  if(path(x,z)<.7)continue
  const y=bed(x,z)-.01
  if(i%3===2){for(let j=0;j<9;j++)banksward.leaf([x+r(-.05,.05),y,z+r(-.05,.05)],r(0,TAU),r(.04,.075),r(.02,.034),r(.03,.075),[0x5a7f35,0x4c7030,0x6a8a3c][j%3],'heart',.06);if(blooms.length<7)blooms.push([x,y,z])}
  else for(let j=0;j<16;j++)banksward.leaf([x+r(-.035,.035),y,z+r(-.035,.035)],r(0,TAU),r(.05,.15),r(.0022,.0036),r(.12,.3),[0x7f8f3e,0x6d8137,0x94974a][j%3],'needle',.35)
 }
 const sward=mesh(banksward.geometry(),stuff.leaf,'Brookside sedge leaflet',false);scene.add(sward)
 for(const [i,[x,y,z]] of blooms.entries())for(let j=0;j<2;j++){const g=plant('marigold',i*2+j);g.rotateY(r(0,TAU));g.translate(x+r(-.05,.05),y,z+r(-.05,.05));bloomed.push(g)}
 const gold=mesh(merge(bloomed),stuff.leaf,'Caltha palustris flowers',false);scene.add(gold)
 // ── Water ──
 // Past the edge the sheet lies on the ground as a wet film, so there is no
 // rim: standing water, a dark band, then dry earth.
 const xyz=[],data=[],flow=[],idx=[]
 const point=(x,y,z,fall,s,froth,time=0,k=0,veil=1)=>{xyz.push(x,y,z);data.push(y-lying(x,z),fall,s,froth);flow.push(time,k,veil)}
 const net=(row,rows,cols,loop)=>{for(let i=1;i<rows;i++)for(let j=0;j<(loop?cols:cols-1);j++){const a=row+(i-1)*cols+j,b=row+(i-1)*cols+(j+1)%cols;if(loop)idx.push(a,b,a+cols,b,b+cols,a+cols);else idx.push(a,b,a+cols,b,b+cols,a+cols)}}
 {const J=14,last=line.findIndex(o=>ellipse(o.x,o.z)<.8),rows=(last-1)*2+1,mid={}
  for(let r=0;r<rows;r++){
   const a=line[r>>1],b=line[min(last,(r+1)>>1)];for(const k in a)mid[k]=(a[k]+b[k])/2
   const W=mid.half+.24,o=mid,veil=smoothstep(r,0,5)*smoothstep(ellipse(o.x,o.z),.82,1.12)
   for(let j=0;j<=J;j++){const k=2*j/J-1;point(o.x-o.dz*k*W,o.y-.012*k*k*o.fall,o.z+o.dx*k*W,o.swift,o.run,o.froth,1+o.time,k*W,veil*(1-smoothstep(abs(k),.7,.99)))}
  }
  net(0,rows,J+1,false)}
 const round=(o,level,fall,reach,R,A)=>{const row=xyz.length/3,c=cos(o.turn),s=sin(o.turn);for(let i=0;i<=R;i++)for(let j=0;j<A;j++){const a=j/A*TAU,k=i/R*reach,u=o.a*k*cos(a),w=o.b*k*sin(a);point(o.x+u*c-w*s,level,o.z+u*s+w*c,fall,0,0,0,0,1-smoothstep(i/R,.6,1))}net(row,R+1,A,true)}
 round(pool,level,0,1.6,20,60)
 for(const o of puddles)round(o,o.floor,-1-(o.rim-o.floor),1.9,12,36)
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('water',new T.Float32BufferAttribute(data,4));g.setAttribute('flow',new T.Float32BufferAttribute(flow,3));g.setAttribute('normal',new T.Float32BufferAttribute(xyz.map((_,i)=>i%3===1?1:0),3));g.setIndex(idx)
 // tide is the clock turned back every 1280 seconds. Everything that drifts
 // goes by fifths of it, and the noise repeats after 256 cells, so the turn is
 // never seen and the numbers stay small enough to be exact.
 const uniforms={clock:{value:0},tide:{value:0},fill:{value:0},above:{value:null},clear:{value:0},air:{value:new T.Color()},rain:{value:0},rings:{value:Array.from({length:8},()=>new T.Vector4(0,0,-99,0))},uSnow:weather.snow}
 const m=new T.MeshStandardMaterial({color:0x39453a,roughness:.07,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 m.customProgramCacheKey=()=>'alpe/brook'
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader='attribute vec4 water;attribute vec3 flow;uniform float fill;varying vec4 vWater;varying vec3 vFlow;varying vec3 at;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vWater=water;vFlow=flow;
   if(water.y<0.){float rise=-(water.y+1.)*fill;transformed.y+=rise;vWater.x+=rise-.001;vWater.y=-1.;}
   transformed.y+=max(0.,.006-vWater.x);
   at=transformed;`)
  s.fragmentShader=`varying vec4 vWater;varying vec3 vFlow;varying vec3 at;uniform float clock,tide,rain,uSnow,fill;uniform vec3 air;uniform samplerCube above;uniform float clear;uniform vec4 rings[8];
  float wHash(vec2 p){p=mod(p,256.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float wNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wHash(i),wHash(i+vec2(1,0)),f.x),mix(wHash(i+vec2(0,1)),wHash(i+vec2(1,1)),f.x),f.y);}
  // Detail finer than a pixel becomes its own average, never glitter.
  float grain(vec2 p){vec2 w=fwidth(p);return mix(wNoise(p),.5,smoothstep(.32,.85,max(w.x,w.y)));}
  float swell(vec2 p,float fall){float h=0.;
   if(vFlow.x==0.)h= .5*wNoise(at.xz*7.+vec2(tide*.4,-tide*.2))+.3*wNoise(at.xz*15.-vec2(tide*.6,tide*.4));
   // Ripples that ride along, and others that stand behind the stones.
   else h=(.42*grain(p*vec2(4.,15.))+.26*grain(vec2(p.x*9.,p.y*31.+3.))+.32*grain(vec2(vWater.z*11.,p.y*13.)+.8*wNoise(vec2(tide*1.4,vWater.z*3.))))*(1.+1.4*fall);return h;}
  \n`+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   vec2 lane=vec2(vFlow.x-tide,vFlow.y);float fall=max(0.,vWater.y);
   float hgt=swell(lane,fall)*(vWater.y<0.?.0012:vFlow.x==0.?.0046:.0056);
   for(int i=0;i<8;i++){float age=clock-rings[i].z;if(age<0.||age>2.6)continue;float d=distance(at.xz,rings[i].xy),front=age*.52;
    hgt+=rings[i].w*.006*sin((d-front)*70.)*exp(-abs(d-front)*17.)*exp(-age*1.7);}
   if(rain>.01){vec2 c=floor(at.xz*9.),f=fract(at.xz*9.)-.5;float ph=fract(tide*1.4+wHash(c)*7.);vec2 o=(vec2(wHash(c+3.),wHash(c+9.))-.5)*.6;float d=length(f-o);hgt+=rain*.0014*sin((d-ph*.6)*42.)*exp(-abs(d-ph*.6)*13.)*(1.-ph);}
   vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),A=cross(dy,normal),B=cross(normal,dx);float det=dot(dx,A);
   float far=clamp(2.2/length(vViewPosition),.12,1.);
   normal=normalize(abs(det)*normal+sign(det)*(dFdx(hgt)*A+dFdy(hgt)*B)*far);`)
  .replace('#include <opaque_fragment>',`
   float depth=vWater.x;
   // The edge follows every crumb of the bank.
   depth+=((wNoise(at.xz*13.)-.5)*.018+(grain(at.xz*41.)-.5)*.012)*(1.-smoothstep(.02,.05,abs(depth)));
   float soak=smoothstep(-.06,-.002,depth),stand=smoothstep(-.001,.013,depth);if(soak<.01)discard;
   vec3 view=normalize(vViewPosition);float facing=clamp(dot(normal,view),0.,1.),fres=(.05+.93*pow(1.-facing,3.9))*(1.-.72*smoothstep(.12,.6,vWater.y));
   vec3 up=inverseTransformDirection(reflect(-view,normal),viewMatrix);
   vec2 vault=up.xz/max(.22,up.y)*1.15+at.xz*.21;float gaps=smoothstep(.34,.62,wNoise(vault*1.7)*.7+wNoise(vault*4.3)*.3);
   vec3 mirror=air*mix(vec3(.2,.22,.17),vec3(1.08,1.14,1.18),(vFlow.x==0.?gaps:.3+.5*gaps)*smoothstep(-.1,.5,up.y));
   if(clear>0.)mirror=mix(mirror,min(textureCube(above,vec3(up.x,max(.03,up.y),up.z)).rgb,vec3(2.4)),clear);
   float foam=0.,lay=0.;
   if(vFlow.x!=0.){
    // White threads down the fall, and at its foot froth that breaks into
    // strings and rides away.
    float y=lane.y+.07*wNoise(vec2(lane.x*2.4,lane.y*6.))+.024*wNoise(vec2(lane.x*6.2,lane.y*19.)),steep=smoothstep(.34,.9,fall);
    float strands=.40*grain(vec2(lane.x*3.,y*27.))+.34*grain(vec2(lane.x*6.4+7.,y*61.))+.26*grain(vec2(lane.x*13.,y*127.));
    vec2 q=vec2(vWater.z*17.,y*19.)+vec2(-tide*2.2,0.)+1.3*vec2(wNoise(vec2(lane.x*3.,y*9.)),wNoise(vec2(lane.x*3.4+5.,y*8.)));
    float boil=.55*grain(q)+.45*grain(q*3.+3.);
    // It keeps to the middle and frays against the stones on either side.
    lay=vWater.w*(1.-smoothstep(.05,.30,abs(vFlow.y)+.24*(wNoise(vec2(vWater.z*9.,vFlow.y*7.+tide*.6))-.5)+.10*(strands-.5)));
    // The sheet is glass where it slides over the sill and tears lower down.
    foam=mix(smoothstep(.80-.42*lay,1.04-.30*lay,boil),smoothstep(.40,.74,strands)*(.25+.75*lay)*.8+.13*lay,steep)*smoothstep(.03,.3,lay)*stand;}
   // Clear water over dark silt: it swallows light as it deepens.
   float body=1.-exp(-max(0.,depth)*7.5);body=.16*smoothstep(.0,.014,depth)+.62*body;
   // Sunlight gathered by the ripples runs over the bed.
   vec2 net=vFlow.x==0.?at.xz*8.+vec2(tide*.4,tide*.2):vec2(lane.x*4.6,lane.y*19.);
   float web=pow(1.-abs(2.*wNoise(net+.5*wNoise(net*2.))-1.),6.)*(1.-smoothstep(.05,.3,depth)*.6)*(1.-smoothstep(.12,.45,vWater.y));
   vec3 sunlit=reflectedLight.directDiffuse/max(vec3(.02),diffuseColor.rgb);
   float glint=web*.16*min(1.,sunlit.g),opacity=clamp(1.-(1.-body)*(1.-fres)*(1.-foam*.86)*(1.-glint),.02,.985);
   vec3 lightOut=air*vec3(.034,.042,.03)*body*(1.-fres)+mirror*fres*(1.-.8*foam)+(vec3(.62,.67,.67)*air+sunlit*.10)*foam+sunlit*web*.1*(1.-foam)+reflectedLight.directSpecular*.8*(1.-.85*smoothstep(.12,.5,vWater.y));
   float ice=smoothstep(.45,.95,uSnow)*(1.-smoothstep(.018,.05+.03*wNoise(at.xz*9.),depth))*(1.-foam);
   lightOut=mix(lightOut,air*(.62+.3*wNoise(at.xz*22.))*opacity,ice*.85);opacity=max(opacity*(1.-.2*ice),ice*.86);
   // Damp earth beside the water: dark, with a low sheen.
   float film=.5*soak*soak*(1.-.6*smoothstep(.3,.9,uSnow));if(vFlow.x==0.)film*=smoothstep(.0,.75,vFlow.z*1.5-.5*wNoise(at.xz*6.));
   float veil=vFlow.z*(vWater.y<0.?smoothstep(.02,.2,fill):1.);
   lightOut=mix(film*air*vec3(.03,.028,.022)+mirror*fres*.12*soak,lightOut,stand)*veil;opacity=mix(film,opacity,stand)*veil;
   if(opacity<.004)discard;
   outgoingLight=lightOut/opacity;diffuseColor.a=opacity;
   #include <opaque_fragment>`)
 }
 const surface=mesh(g,m,'liquid of the brook',false);surface.frustumCulled=true;surface.renderOrder=3;scene.add(surface)
 let ring=0
 // What the pool sees when it looks up. Taken one side at a time, and only
 // when somebody is near and the light has changed.
 const vault=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:false,minFilter:T.LinearFilter}),eye=new T.CubeCamera(.12,230,vault);let side=-1,known='',hold=0
 eye.position.set(px,level+.32,pz);scene.add(eye);uniforms.above.value=vault.texture
 function reflect(dt,sky,near,renderer){
  if(side<0){
   if(!near||(hold-=dt)>0)return;hold=.7
   const now=[sky.day,sky.index,sky.night,sky.rain,sky.fog,Math.round(sky.snow*4),Math.round((sky.daylight||0)*6),Math.round(scene.fog.color.g*24)].join();if(now===known)return
   known=now;side=0;if(eye.coordinateSystem!==renderer.coordinateSystem){eye.coordinateSystem=renderer.coordinateSystem;eye.updateCoordinateSystem()}eye.updateMatrixWorld(true)
  }
  if(side===3)side++ // nothing looks down
  const old=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate,off=[surface,...scene.children.filter(o=>o.isPoints||o.userData.touch==='weather')].filter(o=>o.visible)
  for(const o of off)o.visible=false
  try{renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(vault,side);renderer.render(scene,eye.children[side])}
  finally{renderer.setRenderTarget(old);renderer.shadowMap.needsUpdate=shadow;for(const o of off)o.visible=true}
  if(++side>5){side=-1;uniforms.clear.value=max(.01,uniforms.clear.value)}
 }
 // Where the water stands or runs under a point, or null on dry ground.
 const out={y:0,fx:0,fz:0,depth:0,pool:false}
 function at(x,z){
  if(boxed(x,z)){
   const e=ellipse(x,z)
   if(e<1.02){out.y=level;out.depth=level-bed(x,z);out.pool=true;const k=.05*max(0,-(x-px)/pool.a);out.fx=k;out.fz=0;return out}
   const [o,d]=nearest(x,z)
   if(d<o.half+.02){out.y=o.y;out.depth=o.y-bed(x,z);out.pool=false;const v=(.34+.55*o.fall)*(1-.6*(d/o.half)**2);out.fx=o.dx*v+(o.x-x)*.5;out.fz=o.dz*v+(o.z-z)*.5;return out}
  }
  if(uniforms.fill.value>.15)for(const o of puddles)if(abs(x-o.x)<.7&&abs(z-o.z)<.7&&dish(o,x,z)<.98){out.y=o.floor+(o.rim-o.floor)*uniforms.fill.value;out.depth=max(.004,out.y-bed(x,z));out.pool=true;out.fx=out.fz=0;return out}
  return null
 }
 const seen=scene.fog,blue=new T.Color(0x9db4c4)
 return {at,reflect,line,pool,puddles,ford,level,surface,gold,sward,uniforms,wetland,
  ring(x,z,power=1){const q=uniforms.rings.value[ring=(ring+1)%8];q.set(x,z,uniforms.clock.value,power)},
  sync(sky){gold.visible=sky.index===2;sward.visible=sky.snow<.5},
  tick(dt,t,sky){
   uniforms.clock.value=t;uniforms.tide.value=t%1280;const u=uniforms
   if(u.clear.value)u.clear.value=min(1,u.clear.value+dt*1.4)
   u.fill.value+=((sky.rain?1:sky.flakes||sky.snow>.5?0:.0)-u.fill.value)*(sky.rain?min(1,dt*.25):min(1,dt*.004))
   u.rain.value=sky.rain?1:0
   u.air.value.copy(seen.color).lerp(blue,.55).multiplyScalar(sky.night?.32:sky.rain||sky.fog?.74:.86)
  }}
}
