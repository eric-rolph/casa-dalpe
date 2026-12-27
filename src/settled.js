import * as T from 'three'
import {ground} from './landscape.js'
import {cabins,coords} from './world.js'
import {knock} from './knock.js'

// What a lived-in place gathers: a line of bulbs slung between the houses,
// chips of sky between the slates, and spare stock leaning on a free wall.
const V=(...a)=>new T.Vector3(...a),{PI,sin,cos,max,min,hypot}=Math,UP=V(0,1,0)
const out=(id,u,y,w)=>{const [x,z]=coords(cabins[id==='A'?0:1],u,w);return V(x,y,z)}

export function settled({game,state:s,save,sound,hands,world}){
 const {scene}=game,finished=id=>!s.farm||s.farm.base[id]>=8
 const larch=scene.getObjectByName('AA/larch')||scene.getObjectByName('A/larch')
 let timber=null,rock=null
 for(const h of ['Baita A','Baita B'])scene.getObjectByName(h)?.traverse(o=>{if(/larch$/.test(o.name)&&!timber)timber=o.material;if(/schist$/.test(o.name)&&!rock)rock=o.material})

 // ── The bulbs ────────────────────────────────────────────────────────
 const A=out('B',4.12,3.12,3.0),B=out('A',-4.12,3.08,-3.0),n=22,span=A.distanceTo(B),slack=span*1.055/n
 const p=Array.from({length:n+1},(_,i)=>A.clone().lerp(B,i/n).add(V(0,-.34*4*(i/n)*(1-i/n),0))),was=p.map(q=>q.clone())
 const strung=()=>finished('A')&&finished('B')
 const root=new T.Group();root.name='Bulb line';root.userData.soft=true;scene.add(root)
 const cord=new T.InstancedMesh(new T.CylinderGeometry(.0052,.0052,1,5,1,true).translate(0,.5,0),new T.MeshStandardMaterial({color:0x1b1a18,roughness:.85}),n)
 cord.frustumCulled=false;cord.castShadow=true;root.add(cord)
 const glow=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),bulbs=[2,4,6,8,10,12,14,16,18,20]
 const pear=new T.LatheGeometry([[0,-.062],[.012,-.06],[.022,-.05],[.0265,-.036],[.024,-.021],[.0155,-.006],[.0125,.004]].map(a=>new T.Vector2(...a)),14)
 const cap=new T.LatheGeometry([[.0135,.0],[.0145,.004],[.0135,.03],[.009,.036],[.0045,.044]].map(a=>new T.Vector2(...a)),10)
 const glass=new T.InstancedMesh(pear,glow,bulbs.length),caps=new T.InstancedMesh(cap,new T.MeshStandardMaterial({color:0x2b2622,roughness:.5,metalness:.35}),bulbs.length)
 for(const m of [glass,caps]){m.frustumCulled=false;root.add(m)}
 // A soft bloom round each bulb, drawn facing the walker.
 const halo=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{power:{value:0}},
  vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*.62;c.z+=.05;gl_Position=projectionMatrix*c;}',
  fragmentShader:'varying vec2 q;uniform float power;void main(){float r=length(q);float a=max(0.,1.-r);gl_FragColor=vec4(vec3(1.,.62,.25)*(.42*a*a*a+.9*exp(-r*r*90.))*power,1.);}'}),bulbs.length)
 halo.frustumCulled=false;halo.renderOrder=6;root.add(halo)
 const hooks=[A,B].map(at=>{const h=new T.Mesh(new T.TorusGeometry(.022,.004,6,14,4.6),caps.material);h.position.copy(at);root.add(h);return h})
 // Two real lights travel with the bulbs nearest the walker.
 const lamps=[bulbs[3],bulbs[7]].map(i=>{const o=new T.Object3D();root.add(o);const f=world.flame(o,{size:0,light:15,range:8,colour:0xffbe7a,glass:true,lit:false});f.i=i;f.o=o;return f})
 let lit=true,power=0,quiet=0
 const still=new T.Matrix4(),q=new T.Quaternion(),d=V(),one=V(1,1,1)
 function lay(){
  for(let i=0;i<n;i++){d.subVectors(p[i+1],p[i]);const l=d.length();q.setFromUnitVectors(UP,d.multiplyScalar(1/l));cord.setMatrixAt(i,still.compose(p[i],q,V(1,l,1)))}
  bulbs.forEach((i,k)=>{
   const v=d.subVectors(p[i],was[i]).multiplyScalar(9);q.setFromEuler(new T.Euler(v.z,k*1.7,-v.x))
   still.compose(d.copy(p[i]).add(V(0,-.045,0)),q,one)
   glass.setMatrixAt(k,still);caps.setMatrixAt(k,still);halo.setMatrixAt(k,still.setPosition(p[i].x,p[i].y-.08,p[i].z))
  })
  for(const m of [cord,glass,caps,halo])m.instanceMatrix.needsUpdate=true
  for(const f of lamps)f.o.position.copy(p[f.i]).add(V(0,-.09,0))
 }
 function swing(dt){
  const g=world.wind(p[n>>1]),k=max(1,Math.ceil(dt/.012)),h=dt/k
  for(let c=0;c<k;c++){
   for(let i=1;i<n;i++){
    const a=p[i],b=was[i],vx=(a.x-b.x)*.988,vy=(a.y-b.y)*.988,vz=(a.z-b.z)*.988
    b.copy(a);const w=1.5*(1+.6*sin(i*.9+c+hands.elements.now*2.1));a.x+=vx+g.x*w*h*h;a.y+=vy-9.8*h*h;a.z+=vz+g.z*w*h*h
   }
   for(let r=0;r<7;r++)for(let i=0;i<n;i++){
    const a=p[i],b=p[i+1];d.subVectors(b,a);const l=d.length()||1e-6,f=(l-slack)/l*(i===0||i===n-1?1:.5)
    if(f<0)continue
    if(i)a.addScaledVector(d,f);if(i<n-1)b.addScaledVector(d,-f)
   }
  }
 }
 for(let i=0;i<90;i++)swing(.03)
 lay()
 // A porcelain switch by the corner, cord stapled up the stones to the eave.
 const plate=out('A',-4.075,1.34,-2.42),face=V(-cos(.79),0,sin(.79))
 const box=new T.Group();box.name='Porcelain switch';box.position.copy(plate);box.quaternion.setFromUnitVectors(V(0,0,1),face);scene.add(box)
 const china=new T.MeshStandardMaterial({color:0xe9e2d1,roughness:.28}),dark=caps.material
 const base=new T.Mesh(new T.LatheGeometry([[.045,0],[.043,.006],[.036,.012],[.031,.026],[.02,.03],[0,.03]].map(a=>new T.Vector2(...a)),28).rotateX(PI/2),china)
 const board=new T.Mesh(new T.CylinderGeometry(.06,.064,.018,30).rotateX(PI/2).translate(0,0,-.009),new T.MeshStandardMaterial({color:0x5b3b22,roughness:.7}))
 const key=new T.Group(),paddle=new T.Mesh(new T.BoxGeometry(.012,.04,.013,1,1,1).translate(0,0,.036),china),pin=new T.Mesh(new T.SphereGeometry(.0052,10,8).translate(0,0,.0435),new T.MeshStandardMaterial({color:0xb98a45,metalness:.8,roughness:.35}))
 key.add(paddle,pin);box.add(base,board,key)
 for(const m of [base,board,paddle])m.castShadow=m.receiveShadow=true
 const run=[plate.clone().add(V(0,.05,0)),plate.clone().add(V(.004,.9,0)),out('A',-4.09,2.86,-2.7),B.clone()]
 const lead=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(run,false,'catmullrom',.12),40,.005,5),cord.material);lead.castShadow=true;scene.add(lead)
 const sw=hands.press('bulb switch',box,{small:true,cursor:'turn',sign:'turn',material:'ceramic',when:strung,act:()=>{lit=!lit;s.bulbs=lit;hands.save?.();save();knock('ceramic','brass',.22,.1,hands.pan(plate),hands.near(plate));sw.turn=1}})
 lit=s.bulbs!==false;root.visible=lead.visible=strung()
 let shadowed=0
 world.rules.push((dt,t,on)=>{
  const here=strung(),cam=game.camera.position,away=hypot(cam.x-p[n>>1].x,cam.z-p[n>>1].z)
  if(s.bulbs!=null)lit=s.bulbs
  root.visible=lead.visible=here;if(!here){for(const f of lamps)f.lit=false;return}
  const sky=world.sky(),dusk=1-.82*sky.daylight*(sky.fog||sky.rain?.7:1),want=lit?.3+.7*dusk:0
  // Filaments warm up and die down. They never snap.
  power+=(want-power)*min(1,dt*(want>power?9:5))
  const flick=power>.02&&sin(t*1.3)*sin(t*7.7)>.985?.82:1,e=power*flick
  glow.color.setRGB(.16+3.1*e,.145+1.75*e,.115+.72*e)
  halo.material.uniforms.power.value=e*(.12+.95*dusk);halo.visible=e>.01
  for(const f of lamps){f.lit=e>.05&&dusk>.35&&away<24;f.light=15*e*dusk}
  key.rotation.z+=((lit?0:PI/2)-key.rotation.z)*min(1,dt*18)
  if(away>30||!on&&quiet>2)return
  quiet=on?0:quiet+dt;swing(min(dt,.05));lay()
  if((shadowed+=dt)>.4&&away<9&&world.wind(p[n>>1]).power>.5){shadowed=0;hands.shadow()}
 })

 // ── Chips of sky ─────────────────────────────────────────────────────
 // Found by looking up from the loft: only where a slate is really overhead.
 const chip=new T.BufferGeometry();chip.setAttribute('position',new T.Float32BufferAttribute([-1,0,-.4,.35,0,-1,1,0,.1,.2,0,.8,-.7,0,.6],3));chip.setIndex([0,1,4,1,3,4,1,2,3])
 const day=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false})
 const sky={A:null,B:null}
 for(const id of ['A','B']){
  const m=new T.InstancedMesh(chip,day,64);m.name='Sky between slates';m.userData.soft=true;m.frustumCulled=false;m.count=0;scene.add(m)
  sky[id]={m,tries:0,key:'',seed:id==='A'?771:2213}
 }
 const from=V(),normal=V(),spin=new T.Quaternion()
 world.rules.push(()=>{
  if(!hands.ready)return
  const w=world.sky(),b=w.night?.02:(w.hour===2?.36:w.daylight)*(w.rain||w.fog?.62:1.05),cam=game.camera.position
  day.color.setRGB(b*(w.daylight<.8?1.25:.92),b*(w.daylight<.8?.98:1),b*(w.daylight<.8?.8:1.16))
  for(const id of ['A','B']){
   const h=sky[id],c=cabins[id==='A'?0:1],key=JSON.stringify([s.slates?.[id+'roof'],s.build?.[id+'roof'],s.build?.[id+'slates'],finished(id)])
   if(key!==h.key){h.key=key;h.tries=0;h.m.count=0}
   h.m.visible=finished(id)
   if(h.tries>420||h.m.count>=64||hypot(cam.x-c.x,cam.z-c.z)>5||!hands.physics.ready(c.x,c.z))continue
   const rand=()=>((h.seed=Math.imul(h.seed,1664525)+1013904223>>>0)/4294967296)
   for(let k=0;k<6;k++){
    h.tries++
    const side=rand()<.5?-1:1,z=side*(.35+2.2*Math.sqrt(rand())),u=-3.5+7*rand();from.copy(out(id,u,2.72,z))
    const hit=hands.cast(from,UP,3.2)
    if(!hit||hit.surface!=='stone'||hit.point.y<3.2||h.m.count>=64)continue
    normal.copy(hit.normal);if(normal.y>0)normal.negate()
    spin.setFromUnitVectors(UP,normal);spin.multiply(q.setFromAxisAngle(UP,-c.angle*0+rand()*.5+(rand()<.3?PI/2:0)))
    const l=.007+.026*rand()**2.2
    h.m.setMatrixAt(h.m.count++,still.compose(hit.point.addScaledVector(normal,.004),spin,V(l,1,l*(.16+.3*rand()))));h.m.instanceMatrix.needsUpdate=true
   }
  }
 })

 // ── Leaning stock ────────────────────────────────────────────────────
 // Two old slabs and a few battens against the quiet gable of each house.
 let seed=9001
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function slab(w,h,t){
  const pts=[],k=11;for(let i=0;i<k;i++){const a=i/k*PI*2,r=1/max(Math.abs(cos(a))/(w/2),Math.abs(sin(a))/(h/2));pts.push(new T.Vector2(cos(a)*r*(.9+.1*rand()),sin(a)*r*(.9+.1*rand())))}
  const g=new T.ExtrudeGeometry(new T.Shape(pts),{depth:t,bevelSize:.006,bevelThickness:.006,bevelSegments:1,curveSegments:1}).translate(0,h/2,-t/2),uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.8+rand()*.004,uv.getY(i)*.8)
  return g
 }
 const coat=new T.MeshStandardMaterial({map:rock?.map||null,normalMap:rock?.normalMap||null,color:0x8f9288,roughness:.86})
 const pole=new T.MeshStandardMaterial({map:timber?.map||null,color:0xa79678,roughness:.88})
 const lean=(id,u,w,o)=>{const at=out(id,u,0,w);at.y=ground(at.x,at.z)-.015;o.position.copy(at);scene.add(o);o.traverse(m=>{m.castShadow=m.receiveShadow=true});return o}
 for(const [id,u,w,tint] of [['B',-4.27,-1.2,0x9a9484],['B',-4.34,-.86,0xa79c86],['A',4.27,1.35,0x948f80]]){
  const c=cabins[id==='A'?0:1],m=new T.Mesh(slab(.5+.16*rand(),.66+.2*rand(),.035+.02*rand()),coat.clone());m.material.color.set(tint)
  const g=new T.Group();g.name='Spare slab';g.add(m);g.rotation.order='YXZ';g.rotation.y=c.angle+(u<0?-PI/2:PI/2);m.rotation.x=-.31-.06*rand();m.rotation.y=(rand()-.5)*.16
  lean(id,u,w,g)
  hands.loose('spare slab '+id+w,g,{material:'slate',mass:14,shape:'box',grip:'two',hold:[0,-.5,-.72],when:()=>finished(id)})
 }
 for(let i=0;i<5;i++){
  const l=2.05+.55*rand(),tip=.2+.03*rand(),r=.014+.007*rand(),m=new T.Mesh(new T.BoxGeometry(r*2.4,l,r*1.5,1,6,1).translate(0,l/2,0),pole),P=m.geometry.attributes.position,bow=(rand()-.5)*.07
  for(let k=0;k<P.count;k++)P.setX(k,P.getX(k)+bow*sin(P.getY(k)/l*PI));m.geometry.computeVertexNormals()
  const g=new T.Group();g.name='Leaning batten';g.add(m);g.rotation.order='YXZ';g.rotation.y=-.22-PI/2+(rand()-.5)*.08;m.rotation.x=-tip;m.rotation.z=(rand()-.5)*.03
  lean('B',-4.045-l*sin(tip),.7+i*.095+rand()*.03,g)
  hands.loose('batten '+i,g,{material:'wood',mass:1.6,shape:'box',grip:'shaft',hold:[.26,-.95,-.7],when:()=>finished('B')})
 }
}
