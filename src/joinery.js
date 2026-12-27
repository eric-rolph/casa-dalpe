import * as T from 'three'

// Boards and blacksmith work for the cabin doors, shutters and windows. All
// coordinates are cabin metres with the leaf shut, so the cabin surface
// shader sees a leaf as part of its wall. Every corner carries a finish:
// metal, paint, damp and polish. The shader breaks each of them up by grain.
const {sin,cos,PI,hypot,max,min,floor,abs}=Math,TAU=2*PI
const linear=new T.Color()
export const tint=(hex,k=1)=>{linear.set(hex);return [linear.r*k,linear.g*k,linear.b*k]}
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const norm=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const black=[.105,.1,.097],bright=[.42,.39,.34]
const plain=()=>[0,0,0,0]
export const steel=(polish=0,damp=.3)=>()=>[1,0,damp,polish]

export class Joinery{
 // turn is the wall the piece belongs to, at its place on that wall.
 constructor(seed=7,turn=0,at=[0,0,0]){this.p=[];this.n=[];this.uv=[];this.c=[];this.f=[];this.s=seed;this.to(turn,at)}
 to(turn,at){this.cs=cos(turn);this.sn=sin(turn);this.o=at;return this}
 rand(a=0,b=1){this.s=Math.imul(this.s,1664525)+1013904223|0;return a+(b-a)*((this.s>>>0)/4294967296)}
 spin([x,y,z]){return [x*this.cs+z*this.sn,y,z*this.cs-x*this.sn]}
 put(p){const q=this.spin(p);return [q[0]+this.o[0],q[1]+this.o[1],q[2]+this.o[2]]}
 vert(p,n,c,uv,f){this.p.push(...this.put(p));this.n.push(...this.spin(n));this.c.push(...c);this.uv.push(...uv);this.f.push(...f)}
 tri(a,b,c,n,col,ua,ub,uc,fa,fb=fa,fc=fa){
  const flat=n||norm(cross(minus(b,a),minus(c,a)))
  this.vert(a,flat,col,ua,fa);this.vert(b,flat,col,ub,fb);this.vert(c,flat,col,uc,fc)
 }
 quad(a,b,c,d,n,col,ua,ub,uc,ud,f){this.tri(a,b,c,n,col,ua,ub,uc,f);this.tri(a,c,d,n,col,ua,uc,ud,f)}

