import * as T from 'three'

const {PI,sin,cos}=Math, tau=2*PI
const flax=0xd8b777, iron=0x433936, brass=0xbc8750
const greens=[0x54823b,0x406d35,0x748d34,0x51782b,0x839b39]
const offset=([x,y,z],u,v,w)=>[x+u,y+v,z+w]
function cord(put,c,points,r,steps=9){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 put(new T.TubeGeometry(path,steps,r,4),c)
}

function joinery({put,bar,box},random,tall){
 for(const s of [-1,1]){
  const x=s*.846
  // The five lines pass around both posts and finish in a short tail.
  if(tall)for(let row=0;row<5;row++){
   const y=.536+.134*row
   for(let i=0;i<2;i++)
    put(new T.TorusGeometry(.041-.0007*row,.0041,5,12),flax,[x,y+.007*i,-.39],[PI/2+.11*i,.1*s,0])
   bar(flax,[x-.018*s,y-.006,-.352],[x-.031*s,y+.013,-.359],.005,.005,5)
   if(row%2===0)cord(put,flax,[[x-.02*s,y,-.352],[x-.042*s,y-.013,-.347],[x-.049*s,y-.051,-.325]],.003,5)
  }
  // Thread the corner tie over its own turns and leave the ends uneven.
  for(const d of [-1,1]){
   const z=.39*d
   cord(put,flax,[[x+s*.042,.35,z],[x+s*.022,.365,z+.046],[x-s*.013,.389,z+.049],[x-s*.033,.377,z+.03]],.005)
   for(const h of [-1,1])
    cord(put,flax,[[x,.376,z+.045],[x+h*.014,.366,z+.057],[x+h*.017,.299+h*.017,z+.059]],.0036,6)
  }
  // Hammered straps set back from the edge of the shelf, over its braces.
  const u=s*.673
  box(iron,[u,.332,.575],[.036,.007,.325],[],.002)
  box(iron,[u,.312,.739],[.036,.043,.007],[],.002)
  for(const z of [.45,.696]){
   bar(0x312e2a,[u,.334,z],[u,.338,z],.013,.013,10)
   bar(brass,[u,.337,z],[u,.342,z],.009,.0075,6)
   put(new T.BoxGeometry(.011,.001,.0018),iron,[u,.342,z],[0,s*z*3,0])
  }
  for(const z of [-.293,.293]){
   bar(iron,[s*.793,.401,z],[s*.793,.406,z],.011,.009,8)
   bar(0x97938c,[s*.793,.406,z],[s*.793,.408,z],.006,.005,6)
  }
  for(const z of [-.29,.29]){
   box(iron,[s*.821,.205,z],[.006,.365,.037],[],.002)
   for(let n=0;n<3;n++){
    const y=.066+.135*n
    bar(brass,[s*.822,y,z],[s*.83,y,z],.01,.007,7)
   }
  }
  // Worn streaks on the side rails and pegs along the front edge.
  for(let i=0;i<15;i++){
   const a=.777+random()*.032,z=random()*.54-.32
   bar(i%3?0x704222:0xd89d5c,[s*a,.4026,z],[s*(a+.003),.4026,z+.046+.073*random()],.0014,.00015,3)
  }
  for(const u of [.29,.67]){
   bar(0x693f24,[s*u,.4,.391],[s*u,.403,.391],.011,.011,10)
   bar(0xe2b681,[s*u,.403,.391],[s*u,.404,.391],.0088,.0088,10)
  }
 }
 // The hazel canes lean away from the bed while the rope sags in the
 // middle. A diagonal hitch stays in contact even at the widest crossing.
 if(tall)for(let row=0;row<5;row++)for(let i=-3;i<=3;i++){
  const x=.228*i-.0037-.0023*row
  const f=Math.abs(x)/.855,b=f*f*(2-f)
  const y=.498+.134*row+.038*b,z=-.35-.019*b
  const stick=-.313-(y-.29)*.108
  cord(put,flax,[
   [x-.019,y,z],[x+.002,y+.013,stick+.011],
   [x+.011,y+.009,stick],[x,y+.003,stick-.011],
   [x-.011,y-.007,stick],[x-.005,y-.012,stick+.011],[x+.021,y,z]
  ],.003,10)
 }
}

