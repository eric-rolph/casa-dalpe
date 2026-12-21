import * as T from 'three'

const {sin,cos,PI}=Math, tau=2*PI
const vec=(...a)=>new T.Vector3(...a)
const offset=(p,a,r,h)=>p.clone().add(vec(r*cos(a),h,r*sin(a)))

// Retain the original six world-space picking points, including the terrain
// offsets, without advancing either the camp or the paint random stream.
export function berryPatch(original,{mesh,pole,batch,standard,greens,ground}){
 const grips=Array.from({length:6},(_,i)=>{
   const box=new T.Box3(),v=vec()
   for(const m of original.children){
     if(m.material.color.getHex()===0x6b882b)continue
     const p=m.geometry.attributes.position,n=p.count/6
     for(let j=i*n;j<(i+1)*n;j++)box.expandByPoint(v.fromBufferAttribute(p,j))
   }
   return box.getCenter(vec())
 })
 original.removeFromParent()
 original.children.forEach(m=>m.geometry.dispose())
 return [0,1,2,3].map(s=>{
   const rose=s===0,winter=s===1,spring=s===2,summer=s===3
   const bark=standard([0x884122,0x885638,0x799332,0x755130][s])
   const leaf=greens.clone()
   leaf.onBeforeCompile=greens.onBeforeCompile
   leaf.color.setHex([0xc1a444,0x73a889,0xa2cd53,0x79ae4e][s])
   const skin=standard(0xf4e4da,{vertexColors:true,emissive:0x9d1226,roughness:.73})
   // A waxy bloom softens direct sunlight, even on the rain-wet fruit.
   skin.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
       '#include <roughnessmap_fragment>\nroughnessFactor = min(1., roughnessFactor + .22);')
   }
   const crown=standard(spring||summer?0x76a132:0x472525)
   const petal=standard(0xfff8df),gold=standard(0xffce56)
   const branch=(a,b,w)=>pole(bark,a.toArray(),b.toArray(),w*.65,w,6)
   function blade(root,a,L,W,rise,seed){
     const p=[],uv=[],colors=[],idx=[],twist=.42*sin(seed*4)
     for(let j=0;j<=14;j++){
       const t=j/14,arch=sin(t*PI)
       const half=W*(.012+arch**(winter?.46:.76))*(1+(spring?.52:summer?-.42:.22)*(t-.5))*(winter?1:j%2?.88:1.09)
       for(let k=-1;k<=1;k++){
         const z=k*half
         p.push(t*L,rise*t+arch*L*.24+Math.abs(z)*.28+z*twist,t*t*.016*cos(seed)+z)
         uv.push(t,.5+k*.48)
         const l=(.55+.56*t+.1*cos(seed))*(k===1?.88:1)
         colors.push(l*(rose?1.45+.61*sin(seed):.87),l,l*.92)
         const n=j*3+k+1
         if(j&&k>-1)idx.push(n-4,n-3,n,n-4,n,n-1)
       }
     }
     const g=new T.BufferGeometry()
     for(const [key,data,size] of [['position',p,3],['color',colors,3],['uv',uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size))
     g.setIndex(idx);g.computeVertexNormals()
     mesh(g,leaf,...root.toArray(),0,-a)
   }
   const bunches=[]
   grips.forEach((grip,i)=>{
     const theta=i*2.4,base=vec(grip.x,ground(grip.x,grip.z)-.025,grip.z)
     const fork=offset(base,theta,-.06,grip.y-base.y-(spring||summer?.025:.11))
     const head=offset(grip,theta,0,spring||summer?.079:-.022)
     branch(base,fork,spring?.005:.009)
     branch(fork,head,.005)
     for(let j=0;j<(winter?10:7);j++){
       const a=theta+j*2.4,h=.13+.8*j/(winter?10:7)
       const node=base.clone().lerp(fork,h),tip=offset(node,a,spring?.132:summer?.093:.064,spring?.013:.042)
       branch(node,tip,.0037)
       if(rose||summer)branch(node,offset(node,a+2,.025,-.018),.005)
       if(rose){
         for(let k=0;k<2;k++)for(let d of [-1,1])blade(node.clone().lerp(tip,.3+.43*k),a+d*1.15,.063,.02,.018,j+k)
         blade(tip,a,.082,.025,.013,j)
       }else if(winter){
         for(let k of [-1,1])blade(tip,a+k*.89,.073,.03,.025,j+k)
       }else{
         for(let k=-1;k<=1;k++)blade(tip,a+k*1.11,(k?.11:.144)*(summer?1.21:1),spring?.052:.045,.026*sin(j+k),i+j+k)
         if(spring&&j%3===0){
           const center=offset(tip,a,.031,.069)
           branch(tip,center,.0026)
           for(let k=0;k<5;k++){
             const b=k*tau/5
             mesh(new T.SphereGeometry(1,8,5),petal,...offset(center,b,.016,0).toArray(),0,-b,.23).scale.set(.016,.005,.012)
           }
           mesh(new T.SphereGeometry(.01,8,5),gold,...center.toArray())
         }
       }
     }
     for(let k=0;k<(winter?7:summer?3:spring?4:5);k++){
       const a=theta+2.4*k,p=offset(grip,a,winter?.042:.056,(k-(winter?3:summer?1:spring?1.5:2))*(winter?.012:.022))
       const r=(winter?.023:summer?.031:spring?.035:.024)*(1+.115*sin(i*17+k*9))
       const H=r*(rose?1.55:winter?.92:1.19)
       branch(head,offset(p,a,0,(summer||spring?1:-1)*H*.93),.003)
       bunches.push({p,r,H,a})
     }
   })
   const plant=batch()
   // Equal vertex counts per picking point let the gathering routine split
   // each material into the exact same fruit seen on the approach.
   function bead(p,r,h,color,segments=12){
     const g=new T.SphereGeometry(1,segments,segments===12?9:5)
     const c=new T.Color(color),pos=g.attributes.position,colors=[]
     for(let k=0;k<pos.count;k++){
       const y=pos.getY(k),x=pos.getX(k)
       const taper=spring?1+.39*y:rose?1-.12*y:1
       pos.setXYZ(k,x*taper,y,pos.getZ(k)*taper)
       const z=pos.getZ(k),seed=137*p.x+93*p.y+52*p.z
       const blush=sin(4*x+3*z+seed)*cos(5*y-3*z-seed)
       const bloom=sin(17*x+11*y+seed)*cos(23*z-13*y+seed)
       const f=.81+.24*y+.09*x+.16*blush+.089*bloom
       colors.push(c.r*f,c.g*f*(1.07+.4*y+.26*blush),c.b*f*(1-.12*blush))
     }
     g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
     g.computeVertexNormals()
     mesh(g,skin,...p.toArray()).scale.set(r,h,r)
   }
   bunches.forEach(({p,r,H,a},j)=>{
     const c=rose?(j%4?0xff4b16:0xff8224):winter?0xdf1439:spring?(j%5?0xff291c:0xff6030):0xb20e3e
     bead(p,r*(summer?.77:1),H*(summer?.79:1),c)
     if(summer)for(let k=0;k<28;k++){
       const t=(k+.5)/14-1,b=a+k*2.4,d=r*Math.sqrt(1-t*t)*(.8+.17*t)
       bead(offset(p,b,d,H*t*.81),r*.354,r*.36,[0xef1941,0xff4359,0xda1245][(j+k)%3],7)
     }
     if(spring)for(let k=0;k<28;k++){
       const t=(k+.5)/14-1,b=a+k*2.4,d=r*Math.sqrt(1-t*t)*(1+.39*t)
       mesh(new T.SphereGeometry(1,5,4),gold,...offset(p,b,d,H*t).toArray(),0,-b).scale.set(.0022,.0036,.0019)
     }
     const cap=offset(p,a,0,H*(spring?.87:.96))
     for(let k=0;k<5;k++){
       const b=a+k*tau/5,d=spring||summer?.45:.12
       mesh(new T.SphereGeometry(1,7,4),crown,...offset(cap,b,d*r,0).toArray(),0,-b,rose?.75:spring?-.22:.1)
         .scale.set(r*(spring||summer?.52:rose?.34:.18),r*.098,r*(spring||summer?.203:.109))
     }
   })
   const crop=batch()
   crop.userData.grips=grips
   crop.userData.berriesPerCluster=bunches.length/grips.length
   return {plant,crop,skin}
 })
}
