import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground} from './landscape.js'
import {texture} from './houses.js'

const {cos,sin,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
export function arrivalArt(game,s){
 let seed=352826
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const material=opts=>new T.MeshStandardMaterial({roughness:.95,vertexColors:true,...opts})
 const barkMap=new T.TextureLoader().load('./assets/knotted_pine_bark_diff_1k.jpg')
 barkMap.wrapS=barkMap.wrapT=T.RepeatWrapping;barkMap.colorSpace=T.SRGBColorSpace;barkMap.anisotropy=4
 const bark=material({map:barkMap,bumpMap:barkMap,bumpScale:.014}),stone=material({map:texture('schist'),bumpMap:texture('schist'),bumpScale:.018})
 const plain=material({}),leaves=material({side:T.DoubleSide})
 const groups=[]
 function patch(name,build){
   const parent=new T.Group()
   parent.name=name
   const bins=new Map()
   function add(g,m,shade,at,rotate){
     if(g.index){const next=g.toNonIndexed();g.dispose();g=next}
     if(rotate)g.applyQuaternion(rotate)
     g.translate(...at)
     const a=g.attributes.position,color=new Float32Array(a.count*3),c=new T.Color(shade)
     for(let i=0;i<a.count;i++)c.toArray(color,i*3)
     g.setAttribute('color',new T.BufferAttribute(color,3))
     if(!bins.has(m))bins.set(m,[])
     bins.get(m).push(g)
   }
   function pole(a,b,r,d,c,m=bark){
     const tail=v(...a),head=v(...b),axis=head.clone().sub(tail)
     const g=new T.CylinderGeometry(d,r,axis.length(),r<.04?6:12)
     if(m===bark){
       const uv=g.attributes.uv
       for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(.2,6*r),uv.getY(i)*axis.length())
     }
     add(g,m,c,tail.lerp(head,.5).toArray(),new T.Quaternion().setFromUnitVectors(v(0,1,0),axis.normalize()))
   }
   // Fine off-centre growth rings and radial checks on the sawn faces.
   function end(at,normal,r,phase){
     const q=new T.Quaternion().setFromUnitVectors(v(0,0,1),normal)
     const face=(g,c)=>add(g,plain,c,at,q)
     face(new T.CircleGeometry(r,32).translate(0,0,.001),0xe3ae6e)
     for(let j=1;j<=5;j++){
       const d=r*j*.17
       const g=new T.RingGeometry(d-.0011,d+.0011,32)
       const p=g.attributes.position
       for(let i=0;i<p.count;i++){
         const x=p.getX(i),y=p.getY(i),a=Math.atan2(y,x)
         const f=1+.024*sin(3*a+phase)+.015*cos(7*a+j*.3)
         p.setXYZ(i,x*f+r*.052,y*f,.0016)
       }
       face(g,0xa36636)
     }
     for(let i=0;i<3;i++){
       const a=phase+i*2.41
       const g=new T.PlaneGeometry(r*.33,.0023).translate(r*.813,0,.0019).rotateZ(a)
       face(g,0x71452b)
     }
   }
   function log(x,z,len,ang,r){
     const bed=t=>ground(x+cos(ang)*t,z+sin(ang)*t)
     const h=bed(-len*.5),slope=(bed(len*.5)-h)/len
     const pt=(t,off=0)=>[x+cos(ang)*t,h+r*.9+(t+len*.5)*slope+off,z+sin(ang)*t]
     pole(pt(-len*.5),pt(len*.5),r,r*.79,0xfbdac1)
     for(let j=0;j<Math.floor(len*1.42);j++){
       const t=(rnd()-.5)*len
       pole(pt(t,.44*r),[x+t*cos(ang)+rnd()*.3,pt(t)[1]+.11+rnd()*.18,z+t*sin(ang)+(rnd()-.5)*.59],.025,.011,0x9e7952)
     }
     for(const sign of [-1,1]){
       const t=sign*len*.5
       const normal=v(cos(ang),slope,sin(ang)).normalize().multiplyScalar(sign)
       end(pt(t),normal,r*(sign===1?.712:.902),x+t)
     }
   }
   function rock(x,z,y,w){
     const g=new T.DodecahedronGeometry(1,0).scale(w,.42*w,w*(.61+rnd()*.28)).rotateY(rnd()*PI).rotateX((rnd()-.5)*.25)
     add(g,stone,[0xb4ac91,0x777950,0xa2a08c,0x998573][Math.floor(rnd()*4)],[x,ground(x,z)+y,z])
   }
   function briar(x,z,width,depth,count,h){
     // Arching blackberry canes with folded, paired leaflets, fruit and dried flowers.
     const pos=[],colors=[],c=new T.Color()
     const tri=(p,q,r,light)=>{pos.push(...p,...q,...r);for(const f of [light*.55,light,light*.94])colors.push(f*c.r,f*c.g,f*c.b)}
     for(let k=0;k<count;k++){
       const X=x+(rnd()-.5)*width,Z=z+(rnd()-.5)*depth,a=rnd()*PI*2,L=(.34+.78*rnd())*h,Y=ground(X,Z)-.05
       const stem=t=>[X+L*.57*t*cos(a),Y+L*sin(2*t),Z+L*.57*t*sin(a)]
       for(let j=0;j<3;j++)pole(stem(j/3),stem((j+1)/3),.009,.005,0x714427,plain)
       const shade=[0x73832e,0xa99231,0xa6481f,0x61692c,0x474c27,0x8b902f,0x995427][Math.floor(rnd()*7)]
       for(let j=0;j<13;j++){
         const t=.21+.79*j/13,root=stem(t),b=a+j*2.399,len=.082+.162*rnd()
         const p=(u,w,lift)=>[root[0]+len*(u*cos(b)-w*sin(b)),root[1]+len*(.6*sin(2.5*u)-u*.72+lift+.35*w),root[2]+len*(u*sin(b)+w*cos(b))]
         c.setHex(shade)
         const tip=p(1,0,0),mid=p(.52,0,.08)
         for(const side of [-1,1]){
           const left=p(.34,side*.27,0),right=p(.71,side*.18,-.035)
           tri(root,mid,left,.85);tri(left,mid,right,1.04);tri(right,mid,tip,1.24)
         }
       }
       if(k%4===0){
         const [u,y,w]=stem(.88)
         for(let m=0;m<4;m++)add(new T.IcosahedronGeometry(.019,0),plain,k%8===0?0xd64122:0x392031,[u+.019*sin(m*2),y-.008*m,w+.023*cos(m*2)])
       }
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
     const b=new T.Mesh(g,leaves);b.castShadow=b.receiveShadow=true;parent.add(b)
   }
   build({briar,rock,log,pole,add,end})
   for(const [m,gs] of bins){
     const mesh=new T.Mesh(mergeGeometries(gs),m)
     gs.forEach(g=>g.dispose());mesh.receiveShadow=mesh.castShadow=true;parent.add(mesh)
   }
   game.scene.add(parent);groups.push(parent)
 }
 patch('The bramble bend',({briar,rock,pole})=>{
   briar(-1.42,11.34,6.65,1.58,135,.97);briar(-5.9,7.3,9,3,165,.79)
   for(let i=0;i<19;i++)rock(-3+4.6*rnd(),11.45+rnd(),.06,.12+.34*rnd())
   pole([-1.75,0,11.47],[-1.85,1.24,11.41],.046,.035,0x88502a)
   for(let i=0;i<3;i++)pole([-1.82,1.02+i*.05,11.42],[-1.83,1.07+i*.05,11.42],.046,.046,i===1?0xffefd3:0xb53824,plain)
 })
 patch('Windthrow on the terrace',({briar,log})=>{
   log(3.69,9.27,4.42,-.32,.21);log(4.17,8.79,3.22,-.11,.15)
   briar(4.11,8.24,5.4,2.8,95,.74)
 })
 patch('Fallen schist',({briar,rock})=>{
   for(let i=0;i<65;i++){
     const a=rnd()*6.28,d=rnd()*2.39
     rock(5.85+d*cos(a),2.7+d*sin(a),(.08+rnd()*.44)*(1-d/2.8),.21+.28*rnd())
   }
   briar(5.4,1.84,7.2,4.8,133,1.03)
 })
 patch('Larch for the chopping block',({log,briar})=>{
   log(2.29,19.07,3.58,-.76,.197);log(2.38,19.56,2.12,-.5,.118)
   briar(2.29,18.46,1.9,.72,23,.39)
 })
 // The piles along the verge trace the cleared approach without blocking it.
 patch('Canes by the old sign',({briar,pole})=>{
   briar(-3.74,10.74,1.35,.54,19,.3)
   for(let k=0;k<25;k++){
     const z=10.66+.44*rnd(),x=-3.93+rnd()*.43,y=ground(x,z)+.08+rnd()*.099
     pole([x-.59,y,z],[x+.35+rnd()*.37,y+.05*rnd(),z-.23+rnd()*.32],.021,.011,0x945c34,plain)
   }
 })
 patch('Fresh saw cuts',({add,end})=>{
   // Use the same eight draws as the old branch scatter so the chips stay put.
   const x=2.68+.02*rnd(),z=19.35+.02*rnd(),a=-.69
   const dx=(ground(x+.2,z)-ground(x-.2,z))/.4
   const dz=(ground(x,z+.2)-ground(x,z-.2))/.4
   const up=v(-dx,1,-dz).normalize()
   const axis=v(cos(a),dx*cos(a)+dz*sin(a),sin(a)).normalize()
   const side=axis.clone().cross(up)
   const base=v(x,ground(x,z),z).addScaledVector(up,.093)
   const place=(u,h,w)=>base.clone().addScaledVector(axis,u).addScaledVector(up,h).addScaledVector(side,w)
   const align=new T.Quaternion().setFromUnitVectors(v(0,1,0),axis)
   const centers=[[.168,0],[0,.097],[0,-.097]]
   const radius=u=>.102*(1-.12*(u/.448+.5))
   for(const [h,w] of centers){
     const phase=rnd()*PI*2,offset=(rnd()-.5)*.033
     const g=new T.CylinderGeometry(radius(.224),radius(-.224),.448,32,8)
     const {position:p,uv}=g.attributes
     for(let i=0;i<p.count;i++){
       const px=p.getX(i),pz=p.getZ(i),t=p.getY(i)/.448+.5,b=Math.atan2(pz,px)
       const k=1+.023*sin(11*b+phase+t*.6)+.022*sin(4*b+t*2)+.018*sin(t*12+2*b)
       p.setXYZ(i,px*k,p.getY(i),pz*k)
       uv.setXY(i,phase+uv.getX(i)*.641,uv.getY(i)*.448)
     }
     g.computeVertexNormals()
     add(g,bark,0xf9dcc2,place(offset,h,w).toArray(),align)
     for(const sign of [-1,1])end(place(offset+sign*.224,h,w).toArray(),axis.clone().multiplyScalar(sign),.918*radius(sign*.224),phase)
   }
   // Follow the outer arc of each round and span the three gaps under tension.
   for(const u of [-.154,.154]){
     const r=radius(u)+.003
     for(const shift of [-.007,.007]){
       const pts=[]
       centers.forEach(([h,w],j)=>{
         for(let k=0;k<=8;k++){
           const b=(2*j-1+k/4)*PI/3
           pts.push(place(u+shift,h+r*cos(b),w+r*sin(b)))
         }
       })
       const loop=new T.CatmullRomCurve3(pts,true)
       add(new T.TubeGeometry(loop,72,.007,6,true),plain,0xd9ad71,[0,0,0])
     }
     const y=.168+r+.007
     const tie=[[-.023,-.042],[.017,-.013],[-.012,.013],[.022,.036]].map(([s,w])=>place(u+s,y-w*w/(2*r),w))
     add(new T.TubeGeometry(new T.CatmullRomCurve3(tie),14,.007,6),plain,0xc99860,[0,0,0])
   }
   for(let i=0;i<125;i++){
     const u=1.82+rnd()*1.45,z=19.37+(rnd()-.5)*1.49
     const chip=new T.BoxGeometry(.017+rnd()*.046,.008,.028).rotateY(rnd()*PI).rotateX(rnd()*.44)
     add(chip,plain,i%3?0xe5b569:0xac6a3d,[u,ground(u,z)+.021,z])
   }
 })
 return {sync(){
   for(let i=0;i<3;i++)groups[i].visible=s.farm.clear<=i
   groups[4].visible=s.farm.clear>0
   groups[3].visible=!s.farm.rounds
   groups[5].visible=!!s.farm.rounds
 },hide(r){
   const m=r.id==='clear'?groups[r.level]:r.id==='fell'?groups[3]:null
   if(m)r.hide(m)
   if(r.id==='fell')r.hide(groups[5])
   const names={camp:['Packed bell tent','Groundsheet and loose tent poles','Bedroll on deck'],cargo:['Pack delivery · schist and larch','Pack delivery · schist and larch','Final box · kitchen tools']}
   const name=names[r.id]?.[r.level]
   if(name){const o=game.scene.getObjectByName(name);if(o)r.hide(o)}
 }}
}
