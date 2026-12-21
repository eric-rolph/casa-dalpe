import * as T from 'three'
export function groundContacts(scene){
 const c=document.createElement('canvas')
 c.width=c.height=2048
 const ctx=c.getContext('2d')
 function draw(f){
 ctx.setTransform(1,0,0,1,0,0)
 ctx.fillStyle='white';ctx.fillRect(0,0,2048,2048)
 ctx.setTransform(64,0,0,64,1280,1024)
 function mark(x,z,w,d,strength=.5,a=0){
  if(f&&z>0){
   if(x>0&&z>4.7&&f.cargo<3)return
   if(x>4&&x<8&&z<4&&f.camp<1)return
   if(x>=8&&f.cargo<3||x===2.74&&f.heat<2)return
   if(x<0&&z>3.5&&f.cargo<(x===-10?3:2))return
  }
  ctx.save();ctx.translate(x,z);ctx.rotate(a);ctx.scale(w,d)
  const spot=ctx.createRadialGradient(0,0,0,0,0,1)
  spot.addColorStop(0,`rgba(0,0,0,${strength})`)
  spot.addColorStop(.5,`rgba(0,0,0,${strength*.73})`)
  spot.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=spot;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(let [x,z,w,d] of [[5,6,2.46,.98]]){
  mark(x,z,w*.86,d*1.154,.64)
  for(let j of [-1,1])for(let k of [-1,1])mark(x+j*w*.371,z+k*d*.352,.231,.195,.82)
 }
 mark(-4.39,8.09,2.27,1.04,.61,.34)
 for(let j of [-1,1])for(let k of [-1,1])mark(-4.39+1.012*j-.102*k,8.09+.359*j+.28*k,.229,.194,.84)
 for(let j of [-1,1]){
  mark(5,6+j*.927,1.93,.421,.62)
  for(let k of [-1,1])mark(5+k*.94,6+j*.927,.24,.29,.86)
 }
 for(let [x,z,w,d] of [[2.74,3,.93,.74],[-10,5,1.44,.68],[8.63,4,1.59,1.14],[6,1,3.31,3.21],[-7.16,6.63,1,.92],[-8.31,7.06,1,.95],[-8.12,6.02,1,.86],[2.63,-1.2,1.47,2.25],[-11.45,4,2.4,.83]])mark(x,z,w,d,.81)
 mark(-.79,6.045,1.22,.68,.64,-.46)
 for(let [u,w] of [[-.242,.33],[.242,.33],[0,-.62]])mark(-.79+.515*u-.857*w,6.045+.857*u+.515*w,.216,.149,.88)
 for(let [x,z,a] of [[-3,0,.79],[-15,-8,-.22]]){
  for(let u=-4;u<=4;u+=.39)for(let w of [-2.66,2.66])mark(x+u*Math.cos(a)+w*Math.sin(a),z-u*Math.sin(a)+w*Math.cos(a),.55,.84,.49)
 }
 }
 draw()
 const map=new T.CanvasTexture(c)
 map.flipY=false;map.anisotropy=4
 const ground=scene.getObjectByName('Bocchetta · Upper pasture')
 const visited=new Set()
 ground.traverse(o=>{
  if(!o.isMesh||!['Piedmont pasture','Meadow · Canopy','Hand-set schist','Brook gravel'].includes(o.name)||visited.has(o.material))return
  visited.add(o.material)
  const fn=o.material.onBeforeCompile
  o.material.onBeforeCompile=function(s,r){
    fn.call(this,s,r);s.uniforms.contactMap={value:map}
    s.vertexShader='varying vec2 contactUv;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 atYard=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      atYard=instanceMatrix*atYard;
      #endif
      contactUv=((modelMatrix*atYard).xz+vec2(20.,16.))/32.;
    `)
    s.fragmentShader='uniform sampler2D contactMap;varying vec2 contactUv;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=texture2D(contactMap,contactUv).r;
      #include <opaque_fragment>
    `)
  }
 })
 let last
 return f=>{
   const key=[f.camp,f.cargo,f.heat].join('.')
   if(last!==key){last=key;draw(f);map.needsUpdate=true}
 }
}
