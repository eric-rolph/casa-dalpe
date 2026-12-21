import * as T from 'three'
import {paintedJug} from './melt.js'
import {runoff} from './sound.js'

export function drawWater(r){
 const {root,game,state:s}=r
 const {handle}=game.cask
 root.position.set(-9.5,0,9.32)
 const start=[.31,.009,-.675],end=[0,.009,-.598]
 const jug=paintedJug(r,start)
 const wheel=[0,.71,-.475]
 r.total=2
 r.view([-.38,1.14,-1.63],[0,.486,-.491],46,root,.001)
 r.light([.4,.958,-1.29],.68,1.92)
 const wet=r.mat(0x83b9c6,{transparent:true,opacity:.85,roughness:.1})
 const water=r.mesh(new T.CircleGeometry(.092,48).rotateX(-Math.PI/2),wet,[0,.019,0],jug)
 water.visible=false
 const foam=r.mat(0xe5f3e9,{transparent:true,opacity:.72})
 const rings=[0,1,2].map(()=>r.mesh(new T.TorusGeometry(.068,.0014,6,32).rotateX(-Math.PI/2),foam,[0,0,.023],jug))
 const glass=r.mat(0xb6eef6,{roughness:.12,emissive:0x205569,transparent:true,opacity:.84})
 const fall=r.mesh(new T.CylinderGeometry(.011,.007,1,15),glass,[0,.3,-.575])
 const silver=r.mesh(new T.CylinderGeometry(.0019,.0013,1,12),foam,[.005,.3,-.582])
 const audio=runoff()
 let flow=0,amount=0,rev=0
 r.cleanup(()=>{handle.rotation.y=0;audio.stop()})
 r.update(t=>{
  const base=.027+.158*amount
  water.position.y=base;water.visible=amount>.001
  for(const [i,m] of rings.entries()){
   const u=(i/3+t*1.65)%1
   m.visible=flow>.02
   m.position.y=base+.0014
   m.scale.setScalar(.08+.87*u)
  }
  for(const m of [fall,silver]){
   m.visible=flow>.004
   if(!m.visible)continue
   m.scale.set(flow,.489-base,flow)
   m.position.y=(.489+base)/2
  }
 })
 r.step({mode:'place',from:[.171,.134,-.675],to:[-.139,.134,-.598],hint:'Slide the jug under the brass tap',
  move(t,d){
   jug.position.fromArray(start).lerp(new T.Vector3(...end),t)
   jug.position.y+=.052*Math.sin(t*Math.PI)
   if(d)jug.position.add(d)
  },done(){
   r.sound('bowl',.49)
   r.view([-.294,1.075,-1.534],[.018,.396,-.524],45,root,.4)
   r.tween(.42,null,()=>{
    r.step({mode:'turn',turns:.67,from:wheel,hint:'Turn the red wheel to draw rainwater',surface:'metal',
     move(t){handle.rotation.y=rev=t*Math.PI*1.37},
     done(){
      r.sound('water',.49)
      r.hint('Rain from the eaves')
      r.tween(1.91,t=>{
       amount=t*t*(3-2*t);audio.move(.19+.77*t)
       flow=Math.min(1,t*8,(1-t)*6)
       handle.rotation.y=rev*Math.min(1,(1-t)*5)
      },()=>{
       audio.stop();flow=0;handle.rotation.y=0;r.earn()
       r.sound('bell',.3)
       r.view([-.325,.618,-1.13],[0,.136,-.621],42,root,.43)
       r.tween(.5,null,()=>{r.hint('The jug is full');r.linger('Visit the kitchen garden','garden')})
      })
     }})
   })
  }})
}
