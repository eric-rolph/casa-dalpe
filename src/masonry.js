import * as T from 'three'
export const seams=[
  [0,-1.93,.458,.611],[0,1.018,1.744,.104],[0,1.87,2.712,.582],
  [1,2.202,1.975,.585],[2,.663,1.427,.604],[2,-1.178,4,.475],
  [3,1.781,1.427,.364],[3,-1.06,4.25,.415]
 ]

// At the beech house, expose the sound stone before pointing. The obstruction
// occupies the same bed as the lime and goes away with the work rig on exit.
export function prepareJoint({r,step},parent,at,depth,dir,scraper){
 const n=r.level
 scraper.visible=false
 if(n===0||n===4||n===6){
  const from=at(n===0?.31:.64,.065),to=from.clone().add(new T.Vector3(.21*depth*dir,-.15*depth,.16*depth))
  const shoot=r.group(from,parent),bark=r.mat(0x715033)
  shoot.visible=false
  const foliage=[0x688239,0x90a647,0x47642c].map(c=>r.mat(c))
  for(let i=0;i<5;i++){
   const a=(i-2)*.58,tip=new T.Vector3(Math.sin(a)*.19,Math.cos(a)*(.2-.013*i),.033+.024*Math.cos(i*4))
   r.rod(bark,[0,0,0],tip,.006,.002,shoot,6)
   for(let j=0;j<3;j++){
    const angle=a+(j===2?0:j?1:-1)
    const center=tip.clone().multiplyScalar(.54+.23*j)
    center.x+=.037*Math.sin(angle);center.y+=.037*Math.cos(angle)
    const leaf=r.mesh(new T.OctahedronGeometry(1,1),foliage[(i+j)%3],center,shoot)
    leaf.scale.set(.025,.051,.006)
    leaf.rotation.set(.26*Math.sin(i+j),.4*Math.cos(i-j),-angle,'ZXY')
   }
   r.rod(bark,[0,0,0],[.06*Math.sin(a),-.023*Math.cos(i*8),-.09-.013*i],.006,.001,shoot,6)
  }
  step({parent,mode:'place',from,to,surface:'gather',fx:'leaves',
   hint:n===0?'Pull the beech seedling out by its roots':n===4?'Lift the rooted shoot clear of the west wall':'Draw the roots out beside the shutter',
   move(p,delta){
    shoot.position.lerpVectors(from,to,p)
    if(delta)shoot.position.add(delta)
    shoot.rotation.set(-.43*p,0,-dir*.6*p)
   }
  },()=>shoot.visible=true,()=>shoot.visible=false)
 }else if(n===1||n===3||n===5){
  // A short iron bar through the eye gives purchase as the threads emerge.
  const from=at(n===1?.5:.7,.101*Math.min(1,depth)),eye=r.group(from,parent)
  eye.visible=false
  const rust=r.metal(0x89472a),iron=r.metal(0x49413d),turns=n===1?1:n===3?1.5:1.25
  r.rod(rust,[0,0,-.158],[0,0,-.025],.008,.015,eye)
  for(let j=0;j<8;j++)r.rod(iron,[0,0,-.147+.011*j],[0,0,-.142+.011*j],.016,.012,eye)
  const loop=r.mesh(new T.TorusGeometry(.044,.011,8,24),rust,[0,0,0],eye)
  loop.rotation.y=Math.PI/2
  r.rod(iron,[-.098,0,0],[.19,0,0],.008,.013,eye)
  r.rod(r.wood(0xad6a39),[.088,0,0],[.196,0,0],.019,.024,eye)
  r.rod(r.metal(0xd7a24c),[.079,0,0],[.101,0,0],.02,.02,eye)
  eye.scale.setScalar(Math.min(1,depth))
  step({parent,mode:'turn',from,turns,surface:'steel',fx:'metal',
   hint:n===1?'Unscrew the rusty shutter eye':n===3?'Wind the old clothesline eye out of the stone':'Unthread the iron eye beneath the gable',
   move(p){
    eye.rotation.z=.49+Math.PI*2*turns*p
    eye.position.z=from.z+.089*p+.056*p**4
   }
  },()=>eye.visible=true,()=>eye.visible=false)
 }else{
  const moss=r.group([0,0,0],parent),greens=[0x536332,0x87913a,0x6e782e].map(c=>r.mat(c))
  const tufts=Array.from({length:29},(_,i)=>{
   const u=.06+.88*i/28
   const m=r.mesh(new T.DodecahedronGeometry(.03),greens[i%3],at(u,.033),moss)
   m.scale.set(1.24,.63+.39*Math.sin(19*i),.64)
   return {m,u,base:m.position.clone()}
  })
  let cleared=0
  step({parent,from:at(0),to:at(1),fx:'brush',
   hint:n===2?'Scrape the moss from above the window':'Scrape the gable joint clean of moss',
   move(p){
    scraper.position.copy(at(p,.026))
    scraper.rotation.set(.37,-dir*.55,0)
    while(cleared<tufts.length&&p>=tufts[cleared].u){
     const {m,u,base}=tufts[cleared++]
     r.tween(.36,t=>{
      m.position.set(base.x+dir*.054*t,base.y-.63*t*t,base.z+(.08+.05*u)*t)
      m.rotation.z=dir*t*7
     },()=>m.visible=false)
    }
   }
  },()=>scraper.visible=true,()=>scraper.visible=false)
 }
}

export function wedges(scene){
 const stone=new T.MeshStandardMaterial({color:0x907b68,roughness:.92,vertexColors:true})
 const chips=[]
 for(const id of ['A','B']){
  const house=scene.getObjectByName('Baita '+id)
  seams.forEach(([face,x,y,reach],level)=>{
   const job=(level+(id==='B'?2:0))%5
   if(job!==1&&job!==2)return
   const root=new T.Group()
   root.position.set(...[[0,0,2.8],[0,0,-2.8],[-4,0,0],[4,0,0]][face])
   root.rotation.y=[0,Math.PI,-Math.PI/2,Math.PI/2][face]
   const u=x-.08*reach*(level%2?-1:1)
   const v=y+(y>=3.5?0:.019*Math.sin(u*3.9+y*10)+.01*Math.cos(u*6.52-y*5.13))
   const chip=new T.Mesh(schistChock(reach),stone)
   chip.position.set(u,v,.014)
   chip.receiveShadow=chip.castShadow=true
   root.add(chip);house.add(root);chips.push({root,id,level})
  })
 }
 return (cabin,n)=>{for(const {root,id,level} of chips)if(cabin===id)root.visible=n>level}
}

// A chipped wedge cut from the same piece for both the tool and the finished wall.
export function schistChock(span){
 const g=new T.DodecahedronGeometry(.062,1)
 const p=g.attributes.position,tones=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const u=x*Math.min(1.79,span*11),h=.004*Math.sin(73*x+42*z)
  p.setXYZ(i,u,y*(.39+1.21*x)+h,z*.61-.014+.048*x)
  const c=.72+.21*Math.sin(185*y+22*x)+.22*Math.sin(92*x+z*43)+.18*Math.cos(53*y)
  tones.push(c,c*.98,c*.95)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 g.computeVertexNormals()
 return g
}
