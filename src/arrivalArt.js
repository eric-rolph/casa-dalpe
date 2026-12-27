import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground} from './landscape.js'
import {slab,weathered,dice} from './craft.js'

const {cos,sin,PI}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
export function arrivalArt(game,s){
 let seed=352826
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const {bark,stone,plain,leaf:leaves}=game.props.shop.mats
 const groups=[]
 // The larch by the trail has three lengths left in it, sawn to the bark and
 // not taken yet. Each is good for one bundle.
 const lengths=[];let taken=0,had=s.farm?.rounds||0,bundle=null,tied=[],pulled=had>2
 function patch(name,build){
   const parent=new T.Group()
   parent.name=name
   let bins=new Map()
   // Trunks and the old waymark stay apart from the leaves, so a hand can move them.
   function apart(title,at,draw){
     const outer=bins;bins=new Map();draw()
     const own=new T.Group();own.name=title;own.position.copy(at);finish(own,at);bins=outer;return own
   }
   function finish(into,origin){
     for(const [m,gs] of bins){
       const mesh=new T.Mesh(mergeGeometries(gs),m)
       if(origin)mesh.geometry.translate(-origin.x,-origin.y,-origin.z)
       if(m===leaves)mesh.userData.soft=true
       mesh.userData.surface=m===stone?'stone':m===bark?'bark':'wood'
       gs.forEach(g=>g.dispose());mesh.receiveShadow=mesh.castShadow=true;into.add(mesh)
     }
     if(into!==parent)parent.add(into)
   }
   function add(g,m,shade,at,rotate){
     if(g.index){const next=g.toNonIndexed();g.dispose();g=next}
     if(rotate)g.applyQuaternion(rotate)
     g.translate(...at)
     if(!g.attributes.color){const a=g.attributes.position,color=new Float32Array(a.count*3),c=new T.Color(shade)
     for(let i=0;i<a.count;i++)c.toArray(color,i*3)
     g.setAttribute('color',new T.BufferAttribute(color,3))}
     if(!bins.has(m))bins.set(m,[])
     bins.get(m).push(g)
   }
   function pole(a,b,r,d,c,m=bark,N=r<.04?6:14){
     const tail=v(...a),head=v(...b),axis=head.clone().sub(tail)
     const g=new T.CylinderGeometry(d,r,axis.length(),N)
     if(m===bark){
       const uv=g.attributes.uv
       for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(.2,6*r),uv.getY(i)*axis.length())
     }
     add(g,m,c,tail.lerp(head,.5).toArray(),new T.Quaternion().setFromUnitVectors(v(0,1,0),axis.normalize()))
   }
   // A living branch: swollen where it leaves the trunk, never quite round.
   function limb(a,b,r,d,phase,torn=false){
     const tail=v(...a),head=v(...b),axis=head.clone().sub(tail),L=axis.length(),g=new T.CylinderGeometry(d,r,L,20,8,true),p=g.attributes.position,uv=g.attributes.uv,shade=new Float32Array(p.count*3),c=new T.Color()
     for(let i=0;i<p.count;i++){
       const X=p.getX(i),Z=p.getZ(i),Y=p.getY(i),q=Math.atan2(Z,X),k=1+.04*sin(4*q+Y*9+phase)+.03*sin(7*q-Y*21)+.035*sin(Y*31+q)
       p.setXYZ(i,X*k,Y,Z*k);uv.setXY(i,uv.getX(i)*.42,Y*.9)
       c.setHex(0xf0cdb2).multiplyScalar(.78+.2*Math.abs(sin(q*4+Y*5))).toArray(shade,3*i)
     }
     g.setAttribute('color',new T.BufferAttribute(shade,3));g.computeVertexNormals()
     axis.normalize();const turn=new T.Quaternion().setFromUnitVectors(v(0,1,0),axis);add(g,bark,0xffffff,tail.clone().lerp(head,.5).toArray(),turn)
     // Snapped by the fall, with the pale heart standing out in splinters.
     if(torn)for(let i=0;i<17;i++){
       const q=i*2.4,w=d*Math.sqrt((i+.5)/17)*.93,o=v(w*cos(q),0,w*sin(q)).applyQuaternion(turn).add(head),l=.012+.055*Math.abs(sin(i*3.7+phase))*(1-.5*w/d)
       pole(o.clone().addScaledVector(axis,-.02).toArray(),o.clone().addScaledVector(axis,l).toArray(),.0085,.0014,i%3?0xd9ae74:0xb98550,plain,5)
     }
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
   function log(x,z,len,ang,r,title,more,parts){
     const bed=t=>ground(x+cos(ang)*t,z+sin(ang)*t)
     const h=bed(-len*.5),slope=(bed(len*.5)-h)/len
     const pt=(t,off=0)=>[x+cos(ang)*t,h+r*.9+(t+len*.5)*slope+off,z+sin(ang)*t]
     const draw=(from=0,to=1e9)=>{
     // Swellings at the old whorls, plates of bark and a slight bow.
     const tail=v(...pt(-len*.5)),head=v(...pt(len*.5)),axis=head.clone().sub(tail),L=axis.length()
     const g=new T.CylinderGeometry(r*.79,r,L,26,Math.round(L*11),true),p=g.attributes.position,uv=g.attributes.uv,shade=new Float32Array(p.count*3),c=new T.Color()
     for(let i=0;i<p.count;i++){
       const X=p.getX(i),Z=p.getZ(i),Y=p.getY(i),b=Math.atan2(Z,X),e=Math.abs(Y)/L*2
       const k=1+.03*sin(9*b+Y*1.3+x)+.022*sin(5*b-Y*3)+.024*sin(Y*9+2*b)+.05*Math.exp(-(((Y*1.42+40)%1-.5)**2)*60)*(1+sin(3*b+Y*4))*.5
       p.setXYZ(i,X*k+.02*sin(Y*1.1),Y,Z*k+.014*cos(Y*1.7))
       uv.setXY(i,uv.getX(i)*Math.max(.4,Math.round(6*r)),Y*.9)
       c.setHex(0xfbdac1).multiplyScalar((.8+.2*Math.abs(sin(b*4+Y*2)))*(e>.985?.7:1)).toArray(shade,3*i)
     }
     g.setAttribute('color',new T.BufferAttribute(shade,3));g.computeVertexNormals()
     const rows=g.parameters.heightSegments,down=axis.clone().normalize()
     if(to<1e9){
       // Only these rows of the skin. A saw's width is missing at each inner end.
       g.setIndex([...g.index.array].filter((_,i,all)=>{const k=rows-1-(Math.min(...[0,1,2].map(q=>all[i-i%3+q]))/27|0);return k>=from&&k<to}))
       for(let i=0;i<p.count;i++){const k=rows-(i/27|0);if(k===from&&k)p.setY(i,p.getY(i)+.004);if(k===to&&k<rows)p.setY(i,p.getY(i)-.004)}
     }
     add(g,bark,0xffffff,tail.clone().lerp(head,.5).toArray(),new T.Quaternion().setFromUnitVectors(v(0,1,0),down))
     for(const [t,A,B] of stubs){
       if(to<1e9&&((t/len+.5)*rows<from||(t/len+.5)*rows>=to))continue
       pole(A,B,.025,.015,0x9e7952,bark,9)
       // Snapped short, with the pale heart showing in splinters.
       const d=v(...B).sub(v(...A)).normalize();for(let q=0;q<4;q++)pole(B,[B[0]+d.x*(.018+.012*q)+.006*sin(q*2),B[1]+d.y*(.018+.011*q),B[2]+d.z*(.018+.01*q)+.006*cos(q*2)],.0065,.0012,0xd9ae74,plain,5)
     }
     for(const sign of [-1,1]){
       const t=sign*len*.5
       const normal=v(cos(ang),slope,sin(ang)).normalize().multiplyScalar(sign)
       const k=sign<0?from:Math.min(to,rows)
       if(k&&k<rows){const at=pt((k/rows-.5)*len);end(v(...at).addScaledVector(normal,-.004).toArray(),normal,r*.985*(1-.21*k/rows),x+k)}
       else end(pt(t),normal,r*(sign===1?.79:.995),x+t)
     }
     more?.(pt)
     }
     const stubs=[];for(let j=0;j<Math.floor(len*1.42);j++){const t=(rnd()-.5)*len,A=pt(t,.44*r);stubs.push([t,A,[x+t*cos(ang)+rnd()*.3,pt(t)[1]+.11+rnd()*.18,z+t*sin(ang)+(rnd()-.5)*.59]])}
     if(!parts)return apart(title||'Fallen larch',v(...pt(0)),draw)
     // Fifteen rows of the skin make three rounds.
     const rows=Math.round(v(...pt(len*.5)).distanceTo(v(...pt(-len*.5)))*11),dir=v(cos(ang),slope,sin(ang)).normalize()
     draw(0,rows-15*parts)
     for(let i=0;i<parts;i++){
       const to=rows-15*i,mid=(to-7.5)/rows,at=v(...pt((mid-.5)*len)),root=apart('Larch to saw',at,()=>draw(to-15,to))
       lengths.push({root,at,dir,len:15/rows*v(...pt(len*.5)).distanceTo(v(...pt(-len*.5))),radius:u=>r*(1-.21*(mid+u/len))})
     }
   }
   function rock(x,z,y,w){
     const deep=.61+rnd()*.28,turn=rnd()*PI,lean=(rnd()-.5)*.25,tone=[0xb4ac91,0x8d8c74,0xa2a08c,0x998573][Math.floor(rnd()*4)],own=dice(Math.round((x*91+z*57)*1000)>>>0)
     const h=.84*w,g=slab(2*w,h,2*w*deep,own,{detail:w>.22?4:3,cuts:7})
     game.props.shop.paint(g,weathered(tone,own,{h}))
     g.translate(0,-h/2,0).rotateY(turn).rotateX(lean);add(g,stone,tone,[x,ground(x,z)+y,z])
   }
   function briar(x,z,width,depth,count,h){
     // Arching blackberry canes with folded, paired leaflets, fruit and dried flowers.
     const pos=[],colors=[],uvs=[],c=new T.Color()
     const card=(P,quad,light)=>{for(const i of [0,1,2,0,2,3]){pos.push(...P[i]);uvs.push(...quad[i]);const f=light*(i>1?1.1:.72);colors.push(f*c.r,f*c.g,f*c.b)}}
     const halves=[[[.5,0],[.5,1],[0,1],[0,0]],[[1,0],[1,1],[.5,1],[.5,0]]]
     for(let k=0;k<count;k++){
       const X=x+(rnd()-.5)*width,Z=z+(rnd()-.5)*depth,a=rnd()*PI*2,L=(.34+.78*rnd())*h,Y=ground(X,Z)-.05
       const stem=t=>[X+L*.57*t*cos(a),Y+L*sin(2*t),Z+L*.57*t*sin(a)]
       for(let j=0;j<3;j++)pole(stem(j/3),stem((j+1)/3),.009,.005,0x714427,plain)
       const shade=[0x73832e,0xa99231,0xa6481f,0x61692c,0x474c27,0x8b902f,0x995427][Math.floor(rnd()*7)]
       // Every other leaf borrows its size from the one before.
       for(let j=0,last=0;j<24;j++){
         const t=.16+.82*j/24,root=stem(t),b=a+j*2.399,len=last=j%2&&j<23?last*.86:(.082+.162*rnd())*.66
         c.setHex(shade).lerp(new T.Color(0x6f6438),.18);c.offsetHSL(.012*sin(j*3+k),.04*sin(j*7),.03*sin(j*5+k))
         for(const turn of [0,1.18,-1.18]){
           const d=b+turn,L=len*(turn?.8:1)*1.12,w=L*.37,s0=len*.3,ox=root[0]+s0*cos(b),oz=root[2]+s0*sin(b),oy=root[1]+len*.12,sag=.32+.22*sin(j*2.7+turn)
           const at=(u,q)=>[ox+L*u*cos(d)-q*w*sin(d),oy+L*(.34*u-sag*u*u)+Math.abs(q)*w*.38,oz+L*u*sin(d)+q*w*cos(d)]
           card([at(0,0),at(1,0),at(1,-1),at(0,-1)],halves[0],.86);card([at(0,1),at(1,1),at(1,0),at(0,0)],halves[1],1.02)
         }
         if(j%6===1)pole(root,[root[0]+len*.32*cos(b),root[1]+len*.12,root[2]+len*.32*sin(b)],.0022,.0016,0x7c5a2c,plain,4)
       }
       if(k%4===0){
         const [u,y,w]=stem(.88)
         for(let q=0;q<3;q++)for(let m=0;m<9;m++){const e=m*2.4,l=m/8,R=.0085*Math.sqrt(1-(2*l-1)**2*.8);add(new T.IcosahedronGeometry(.0052,1),game.props.shop.mats.glaze,k%8===0?0x9c2432:m%3?0x1d1026:0x2b1734,[u+.026*sin(q*2.1)+R*cos(e),y-.022*q-.017*l,w+.026*cos(q*2.1)+R*sin(e)])}
       }
     }
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals()
     // Light falls through leaves from every side, so lean the normals upward.
     const n=g.attributes.normal,up=v(0,0,0);for(let i=0;i<n.count;i++){up.fromBufferAttribute(n,i);if(up.y<0)up.negate();up.y+=.7;up.normalize().toArray(n.array,3*i)}
     const b=new T.Mesh(g,leaves);b.castShadow=b.receiveShadow=true;b.userData.soft=true;parent.add(b)
   }
   build({briar,rock,log,pole,limb,add,end,apart})
   finish(parent)
   game.scene.add(parent);groups.push(parent)
 }
 patch('The bramble bend',({briar,rock,pole,apart})=>{
   briar(-1.42,11.34,6.65,1.58,135,.97);briar(-5.9,7.3,9,3,165,.79)
   for(let i=0;i<19;i++)rock(-3+4.6*rnd(),11.45+rnd(),.06,.12+.34*rnd())
   apart('Old waymark',v(-1.75,ground(-1.75,11.47),11.47),()=>{
     const y=ground(-1.75,11.47)
     pole([-1.75,y-.2,11.47],[-1.85,y+1.24,11.41],.046,.037,0xc0926a,bark,16)
     pole([-1.85,y+1.24,11.41],[-1.853,y+1.262,11.409],.037,.02,0xb79a72,plain,16)
     for(let i=0;i<3;i++)pole([-1.8323-i*.004,y+1.02+i*.05,11.4206-i*.0024],[-1.8363-i*.004,y+1.071+i*.05,11.4182-i*.0024],.0412-i*.0004,.041-i*.0004,i===1?0xe9d9ba:0xa03a28,plain,18)
   })
 })
 patch('Windthrow on the terrace',({briar,log,limb,apart,end})=>{
   // One sound limb still stands up from the trunk. It has to come off
   // before the trunk will roll.
   const up=v(.03,1,.21).normalize(),foot=v(0,0,0),at=u=>foot.clone().addScaledVector(up,u).toArray()
   const trunk=log(3.69,9.27,4.42,-.32,.21,'Windthrown larch',pt=>{foot.set(...pt(-.66));limb(at(.1),at(.288),.071,.053,1.7);end(at(.288),up,.051,2.2)})
   const top=apart('Sound limb',v(...at(.29)),()=>{limb(at(.29),at(.57),.053,.039,4.1,true);end(at(.29),up.clone().negate(),.051,2.2)})
   top.userData.up=up;trunk.updateWorldMatrix(true,false);trunk.attach(top)
   log(4.17,8.79,3.22,-.11,.15,'Windthrown top')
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
   log(2.29,19.07,3.58,-.76,.197,'',null,2);log(2.38,19.56,2.12,-.5,.118,'',null,1)
   // The thin one goes first.
   lengths.unshift(lengths.pop())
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
 patch('Fresh saw cuts',({add,end,apart})=>{
   // Use the same eight draws as the old branch scatter so the chips stay put.
   const x=2.68+.02*rnd(),z=19.35+.02*rnd(),a=-.69
   const centers=[[.168,0],[0,.097],[0,-.097]],grain=centers.map(()=>[rnd()*PI*2,(rnd()-.5)*.033])
   const radius=u=>.102*(1-.12*(u/.448+.5))
   // The last length wants the place of the first bundle, which is then
   // pulled out of the way.
   tied=[[x,z,a],[3.33,18.81,-1.02]].map(([x,z,a])=>{
     const dx=(ground(x+.2,z)-ground(x-.2,z))/.4
     const dz=(ground(x,z+.2)-ground(x,z-.2))/.4
     const up=v(-dx,1,-dz).normalize()
     const axis=v(cos(a),dx*cos(a)+dz*sin(a),sin(a)).normalize()
     const side=axis.clone().cross(up)
     const base=v(x,ground(x,z),z).addScaledVector(up,.093)
     const place=(u,h,w)=>base.clone().addScaledVector(axis,u).addScaledVector(up,h).addScaledVector(side,w)
     const align=new T.Quaternion().setFromUnitVectors(v(0,1,0),axis)
     bundle??={base,axis,up,side}
     return apart('Tied larch rounds',base,()=>{
       for(const [i,[h,w]] of centers.entries()){
         const [phase,offset]=grain[i]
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
     })
   })
   for(let i=0;i<125;i++){
     const u=1.82+rnd()*1.45,z=19.37+(rnd()-.5)*1.49
     const chip=new T.BoxGeometry(.017+rnd()*.046,.008,.028).rotateY(rnd()*PI).rotateX(rnd()*.44)
     add(chip,plain,i%3?0xe5b569:0xac6a3d,[u,ground(u,z)+.021,z])
   }
 })
 return {sync(){
   for(let i=0;i<3;i++)groups[i].visible=s.farm.clear<=i
   groups[4].visible=s.farm.clear>0
   // What was sawn stays gone until nobody is there to see it made good.
   const {rounds}=s.farm
   if(rounds>had)taken=Math.min(3,taken+1)
   if(lengths[0].at.distanceTo(game.camera.position)>9||taken<rounds)taken=Math.min(3,rounds)
   had=rounds;lengths.forEach((o,i)=>{o.root.visible=i>=taken})
   groups[5].visible=!!rounds;if(!rounds)pulled=false
   tied.forEach((o,i)=>{o.visible=!!i===pulled})
 },next(){
   if(taken>2){taken=Math.min(2,s.farm.rounds);lengths.forEach((o,i)=>{o.root.visible=i>=taken})}
   if(taken>1&&!pulled){pulled=true;tied.forEach((o,i)=>{o.visible=!!i})}
   return {...lengths[taken],bundle:taken?null:bundle}
 },hide(r){
   // The fallen larch itself is sawn, so it stays where it lies.
   const m=r.id==='clear'&&r.level!==1?groups[r.level]:null
   if(m)r.hide(m)
   const names={camp:['Packed bell tent','Groundsheet and loose tent poles','Bedroll on deck'],cargo:['Pack delivery · schist and larch','Pack delivery · schist and larch','Final box · kitchen tools']}
   const name=names[r.id]?.[r.level]
   if(name){const o=game.scene.getObjectByName(name);if(o)r.hide(o)}
 }}
}
