import * as T from 'three'
export const seams=[
  [0,-1.93,.458,.611],[0,1.018,1.744,.104],[0,1.87,2.712,.582],
  [1,2.202,1.975,.585],[2,.663,1.427,.604],[2,-1.178,4,.475],
  [3,1.781,1.427,.364],[3,-1.06,4.25,.415]
 ]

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
