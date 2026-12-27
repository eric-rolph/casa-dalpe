// Use the same sky exposure for the timber, tables, exterior masonry and tools.
// Shelter volumes live in the two cabin frames and the canvas footprint.
export function exposure(scene, cabins) {
  const shelter=({x,z,angle})=>'enclosure(p,vec2('+x.toFixed(3)+','+z.toFixed(3)+'),'+angle.toFixed(4)+')'
  const wet={value:0},frost={value:0},sheltered={value:0},seen=new Set()
  const dress=m=>{
    if(!m?.isMeshStandardMaterial||m.userData.tilled||m.transparent||m.emissive?.getHex()||m.metalness>.36||seen.has(m))return
    seen.add(m)
    if(m.userData.casaSurface){m.userData.casaSurface.wet=wet;return}
    const prior=m.onBeforeCompile,program=m.customProgramCacheKey(),thin=!!m.userData.leaf
    m.customProgramCacheKey=()=>program+'-weather3'+(thin?'-leaf':'')
    m.onBeforeCompile=function(shader,renderer){
      prior.call(this,shader,renderer)
      Object.assign(shader.uniforms,{yardWet:wet,yardFrost:frost,bedCover:sheltered})
      const share='varying vec3 yardPoint;varying float skywardY;\n'
      shader.vertexShader=share+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vec4 site=vec4(transformed,1.);
        #ifdef USE_INSTANCING
         site=instanceMatrix*site;
        #endif
        yardPoint=(modelMatrix*site).xyz;
        skywardY=inverseTransformDirection(transformedNormal,viewMatrix).y;
      `)
      shader.fragmentShader=share+`uniform float yardWet, yardFrost, bedCover;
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
          vec2 bed=abs(p.xz-vec2(-7.42,9.54));
          float shade=(1.-smoothstep(.63,.765,bed.x))*(1.-smoothstep(.24,.36,bed.y));
          dry=max(dry,bedCover*shade*(1.-smoothstep(.744,.79,p.y)));
          float grain=.52+.21*sin(p.z*17.+sin(p.x*23.))+.16*sin(p.x*34.+p.y*16.+sin(p.z*64.))+.09*sin(p.x*92.);
          float upper=smoothstep(.58,.90,skywardY+.21*grain);
          float damp=yardWet*(1.-dry)*(.43+.43*grain+.12*upper);
          roughnessFactor=mix(roughnessFactor,.225,damp);
          diffuseColor.rgb*=1.-.41*damp;
          float bank=(1.-dry)*smoothstep(.045,.72,yardFrost)*upper*smoothstep(.21,.47,grain*.59+.45*yardFrost);
          ${thin?'// A leaf bows and sheds most of it. What stays is a cap in the middle.\n          bank*=smoothstep(.17,.42,.5-length(vMapUv-.5)+.5*(grain-.52))*.9;':''}
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.736,.826,.945)*(.79+grain*.18),bank);
          roughnessFactor=mix(roughnessFactor,.94,bank);
        }
       `)
    }
  }
  scene.traverse(object=>{if(object.isMesh)dress(object.material)})
  const set=(sky,covered)=>{sheltered.value=covered?1:0;wet.value=sky.rain?1:0;frost.value=sky.snow}
  // Things built later share the same rain and frost.
  set.dress=dress
  return set
}

// Field stones and flags have a plain matt surface. In the rain a film of water
// darkens them and gives back the sky, most of all at a flat angle.
export function wetStone(materials,rain){
  for(const m of materials){
    const dry=m.onBeforeCompile
    m.onBeforeCompile=function(shader,renderer){
      dry.call(this,shader,renderer)
      shader.uniforms.stoneRain=rain
      shader.fragmentShader='uniform float stoneRain;\n'+shader.fragmentShader.replace('#include <lights_lambert_fragment>',`
        float stoneFilm=0.;vec3 stoneUp=vec3(0.,1.,0.),stoneRoll=vec3(0.);
        if(stoneRain>.01){
          stoneUp=inverseTransformDirection(normal,viewMatrix);
          vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          float pools=.5+.27*sin(at.x*9.1+2.*sin(at.z*7.3))+.23*sin(at.z*13.7+1.6*sin(at.x*11.9));
          stoneRoll=.05*vec3(sin(at.x*31.+2.*sin(at.z*23.)),0.,sin(at.z*37.+2.*sin(at.x*19.)));
          stoneFilm=stoneRain*smoothstep(-.35,.5,stoneUp.y);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.23,.25,.29),stoneFilm*(.6+.4*pools));
          stoneFilm*=.22+.78*smoothstep(.38,.62,pools);
        }
        #include <lights_lambert_fragment>`).replace('#include <opaque_fragment>',`
        #ifdef USE_FOG
        if(stoneFilm>.01){
          vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix),face=normalize(mix(stoneUp,vec3(0.,1.,0.),.5)+stoneRoll),ray=reflect(-eye,face);
          float flat1=pow(1.-clamp(dot(face,eye),0.,1.),4.);
          outgoingLight+=fogColor*(.05+1.9*flat1)*stoneFilm*smoothstep(-.1,.45,ray.y);
        }
        #endif
        #include <opaque_fragment>`)
    }
  }
}

// Worksite props are created after the yard traversal. Only their rain-time
// wood materials use this program. Leave the wicker foot and lining dry.
export function wetWood(materials,basketY=null){
  const caneBase={value:[basketY??0,basketY===null?0:1]}
  for(const m of materials){
    m.customProgramCacheKey=()=>'wet-work-wood'
    m.onBeforeCompile=shader=>{
      shader.uniforms.caneBase=caneBase
      const share='varying vec4 woodSite;\n'
      shader.vertexShader=share+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        woodSite=vec4((modelMatrix*vec4(transformed,1.)).xyz,
                      inverseTransformDirection(transformedNormal,viewMatrix).y);
      `)
      shader.fragmentShader=share+'uniform vec2 caneBase;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        vec3 p=woodSite.xyz;
        float height=p.y-caneBase.x;
        float reach=mix(1.,smoothstep(.032,.125,height)*(.68+.32*smoothstep(.12,.23,height)),caneBase.y);
        float upper=smoothstep(-.32,.71,woodSite.w);
        float patches=.5+.28*sin(37.*p.x+2.*sin(61.*p.z))+.22*sin(137.*p.z+53.*p.y+sin(84.*p.x));
        float film=reach*upper*(.68+.23*patches+.09*smoothstep(.36,.81,sampledDiffuseColor.g));
        diffuseColor.rgb*=1.-film*vec3(.56,.63,.69);
        roughnessFactor=mix(roughnessFactor,.17,film);
      `)
    }
  }
}