 // A board of any convex outline with eased edges. poly is counter-clockwise
 // seen from the outside, in the plane of u and v. back and front are depths
 // along the normal. look(u,v,depth) returns the finish at a point.
 board(poly,back,front,{o=[0,0,0],u=[1,0,0],v=[0,1,0],ease=.004,color=[1,1,1],look=plain,grain=null,cell=.19,shade=.82,hollow=false}={}){
  const n=cross(u,v),at=(a,b,c)=>[0,1,2].map(i=>o[i]+u[i]*a+v[i]*b+n[i]*c)
  const box=[0,1].map(i=>[min(...poly.map(p=>p[i])),max(...poly.map(p=>p[i]))])
  const g=grain?norm([...grain,0]):box[0][1]-box[0][0]>box[1][1]-box[1][0]?[1,0,0]:[0,1,0]
  const s=this.rand(),m=this.rand(),k=.36+.24*m,l=.45+.2*s
  const uv=(a,b)=>[s+k*(a*g[0]+b*g[1]),m+l*(b*g[0]-a*g[1])]
  const lip=inset(poly,ease),face=(shape,depth,out)=>{
   // Cut the face across the grain so wear can change along a board.
   const span=shape.map(p=>p[0]*g[0]+p[1]*g[1]),lo=min(...span),hi=max(...span),parts=max(1,Math.ceil((hi-lo)/cell))
   for(let i=0;i<parts;i++){
    let q=shape
    if(parts>1){q=clip(q,g,lo+(hi-lo)*i/parts);q=clip(q,[-g[0],-g[1]],-(lo+(hi-lo)*(i+1)/parts))}
    for(let j=1;j<q.length-1;j++){
     const t=out>0?[q[0],q[j],q[j+1]]:[q[0],q[j+1],q[j]]
     this.tri(...t.map(p=>at(...p,depth)),out>0?n:n.map(e=>-e),color,...t.map(p=>uv(...p)),...t.map(p=>look(...p,depth)))
    }
   }
  }
  face(lip,front,1);if(!hollow)face(lip,back,-1)
  const side=color.map(c=>c*shade),len=poly.length
  for(let i=0;i<len;i++){
   const j=(i+1)%len,a=poly[i],b=poly[j],c=lip[i],d=lip[j],run=hypot(b[0]-a[0],b[1]-a[1])
   if(run<1e-6)continue
   const end=abs((b[0]-a[0])*g[0]+(b[1]-a[1])*g[1])/run<.4
   // Sawn ends use the growth rings of the cabin surface.
   const e=(p,h)=>end?[-4-2*floor(m*12)+(p[0]*g[1]-p[1]*g[0]-(a[0]*g[1]-a[1]*g[0]))*.9+.05,h*.9+(m-.5)*.08]:[s+k*(p[0]*g[0]+p[1]*g[1]),m+.3+h*l]
   const ring=(p0,p1,h0,h1,p2,p3,col)=>{
    const A=at(...p0,h0),B=at(...p1,h0),C=at(...p2,h1),D=at(...p3,h1)
    this.tri(A,B,C,null,col,e(p0,h0),e(p1,h0),e(p2,h1),look(...p0,h0),look(...p1,h0),look(...p2,h1))
    this.tri(A,C,D,null,col,e(p0,h0),e(p2,h1),e(p3,h1),look(...p0,h0),look(...p2,h1),look(...p3,h1))
   }
   ring(a,b,front-ease,front,d,c,color)
   ring(a,b,back+(hollow?0:ease),front-ease,b,a,side)
   if(!hollow)ring(c,d,back,back+ease,b,a,side)
  }
 }
 rect(x0,y0,x1,y1,back,front,o){this.board([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],back,front,o)}
 block(x0,y0,z0,x1,y1,z1,o){this.rect(x0,y0,x1,y1,z0,z1,o)}
 // Round stock along a line of points: rods, rings, hooks and staples.
 rod(points,r,{sides=8,color=black,look=steel(),closed=false,caps=true,taper=null}={}){
  const rows=[],n=points.length,U=[],s=this.rand()
  let up=null,run=0
  for(let i=0;i<n;i++){
   const a=points[closed?(i+n-1)%n:max(0,i-1)],b=points[closed?(i+1)%n:min(n-1,i+1)],d=norm(minus(b,a))
   if(!up)up=abs(d[1])>.9?[1,0,0]:[0,1,0]
   const q=norm(cross(d,up)),v=cross(q,d);up=v
   if(i)run+=hypot(...minus(points[i],points[i-1]))
   U.push(run)
   const R=typeof r==='function'?r(i/(n-1)):taper?r+(taper-r)*i/(n-1):r
   rows.push(Array.from({length:sides},(_,k)=>{const a=k*TAU/sides,m=[0,1,2].map(j=>q[j]*cos(a)+v[j]*sin(a));return {p:points[i].map((c,j)=>c+m[j]*R),n:m}}))
  }
  const total=closed?n:n-1
  for(let i=0;i<total;i++)for(let k=0;k<sides;k++){
   const j=(k+1)%sides,A=rows[i][k],B=rows[i][j],C=rows[(i+1)%n][j],D=rows[(i+1)%n][k]
   const u0=s+U[i]*.6,u1=s+(U[i+1]??run+.02)*.6,f=q=>look(...q.p)
   for(const [a,b,c,ua,ub,uc] of [[A,C,B,[u0,k*.05],[u1,j*.05],[u0,j*.05]],[A,D,C,[u0,k*.05],[u1,k*.05],[u1,j*.05]]]){
    this.vert(a.p,a.n,color,ua,f(a));this.vert(b.p,b.n,color,ub,f(b));this.vert(c.p,c.n,color,uc,f(c))
   }
  }
  if(caps&&!closed)for(const e of [0,n-1])for(let k=1;k<sides-1;k++){
   const t=e?[rows[e][0],rows[e][k+1],rows[e][k]]:[rows[e][0],rows[e][k],rows[e][k+1]]
   this.tri(...t.map(q=>q.p),norm(minus(points[e],points[e?e-1:1])),color,[s,0],[s+.02,0],[s,.02],look(...points[e]))
  }
 }
 // Forged rose-head nail, seen from +normal.
 nail(x,y,z,r=.0105,{out=1,axis='z',color=black,look=steel(.25)}={}){
  const h=r*.55*out,k=6,turn=this.rand(0,1),p=(a,q,d)=>{const u=x+cos(a)*q,v=y+sin(a)*q;return axis==='z'?[u,v,z+d]:[z+d,v,-u]}
  for(let i=0;i<k;i++){
   const a=turn+i*TAU/k,b=turn+(i+1)*TAU/k,A=p(a,r,0),B=p(b,r,0),C=p(b,r*.45,h),D=p(a,r*.45,h),E=p(0,0,h*1.15)
   const f=look(x,y,z)
   if(out>0){this.quad(A,B,C,D,null,color,[0,0],[.02,0],[.02,.02],[0,.02],f);this.tri(D,C,E,null,color,[0,0],[.01,0],[0,.01],f)}
   else{this.quad(B,A,D,C,null,color,[0,0],[.02,0],[.02,.02],[0,.02],f);this.tri(C,D,E,null,color,[0,0],[.01,0],[0,.01],f)}
  }
 }
 done(){
  const g=new T.BufferGeometry()
  for(const [k,a,n] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3],['finish',this.f,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
  g.computeBoundingBox();g.computeBoundingSphere()
  this.p=this.n=this.uv=this.c=this.f=[]
  return g
 }
}
// Keep the part of a convex outline where p.g is at least d.
export function clip(poly,g,d){
 const out=[]
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],p=a[0]*g[0]+a[1]*g[1]-d,q=b[0]*g[0]+b[1]*g[1]-d
  if(p>=0)out.push(a)
  if(p>=0!==q>=0){const t=p/(p-q);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}
 }
 return out
}
function inset(poly,e){
 const n=poly.length,lines=poly.map((a,i)=>{const b=poly[(i+1)%n],l=hypot(b[0]-a[0],b[1]-a[1])||1,g=[-(b[1]-a[1])/l,(b[0]-a[0])/l];return [g,a[0]*g[0]+a[1]*g[1]+e]})
 return poly.map((_,i)=>{
  const [g,d]=lines[(i+n-1)%n],[h,k]=lines[i],det=g[0]*h[1]-g[1]*h[0]
  return abs(det)<1e-6?[poly[i][0]+h[0]*e,poly[i][1]+h[1]*e]:[(d*h[1]-k*g[1])/det,(g[0]*k-h[0]*d)/det]
 })
}
// A strap that swells at the hinge and ends in a leaf-shaped point.
export const strap=(x0,x1,y,w)=>{
 const d=Math.sign(x1-x0),L=[[x0,-w*.5],[x1-d*.085,-w*.32],[x1-d*.05,-w*.62],[x1,0],[x1-d*.05,w*.62],[x1-d*.085,w*.32],[x0,w*.5]].map(([a,b])=>[a,y+b])
 return d>0?L:L.reverse()
}

