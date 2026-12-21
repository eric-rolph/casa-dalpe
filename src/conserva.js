import * as T from 'three'
import {kit} from './orto.js'
import {basinAt} from './basin.js'
import {ground} from './landscape.js'
import {crops,rootCrop,short} from './seedling.js'
import {runoff} from './sound.js'

const {PI,sin,cos}=Math,tau=2*PI
const V=(...p)=>new T.Vector3(...p)
const ease=T.MathUtils.smoothstep
const tint=[0xcf3517,0xec7615,0x8a2442,0xd98430,0x9b1c3d,0xac526c,0xff693b,0x703947,0xf2a92a,0x658636,0xd96513,0xcbbe68,0x659451]
const flesh=[0xfe8851,0xffad39,0xf2b4a0,0xf5ce81,0xe76e87,0xffd999,0xffecd0,0xffebba,0xffdc5b,0xccda8b,0xffad26,0xffe3a0,0xc9dd68]
const brass=0xcc9140,twine=0xe1b77d,bronze=0x754422
const shelf=i=>[-.807+i*.201,1.283,-.298]
const bench=[0,1.083,.355]
const jarAt=[.075,0,0]
function shaped(path){return new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),46)}
function position(o,a,b,t,h,d){
 o.position.lerpVectors(V(...a),V(...b),t)
 o.position.y+=h*sin(PI*t)
 if(d)o.position.add(d)
}