// Each half of a leaf or petal folds up from a single shared vein. The
// points at both ends are single vertices so the tips have no pinched quads.
function blade(put,c,at,axis,across,up,length,width,arch,fold,petal=false){
 const pts=[],uv=[],idx=[]
 function point(t,s,w){
  const a=t*length,b=s*w*width,h=length*(arch*sin(PI*t)+fold*w*Math.abs(s))
  for(let i=0;i<3;i++)pts.push(axis[i]*a+across[i]*b+up[i]*h)
  uv.push(Math.abs(s),t)
 }
 point(0,0,0)
 for(const s of [-1,0,1])point(.38,s,petal?.75:1)
 for(const s of [-1,0,1])point(.78,s,petal?1:.72)
 point(1,0,0)
 for(let j=1;j<=2;j++)idx.push(0,j,j+1,j,j+3,j+1,j+1,j+3,j+4,j+3,7,j+4)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 put(g,c,at)
}

function leaf(put,p,a,l,w,rise,roll,c){
 const u=cos(a),v=sin(a)
 blade(put,c,p,[u,rise,v],[-v,roll,u],[0,1,0],l,w,.21,.085)
}

// Rotate around the tilted face of a flower. Petals turn up at the lip.
function petal(put,p,a,l,w,tilt,lift,c){
 const u=cos(a),v=sin(a),h=sin(tilt),b=cos(tilt)
 blade(put,c,p,[u,v*h+b*lift,-v*b+h*lift],[-v,u*h,-u*b],[0,b,h],l,w,-.12,.09,true)
}
function peaPod(put,tip,lean){
 const hull=new T.CylinderGeometry(1,1,1,7,13,true)
 const pos=hull.attributes.position
 for(let i=0;i<pos.count;i++){
  const t=.5-pos.getY(i),wave=sin(PI*t)
  const r=.001+.01*wave**.52*(1+.14*cos(9*PI*t))
  pos.setXYZ(i,lean*t+wave*.015+r*pos.getX(i),-.091*t,.007*t+.68*r*pos.getZ(i))
 }
 hull.computeVertexNormals();put(hull,0x839b39,tip)
 cord(put,0xc3be62,[tip,offset(tip,lean*.5+.024,-.045,.003),offset(tip,lean,-.091,.007)],.0015,6)
}

function climbers({put,bar,oval},random){
 // Different heights leave openings in the lattice above the three roots.
 const tips=[1.108,.871,.994,.633,.738,.992,1.137]
 for(let i=0;i<7;i++){
  const turn=random()*tau,x=(i-3)*.228,h=tips[i]-.368
  const stem=t=>[
   x-.012*t+.022*cos(turn+13*t)+.059*t**4*sin(turn),
   .368+h*t,-.323-.077*t+.019*sin(turn+13*t)
  ]
  cord(put,0x617d37,Array.from({length:15},(_,j)=>stem(j/14)),.005,21)
  for(let j=0;j<Math.floor(h/.071);j++){
   const t=(.043+.071*j)/h,base=stem(t),s=(j+i)%2?1:-1
   const dx=s*(.054+.034*random()),dz=.044*random()-.014
   const node=offset(base,dx,.025,dz)
   bar(0x88a44a,base,node,.0036,.0021,5)
   const a=Math.atan2(dz,dx)
   for(let n=-1;n<=1;n++){
    const reach=.06+random()*.045-.018*t
    const p=n?offset(base,dx*.51,.013,dz*.51):node
    leaf(put,p,a+n*1.12,reach,reach*(.34+.11*random()),.01+random()*.44-.26*t,random()-.47,greens[(i+j+n+1)%5])
   }
   if(j%3===1){
    // The upper banner, two wings and folded keel of a sweet pea.
    const flower=offset(node,s*.011,.033,.025)
    bar(0x839b39,node,flower,.0022,.0016,4)
    const angle=PI/2+s*.36
    petal(put,flower,angle,.032,.021,.87,.52,i%2?0xffc4b7:0xffefce)
    for(const d of [-1,1])petal(put,flower,angle+d*1.78,.021,.012,.87,.74,i%2?0xd97578:0xe4b4bf)
    oval(0xab5777,offset(flower,0,.002,.012),[.006,.007,.013],[],6)
   }else if(j===2||j===6){
    peaPod(put,node,.018*s)
   }
  }
  // Reach a real length of twine, coil around it twice, then taper away.
  for(let row=0;row<5;row++){
   if(row%2!==i%2)continue
   const dir=row<2?-1:1,xx=x+dir*.105,f=Math.abs(xx)/.855,b=f*f*(2-f)
   const y=.498+row*.134+.038*b,z=-.35-.019*b,t=(y-.043-.368)/h
   if(t>1)continue
   const curve=[stem(t),[x+dir*.059,y-.017,z+.011]]
   for(let n=0;n<=14;n++){
    const a=n*tau/6
    curve.push([xx+dir*n*.003,y-.009*cos(a),z+.009*sin(a)])
   }
   cord(put,0xaabe5b,curve,.0018,25)
  }
  const end=stem(1)
  for(const d of [-1,1])leaf(put,end,turn+d,.058,.019,.69,.45*d,0x839b39)
 }
}

