// Larch cut for the stove: split logs stacked between stakes, and rounds that
// still wait for the axe. One geometry in the colours of the splitting block.
import * as T from 'three'

const {PI,sin,cos,sqrt,min,max,hypot}=Math,TAU=PI*2
const smooth=(x,a,b)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

export function cordwood(seed=61){
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=(a,b)=>a+(b-a)*rand()
 const pos=[],nor=[],uv=[],col=[],ink=new T.Color(),paint=new T.Color()
 const put=(p,n,u,c)=>{pos.push(...p);nor.push(...n);uv.push(u[0]/1024,1-u[1]/1024);col.push(...c)}
 const face=(P,N,U,C)=>{for(const i of P.length===4?[0,1,2,0,2,3]:[0,1,2])put(P[i],N[i]||N[0],U[i],C[i])}

 // One log along z. from..to is the part of the round that is left, so the
 // same call gives a round, a half or a quarter. (cx,cy) is the heart of it.
 function log({cx,cy,z0,z1,R,from=0,to=TAU,tone=1,shade=()=>1}){
  const whole=to-from>TAU-.01,n=whole?14:max(4,Math.round((to-from)/.36)),id=Math.floor(rand()*4),k=rand()*9,slide=rand()*140,taper=r(.965,1.0),lean=r(-.012,.012),lift=r(-.007,.007)
  const wob=a=>R*(1+.035*sin(3*a+k)+.022*sin(5*a-k*1.7)+.012*sin(9*a+k))
  const at=(a,e,s=1)=>{const w=wob(a)*s*(e?1:taper);return [cx+w*cos(a)+(e?0:lean),cy+w*sin(a)+(e?0:lift),e?z1:z0]}
  const bark=paint.setRGB(1,.955,.9).multiplyScalar(tone*r(.72,1)).toArray(),old=rand(),heart=paint.setRGB(1,.93-.1*old,.84-.2*old).multiplyScalar(tone*r(.72,1.0)).toArray()
  // Ends that have seen a winter are grey, and no two saw cuts age alike.
  const age=rand()**.8,end=paint.setRGB(1-.34*age,.96-.1*age,.86+.3*age).multiplyScalar(tone*r(.66,1)).toArray()
  const lit=(c,p,nx,ny)=>{const v=shade(p,nx,ny);return [c[0]*v,c[1]*v,c[2]*v]}
  const ring=[];for(let i=0;i<=n;i++)ring.push(from+(to-from)*i/n)
  // Bark, in three lengths so that it can darken towards the inside.
  const cut=[0,.18,.82,1],mid=(a,t)=>{const p=at(a,0),q=at(a,1);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t]}
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
   const [a,b]=[ring[i],ring[i+1]],[s,t]=[cut[j],cut[j+1]],P=[mid(a,s),mid(b,s),mid(b,t),mid(a,t)],N=[a,b,b,a].map(x=>[cos(x),sin(x),0])
   const u=x=>5+x/TAU*502,w=x=>5+x*330+slide
   face(P,N,[[u(a),w(s)],[u(b),w(s)],[u(b),w(t)],[u(a),w(t)]],P.map((p,h)=>lit(bark,p,N[h][0],N[h][1])))
  }
  // The faces the axe left run along the grain and are never quite flat.
  if(!whole)for(const [a,way] of [[from,1],[to,-1]]){
   const nx=sin(a)*way,ny=-cos(a)*way,bow=r(-.05,.07)*R
   const strip=[0,.5,1].map(s=>[0,1].map(e=>{const p=at(a,e,s);return [p[0]+(s===.5?bow*nx:0),p[1]+(s===.5?bow*ny:0),p[2]]}))
   for(let s=0;s<2;s++){
    const [A,B]=[strip[s],strip[s+1]],P=way>0?[A[0],B[0],B[1],A[1]]:[A[0],A[1],B[1],B[0]],q=[7+s*150+id*60,7+s*150+150+id*60],U=way>0?[[q[0],524],[q[1],524],[q[1],1010],[q[0],1010]]:[[q[0],524],[q[0],1010],[q[1],1010],[q[1],524]]
    const e=(s?1:-1)*bow/(R*.5)*way,m=hypot(1,e),N=[[(nx-e*cos(a))/m,(ny-e*sin(a))/m,0]]
    face(P,N,U,P.map(p=>lit(heart,p,nx,ny)))
   }
  }
  // Both ends show the same rings, each piece at its own place in the round.
  const ex=608+192*(id%2),ey=608+192*(id>>1),spot=(p,h)=>[ex+90*(p[0]-h[0])/(R*1.08),ey+90*(p[1]-h[1])/(R*1.08)]
  for(const e of [0,1]){
   const h=[cx+(e?0:lean),cy+(e?0:lift),e?z1:z0]
   for(let i=0;i<n;i++){const p=at(ring[i],e),q=at(ring[i+1],e),P=e?[h,p,q]:[h,q,p];face(P,[[0,0,e?1:-1]],P.map(o=>spot(o,h)),P.map(o=>lit(end,o,0,0)))}
  }
 }

 // Drop pieces one by one to the lowest place that is free, as hands do.
 function fill(width,height){
  const list=[],top=(x,c)=>list.reduce((y,o)=>abs(x-o.x)<c+o.c?max(y,o.y+sqrt((c+o.c)**2-(x-o.x)**2)):y,c),abs=Math.abs
  for(let miss=0;miss<14&&list.length<190;){
   const kind=rand(),R=kind<.16?r(.05,.066):kind<.38?r(.083,.1):r(.1,.13),part=kind<.16?1:kind<.38?.5:.25,c=part===1?R:part===.5?R*.69:R*.51
   let best=null;for(let i=0;i<34;i++){const x=-width/2+c+(width-2*c)*rand(),y=top(x,c);if(!best||y<best[1])best=[x,y]}
   if(best[1]+c>height+r(-.05,.04)){miss++;continue}
   list.push({x:best[0],y:best[1],c,R,part})
  }
  return list
 }
 // Only what lies against a log can darken it.
 const pressed=(list,me,extra,near=list.filter(o=>o!==me&&hypot(o.wx-me.wx,o.wy-me.wy)<o.c+.5))=>(p,nx,ny)=>{
  let v=1;for(const o of near){const d=hypot(p[0]+nx*.03-o.wx,p[1]+ny*.03-o.wy);v=min(v,.34+.66*smooth(d,o.c*.75,o.c+.05))}
  return v*(extra?extra(p):1)
 }

 // A stack of split logs: rows one behind the other, bark or split face out.
 function stack({x,z,y=.09,width,depth,height,rows}){
  const long=depth/rows
  for(let row=0;row<rows;row++){
   const list=fill(width,height),z0=z-depth/2+row*long
   for(const o of list){o.wx=x+o.x;o.wy=y+o.y}
   for(const o of list){
    const a=o.part===1?0:rand()*TAU,span=o.part===1?TAU:o.part*TAU*r(.88,1.1),half=a+span/2,off=o.part===1?0:o.part===.5?o.R*.4:o.R*.6
    // Shade grows with the way into the stack, and never on what lies outside.
    const inside=p=>{const d=min(p[2]-(z-depth/2),z+depth/2-p[2],y+height-p[1]+.02,p[0]-x+width/2+.03,x+width/2+.03-p[0]);return 1-.62*smooth(d,.03,.2)}
    log({cx:o.wx-off*cos(half),cy:o.wy-off*sin(half),z0:z0+r(-.006,.03),z1:z0+long-r(-.012,.03),R:o.R*.985,from:a,to:a+span,tone:r(.82,1.04),shade:pressed(list,o,inside)})
   }
  }
 }
 // Uncut rounds in a heap, each resting in the hollow of the two below it.
 function heap({x,z,len,n,step=.205,rise=.178,y=.107}){
  const list=[];for(let row=0;row<n;row++)for(let i=0;i<n-row;i++)list.push({row,wx:x+(i-(n-row-1)/2)*step,wy:y+row*rise,c:.1})
  for(const o of list)log({cx:o.wx,cy:o.wy,z0:z-len/2+r(0,.07),z1:z+len/2+r(-.03,.13),R:o.row>=n-2?r(.094,.099):r(.083,.0985),tone:r(.72,1),shade:o.row>=n-2?()=>1:pressed(list,o)})
 }
 function done(){
  const g=new T.BufferGeometry();for(const [k,a,n] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  return g
 }
 return {log,stack,heap,done}
}