function kilner(k,parent,id,filled){
 const jar=k.group([0,0,0],parent),lid=k.group([0,.162,0],jar)
 const liquid=k.group([0,.01,0],jar)
 const glass=k.batch(jar,({put})=>{
  put(shaped([[0,0],[.052,0],[.063,.007],[.067,.017],[.067,.119],[.059,.134],
   [.052,.14],[.052,.16],[.056,.162],[.055,.168],[.047,.168],[.047,.143],
   [.06,.12],[.062,.017],[.056,.01],[.001,.01]]),0xbee7d7)
 })
 glass.material=new T.MeshStandardMaterial({color:0xe3f4e9,roughness:.14,transparent:true,opacity:.17,depthWrite:false})
 glass.castShadow=false
 k.batch(jar,({put,oval,arc,bar})=>{
   for(const y of [.009,.142,.151,.158,.166])put(new T.TorusGeometry(y<.1?.063:.052,.0019,6,44).rotateX(PI/2),0xadcec3,[0,y,0])
   for(let i=0;i<3;i++){
    arc(0xe2f4de,[[-.044,.035+i*.027,.051],[-.042,.041+i*.027,.052],[-.041,.052+i*.027,.053]],.001)
   }
   // A hand-painted, waxed label curves with the glass.
   const panel=(c,r,h,a)=>put(new T.CylinderGeometry(r,r,h,28,1,true,-a,2*a),c,[0,.074,0])
   panel(0x88452c,.068,.061,.79)
   panel(0xffedc0,.0686,.057,.74)
   for(let i=-1;i<=1;i+=2)for(let j=0;j<3;j++)
    oval(0xb95832,[i*.034,.061+j*.013,.060],[.0014,.0014,.0013],[],6)
   oval(tint[id],[0,.071,.069],[.014,.012,.0027],[],12)
   bar(0x565229,[0,.079,.07],[.003,.093,.07],.0015)
   oval(0x5a732c,[.009,.087,.07],[.007,.003,.002],[0,0,.36],9)
 })
 const fill=k.batch(liquid,({put})=>{
   put(shaped([[0,0],[.055,0],[.06,.008],[.06,.111],[.054,.12],[0,.12]]),tint[id])
 })
 const nectar=new T.Color(tint[id]).lerp(new T.Color(0xe28628),.48)
 fill.material=new T.MeshStandardMaterial({color:nectar,emissive:nectar,emissiveIntensity:.51,transparent:true,opacity:.64,depthWrite:false,roughness:.21})
 fill.castShadow=false
 const edge=k.batch(fill,({put,oval})=>{
  put(new T.TorusGeometry(.052,.0016,5,38),0xfad991,[0,.119,0],[PI/2,0,0])
  for(let i=0;i<16;i++)oval(0xffdc84,[.056*cos(i*.31),.111+.004*sin(i),.056*sin(i*.31)],[.0017,.0018,.0016],[],6)
 })
 edge.material=new T.MeshBasicMaterial({color:0xffdf8e,transparent:true,opacity:.65,depthWrite:false})
 edge.castShadow=false;edge.renderOrder=2
 fill.renderOrder=1;glass.renderOrder=2
 const pieces=k.batch(liquid,({box})=>{
   for(let j=0;j<132;j++){
    const a=j*2.4,r=j<106?.049:.038*Math.abs(sin(j))
    box(j%3?flesh[id]:tint[id],[r*cos(a),.012+.095*((j*.431)%1),r*sin(a)],
      [.015,.015+.004*sin(a),.016],[.37*j,a,.21*j],.0012)
   }
 })
 pieces.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:nectar,emissiveIntensity:.27})
 pieces.castShadow=false
 k.batch(lid,({put,bar,arc})=>{
   bar(brass,[0,-.006,0],[0,.009,0],.056,.056,36)
   // Bias-cut check cloth. Gather the skirt into alternating creases.
   const n=72,m=23,pts=[],cols=[],idx=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const t=j/m,a=i*tau/n,fall=ease(t,.56,1)
    const r=.056*Math.min(1,t/.56)+fall*(.017+.008*cos(11*a))
    const y=.012-fall*(.045+.007*sin(5*a))+.004*fall*sin(11*a)
    pts.push(r*cos(a),y,r*sin(a))
    const x=8.3*t*cos(a),z=8.3*t*sin(a)
    const c=new T.Color([0xffedbf,0xe37d60,0xae2615][(Math.floor(x)&1)+(Math.floor(z)&1)])
    cols.push(c.r,c.g,c.b)
    const w=i+j*(n+1)
    if(j&&i){if(j>1)idx.push(w-n-2,w-n-1,w);idx.push(w-n-2,w,w-1)}
   }
   const cloth=new T.BufferGeometry()
   cloth.setAttribute('position',new T.Float32BufferAttribute(pts,3))
   cloth.setAttribute('color',new T.Float32BufferAttribute(cols,3))
   cloth.setIndex(idx);cloth.computeVertexNormals();put(cloth,0xe27f5c)
   for(const y of [-.005,-.001])put(new T.TorusGeometry(.064,.0023,7,48).rotateX(PI/2),twine,[0,y,0])
   for(const s of [-1,1]){
    arc(twine,[[0,0,.066],[s*.031,.012,.064],[s*.035,.004,.068],[s*.023,-.005,.069],[0,0,.066]],.0021)
    arc(twine,[[0,0,.066],[s*.013,-.017,.078],[s*.021,-.049,.081]],.002)
   }
 })
 lid.visible=liquid.visible=filled
 return {jar,lid,liquid,pieces,fill}
}

// The open jar and its check cover travel to the picnic table with the loaf.
export function picnicJar(parent,id){
 const {jar,lid,liquid}=kilner(kit(parent),parent,id,true)
 jar.scale.setScalar(.86);liquid.scale.y=.94
 jar.rotation.y=.22
 lid.position.set(-.06,.058,.155)
 lid.rotation.y=-.52
 return liquid
}