// The cabin's own timber shader, with iron, flaking paint, damp and hand
// polish laid over it.
export function joineryMaterial(source,paint,label){
 const m=source.clone(),base=source.onBeforeCompile
 m.defines={...source.defines};m.name='Joinery '+label
 m.onBeforeRender=source.onBeforeRender
 m.userData={...source.userData}
 const uniforms={jPaint:{value:new T.Color(paint)},casaIn:{value:new T.Matrix4()}}
 m.uniforms=uniforms
 m.customProgramCacheKey=()=>'joinery '+base.toString().length
 m.onBeforeCompile=(sh,r)=>{
  base.call(source,sh,r);Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='uniform mat4 casaIn;attribute vec4 finish;varying vec4 vFinish;varying vec3 vCasaR;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;\n#ifdef USE_BATCHING\nvCasaR=(casaIn*modelMatrix*batchingMatrix*vec4(position,1.)).xyz;\n#else\nvCasaR=vCasaP;\n#endif')
  // Lamps reach a leaf where it hangs now, not where it hangs when shut.
  sh.fragmentShader='#define CASA_AT vCasaR\nuniform vec3 jPaint;varying vec4 vFinish;varying vec3 vCasaR;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 jFib=texture2D(map,vMapUv*vec2(2.7,1.9)+.31).rgb;
   float jMetal=step(.5,vFinish.x),jCoat=0.;
   float jSpeck=texture2D(map,vCasaP.xy*2.9+vCasaP.zz*3.1).g;
   if(jMetal>.5){
    float rust=smoothstep(.42,.8,jSpeck+.5*vFinish.z-.35);
    diffuseColor.rgb=vColor*(.62+.75*jFib.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.058,.027)*(.5+jSpeck),rust*.55*(1.-vFinish.w));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.31,.28)*(.6+.7*jFib.g),vFinish.w*.8);
   }else{
    // Paint lets go along the grain first, and last from the hollows.
    float hold=vFinish.y*1.36-.18+(grainCasa-.54)*.85+(jSpeck-.54)*.5;
    jCoat=smoothstep(.30,.40,hold)*step(.02,vFinish.y);
    float lift=jCoat*(1.-smoothstep(.40,.47,hold));
    vec3 coat=jPaint*(.72+.36*grainCasa+.16*jFib.g)*(.86+.8*vColor.g);
    coat=mix(coat,vec3(dot(coat,vec3(.33)))*1.35,.24*smoothstep(.5,.8,jFib.g));
    diffuseColor.rgb=mix(diffuseColor.rgb,coat*(1.+.35*lift),jCoat);
    diffuseColor.rgb*=1.-vFinish.w*.42*(1.-.5*jCoat);
    float wet=vFinish.z*smoothstep(.2,.62,jSpeck*.8+vFinish.z*.45);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.42,.36),clamp(wet,0.,1.));
   }`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   normal=normalize(mix(normal,nonPerturbedNormal,max(jMetal*.72,max(jCoat*.35,vFinish.w*.7))));
   metalnessFactor=mix(metalnessFactor,.42,jMetal);
   roughnessFactor=mix(roughnessFactor,mix(.66,.34,vFinish.w),jMetal);
   roughnessFactor=mix(roughnessFactor,.52,max(jCoat*.5,(1.-jMetal)*vFinish.w));`)
 }
 m.at=cabin=>{uniforms.casaIn.value.copy(cabin.matrixWorld).invert();return m}
 return m
}

