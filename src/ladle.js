import {Object3D,Vector3,Quaternion,MathUtils} from 'three'

const vec=(...p)=>new Vector3(...p),Y=vec(0,1,0)
const shaft=vec(0,.405,.308).normalize()
const ease=MathUtils.smoothstep
const mix=MathUtils.lerp
export const handle=[[0,.006,.037],[0,.411,.345]]
export const servingPoint=[.464,.626,.765]
export const shape=[.057,.017,.075]
export const spoonStart=stir(new Object3D(),1).position.toArray()

// The steep handle faces the player. Steer it inward on each side of
// the pot so it clears the rolled edge even at the lowest liquid level.
export function stir(o,t){
 const a=t*Math.PI*3.5
 o.position.set(.103*Math.sin(a),.653+.078*t,.064*Math.cos(a))
 o.quaternion.setFromAxisAngle(Y,-.46*Math.sin(a))
 return o
}

// Lift first, leave the hanging bail through the front of the tripod,
// then move over the bowl. The wrist can vary this path within a small arc.
export function scoop(o,t,delta){
 const [x,y,z]=servingPoint
 const f=ease(t,.34,.94),arc=Math.sin(Math.PI*t)
 o.position.set(mix(spoonStart[0],x,f),
  mix(spoonStart[1],.913,ease(t,0,.27))-(.913-y)*ease(t,.54,1),
  mix(0,z,ease(t,.03,.88)))
 if(delta)o.position.addScaledVector(delta,arc*Math.min(1,.022/(delta.length()||1)))
 o.quaternion.setFromAxisAngle(Y,.46*(1-ease(t,0,.5)))
 return o
}

export function serve(o,t){
 const tip=ease(t,0,.44)*(1-ease(t,.72,1))
 const fill=ease(t,.23,.81)
 o.position.set(...servingPoint)
 o.position.y+=.032*tip
 o.quaternion.setFromAxisAngle(shaft,1.49*tip)
 const source=vec(-.053,.012,0).applyQuaternion(o.quaternion).add(o.position)
 const target=vec(.422,.386+.082*fill,.76)
 const reach=ease(t,.14,.23)
 const stream=Math.sin(Math.PI*ease(t,.14,.8))
 const foot=source.clone().lerp(target,reach)
 const up=source.clone().sub(foot)
 const length=up.length()
 const rotation=length>0?new Quaternion().setFromUnitVectors(Y,up.normalize()):new Quaternion()
 return {fill,stream,length,rotation,center:source.lerp(foot,.5)}
}