export function conserva({scene}){
 const base=new T.Group(),[x,z]=basinAt
 base.position.set(x,ground(x,z),z)
 base.name='La dispensa · spring preserves';scene.add(base)
 const k=kit(base)
 k.batch(base,({box,bar})=>{
   for(const dx of [-.894,-.316]){
    box(0x755034,[dx,1.084,-.38],[.046,.435,.036])
    bar(0x96663e,[dx,1.108,-.364],[dx,1.248,-.221],.019,.019,6)
    bar(brass,[dx,1.161,-.364],[dx,1.161,-.352],.006)
   }
   box(0xa87342,[-.605,1.264,-.30],[.678,.038,.214],[],.007)
   box(0x985523,[-.605,1.286,-.202],[.678,.024,.015])
 })
 const jars=new Map()
 function update(s){
   for(const o of jars.values())o.visible=false
   ;(s.jars||[]).slice(-3).forEach((id,i)=>{
    if(!crops[id])return
    const key=i*100+id
    if(!jars.has(key)){
      const {jar}=kilner(k,base,id,true)
      jar.position.fromArray(shelf(i));jar.rotation.y=.073*sin(i*6.2+id)
      jars.set(key,jar)
    }
    jars.get(key).visible=true
   })
 }
 return {base,update,tick(){},clear(i){
   for(const [key,o] of jars)if(Math.floor(key/100)===i)o.visible=false
 }}
}

// Split only triangles straddling the knife plane. Untouched skin keeps
// its vertex colors and grain from the garden through the last cut.
function slice(k,board,id){
 const fruit=k.crop(id,board),g=fruit.geometry,attr=g.attributes
 const angle=rootCrop(id)||id===7||id===9?PI*.5:0
 g.rotateZ(angle);g.computeBoundingBox()
 const size=g.boundingBox.getSize(V()),center=g.boundingBox.getCenter(V())
 const factor=Math.min(.303/size.x,.165/size.y,.166/size.z)
 g.translate(-center.x,-center.y,-center.z);g.scale(factor,factor,factor)
 const span=size.x*factor,low=-span/2
 const n=7,bins=Array.from({length:n},()=>[]),bin=x=>Math.min(n-1,Math.max(0,Math.floor((x-low)*n/span)))
 function trim(points,x,sign){
   const result=[]
   for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    const a=sign*(p[0]-x)>=0,b=sign*(q[0]-x)>=0
    if(a)result.push(p)
    if(a!==b){
     const t=(x-p[0])/(q[0]-p[0])
     result.push(p.map((v,j)=>v+t*(q[j]-v)))
    }
   }
   return result
 }
 const names=['position','normal','color','finish']
 for(let j=0;j<attr.position.count;j+=3){
   const tri=[j,j+1,j+2].map(i=>names.flatMap(name=>[...attr[name].array.subarray(i*3,i*3+3)]))
   const xs=tri.map(p=>p[0])
   const a=bin(Math.min(...xs)),b=bin(Math.max(...xs))
   for(let i=a;i<=b;i++){
    let points=tri
    if(i>a)points=trim(points,low+i*span/n,1)
    if(i<b)points=trim(points,low+(i+1)*span/n,-1)
    for(let h=2;h<points.length;h++)bins[i].push(points[0],points[h-1],points[h])
   }
 }
 fruit.removeFromParent();g.dispose()
 // Radially close each section with its pale flesh. Pull each cap
 // in by a hair to avoid coplanar surfaces before the blade comes down.
 const color=new T.Color(flesh[id])
 for(let i=1;i<n;i++){
   const plane=low+span*i/n
   const points=bins[i].filter(v=>Math.abs(v[0]-plane)<1e-7)
   if(points.length<3)continue
   let cy=0,cz=0
   for(const p of points){cy+=p[1]/points.length;cz+=p[2]/points.length}
   const angle=p=>Math.atan2(p[2]-cz,p[1]-cy)
   points.sort((a,b)=>angle(a)-angle(b))
   for(const side of [-1,1]){
    const bin=bins[side>0?i-1:i]
    const cap=(y,z,light)=>[plane-side*.0001,y,z,side,0,0,
      color.r*light,color.g*light,color.b*light,0,0,0]
    const middle=cap(cy,cz,1.13)
    // The six cut faces of an aubergine reveal a ring of tiny seeds.
    if(id===7&&i>=2&&i<=5){
     const radius=Math.min(...points.map(v=>Math.hypot(v[1]-cy,v[2]-cz)))
     for(let j=0;j<19;j++){
      const a=j*2.4,r=radius*(.34+.28*sin(j*5.2))
      const seed=(u,v)=>[plane-side*.00005,cy+r*cos(a)+u,cz+r*sin(a)+v,side,0,0,.53,.32,.095,0,0,0]
      bin.push(seed(-.0016,0),seed(0,-side*.00087),seed(.0016,0),seed(.0016,0),seed(0,side*.00087),seed(-.0016,0))
     }
    }
    for(let j=0;j<points.length;j++){
     const a=points[j],b=points[(j+1)%points.length]
     if(Math.abs(angle(a)-angle(b))<.00001)continue
     const u=cap(a[1],a[2],1),v=cap(b[1],b[2],1)
     bin.push(middle,side>0?u:v,side>0?v:u)
    }
   }
 }
 const pieces=bins.map(vertices=>{
   const geo=new T.BufferGeometry()
   names.forEach((name,j)=>{
    const arr=new Float32Array(vertices.length*3)
    vertices.forEach((v,i)=>arr.set(v.slice(3*j,3*j+3),3*i))
    geo.setAttribute(name,new T.BufferAttribute(arr,3))
   })
   const o=new T.Mesh(geo,fruit.material)
   o.castShadow=o.receiveShadow=true
   o.position.y=size.y*factor*.5+.001
   board.add(o)
   return o
 })
 return {pieces,span,n}
}

