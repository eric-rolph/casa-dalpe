import * as T from 'three'
import {ware,skin,shared} from './ware.js'
import {ground} from './landscape.js'

// Where feet, fire and work have marked the camp: worn earth, ash, bark and
// sawdust, grass flattened about the pegs. One drape and one scatter for all.
const V=(...a)=>new T.Vector3(...a),{clamp,lerp,smoothstep}=T.MathUtils,{sin,cos,PI,hypot,sqrt}=Math
export function campGround({game,state:s,hands,world}){
 const {scene,props}=game,kit=props.campKit,r=ware(301).rnd,farm=()=>s.farm
 // u cell, x, z, half sizes, turn, strength, and the stage it belongs to.
 const E=0,ASH=1,BARK=2,TROD=3,tent=()=>!farm()||farm().camp>=2,range=()=>!farm()||farm().heat>=2,wood=()=>!farm()||farm().cargo>=2,table=()=>!farm()||farm().cargo>=3
 const spots=[
  [E,2.75,3.95,.95,.62,.1,.95,range],[E,3.75,4.55,1.05,.6,-.5,.8,range],[ASH,2.72,3.62,.52,.30,.05,.95,range],[ASH,2.74,3.0,.62,.42,0,.8,range],[ASH,2.0,3.35,.3,.22,.6,.5,range],
  [BARK,1.60,2.95,.66,.52,.1,.95,wood],[BARK,2.45,-.72,.95,.42,0,.9,wood],[BARK,2.95,.55,.75,.44,.1,.95,wood],[E,2.75,1.35,.8,.75,.3,.75,wood],
  [E,5.95,4.02,.92,.50,0,.95,tent],[E,5.0,4.62,1.5,.36,.02,.9,table],[E,5.0,7.38,1.5,.36,-.02,.95,table],[E,5,6,1.25,.42,0,.5,table],[E,3.6,5.9,.5,.8,.1,.6,table],
  [BARK,-4.1,8.95,1.35,.62,-.34,1,wood],[E,-4.05,9.1,1.3,.5,-.34,.9,wood]]
 for(let i=0;i<8;i++){const a=(2*i+1)*PI/8;spots.push([TROD,6+3.1*sin(a),1+3.1*cos(a),.33,.30,a,1,tent])}
 const pos=[],nor=[],uv=[],col=[],idx=[],owner=[],n=V()
 spots.forEach(([cell,x,z,w,d,turn,k],q)=>{
  const M=9,b=pos.length/3,c=cos(turn),e=sin(turn)
  for(let j=0;j<=M;j++)for(let i=0;i<=M;i++){
   const u=i/M,v=j/M,px=(u-.5)*2*w,pz=(v-.5)*2*d,X=x+px*c+pz*e,Z=z-px*e+pz*c,h=ground(X,Z);pos.push(X,h+.0055+.0009*(q%5),Z)
   n.set(ground(X-.08,Z)-ground(X+.08,Z),.16,ground(X,Z-.08)-ground(X,Z+.08)).normalize();nor.push(n.x,n.y,n.z)
   uv.push((cell%2)*.5+.002+u*.496,1-Math.floor(cell/2)*.5-.002-v*.496);col.push(1,1,1,k)
   if(i&&j){const g=b+j*(M+1)+i;idx.push(g-M-2,g-1,g,g-M-2,g,g-M-1)}
  }
  owner.push([b,(M+1)**2])
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,4));g.setIndex(idx)
 const m=new T.Mesh(g,new T.MeshStandardMaterial({map:atlas(),transparent:true,vertexColors:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 m.name='contact earth';m.receiveShadow=true;m.renderOrder=1;m.userData.soft=true;scene.add(m)

 // Crumbs of bark, chips and charcoal, half sunk where they were trodden in.
 const parts=[['bark',.75,.34,.5],[['larch',{c:0xc39560}],1.1,.16,.46],['char',.62,.6,.62],[['flax',{c:0x9c8a4e}],3.1,.1,.12]].map(([st,a,b,c],i)=>{const k=ware(310+i);k.put(st,new T.DodecahedronGeometry(.011,0),{scale:[a,b,c]});if(i<2)k.put(st,new T.DodecahedronGeometry(.007,0),{at:[.012,-.001,.006],scale:[1.3,.5,.8]});return k.geometry()})
 const list=[[],[],[],[]]
 const strew=(kind,k,x,z,w,d,turn,when)=>{for(let i=0;i<k;i++){const a=r(0,2*PI),q=sqrt(r(0,1)),px=w*q*cos(a),pz=d*q*sin(a);list[kind].push([x+px*cos(turn)+pz*sin(turn),z-px*sin(turn)+pz*cos(turn),r(.6,1.7),r(0,6.28),r(-.3,.3),when])}}
 strew(0,46,1.60,2.95,.62,.5,0,wood);strew(0,34,2.45,-.72,.9,.36,0,wood);strew(0,54,2.95,.5,.72,.4,0,wood);strew(1,20,1.60,3.0,.66,.52,0,wood);strew(1,26,2.95,.5,.8,.45,0,wood);strew(1,54,-4.1,8.9,1.3,.55,-.34,wood);strew(0,22,-4.1,8.9,1.2,.5,-.34,wood)
 strew(2,34,2.72,3.6,.46,.26,0,range);strew(2,16,2.0,3.3,.24,.3,0,range);strew(0,9,2.3,3.7,.4,.25,0,range)
 for(let i=0;i<8;i++){const a=(2*i+1)*PI/8;strew(3,16,6+3.1*sin(a),1+3.1*cos(a),.2,.18,0,tent)}
 const D=new T.Object3D(),meshes=list.map((l,i)=>{const o=new T.InstancedMesh(parts[i],skin(parts[i]),l.length);o.name='Litter haze';o.receiveShadow=true;o.userData.soft=true;scene.add(o);return o})
 const put=()=>list.forEach((l,i)=>{l.forEach(([x,z,k,a,t,when],j)=>{D.position.set(x,ground(x,z)+.0028,z);D.rotation.set(t,a,-t*.7);D.scale.setScalar(when()?k:0);D.updateMatrix();meshes[i].setMatrixAt(j,D.matrix)});meshes[i].instanceMatrix.needsUpdate=true;meshes[i].computeBoundingSphere()})

 // The range stands on a few flat stones, as anything hot should.
 const k=ware(320),flags=[[2.28,2.78,.56,.50,.06],[2.88,2.74,.60,.46,-.04],[3.33,3.02,.32,.62,.03],[2.36,3.32,.62,.50,-.05],[2.95,3.36,.52,.42,.04],[2.62,3.80,.60,.36,-.03],[3.16,3.72,.42,.28,.1]]
 flags.forEach(([x,z,w,d,t],q)=>{
  const o=new T.Shape(),P=11;for(let i=0;i<P;i++){const a=i*2*PI/P,c=cos(a),e=sin(a),X=Math.sign(c)*Math.abs(c)**.36*w*.5*(1+.05*sin(q*3+i*2.3)),Y=Math.sign(e)*Math.abs(e)**.36*d*.5*(1+.05*cos(q*5+i*3.1));i?o.lineTo(X,Y):o.moveTo(X,Y)}
  k.put(['stone',{c:[0x77756b,0x6a6962,0x807b6e][q%3]}],new T.ExtrudeGeometry(o,{depth:.05,bevelEnabled:true,bevelSize:.009,bevelThickness:.009,bevelSegments:3}).rotateX(-PI/2),{at:[x,ground(x,z)-.041+.002*(q%3),z],rot:[.006*sin(q*2),t,.006*cos(q*3)],shade:p=>{const X=x+p.x,Z=z+p.z,u=smoothstep(.62-hypot((X-2.74)*.9,(Z-3)*1.2),-.05,.4);return (1-.5*u)*(1-.35*Math.exp(-(((X-2.72)/.3)**2+((Z-3.55)/.2)**2)))},wear:p=>p.y>.045?.25:.05})
 })
 const hearth=k.mesh('Hearth stone');scene.add(hearth)

 // Rings on the table. Three are old. A wet or full cup leaves a new one.
 const ringTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d');q.translate(64,64);for(let i=0;i<260;i++){const a=i/260*2*PI,w=1.4+1.5*Math.abs(sin(a*2.3+1))+.8*sin(a*7),al=.42+.42*sin(a*1.7+2)*sin(a*5);q.strokeStyle='rgba(255,255,255,'+clamp(al,0,1)+')';q.lineWidth=w*1.7;q.beginPath();q.arc(0,0,55,a,a+.04);q.stroke()}for(let i=0;i<9;i++){q.fillStyle='rgba(255,255,255,.35)';q.beginPath();q.arc(59*cos(i*2.4),59*sin(i*2.4),.8+i%3*.6,0,7);q.fill()}return new T.CanvasTexture(c)})()
 const RINGS=20,rings=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshStandardMaterial({map:ringTex,alphaMap:null,transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),RINGS)
 rings.name='contact rings';rings.userData.soft=true;rings.receiveShadow=true;rings.count=0;rings.renderOrder=2;scene.add(rings)
 const C=new T.Color(),marks=Array.isArray(s.things?.['camp rings'])?s.things['camp rings']:[]
 const old=[[4.31,6.19,.044,0x3a2113],[4.86,5.72,.040,0x4a2b18],[5.33,6.34,.044,0x3a2113],[4.36,6.10,.041,0x4d2f1c]];let wetRings=[]
 const ring=(i,x,y,z,rad,c)=>{D.position.set(x,y+.0012,z);D.rotation.set(0,x*40,0);D.scale.setScalar(rad*2.32);D.updateMatrix();rings.setMatrixAt(i,D.matrix);rings.setColorAt(i,C.setHex(c));rings.instanceMatrix.needsUpdate=true;rings.instanceColor.needsUpdate=true}
 const layRings=()=>{const all=[...(table()?old.map(([x,z,a,c])=>[x,.8832,z,a,c]):[]),...wetRings].slice(-RINGS);all.forEach((q,i)=>ring(i,...q));rings.count=all.length;rings.computeBoundingSphere?.()}
 hands.on('place',(t,h,surface)=>{
  const v=t.vessel;if(!v||t.mass>1.6||v.level<.05)return
  // Once it has come to rest, what ran down the outside stays behind on the wood.
  setTimeout(()=>{
   const p=t.root.position,wet=world.sky().rain&&world.exposed?.(p)
   if(wet||t.held||t.peg||1-2*(t.root.quaternion.x**2+t.root.quaternion.z**2)<.98)return
   const board=p.y>.875&&p.y<.892&&Math.abs(p.x-5)<1.25&&Math.abs(p.z-6)<.55
   if(!board&&(h||!/wood/.test(surface||'')))return
   wetRings=wetRings.filter(q=>hypot(q[0]-p.x,q[2]-p.z)>.03).slice(-(RINGS-old.length-1));wetRings.push([p.x,p.y,p.z,Math.min(.06,(t.box.max.x-t.box.min.x)*.32),v.liquid&&v.liquid!=='water'?0x3a2113:0x5b4430]);layRings()
  },700)
 })

 let last='',rain=0
 world.rules.push(dt=>{
  const w=world.sky(),key=[!!farm()&&JSON.stringify([farm().camp,farm().heat,farm().cargo]),w.snow>.5].join()
  rain+=((w.rain?1:0)-rain)*Math.min(1,dt*.12);shared.rain.value=rain
  m.material.opacity=1-smoothstep(w.snow,.12,.5);m.visible=m.material.opacity>.02;m.material.color.setScalar(1-.3*rain)
  if(key===last)return
  last=key
  const c=g.attributes.color;spots.forEach(([,,,,,,k,when],i)=>{for(let j=0;j<owner[i][1];j++)c.setW(owner[i][0]+j,when()?k:0)});c.needsUpdate=true
  put();for(const o of meshes)o.visible=w.snow<.5;hearth.visible=range();layRings();hands.shadow()
 })
 return {drape:m,meshes,rings,hearth,get wetRings(){return wetRings}}
}
// Four soft-edged patches on one sheet.
function atlas(){
 const c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d');let n=77123;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const cell=(X,Y,fn)=>{q.save();q.beginPath();q.rect(X,Y,256,256);q.clip();q.translate(X+128,Y+128);fn();q.restore()}
 const in1=()=>{const a=r()*2*PI,d=Math.pow(r(),.62)*112;return [d*cos(a)*(1+.1*sin(a*3)),d*sin(a)*(1+.1*sin(a*5+1)),d/112]}
 const blot=(x,y,w,col,a)=>{const g=q.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,col+a+')');g.addColorStop(1,col+'0)');q.fillStyle=g;q.fillRect(x-w,y-w,2*w,2*w)}
 cell(0,0,()=>{for(let i=0;i<150;i++){const [x,y,d]=in1();blot(x*.78,y*.78,26*(1.1-d*.6),'rgba('+(i%3?'104,80,56,':'126,100,71,'),.15*(1.1-d))}for(let i=0;i<900;i++){const [x,y,d]=in1();q.fillStyle='rgba('+(i%4?'72,53,36,':'160,134,101,')+(.34*(1-d))+')';q.fillRect(x,y,1+r()*2,1+r()*1.6)}
  // Boot prints, one over another.
  for(let i=0;i<9;i++){const [x,y]=in1();q.save();q.translate(x*.62,y*.62);q.rotate(r()*6);q.fillStyle='rgba(58,42,28,.16)';q.beginPath();q.ellipse(0,-9,7.5,14,0,0,7);q.fill();q.beginPath();q.ellipse(0,14,6,7,0,0,7);q.fill();q.strokeStyle='rgba(58,42,28,.2)';q.lineWidth=1.3;for(let j=-4;j<4;j++){q.beginPath();q.moveTo(-6,-9+j*3.2);q.lineTo(6,-9+j*3.2);q.stroke()}q.restore()}})
 cell(256,0,()=>{for(let i=0;i<120;i++){const [x,y,d]=in1();blot(x*.7,y*.7,24*(1.15-d*.7),'rgba('+(i%4?'150,144,136,':'60,52,46,'),.13*(1.1-d))}for(let i=0;i<620;i++){const [x,y,d]=in1();q.fillStyle=i%3?'rgba(196,190,180,'+(.36*(1-d))+')':'rgba(28,24,22,'+(.62*(1-d*.8))+')';const w=1+r()*(i%3?1.4:2.8);q.fillRect(x,y,w,w*(.6+r()*.6))}})
 cell(0,256,()=>{for(let i=0;i<90;i++){const [x,y,d]=in1();blot(x*.76,y*.76,22*(1.1-d*.6),'rgba('+(i%2?'88,60,38,':'150,112,70,'),.13*(1.1-d))}for(let i=0;i<760;i++){const [x,y,d]=in1();q.save();q.translate(x,y);q.rotate(r()*6.3);q.fillStyle='rgba('+(i%3===0?'204,160,104,':i%3===1?'70,45,30,':'112,74,46,')+(.72*(1-d*d))+')';q.fillRect(0,0,2+r()*7,1+r()*2);q.restore()}})
 cell(256,256,()=>{for(let i=0;i<46;i++){const [x,y,d]=in1();blot(x*.4,y*.4,24*(1.1-d*.5),'rgba(84,62,42,',.17)}for(let i=0;i<330;i++){const a=r()*2*PI,d0=10+r()*46,l=18+r()*40,b=a+(r()-.5)*1.1,x=d0*cos(a),y=d0*sin(a),k=1-(d0+l)/122;q.strokeStyle='rgba('+['112,116,58,','150,138,78,','92,92,44,','170,150,96,'][i%4]+(.62*clamp(k+.35,0,1))+')';q.lineWidth=.9+r()*1.5;q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+l*.5*cos(a),y+l*.5*sin(a),x+l*cos(b),y+l*sin(b));q.stroke()}})
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