function companions({put,bar,oval},random,perches,id){
 const spring=id==='springbed',sun=id==='sunbed'
 for(const s of [-1,1]){
  // Short sage rosettes trail out over the side boards, keeping the
  // working side of the hazel runners free for the frost cloth.
  for(let j=0;j<7;j++){
   const x=(.721+random()*.024)*s,z=-.24+j*.092+.017*sin(j*3.8+s)
   const p=[x,.366,z]
   const crown=offset(p,s*.019,.065+random()*.04,.008)
   bar(0x61733a,p,crown,.005,.003,5)
   for(let n=0;n<11;n++){
    const a=n*2.399+j,l=.062+.065*random(),top=n>5
    leaf(put,top?crown:offset(p,.011*s,.045,0),a,l,l*.21,top?random()*.63-.28:random()*.32-.22,
     random()-.5,[0x537448,0x71914c,0x4e7139,0x839b39,0x8caa62][n%5])
   }
   const spike=sun?j===1:spring?j%2===0:s>0?j===2||j===5:j===1||j===4
   if(spike){
    // Blue-violet flower spikes, lighter towards the unopened tips.
    for(let b=-1;b<=1;b++){
     const tip=offset(crown,.091*s+random()*.047,(spring?.202:.142)+random()*.105,.055*b)
     bar(0x64723f,crown,tip,.003,.0014,5)
     for(let n=0;n<9;n++){
      const f=n*.039,a=2.399*n
      const bud=tip.map((v,i)=>v*(1-f)+crown[i]*f)
      put(new T.IcosahedronGeometry(.009),spring?(n<3?0xc6e1fa:n<6?0x7493db:0x5452b5):n<3?0xd2b5e7:n<6?0x9e83cc:0x71559d,
       offset(bud,.006*cos(a),0,.006*sin(a)),[cos(a)*.55,0,sin(a)*.63],[.89,1.68,.92])
     }
    }
   }
   if(spike||j===3&&s>0)continue
   for(let n=0;n<2;n++){
    const tip=offset(crown,s*(.016+.113*random()),.044+.084*random(),.053*n-.027)
    const tilt=.31+random()*.84,gold=(j+n+(s>0?1:0))%3!==1
    const scale=(n?.031:.043)*(1+.19*sin(j*2.4+n+s))*(sun?1.32:spring?.8:1)
    bar(0x7a8b38,crown,tip,.003,.002,5)
    for(let d=0;d<11;d++){
     const a=d*tau/11+j
     petal(put,tip,a,scale*(.83+.23*random()),scale*.194,tilt,.09+.23*random(),
      sun?(gold?0xfc9826:d%2?0xed5222:0xcc3518):spring?(gold?0x8f99f5:0xffefea):gold?(d%2?0xffb736:0xe88825):(d%2?0xfff0cb:0xfffaed))
    }
    const center=offset(tip,0,.005*cos(tilt),.005*sin(tilt))
    oval(gold?0x994b1b:0xf9a92f,center,[.012,.008,.012],[tilt,0,0],7)
    if(n===0&&(s>0?j===1||j===4:j===2||j===5))perches.push(offset(center,0,.022,.002))
   }
  }
 }
}