// All leaves of a cabin are one draw. Each keeps an undrawn twin in its own
// root for the hand, the rim of light and the solid world.
export class Leaves{
 constructor(scene,cabin,material,geometries,{name,cast=true}){
  const verts=geometries.reduce((n,g)=>n+g.attributes.position.count,0)
  this.mesh=new T.BatchedMesh(geometries.length+24,verts+24,1,material)
  Object.assign(this.mesh,{name,castShadow:cast,receiveShadow:cast,frustumCulled:false})
  // Solid leaves need no sorting. Depth settles which one is in front.
  if(!material.transparent)this.mesh.sortObjects=false
  this.mesh.userData.touch='joinery';this.mesh.userData.trim=true;this.cabin=cabin;this.dirty=true
  scene.add(this.mesh)
 }
 add(g){return this.mesh.addGeometry(g)}
 // pivot is a cabin point. The root stands there, upright, in the scene.
 leaf(g,pivot,name,{at=null}={}){
  const root=new T.Group(),c=this.cabin;root.name=name
  root.position.set(...pivot).applyMatrix4(c.matrixWorld);root.quaternion.setFromRotationMatrix(c.matrixWorld)
  this.mesh.parent.add(root)
  return this.twin(root,g,new T.Matrix4().makeTranslation(-pivot[0],-pivot[1],-pivot[2]))
 }
 twin(root,g,matrix=new T.Matrix4()){
  const proxy=new T.Mesh(g,this.mesh.material),i=this.mesh.addInstance(g.userData.batch??=this.add(g))
  proxy.name=root.name+' larch';proxy.matrixAutoUpdate=false;proxy.matrix.copy(matrix);proxy.layers.disableAll()
  root.add(proxy);root.updateMatrixWorld(true)
  proxy.userData.put=()=>{this.mesh.setMatrixAt(i,proxy.matrixWorld)}
  proxy.userData.show=on=>this.mesh.setVisibleAt(i,on)
  proxy.userData.put()
  root.userData.proxies=[...(root.userData.proxies||[]),proxy]
  return root
 }
}
export const follow=root=>{for(const p of root.userData.proxies)p.userData.put()}
export const reveal=(root,on)=>{if(root.userData.seen===on)return;root.userData.seen=on;for(const p of root.userData.proxies)p.userData.show(on)}
