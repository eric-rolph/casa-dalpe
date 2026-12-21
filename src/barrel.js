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
 const wet=r.mat(0x639295,{transparent:true,opacity:.7,roughness:.14,depthWrite:false})
 const water=r.mesh(new T.CircleGeometry(.092,64).rotateX(-Math.PI/2),wet,[0,.019,0],jug)
 water.visible=false
 const rings=[0,1,2,3].map(()=>{
   const m=r.mat(0xc5eee6,{transparent:true,depthWrite:false,emissive:0x718d94})
   return r.mesh(new T.TorusGeometry(.064,.0013,5,48).rotateX(-Math.PI/2),m,[0,0,.023],jug)
 })
 const jet=fallingWater(r)
 const audio=runoff()
 let flow=0,amount=0,rev=0
 r.cleanup(()=>{handle.rotation.y=0;audio.stop()})
 r.update(t=>{
  const base=.019+.158*amount
  water.position.y=base;water.visible=amount>.001
  for(const [i,m] of rings.entries()){
   const u=(i/4+t*1.82)%1
   m.visible=flow>.02
   m.material.opacity=flow*(1-u)*.82
   m.position.y=base+.002
   m.scale.set(.09+.89*u,.6+.52*(1-u),.13+.84*u)
  }
  jet(t,base+jug.position.y,flow)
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

// A continuous taper at the brass lip gives way to threads of reflected
// light. Fall time, not height, carries the smaller ripples down the stream.
function fallingWater(r){
 const {sin,cos,PI,sqrt}=Math
 const glass=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
  vertexShader:`varying vec3 n,eye;
  varying vec2 coord;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   coord=uv;
   eye=-p.xyz;n=normalMatrix*normal;
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`varying vec3 n,eye;
  varying vec2 coord;
  uniform float clock;
  void main(){
   float edge=1.-abs(dot(normalize(n),normalize(eye)));
   float t=sqrt(.035+1.-coord.y)-clock*3.43;
   float wave=sin(19.*t)+.45*sin(42.*t+2.);
   float u=coord.x*6.283+.12*wave;
   float glint=pow(.5+.5*sin(u*4.+.61*sin(11.*t)),14.);
   glint*=.59+.41*sin(33.*t+u*6.);
   float rim=edge*edge;
   vec3 col=mix(vec3(.11,.30,.37),vec3(.76,.89,.81),.15+.53*rim);
   col+=glint*vec3(.87,.92,.94)+.055*wave;
   gl_FragColor=vec4(col,clamp(.24+.08*wave+.45*rim+.64*glint,.08,.97));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 })
 const geometry=new T.CylinderGeometry(1,1,1,16,36,true)
 const {position:p,uv}=geometry.attributes
 p.setUsage(T.DynamicDrawUsage)
 const stream=r.mesh(geometry,glass,[0,0,-.575])
 stream.frustumCulled=false;stream.renderOrder=2
 const foam=new T.MeshStandardMaterial({color:0xcaeee6,emissive:0x698689,roughness:.19,transparent:true,depthWrite:false,opacity:.78})
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),foam,42)
 drops.frustumCulled=false;drops.renderOrder=3
 r.root.add(drops)
 const mark=new T.Object3D()
 return (t,base,flow)=>{
   drops.visible=stream.visible=flow>.005
   if(!stream.visible)return
   const fall=.49-base
   glass.uniforms.clock.value=t
   for(let j=0;j<p.count;j++){
    const a=uv.getX(j)*2*PI,v=1-uv.getY(j)
    const shift=sqrt(.035+v)-3.43*t
    const pulse=.054*sin(49*shift)+.072*cos(19*shift+3*a)
    const radius=.014*sqrt(flow)*(1+pulse)/(1+14*v)**.25
    p.setXYZ(j,radius*sin(a)+.0017*v*sin(27*shift),.49-v*fall,radius*cos(a)+.002*v*sin(17*shift))
   }
   p.needsUpdate=true
   geometry.computeVertexNormals()
   for(let j=0;j<drops.count;j++){
    const a=j*2.4+t*.43
    const airborne=j<24
    const f=(j*.386+t*(airborne?4.2+.85*sin(j):1.95))%1
    const h=(.011+.023*(.5+.5*sin(23*j)))*flow
    const dist=(.007+f*(airborne?.03+.018*cos(j):.02))*flow
    const size=(airborne?.0019:.0037)*(.67+.58*sin(PI*f))*flow*(.92+.32*sin(j*11))
    mark.position.set(dist*cos(a),base+.001+(airborne?h*4*f*(1-f):.001*sin(t*31+j)),-.575+dist*sin(a))
    mark.scale.set(size,size*(airborne?1.09+Math.abs(2*f-1):.59),size)
    mark.rotation.z=airborne?.45*cos(a)*(f-.5):0
    mark.updateMatrix()
    drops.setMatrixAt(j,mark.matrix)
   }
   drops.instanceMatrix.needsUpdate=true
 }
}
