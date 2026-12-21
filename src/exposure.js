// Use the same sky exposure for the timber, tables, exterior masonry and tools.
// Shelter volumes live in the two cabin frames and the canvas footprint.
export function exposure(scene, cabins) {
  const shelter=({x,z,angle})=>'enclosure(p,vec2('+x.toFixed(3)+','+z.toFixed(3)+'),'+angle.toFixed(4)+')'
  const wet={value:0},frost={value:0},seen=new Set()
  scene.traverse(object=>{
    if(!object.isMesh)return
    const m=object.material
    if(!m?.isMeshStandardMaterial||m.transparent||m.emissive?.getHex()||m.metalness>.36||seen.has(m))return
    seen.add(m)
    if(m.userData.casaSurface){m.userData.casaSurface.wet=wet;return}
    const prior=m.onBeforeCompile,program=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>program+'-weather3'
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      Object.assign(shader.uniforms,{yardWet:wet,yardFrost:frost})
      const share='varying vec3 yardPoint;varying float skywardY;\n'
      shader.vertexShader=share+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 site=vec4(transformed,1.);
        #ifdef USE_INSTANCING
         site=instanceMatrix*site;
        #endif
        yardPoint=(modelMatrix*site).xyz;
        skywardY=inverseTransformDirection(transformedNormal,viewMatrix).y;
      `)
      shader.fragmentShader=share+`uniform float yardWet, yardFrost;
       float enclosure(vec3 pos,vec2 pivot,float a){
         vec2 p=pos.xz-pivot;
         vec2 d=abs(mat2(cos(a),sin(a),-sin(a),cos(a))*p);
         return (1.-smoothstep(4.01,4.43,d.x))*(1.-smoothstep(2.94,3.39,d.y))*(1.-smoothstep(3.98,4.23,pos.y));
       }
       `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        if(yardWet+yardFrost>.002){
          vec3 p=yardPoint;
          float dry=max(${cabins.map(shelter).join(',')});
          dry=max(dry,1.-smoothstep(2.31,2.61,length(p.xz-vec2(6.,1.))));
          dry=max(dry,1.-smoothstep(.68,1.03,length(p.xz-vec2(2.74,3.))));
          dry=max(dry,1.-smoothstep(.46,.92,length(p.xz-vec2(5.05,6.13))));
          float grain=.52+.21*sin(p.z*17.+sin(p.x*23.))+.16*sin(p.x*34.+p.y*16.+sin(p.z*64.))+.09*sin(p.x*92.);
          float upper=smoothstep(.58,.90,skywardY+.21*grain);
          float damp=yardWet*(1.-dry)*(.43+.43*grain+.12*upper);
          roughnessFactor=mix(roughnessFactor,.225,damp);
          diffuseColor.rgb*=1.-.41*damp;
          float bank=(1.-dry)*smoothstep(.045,.72,yardFrost)*upper*smoothstep(.21,.47,grain*.59+.45*yardFrost);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.736,.826,.945)*(.79+grain*.18),bank);
          roughnessFactor=mix(roughnessFactor,.94,bank);
        }
       `)
    }
  })
  return sky=>{wet.value=sky.rain?1:0;frost.value=sky.snow}
}
