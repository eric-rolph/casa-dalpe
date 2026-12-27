import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {masonry,MAP,DOTS as FINE,slots,room4} from 'cut:mason'
import {ground,wallHead} from '../../src/site.js'
import {roof,filling,leaf,dice} from './slabs.js'
import {stone,wood,clay,lid,glints} from './stuff.js'

// Both cabins as far as the trial of the light needs them: the upper room of
// the small one with everything in it, the uphill room of the long one, and the
// walls one sees from the passage and from the meadow. All of it comes from the
// record of what stands there.
const {abs,min,max,cos,sin,tan,ceil,hypot,PI}=Math,V=(...a)=>new T.Vector3(...a)
const ROOM={faggio:'up',sole:'hill'},SEEN={faggio:['pass','hill'],sole:['pass','field','hill']}
// A shape that was mirrored has its triangles the wrong way round. Its joints
// would look for their light on the wrong side of the wall.
const round=g=>{for(const a of Object.values(g.attributes)){const n=a.itemSize,A=a.array;for(let i=0;i<a.count;i+=3)for(let j=0;j<n;j++){const p=(i+1)*n+j,q=(i+2)*n+j,v=A[p];A[p]=A[q];A[q]=v}}}
export function cabins({scene,game,found}){
 const M=masonry(4711),ranges=[],shelves=[],core=[],planks=[],timber=[],plates=[],casters=[],points=[],leaves={},roofs={},rooms=game.daylight.rooms()
 // ── Walls, stone by stone ──
 const place=(w,h)=>{let s=shelves.find(s=>s.h>=h&&s.x+w<=MAP);if(!s){const y=shelves.reduce((a,s)=>a+s.h,0);if(y+h>MAP)throw Error('the picture of the joints is full');shelves.push(s={x:0,y,h})}const at=[s.x,s.y];s.x+=w;return at}
 const todo=[],face=(o,a,b,base,top,stops,inside,seed)=>{let lo=9,hi=-9;for(let i=0;i<=40;i++){const u=a+(b-a)*i/40;lo=min(lo,base(u));hi=max(hi,top(u))}todo.push({o,a,b,base,top,stops,inside,seed,lo,w:min(MAP,ceil((b-a+.08)*FINE)+2),h:ceil((hi-lo+.08)*FINE)+2})}
 function laid(){
  for(const f of todo.sort((p,q)=>q.h-p.h)){
   const [px,py]=place(f.w,f.h),n0=M.pile.n,i=slots.push([f.a-.04,f.lo-.04,px,py])-1;room4[i]=[f.w,f.h];M.cur.slot=i;M.dice(f.seed)
   M.face(f.o,f.a,f.b,f.base,f.top,f.stops,f.inside);ranges.push({n0,n1:M.pile.n,o:f.o,slot:slots[i],inside:f.inside})
  }
  const {pile}=M,{n,p}=pile,N=new Float32Array(n*3),R=new Float32Array(n*3),uv=pile.uv.slice(0,n*2),index=[]
  for(const {n0,n1,o:[ox,oz,ux,uz],slot:[u0,y0,px,py],inside} of ranges)for(let i=n0;i<n1;i++){
   const x=p[3*i]-ox,z=p[3*i+2]-oz;R[3*i]=((x*ux+z*uz-u0)*FINE+px)/MAP;R[3*i+1]=((p[3*i+1]-y0)*FINE+py)/MAP;R[3*i+2]=-x*uz+z*ux;uv[2*i+1]+=inside?0:3
  }
  for(const s of pile.stones){
   const g=s.grid,C=g.length,K=g[0].length
   for(let i=0;i<C-1;i++)for(let j=0;j<K-1;j++){if((i===0||i===C-2)&&(j===0||j===K-2))continue;const a=g[i][j],b=g[i+1][j],c=g[i+1][j+1],d=g[i][j+1];(i+j)&1?index.push(a,b,c,a,c,d):index.push(a,b,d,b,c,d)}
  }
  for(let k=0;k<index.length;k+=3){
   const [a,b,c]=[index[k]*3,index[k+1]*3,index[k+2]*3],e=[0,1,2].map(i=>p[b+i]-p[a+i]),f=[0,1,2].map(i=>p[c+i]-p[a+i]),m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]]
   for(const i of [a,b,c])for(let j=0;j<3;j++)N[i+j]+=m[j]
  }
  for(let i=0;i<n;i++){const l=hypot(N[3*i],N[3*i+1],N[3*i+2])||1;for(let j=0;j<3;j++)N[3*i+j]/=l}
  const g=new T.BufferGeometry(),c=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)c[3*i+j]=pile.c[4*i+j]/255
  g.setAttribute('position',new T.BufferAttribute(p.slice(0,n*3),3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('relief',new T.BufferAttribute(R,3));g.setIndex(new T.BufferAttribute(new Uint32Array(index),1))
  return {g,map:pile.map,stones:pile.stones.length}
 }
 // ── Single pieces ──
 const tint=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 // A board or beam: size along x, y, z, the grain along the longest, a little uneven.
 const r=dice(99),q=(a,b)=>a+(b-a)*r()
 function beam(list,at,size,{c=q(.8,1.15),tone=[.30,.27,.22],turn=null}={}){
  const g=new T.BoxGeometry(...size).toNonIndexed(),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal,L=size.indexOf(max(...size)),o=[q(0,9),q(0,9)]
  for(let i=0;i<p.count;i++){
   const v=[p.getX(i),p.getY(i),p.getZ(i)],m=[n.getX(i),n.getY(i),n.getZ(i)],f=m.findIndex(a=>abs(a)>.5),rest=[0,1,2].filter(k=>k!==f&&k!==L)
   uv.setXY(i,f===L?v[rest[0]]*2+o[0]:v[L]*.62+o[0],v[rest[f===L?1:0]]*1.7+o[1])
  }
  if(turn)g.applyMatrix4(turn);else g.translate(...at)
  list.push(tint(g,tone.map(v=>v*c)));return g
 }
 function pole(list,a,b,w,tone=[.055,.048,.040]){
  const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(),g=new T.CylinderGeometry(w/2,w/2*q(.86,1),l,6,1).toNonIndexed(),uv=g.attributes.uv,o=q(0,9);for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*l*.6+o,uv.getX(i)*w*4+o)
  g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));const c=q(.7,1.3);list.push(tint(g,tone.map(v=>v*c)))
 }
 const box=(x0,y0,z0,x1,y1,z1)=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2).toNonIndexed()

 for(const home of ['faggio','sole']){
  const c=found[home],[x0,z0,x1,z1]=c.box,t=c.wall,room=rooms.find(r=>r.home===home&&r.name===ROOM[home]),[X0,Z0,X1,Z1]=room.box,top=(x,z)=>wallHead(c,x,z)+(home==='sole'?.034:.016)
  const all=rooms.filter(r=>r.home===home).flatMap(r=>r.openings).filter((o,i,a)=>!o.next&&a.indexOf(o)===i),mine=room.openings
  const wall=o=>o.axis?(o.side>0?'n':'s'):(o.side>0?'w':'e'),gaps=new Map()
  for(const o of all)if(o.filled&&o.room===ROOM[home])gaps.set(o.id,filling(o,o.at*100|0,o.hu>.4?16:10))
  // What a stone has to stop at. u runs along the face.
  const stops=(w,sign,inside,list)=>list.filter(o=>wall(o)===w).flatMap(o=>{
   const m=sign*o.at,a=m-o.hu,b=m+o.hu,lo=o.y-o.hv,hi=o.y+o.hv,lintel={a:a-.2,b:b+.2,lo:hi,hi:hi+.14}
   if(o.filled)return [lintel,...(gaps.get(o.id)||[]).map(g=>({a:m+sign*g.u-g.w/2-.004,b:m+sign*g.u+g.w/2+.004,lo:o.y+g.v-g.h/2-.004,hi:o.y+g.v+g.h/2+.004}))]
   return [{a:a-(inside?.05:0),b:b+(inside?.05:0),lo:lo-(inside?0:.09),hi},lintel]
  })
  // Outside.
  const out={hill:['s',[0,z1,1,0],x0,x1,1,u=>[u,z1]],valley:['n',[0,z0,-1,0],-x1,-x0,-1,u=>[-u,z0]]},west=['w',[x0,0,0,1],z0,z1,1,u=>[x0,u]],east=['e',[x1,0,0,-1],-z1,-z0,-1,u=>[x1,-u]]
  if(home==='faggio'){out.pass=east;out.wood=west}else{out.pass=west;out.field=east}
  let seed=home==='sole'?300:100
  for(const s of SEEN[home]){const [w,o,a,b,sign,at]=out[s],n=[w==='w'?-.25:w==='e'?.25:0,w==='s'?.25:w==='n'?-.25:0];face(o,a,b,u=>{const [x,z]=at(u);return ground(x+n[0],z+n[1])-.25},u=>top(...at(u)),stops(w,sign,false,all),false,seed+=77)}
  // Inside, the four sides of the room.
  const y0=room.floor-.01
  for(const [w,o,a,b,sign,at] of [['s',[0,Z1,-1,0],-X1,-X0,-1,u=>[-u,Z1]],['n',[0,Z0,1,0],X0,X1,1,u=>[u,Z0]],['w',[X0,0,0,-1],-Z1,-Z0,-1,u=>[X0,-u]],['e',[X1,0,0,1],Z0,Z1,1,u=>[X1,u]]])face(o,a,b,()=>y0,u=>top(...at(u)),stops(w,sign,true,mine),true,seed+=77)
  // The sides of each opening one can look into, its lintel and its sill.
  for(const o of all){
   const show=o.room===ROOM[home],lo=o.y-o.hv,hi=o.y+o.hv,a=min(o.in,o.out),b=max(o.in,o.out),A=o.at-o.hu,B=o.at+o.hu,m=(a+b)/2
   if(show&&!o.filled)for(const [f,s] of [[A,1],[B,-1]])face(o.axis?[f,0,0,-s]:[0,f,s,0],o.axis?(s>0?-b:a):(s>0?a:-b),o.axis?(s>0?-a:b):(s>0?b:-a),()=>lo,()=>hi,[],true,seed+=77)
   const put=(y,h,extra,thick,style)=>beam(planks,o.axis?[o.at,y,m]:[m,y,o.at],o.axis?[2*o.hu+extra,h,thick]:[thick,h,2*o.hu+extra],style)
   put(hi+.07,.138,.4,b-a+.03,{tone:[.21,.185,.15]});if(!o.filled)put(lo-.035,.07,.16,b-a+.05,{tone:[.33,.31,.27]})
  }
  // ── The body of the walls, dark, a hand behind the stones ──
  const D=.05,ring=[['s',2,z1-t+D,z1-D,x0+D,x1-D],['n',2,z0+D,z0+t-D,x0+D,x1-D],['w',0,x0+D,x0+t-D,z0+D,z1-D],['e',0,x1-t+D,x1-D,z0+D,z1-D]];if(c.cross)ring.push(['x',2,c.cross.z[0]+D,c.cross.z[1]-D,x0+D,x1-D])
  for(const [w,axis,a,b,u0,u1] of ring){
   const P=(u,y)=>new T.Vector2(u,y),h=u=>axis?top(u,w==='x'?a:w==='s'?z1:z0)-.03:top(w==='e'?x1:x0,u)-.03,mid=(axis?x0+x1:z0+z1)/2,low=min(...[u0,u1].map(u=>axis?ground(u,(a+b)/2):ground((a+b)/2,u)),c.floors[0])-.4
   const s=new T.Shape([P(u0,low),P(u1,low),P(u1,h(u1)),P(mid,h(mid)),P(u0,h(u0))])
   for(const o of w==='x'?mine.filter(o=>o.next):all.filter(o=>wall(o)===w)){const y=o.y-o.hv-.02,Y=o.y+o.hv+.02;s.holes.push(new T.Path([P(o.at-o.hu-.03,y),P(o.at-o.hu-.03,Y),P(o.at+o.hu+.03,Y),P(o.at+o.hu+.03,y)]))}
   const g=new T.ExtrudeGeometry(s,{depth:b-a,bevelEnabled:false});g.applyMatrix4(axis?new T.Matrix4().makeTranslation(0,0,a):new T.Matrix4().set(0,0,1,a, 0,1,0,0, 1,0,0,0, 0,0,0,1));if(!axis)round(g);core.push(g)
  }
  // ── Filled openings: stones on both faces, a plate between, and the points ──
  for(const o of all)if(o.filled){
   const list=gaps.get(o.id)||[],s=new T.Shape([[-o.hu-.03,-o.hv-.02],[o.hu+.03,-o.hv-.02],[o.hu+.03,o.hv+.02],[-o.hu-.03,o.hv+.02]].map(p=>new T.Vector2(...p)))
   const g=new T.ShapeGeometry(s),m=(o.in+o.out)/2;if(o.axis)g.translate(o.at,o.y,m);else g.applyMatrix4(new T.Matrix4().set(0,0,1,m, 0,1,0,o.y, 1,0,0,o.at, 0,0,0,1));core.push(g.toNonIndexed())
   for(const h of list){const at={};for(const [k,p] of [[1,o.in-o.side*.03],[-1,o.out+o.side*.03]])at[k]=o.axis?[o.at+h.u,o.y+h.v,p]:[p,o.y+h.v,o.at+h.u];points.push({o,at,axis:o.axis,side:o.side,w:h.w+.012,h:h.h+.012})}
   if(list.length)game.daylight.fill(o.id,list)
  }
  // ── Floor ──
  {const along=home==='sole'?2:0,a=along?X0:Z0,b=along?X1:Z1,l=along?Z1-Z0:X1-X0,m=along?(Z0+Z1)/2:(X0+X1)/2
   for(let u=a+.004;u<b-.03;){let w=q(.18,.26);if(b-u-w<.1)w=b-u-.004;const at=u+w/2,drop=q(0,.006);beam(planks,along?[at,room.floor-.02-drop,m]:[m,room.floor-.02-drop,at],along?[w,.04,l]:[l,.04,w],{c:q(.78,1.12),tone:[.36,.325,.27]});u+=w+q(.003,.007)}
   core.push(box(X0-.03,room.floor-.2,Z0-.03,X1+.03,room.floor-.075,Z1+.03))}
  // ── Roof ──
  const bare=[]
  for(const side of [0,1]){
   const R=roof(home,c,side),{f}=R,up=V(...f.u).cross(V(...f.v));if(up.y<0)up.negate()
   const P=(u,v,h)=>[0,1,2].map(i=>f.at[i]+f.u[i]*u+f.v[i]*v+up.getComponent(i)*h),lift=home==='sole'?.050:.030
   for(const s of R.slabs){
    const vs=s.pts.map(p=>p[1]),lo=min(...vs),hi=max(...vs),n=s.pts.length,g=new T.BufferGeometry(),pos=[],h=v=>s.row<0?-.002:lift*(1-(v-lo)/(hi-lo))+.004
    const low=s.pts.map(([u,v])=>P(u,v,h(v))),high=s.pts.map(([u,v],i)=>P(u,v,h(v)+s.t*(.8+.2*sin(i*7)))),mid=a=>[0,1,2].map(i=>a.reduce((x,p)=>x+p[i],0)/n),ml=mid(low),mh=mid(high),flip=V(...f.u).cross(V(...f.v)).y<0
    const tri=(a,b,c)=>flip?pos.push(...a,...c,...b):pos.push(...a,...b,...c)
    for(let i=0;i<n;i++){const j=(i+1)%n;tri(mh,high[i],high[j]);tri(ml,low[j],low[i]);tri(low[i],low[j],high[j]);tri(low[i],high[j],high[i])}
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
    const k=pos.length/3,uv=new Float32Array(k*2),rel=new Float32Array(k*3).fill(9);for(let i=0;i<k;i++){uv[2*i]=8+s.tone;uv[2*i+1]=3}g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('relief',new T.BufferAttribute(rel,3))
    const w=.125+.06*sin(s.tone*40);tint(g,[w*1.04,w,w*.92].map(v=>v*.92));plates.push(g)
   }
   for(const b of R.bars){const h=b.across?-b.w/2:-.055-b.w/2;b.across?pole(timber,P(.02,b.at,h),P(f.len-.02,b.at+b.sag,h),b.w,[.06,.052,.043]):pole(timber,P(b.at,.02,h),P(b.at+b.sag,f.up-.02,h),b.w)}
   // Beams along the house carry the poles.
   for(const k of [.5])pole(timber,P(.05,f.up*k+.12,-.055-.1-.09),P(f.len-.05,f.up*k+.12,-.055-.1-.09),.18)
   if(side)pole(timber,P(.05,f.up-.02,-.055-.1-.10),P(f.len-.05,f.up-.02,-.055-.1-.10),.2)
   roofs[home+side]=R;const holes=game.daylight.roof(home,side,R.slabs,R.strips);bare.push(...holes)
   // In the picture of the shadow a roof is closed. The gaps come from their own.
   const g=new T.BoxGeometry(f.len,f.up,.05).toNonIndexed();g.applyMatrix4(new T.Matrix4().makeBasis(V(...f.u),V(...f.v),up).setPosition(V(...P(f.len/2,f.up/2,.05))));casters.push(g)
  }
  // ── Door leaves, on the right hand post, opening into the room ──
  for(const o of all.filter(o=>o.leaf&&o.room===ROOM[home])){
   const cracks=leaf(o,o.at*70|0),list=[],hinge=new T.Group(),at=o.in-o.side*.10,W=2*o.hu,H=2*o.hv;game.daylight.fill(o.id,cracks)
   const cut=cracks.filter(c=>c.h>H*.5&&abs(c.u)<o.hu-.02).sort((a,b)=>a.u-b.u),e=[-o.hu+.011,...cut.flatMap(c=>[c.u-c.w/2,c.u+c.w/2]),o.hu-.009]
   for(let i=0;i<e.length;i+=2){const w=e[i+1]-e[i];beam(list,[(e[i]+e[i+1])/2+o.hu,.018+(H-.027)/2+q(-.004,.004),0],[w,H-.027,.026],{c:q(.7,1.15),tone:[.27,.245,.205]})}
   for(const y of [.22,H-.26])beam(list,[o.hu,y,.028*(o.axis?1:1)],[W-.08,.11,.03],{tone:[.22,.2,.165]})
   const m=new T.Mesh(mergeGeometries(list),wood());m.receiveShadow=true;hinge.add(m)
   const solid=new T.Mesh(new T.BoxGeometry(W,H,.03).translate(o.hu,H/2,0),lid());solid.castShadow=true;hinge.add(solid)
   // The leaf is built along x and turned into its wall.
   const turn=o.axis?0:-PI/2;hinge.position.set(o.axis?o.at-o.hu:at,o.y-o.hv,o.axis?at:o.at-o.hu);hinge.rotation.y=turn;scene.add(hinge)
   leaves[o.id]={o,hinge,open(k){hinge.rotation.y=turn-(o.axis?1:-1)*o.side*k*1.5;game.daylight.mix(o.id,k);game.shadow.ask([hinge.position.x,hinge.position.z],1)}}
  }
 }
 const add=(g,m,o={})=>{const x=new T.Mesh(g,m);Object.assign(x,{receiveShadow:true},o);scene.add(x);return x}
 const {g,map,stones}=laid(),rocky=stone(map),oak=wood()
 const walls=add(g,rocky,{name:'walls'}),slabs=add(mergeGeometries(plates),rocky,{name:'slabs'})
 add(mergeGeometries(planks),oak,{name:'boards'});add(mergeGeometries(timber),oak,{name:'poles',castShadow:true})
 for(const c of core){for(const k of Object.keys(c.attributes))if(k!=='position'&&k!=='normal')c.deleteAttribute(k)}
 add(mergeGeometries(core.map(c=>c.index?c.toNonIndexed():c)),clay(),{name:'body of the walls',castShadow:true})
 for(const c of casters)c.deleteAttribute('uv')
 add(mergeGeometries(casters),lid(),{name:'closed roof',castShadow:true})
 const shine=glints(points);scene.add(shine)
 return {leaves,roofs,points,shine,rocky,stones,triangles:g.index.count/3,beam,pole,tint,box,wood:oak,dice:r}
}