function chefKnife(k,base){
 const knife=k.group([0,0,0],base)
 k.batch(knife,({bar,box,put})=>{
  const edge=new T.Shape()
  edge.moveTo(-.068,.003);edge.lineTo(.027,.003)
  edge.quadraticCurveTo(.106,.003,.132,.05)
  edge.lineTo(-.068,.058);edge.closePath()
  put(new T.ExtrudeGeometry(edge,{depth:.003,bevelThickness:.0007,bevelSize:.0007,bevelSegments:2}).rotateY(PI/2),0xc5ccce,[-.001,0,0])
  bar(0xf8f8df,[0,.003,.07],[0,.003,-.044],.0018)
  box(0x925425,[0,.04,.135],[.027,.034,.136],[],.009)
  box(brass,[0,.04,.072],[.029,.037,.014])
  for(const z of [.102,.143,.183])bar(brass,[-.014,.04,z],[.014,.04,z],.004)
 })
 return knife
}

function hotBrine(r,k){
 const pan=k.group([.31,0,0])
 k.batch(pan,({put,bar,arc})=>{
   put(shaped([[0,0],[.07,0],[.081,.009],[.084,.118],[.079,.119],[.077,.014],[0,.011]]),0xc97342)
   put(new T.TorusGeometry(.082,.004,8,44).rotateX(PI/2),0xdac19b,[0,.118,0])
   for(const y of [.029,.038])put(new T.TorusGeometry(.081,.0013,5,44).rotateX(PI/2),bronze,[0,y,0])
   bar(brass,[.066,.078,0],[.143,.102,0],.013,.012)
   bar(0x925425,[.12,.094,0],[.231,.13,0],.014,.02)
   bar(brass,[.117,.094,0],[.129,.097,0],.016)
   arc(0x725328,[[.226,.13,-.009],[.245,.135,-.014],[.25,.135,0],[.245,.135,.014],[.226,.13,.009]],.003)
 })
 const brine=r.mat(0xf4b94a,{transparent:true,opacity:.79,roughness:.21})
 const liquid=r.mesh(new T.CylinderGeometry(.077,.076,.082,44),brine,[0,.054,0],pan)
 const jet=r.mesh(new T.CylinderGeometry(.008,.005,1,14),brine)
 jet.visible=false
 const vapor=r.mesh(new T.PlaneGeometry(.22,.169),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{age:{value:0}},
  vertexShader:`varying vec2 st;
   void main(){st=uv;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying vec2 st;uniform float age;
   void main(){
    float a=0.,y=st.y;
    for(int i=0;i<4;i++){
     float j=float(i),t=age*2.+j*1.7;
     float d=st.x-.33-.112*j+.034*sin(t-8.*y)+.05*y*cos(13.*y-t);
     d/=.013+.065*y;
     a+=exp(-d*d)*(.58+.42*cos(t-8.*y));
    }
    gl_FragColor=vec4(.98,.96,.87,.26*a*smoothstep(0.,.25,y)*(1.-smoothstep(.29,.98,y)));
   }`
 }),[.31,.182,0])
 r.update(t=>{vapor.material.uniforms.age.value=t})
 const sound=runoff(.18)
 r.cleanup(()=>sound.stop())
 function pour(t){
   const lift=ease(t,0,.37),angle=1.6*ease(t,.24,.91)
   pan.rotation.z=angle
   const edge=V(-.082,.118,0).applyQuaternion(pan.quaternion)
   pan.position.set(.31,0,0).lerp(V(.075,.321,0).sub(edge),lift)
   const amount=ease(t,.33,1)
   liquid.scale.y=Math.max(.001,1-amount)
   liquid.position.y=.013+.041*(1-amount)
   const lip=edge.add(pan.position)
   const bottom=.044+.088*amount
   jet.visible=t>.34&&t<.975
   jet.position.set(lip.x,(lip.y+bottom)/2,0)
   jet.scale.set(1,Math.max(.001,lip.y-bottom),1)
   vapor.position.set(.31-.235*lift,.182+.03*amount,0)
   sound.move(.985*ease(t,.26,1))
   return amount
 }
 return {pour,rest(t){
   pan.rotation.z=1.6*(1-t)
   pan.position.lerpVectors(V(.075,.321,0).sub(V(-.082,.118,0).applyAxisAngle(V(0,0,1),1.6)),V(.31,0,0),t)
   pan.position.y+=.061*sin(PI*t)
   vapor.visible=t<.88
   sound.stop()
 }}
}