function pollinators(k,root,perches){
 const swarm=k.group([0,0,0],root)
 if(!perches.length)return {swarm,tick(){}}
 const first=k.group([0,0,0],swarm)
 const body=k.batch(first,({bar,oval})=>{
  oval(0x382921,[0,.001,.013],[.008,.008,.008],[],7)
  oval(0x492914,[0,0,-.004],[.011,.01,.016],[],8)
  for(const z of [-.011,.004])oval(0xe3a131,[0,0,z],[.0113,.0105,.0045],[],8)
  for(const side of [-1,1]){
   for(const z of [-.008,0,.008])bar(0x412e22,[0,0,z],[side*.011,-.013,z+.001],.0013,.0008,4)
   bar(0x412e22,[.003*side,.004,.016],[.009*side,.008,.023],.001,.0006,4)
  }
 })
 body.castShadow=false
 const wing=new T.SphereGeometry(1,7,4).scale(.016,.0007,.006).rotateY(.42).translate(.014,0,-.006)
 const silk=new T.MeshStandardMaterial({color:0xe6f4ee,roughness:.23,transparent:true,opacity:.65,depthWrite:false})
 for(const d of [-1,1]){
  const o=new T.Mesh(wing,silk)
  o.scale.x=d;o.position.y=.008;first.add(o)
 }
 swarm.add(first.clone())
 function tick(t){
  if(!swarm.visible)return
  for(let i=0;i<2;i++){
   const b=swarm.children[i],a=perches[(i*2)%perches.length],c=perches[(i*2+1)%perches.length]
   const phase=t*(.86+i*.17)+i*1.32
   const f=T.MathUtils.smoothstep(sin(phase),-.65,.65),flight=4*f*(1-f)
   b.position.set(
    a[0]+(c[0]-a[0])*f+flight*.057*sin(phase*5),
    a[1]+(c[1]-a[1])*f+flight*(.105+.021*sin(t*11+i)),
    a[2]+(c[2]-a[2])*f)
   // A hand among the flowers sends them aside for a moment.
   ;(b.userData.home??=b.position.clone()).copy(b.position)
   if(b.userData.away)b.position.add(b.userData.away)
   b.rotation.y=phase+sin(phase)*.57
   b.rotation.x=.21+.11*cos(t*7+i)
   const beat=.31+flight*(.25+.55*sin(68*t))
   b.children[1].rotation.z=-beat;b.children[2].rotation.z=beat
  }
 }
 tick(0)
 return {swarm,tick}
}

export function parterre(k,root,id){
 const tall=id==='garden'
 const perches=[]
 k.batch(root,b=>joinery(b,k.noise,tall))
 const foliage=k.batch(root,b=>{
  if(tall)climbers(b,k.noise)
  companions(b,k.noise,perches,id)
 })
 const caps=k.batch(root,({oval,bar})=>{
  for(const x of [-.846,.846])for(const z of [-.39,.39])
   oval(0xe2eafa,[x,z>0?.506:tall?1.156:.611,z],[.044,.021,.043],[],8)
  for(const x of [-.793,.793])bar(0xe2eafa,[x,.399,-.361],[x,.399,.361],.024,.023,8)
 })
 const bees=pollinators(k,root,perches)
 return {tick:bees.tick,swarm:bees.swarm,update(s,sky){
  const winter=sky.index===1||sky.snow>.44
  caps.visible=sky.snow>.44
  foliage.visible=!winter
  bees.swarm.visible=!winter&&!sky.night&&!sky.rain&&!sky.flakes&&!sky.fog
 }}
}
