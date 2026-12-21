import * as T from 'three'
export const seams=[
  [0,-1.93,.458,.611],[0,1.018,1.744,.104],[0,1.87,2.712,.582],
  [1,2.202,1.975,.585],[2,.663,1.427,.604],[2,-1.178,4,.475],
  [3,1.781,1.427,.364],[3,-1.06,4.25,.415]
 ]

export function wedges(scene){
 const stone=new T.MeshStandardMaterial({color:0x857260,roughness:.92})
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
   const chip=new T.Mesh(new T.DodecahedronGeometry(.066,0),stone)
   chip.scale.set(1.63,.295,.63);chip.position.set(u,v,.014)
   chip.receiveShadow=chip.castShadow=true
   root.add(chip);house.add(root);chips.push({root,id,level})
  })
 }
 return (cabin,n)=>{for(const {root,id,level} of chips)if(cabin===id)root.visible=n>level}
}