export function preserve(r){
 const {state:s,root,game}=r,id=r.ingredient
 const {base,clear}=game.conserva
 const shelfIndex=Math.min(s.jars?.length||0,2)
 const target=V(...shelf(shelfIndex)).sub(V(...bench))
 const k=kit(root)
 root.position.copy(base.position).add(V(...bench))
 game.washstand.hidePortion()
 r.hide(game.washstand.basket)
 r.cleanup(()=>{game.conserva.update(s);game.washstand.update(s)})
 k.batch(root,({box,bar})=>{
   for(let j=0;j<4;j++)box(j%2?0xb37942:0xbf8750,[-.097,-.022,-.188+j*.124],[1.34,.044,.123],[],.005)
   for(const x of [-.713,.29]){
     box(0x73562c,[x,-.127,-.093],[.049,.17,.216])
     for(const z of [-.169,.043]){
      bar(0x654218,[x,-.19,-.131],[x,-.062,z],.022,.019,6)
      bar(0x423122,[x,-.003,z],[x,.001,z],.007)
     }
   }
 })
 const boardAt=[-.288,.027,0],board=k.group(boardAt)
 r.box(r.wood(0xe1b67f),[0,-.013,0],[.408,.026,.293],.012,board)
 k.batch(board,({box,bar})=>{
   box(0xa87342,[-.245,-.013,0],[.113,.023,.077],[],.009)
   for(const x of [-.163,.163])for(const z of [-.126,.126])
    bar(0x985523,[x,-.002,z],[x,.001,z],.006)
 })
 const knife=chefKnife(k,board)
 const {pieces,n,span}=slice(k,board,id)
 const {jar,lid,liquid,fill}=kilner(k,root,id,false)
 const pan=hotBrine(r,k)
 jar.position.fromArray(jarAt)
 r.total=6
 r.light([.13,.74,.44],.54,1.8)
 let chop=0,packed=0,brine=0,sealed=false
 r.detailStatus=()=>({preserving:id,chop,packed,brine,sealed})
 r.view([-.195,.633,.526],[-.21,.068,.004],37,root,.001)
 const at=j=>span*(j/n-.5)
 r.step({from:[at(1),.096,.13],to:[at(n-1),.096,.13],parent:board,
  hint:'Draw the knife across the '+short[id].toLowerCase(),surface:'hardwood',resumeDrag:true,seconds:1.86,
  move(t){
   const pos=t*(n-1),j=Math.floor(pos),u=pos-j
   const cut=Math.floor(pos+.5),rise=cos(PI*u)**2
   knife.position.set(at(1+j+ease(u,.62,.96)),.161*rise,0)
   knife.rotation.x=-.11*rise
   for(let i=0;i<n;i++){
    const f=ease(pos-i,.48,.86)
    pieces[i].position.x=-.009*(n-1-i)*f
    pieces[i].position.z=.018*sin(i*4.26)*f
    pieces[i].rotation.y=(.081*cos(i*2.3)-.36)*f
   }
   if(cut>chop){r.sound('snip',.6);r.sound('wood',.26)}
   chop=cut
  },done(){
   crossCut()
  }})
 function crossCut(){
   // Work back along the board. Each section becomes its own little pile
   // only when the curved edge of the knife reaches it.
   const piles=[]
   for(let i=0;i<n;i++){
    const pile=k.group([span*((i+.5)/n-.5)-.009*(n-1-i),0,0],board)
    pile.visible=false
    k.batch(pile,({box})=>{
      const h=1+2.6*sin(PI*(i+.43)/n)
      for(let j=0;j<Math.floor(h*5);j++){
       const layer=Math.floor(j/7),a=j*2.4+i*5.71
       const d=Math.sqrt((j%7+.3)/7)*(1-.23*layer)
       const z=.074*d*sin(a)+.023*cos(i*2.47)+.005*sin(j)
       const x=.029*d*cos(a)+.004*cos(6*i+2*j)
       const skin=layer===0&&j%3!==1||sin(a*11)<-.6
       box(skin?tint[id]:flesh[id],[x,.012+layer*.021+.003*sin(i*7+j),z],
         [.022+.006*sin(j*2),.022,.023],[.18*cos(j),a,.24*cos(i+2*j)],.003)
      }
    })
    piles.push(pile)
   }
   const start=knife.position.clone(),x=at(n)-.01
   r.tween(.31,t=>{
     knife.position.lerpVectors(start,V(x,.171,0),t)
     knife.rotation.y=.78*t
   },()=>{
    let notes=0
    r.step({from:[x,.133,.082],to:[at(0)-.024,.133,.082],parent:board,
     hint:'Rock the blade back to dice the slices',surface:'hardwood',resumeDrag:true,
     move(t){
      const beat=n*t,cut=Math.floor(beat+.5)
      knife.position.set(x-(span+.065)*t,.018+.156*cos(PI*beat)**2,0)
      knife.rotation.set(.12*sin(PI*beat),.88,.07*cos(PI*beat))
      for(let i=0;i<n;i++){
       const f=ease(beat,n-i-.59,n-i-.27)
       const o=pieces[i]
       o.visible=f<.99;o.scale.set(1,1-.98*f,1)
       piles[i].visible=f>0
       piles[i].position.y=.013*sin(PI*f)
       piles[i].scale.setScalar(Math.max(.01,f))
      }
      if(cut>notes){r.sound('snip',.45);r.sound('wood',.26)}
      notes=cut
     },done(){
       pieces.splice(0,pieces.length,...piles)
       root.attach(knife)
       const start=knife.position.clone()
       const rot=knife.quaternion.clone()
   r.view([-.096,.847,.797],[-.073,.154,.016],44,root,.37)
   r.tween(.4,t=>{
    knife.position.copy(start).lerp(V(-.659,.022,-.058),ease(t,0,1))
    knife.quaternion.slerpQuaternions(rot,new T.Quaternion().setFromEuler(new T.Euler(0,0,-PI*.5)),t)
   },pack)
    }})
   })
 }
 function pack(){
   const tip=[-.063,.335,0]
   r.step({mode:'place',from:[boardAt[0]-.141,.028,.096],to:[.075,.165,0],
    hint:'Lift the board and tip the pieces into the jar',surface:'hardwood',move(t,d){
      position(board,boardAt,tip,t,.079,d)
      board.rotation.z=-.773*t
    },done(){
     const chunks=pieces.map((_,i)=>{
       const group=k.group()
       group.visible=false
       k.batch(group,({box})=>{
         for(let j=0;j<6;j++){
          const a=j*tau/6+i
          box(j===0||j===4?tint[id]:flesh[id],[.021*cos(a),j*.008,.021*sin(a)],
            [.017,.014,.015],[a,j,j*.4],.002)
         }
       })
       return group
     })
     liquid.visible=true
     fill.visible=false
     r.tween(.95,t=>{
       packed=ease(t,.31,.96)
       liquid.scale.setScalar(.015+.979*packed)
       pieces.forEach((o,i)=>{
        const f=ease(t,.064*(n-1-i),.55+.072*(n-1-i))
        const x=span*((i+.5)/n-.5),size=1-ease(f,.32,.8)
        o.position.x=T.MathUtils.lerp(x-.009*(n-1-i),.184,ease(f,0,.64))
        o.scale.setScalar(Math.max(.0001,size))
        o.visible=size>.001
        o.rotation.y=.4*f
        const chunk=chunks[i],u=ease(f,.48,1)
        chunk.visible=u>0&&u<1
        chunk.position.set(.015+.06*ease(u,0,.42),.273-.228*u*u,.003*cos(17*u+i))
        chunk.rotation.y=2.4*u
        chunk.scale.setScalar(ease(u,0,.39)*(1-ease(u,.81,1)))
       })
     },()=>{
       r.sound('bowl',.47)
       r.tween(.32,t=>{
         position(board,tip,boardAt,t,.064)
         board.rotation.z=-.773*(1-t)
       },pour)
     })
   }})
 }
 function pour(){
   r.view([.251,.519,.715],[.137,.139,0],38,root,.33)
   r.tween(.344,null,()=>r.step({mode:'pour',from:[.51,.125,0],to:[.075,.166,0],
    hint:'Tip the copper pan to cover the pieces with hot brine',surface:'steel',seconds:2,
    move(t){
      brine=pan.pour(t)
      fill.visible=brine>.001
      fill.scale.y=brine
    },done(){
      r.sound('sprinkle',.5)
      r.tween(.48,t=>pan.rest(t),close)
    }}))
 }
 function close(){
   lid.visible=true
   r.view([.114,.444,.405],[.077,.124,0],36,root,.32)
   r.tween(.34,t=>{lid.position.y=.162+.092*(1-ease(t,0,1))},()=>{
    r.sound('metal',.29)
    r.step({mode:'turn',from:[.075,.176,0],turns:1.08,hint:'Turn the checked lid until it seats',surface:'steel',
     move(t){lid.rotation.y=tau*1.08*(1-t);lid.position.y=.162+.007*(1-t)},
     done(){
      sealed=true;r.sound('pin',.54)
      clear(shelfIndex)
      r.view([-.198,.77,1.02],[-.234,.128,-.24],40,root,.51)
      r.tween(.53,null,shelve)
     }})
   })
 }
 function shelve(){
   const end=target.toArray()
   r.step({mode:'place',from:[.075,.09,0],to:[end[0],end[1]+.09,end[2]],
    hint:'Set your preserve on the shelf',surface:'hardwood',
    move(t,d){position(jar,jarAt,end,t,.37,d);jar.rotation.y=.075*sin(t*PI)},
    done(){
     r.sound('bowl',.54);r.earn(id)
     clear(shelfIndex)
     r.hint(short[id]+' preserve · tucked away')
     r.view([-.383,.464,-.003],[-.608,.28,-.639],39,root,.53)
     r.tween(.9,null,()=>r.finish(id))
    }})
 }
}
