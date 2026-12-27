// A part as small as it can be. docs/contract.md shows the same lines.
import * as T from 'three'
import {ground} from '../../src/landscape.js'

export function make(game,plan){
 const {scene,hands,shadow}=game,[x,z]=[1,1]
 const root=game.name('Loose plank',new T.Group()),board=new T.Mesh(new T.BoxGeometry(1.2,.03,.2),new T.MeshStandardMaterial({color:0x9a7a55}))
 Object.assign(board.userData,{solid:true,surface:'wood'})
 root.add(board);root.position.set(x,ground(x,z)+.015,z);scene.add(root)
 hands.loose('loose-plank',root,{material:'wood',mass:3.4,shape:R=>[R.ColliderDesc.cuboid(.6,.015,.1)]})
 return {
  tick(dt){},
  refresh(deed){if(deed.thing==='loose-plank')shadow.ask([x,z],1)},
  dispose(){hands.remove('loose-plank');scene.remove(root)}
 }
}
