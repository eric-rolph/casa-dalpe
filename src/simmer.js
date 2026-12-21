import * as T from 'three'

const {sin,cos}=Math

// The serving bowl gets the final garnish. Each little drift in the cauldron
// follows the spoon at a different speed and sinks back into the liquid.
export function simmer(k,liquid,id){
 const cheese=id>=7&&id<=9
 const colors=id<=6?[0x708332,0x94ab49,0x517335]:
    cheese?[0xffd57c,0xffecae,0xffeda0]:[0x477928,0x91bf56,0x58852e]
 const clusters=Array.from({length:8},(_,i)=>k.batch(liquid,({oval,bar,arc})=>{
  for(let j=0;j<6;j++){
   const a=j*2.4+i*1.7,d=.026*Math.sqrt(j/6)
   const x=d*cos(a),z=d*sin(a),c=colors[(i+j)%3]
   if(cheese)arc(c,[[x-.012,0,z],[x,.006,z+.004],[x+.014,.002,z-.003]],.0032)
   else if(id<=6)oval(c,[x,.0008,z],[.009+.004*sin(3*i+j),.003,.005],[.21,a,.08],7)
   else bar(c,[x,0,z],[x+.017*cos(a),.003,z+.017*sin(a)],.004,.0039,7)
  }
 }))
 const currents=t=>clusters.forEach((o,i)=>{
   const a=i*2.4+t*(i%2?2.3:-2.2)+.4*sin(11*t+i)
   const v=T.MathUtils.smoothstep(t,.035,.72)
   const d=.044+.015*(i%3)+v*(.112+.032*cos(i*2.4))+sin(i+12*t)*.016
   const melt=cheese?1-T.MathUtils.smoothstep(t,.45+.041*i,1):1
   o.scale.setScalar(melt)
   o.rotation.y=-a*1.6
   o.position.set(d*cos(a),.001+.0038*sin(16*t+i*1.7),d*sin(a))
 })
 currents(0)
 return currents
}
