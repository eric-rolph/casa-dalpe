import * as T from 'three'
import {borrow} from './figuresAssets.js'
import {wardrobe} from './figuresSurface.js'
import {animation,cast} from './figuresMotion.js'

export {cast}
const still=Object.freeze({action:'idle'})

// Company owns the visit, scene membership, position, yaw and sounds. No
// visitor (or sheet) is requested until the corresponding visit is real.
export async function figure(game,id){
 if(!cast.includes(id))throw Error('Unknown neighbour '+String(id))
 const lease=borrow(id)
 let clothes,skeleton
 try{
  const pack=await lease.ready
  const root=new T.Group(),model=new T.Group(),meshes=[]
  root.name='fig-'+id
  root.userData.solid=false
  root.add(model)
  const bones=pack.nodes.map(n=>{
   const bone=new T.Bone()
   bone.name=n.name
   bone.position.fromArray(n.translation)
   return bone
  })
  for(let i=0;i<bones.length;i++){
   for(const j of pack.nodes[i].children||[])bones[i].add(bones[j-1])
  }
  model.add(bones[0])
  model.updateMatrixWorld(true)
  skeleton=new T.Skeleton(bones)
  clothes=wardrobe(game,pack)
  for(const piece of pack.pieces){
   const name=piece.material.name
   const obj=new T.SkinnedMesh(piece.geometry,clothes.get(piece))
   obj.name=piece.geometry.name
   obj.userData.level=piece.level
   obj.userData.solid=false
   obj.receiveShadow=true
   obj.castShadow=['skin','cloth','under','knit','trim','beard','detail'].includes(name)
   obj.bind(skeleton,new T.Matrix4())
   // A fixed conservative volume includes the reaching arms and sitting
   // figure. Avoid a scan of every skinned vertex on the first visible frame.
   obj.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.48)
   model.add(obj)
   meshes.push(obj)
  }
  model.rotation.y=Math.PI
  const motion=animation(game,root,pack,bones,meshes,clothes)
  let level=-1,disposed=false,previous='',seated=false
  const world=new T.Vector3(),viewer=new T.Vector3()
  function select(k){
   if(k===level)return
   level=k
   for(const obj of meshes)obj.visible=obj.userData.level===k
  }
  select(0)
  function tick(dt,pose=still){
   if(disposed)return
   root.updateWorldMatrix(true,false)
   world.setFromMatrixPosition(root.matrixWorld)
   const camera=game.camera
   if(camera?.position){
    if(camera.parent)camera.getWorldPosition(viewer)
    else viewer.copy(camera.position)
    // Hysteresis prevents toggling on a boundary while the player breathes.
    const d=viewer.distanceToSquared(world)
    select(d>(level===2?19:20)**2?2:d>(level===0?6:5.7)**2?1:0)
   }
   motion.tick(dt,pose||still,level)
   const action=pose?.action||'idle'
   const settled=motion.isSeated()
   if(previous!==action||settled!==seated){
    previous=action;seated=settled
    // The company contract sends the feet as a world-space xyz triple.
    game.shadow?.ask?.(world.toArray(),1.6)
   }
  }
  function report(){return {id,disposed,level,...motion.report()}}
  function dispose(){
   if(disposed)return
   disposed=true
   root.removeFromParent()
   skeleton.dispose()
   clothes.dispose()
   lease.drop()
   root.clear()
  }
  return {root,tick,report,dispose}
 }catch(error){
  skeleton?.dispose()
  clothes?.dispose()
  lease.drop()
  throw error
 }
}
