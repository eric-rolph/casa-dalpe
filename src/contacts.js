import * as T from 'three'
export function groundContacts(scene){
 const c=document.createElement('canvas')
 c.width=c.height=2048
 const ctx=c.getContext('2d')
 // Reuse the yard atlas for an irregular contact line round the laid
 // edges. The draw order here follows saved routes, including partial runs.
 const pavers=scene.getObjectsByProperty('name','Hand-set schist').find(o=>o.userData.paverEdges)?.userData.paverEdges
 function drawPaverEdges(f){
  if(!pavers)return
  const order=f?.order||[0,1,2,3,4,5]
  ctx.save()
  ctx.lineJoin='round'
  ctx.beginPath()
  for(const i of order.slice(0,f?.path??6)){
   for(const ring of pavers[i]){
    ctx.moveTo(...ring[0])
    for(let j=1;j<ring.length;j++)ctx.lineTo(...ring[j])
    ctx.closePath()
   }
  }
  for(const [width,alpha] of [[.145,.065],[.079,.105],[.035,.157]]){
   ctx.lineWidth=width
   ctx.strokeStyle='rgba(0,0,0,'+alpha+')'
   ctx.stroke()
  }
  ctx.restore()
 }
 function draw(f){
 ctx.setTransform(1,0,0,1,0,0)
 ctx.fillStyle='white';ctx.fillRect(0,0,2048,2048)
 ctx.setTransform(64,0,0,64,1280,1024)
 drawPaverEdges(f)
 function mark(x,z,w,d,strength=.5,a=0){
  ctx.save();ctx.translate(x,z);ctx.rotate(a);ctx.scale(w,d)
  const spot=ctx.createRadialGradient(0,0,0,0,0,1)
  spot.addColorStop(0,`rgba(0,0,0,${strength})`)
  spot.addColorStop(.5,`rgba(0,0,0,${strength*.73})`)
  spot.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=spot;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 // Gate by the same construction stages as the owning batches. In particular
 // the hearth and stools arrive before the meadow table and solar panel.
 const signs=[-1,1]
 if(!f||f.heat>=1){
  const x=3.84,z=8.89
  mark(x,z,.78,.72,.57)
  mark(x,z-.75,.092,.13,.78)
  for(const side of signs){
   mark(x+side*.71,z+.33,.118,.099,.79)
   const seat=x+side*.87
   mark(seat,z,.34,.411,.42)
   for(const u of signs)for(const v of signs){
    mark(seat+u*.145,z+v*.2,.093,.105,.79)
   }
  }
 }
 if(!f||f.heat>=2){
  mark(2.74,3,.93,.74,.74)
  for(const u of signs)for(const v of signs)mark(2.74+u*.43,3+v*.267,.12,.12,.79)
 }
 if(!f||f.camp>=1)mark(6,1,3.31,3.21,.81)
 if(!f||f.cargo>=2){
  mark(-4.39,8.09,2.27,1.04,.61,.34)
  for(const j of signs)for(const k of signs)mark(-4.39+1.012*j-.102*k,8.09+.359*j+.28*k,.229,.194,.84)
  for(const [x,z,w,d] of [[-7.16,6.63,1,.92],[-8.31,7.06,1,.95],[-8.12,6.02,1,.86],[2.63,-1.2,1.47,2.25],[-11.45,4,2.4,.83]])mark(x,z,w,d,.81)
  // The cart's local +Z axis is the line from the tyre to the handles.
  const a=1.03,c=Math.cos(a),s=Math.sin(a)
  function cart(u,v,width,length,alpha){
   mark(-.79+c*u-s*v,6.045+s*u+c*v,width,length,alpha,a)
  }
  cart(0,-.05,.561,1.01,.48)
  cart(0,-.62,.107,.197,.87)
  for(const side of signs)cart(side*.242,.33,.109,.142,.85)
 }
 if(!f||f.cargo>=3){
  mark(-10,5,1.44,.68,.81)
  mark(8.63,4,1.59,1.14,.81)
  mark(5,6,2.116,1.131,.64)
  for(const j of signs){
   mark(5,6+j*.927,1.93,.421,.62)
   for(const k of signs){
    mark(5+k*.913,6+j*.353,.231,.195,.82)
    mark(5+k*.94,6+j*.927,.24,.29,.86)
   }
  }
 }
 for(const [id,x,z,a] of [['A',-3,0,.79],['B',-15,-8,-.22]]){
  if(f&&!(f.base?.[id]>=4))continue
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
  const fn=o.material.onBeforeCompile,key=o.material.customProgramCacheKey()
  o.material.customProgramCacheKey=()=>key+'-contact'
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
   const key=[f.camp,f.cargo,f.heat,f.path,f.order,f.base?.A>=4,f.base?.B>=4].join('.')
   if(last!==key){last=key;draw(f);map.needsUpdate=true}
 }
}
