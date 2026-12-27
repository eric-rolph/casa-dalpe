import * as T from 'three'
import {air} from './haze.js'

// Daylight in a cabin comes through its door, windows and loft hatches. Each
// has a place and a share in the surface shader of that cabin, so shutting
// one darkens the boards around it. Low sun still finds the joints between
// the shutter planks and draws them across the floor.
// Order: door, front west, front east, rear, side window, west hatch, east hatch.
// Lamps and candles have no shadow maps. Their light still has to come
// through a doorway or a window to cross a wall.
const reach=`uniform vec2 casaTurn;
 float casaHole(vec2 h,float c,float wide,float lo,float hi){vec2 q=abs(h-vec2(c,(lo+hi)*.5))-vec2(wide,(hi-lo)*.5);return 1.-smoothstep(-.04,.05,max(q.x,q.y));}
 float casaReach(vec3 a,vec3 b){
  float k=1.;vec3 d=b-a;
  for(int i=0;i<2;i++){
   bool skin=i==1;float p=skin?2.74:2.40,q=skin?3.94:3.60;
   if((a.z-p)*(b.z-p)<0.){vec3 h=a+d*(p-a.z)/d.z;if(abs(h.x)<3.97&&h.y<2.9)k*=max(casaHole(h.xy,0.,.77,.1,2.33)*(skin?1.:casaAir[0].w),max(casaHole(h.xy,-2.38,.5,1.09,2.39)*(skin?casaAir[1].w:1.),casaHole(h.xy,2.38,.5,1.09,2.39)*(skin?casaAir[2].w:1.)));}
   if((a.z+p)*(b.z+p)<0.){vec3 h=a-d*(p+a.z)/d.z;if(abs(h.x)<3.97&&h.y<2.9)k*=casaHole(h.xy,0.,.53,1.34,2.39)*(skin?casaAir[3].w:1.);}
   if((a.x-q)*(b.x-q)<0.){vec3 h=a+d*(q-a.x)/d.x;if(abs(h.z)<2.77&&h.y<4.6)k*=max(casaHole(h.zy,0.,.5,1.09,2.39)*(skin?casaAir[4].w:1.),casaHole(h.zy,0.,.4,3.8,4.7)*casaAir[6].w);}
   if((a.x+q)*(b.x+q)<0.){vec3 h=a-d*(q+a.x)/d.x;if(abs(h.z)<2.77&&h.y<4.6)k*=casaHole(h.zy,0.,.4,3.8,4.7)*casaAir[5].w;}
  }
  return k;
 }
`
const lights=T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );',`$&
  if(directLight.visible){
   vec3 casaL=(vec4(pointLight.position-geometryPosition,0.)*viewMatrix).xyz;
   directLight.color*=casaReach(CASA_AT+vCasaN*.015,CASA_AT+vec3(casaL.x*casaTurn.x-casaL.z*casaTurn.y,casaL.y,casaL.x*casaTurn.y+casaL.z*casaTurn.x));
  }`)
const spots=[[0,1.2,2.3],[-2.38,1.75,2.3],[2.38,1.75,2.3],[0,1.9,-2.3],[3.5,1.75,0],[-3.7,4.25,0],[3.7,4.25,0]]
export function roomlight(cabin,id){
 const u={
  casaAir:{value:spots.map(p=>new T.Vector4(...p,1))},
  casaGloom:{value:.3},casaWick:{value:1},
  casaSun:{value:new T.Vector3(0,1,0)},casaSunTint:{value:new T.Color()},
  // Shut shutters: front west, front east, side window. Then the door.
  casaTurn:{value:new T.Vector2(Math.cos(cabin.rotation.y),Math.sin(cabin.rotation.y))},casaChink:{value:new T.Vector4()},casaGlow:{value:0},casaEve:{value:0},casaTread:{value:1}
 }
 const seen=new Set()
 for(const o of cabin.children){
  const m=o.material
  if(!o.isMesh||seen.has(m)||!m.userData.casaRoom)continue
  seen.add(m)
  const base=m.onBeforeCompile,key=m.customProgramCacheKey.call(m).length,kind=o.name.split('/')[1]
  m.customProgramCacheKey=()=>'room '+kind+key
  m.onBeforeCompile=(sh,r)=>{
   base.call(m,sh,r);Object.assign(sh.uniforms,u)
   sh.fragmentShader='uniform vec4 casaAir[7];uniform float casaGloom,casaWick,casaGlow,casaEve,casaTread;uniform vec3 casaSun,casaSunTint;uniform vec4 casaChink;\n#ifndef CASA_AT\n#define CASA_AT vCasaP\n#endif\n'+sh.fragmentShader
    .replace('daylight*vec3(.23,.25,.27)','daylight*casaAir[4].w*vec3(.23,.25,.27)')
    .replace('wick*wick*vec3(1.3,.48,.11)','casaWick*wick*wick*vec3(1.3,.48,.11)')
    .replace('float revealEdge=',`if(vCasaP.y>.09&&vCasaP.y<.125&&vCasaN.y>.9){
      // Feet have scoured the way in. Grit stays in the corners either side.
      vec2 way=(vCasaP.xz-vec2(.02,2.25))*vec2(1.12,.62);
      float tread=(1.-smoothstep(.25,.95,length(way)))*casaTread;
      float grit=smoothstep(1.93,2.33,vCasaP.z)*smoothstep(.5,.78,abs(vCasaP.x))*(1.-smoothstep(.8,1.7,abs(vCasaP.x)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.45,.15)))*vec3(1.16,1.05,.9),tread*.55);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.205,.155),grit*.5);
      // The corner of the sagging door has scraped its arc into the boards.
      vec2 arc=vec2(vCasaP.x+.811,2.336-vCasaP.z);float far=length(arc),turn=atan(arc.y,arc.x);
      float drag=smoothstep(.3,.75,turn)*(1.-smoothstep(1.5,2.1,turn))*smoothstep(1.41,1.5,far)*(1.-smoothstep(1.575,1.595,far));
      drag*=.3+.7*smoothstep(.35,.9,.6*sin(far*171.+sin(turn*5.)*.9)+.55*sin(far*83.+turn*2.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.45,.15)))*vec3(1.9,1.55,1.15)+.05,drag*.8*casaTread);
     }
     if(vCasaN.y>.85&&vCasaP.y>1.05&&vCasaP.y<1.42){
      // Dust lies on a sill wherever the sashes do not sweep it.
      vec2 q=vec2(9.);
      if(vCasaP.z>2.2&&vCasaP.z<2.62)q=vec2(abs(vCasaP.x)-2.38,2.6-vCasaP.z);
      else if(vCasaP.z<-2.2&&vCasaP.z>-2.62)q=vec2(vCasaP.x,2.6+vCasaP.z);
      else if(vCasaP.x>3.4&&vCasaP.x<3.82)q=vec2(vCasaP.z,3.8-vCasaP.x);
      if(abs(q.x)<.66){
       float far=length(vec2(.505-abs(q.x),q.y)),lie=max(smoothstep(.497,.512,far),smoothstep(.49,.53,abs(q.x)));
       float drift=.72+.28*sin(q.x*23.+4.*sin(q.y*31.));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.62,.55),lie*drift*.5);
       diffuseColor.rgb*=1.-.3*(1.-lie)*smoothstep(.40,.497,far)*(.7+.3*sin(far*210.));
      }
     }
     float revealEdge=`)
    .replace('#include <lights_fragment_begin>',`
     float airy=1.;
     if(room>.002){
      float got=0.,all=0.;
      for(int i=0;i<5;i++){vec3 q=vCasaP-casaAir[i].xyz;float k=(i==0?1.75:i==3?.8:1.)/(1.+.62*dot(q,q));all+=k;got+=k*casaAir[i].w;}
      for(int i=5;i<7;i++){vec3 q=vCasaP-casaAir[i].xyz;got+=.5*casaAir[i].w/(1.+.35*dot(q,q));}
      airy=mix(1.,mix(casaGloom,1.,got/all),room);
      vec3 L=casaSun;
      float facing=max(0.,dot(vCasaN,L));
      if(facing>.02&&casaChink.x+casaChink.y+casaChink.z>.01){
       float beam=0.,s=9.,soft=1.,u=9.,v=0.;
       if(L.z>.12){
        float t=(2.9-vCasaP.z)/L.z;vec2 h=vCasaP.xy+L.xy*t,k=vCasaP.xy+L.xy*(2.36-vCasaP.z)/L.z;
        float side=h.x<0.?-2.38:2.38;
        if(abs(k.x-side)<.49&&abs(h.x-side)<.61&&k.y>1.12&&h.y<2.4){u=abs(h.x-side);v=h.x<0.?casaChink.x:casaChink.y;soft=.0035+.0049*t;}
       }
       if(L.x>.12&&v<.01){
        float t=(4.1-vCasaP.x)/L.x;vec2 h=vCasaP.zy+L.zy*t,k=vCasaP.zy+L.zy*(3.56-vCasaP.x)/L.x;
        if(abs(k.x)<.49&&abs(h.x)<.61&&k.y>1.12&&h.y<2.4){u=abs(h.x);v=casaChink.z;soft=.0035+.0049*t;}
       }
       if(v>.01){
        s=min(u,abs(fract((u-.006)/.1222+.5)-.5)*.1222+.004*step(.05,u));
        beam=v*smoothstep(soft*1.7,0.,s)*min(1.,.0125/soft);
        totalEmissiveRadiance+=diffuseColor.rgb*casaSunTint*facing*beam;
       }
      }
      if(casaChink.w>.01&&vCasaP.z>1.5&&vCasaP.z<2.31&&vCasaP.y<.2&&vCasaN.y>.5){
       // A line of day under the shut door.
       float line=(1.-smoothstep(.0,.42,2.35-vCasaP.z))*(1.-smoothstep(.70,.82,abs(vCasaP.x)));
       totalEmissiveRadiance+=diffuseColor.rgb*casaChink.w*line*line*(vec3(.2,.23,.26)+casaSunTint*.5);
      }
     }
     if(casaGlow>.01&&vCasaP.z>2.31&&vCasaP.y<.3&&vCasaP.y>.1&&vCasaN.y>.3){
      // By night the same gap lights the threshold.
      float line=(1.-smoothstep(.0,.36,vCasaP.z-2.345))*(1.-smoothstep(.68,.80,abs(vCasaP.x)));
      totalEmissiveRadiance+=diffuseColor.rgb*casaGlow*line*line*vec3(2.4,1.05,.36);
     }
     // By night the light of lamp and stove goes round the stone walls once more.
     if(casaEve>.01&&room>.002)totalEmissiveRadiance+=room*diffuseColor.rgb*casaEve*vec3(.40,.215,.092)*(.55+.45*vCasaN.y*sign(1.6-vCasaP.y))*(1.-.3*smoothstep(.5,3.4,vCasaP.y));
     ${lights}
     irradiance*=airy;`)
    .replace('void main() {',()=>reach+'void main() {')
    .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
     #if defined(RE_IndirectDiffuse)
      iblIrradiance*=airy;
     #endif
     #if defined(RE_IndirectSpecular)
      radiance*=airy;
     #endif`)
  }
  m.needsUpdate=true
 }
 const sun=new T.Vector3(),turn=new T.Quaternion(),target=new T.Vector3()
 let lamp=null,open=[1,1,1,1,1]
 const slot=id==='A'?0:1
 return {u,
  // How much burns in the room: lamp, stove and the candles on the sills.
  // By night, and a little at dusk, that much comes out through every opening.
  shine(lit,hour,pane){
   const late=hour===3?1:hour===2?.34:0,k=lit*late
   // A lit room shows through its glass. Only a breath of its light lies on the pane.
   pane.emissive.set(0xe99542).multiplyScalar(.012+.24*k);pane.opacity=.33-.15*Math.min(1,k);u.casaEve.value=lit*(hour===3?1.6:hour===2?.6:.3)
   const o=air.casaOpen.value,i=slot*4;o[i]=open[0];o[i+1]=open[1];o[i+2]=open[2];o[i+3]=open[4];air.casaBack.value[slot]=open[3]
   const h=air.casaHue.value,j=slot*3;h[j]=2.5*k;h[j+1]=1.12*k;h[j+2]=.34*k;air.casaBack.value[2]=h[0]+h[3]>.01?1:0
  },
  // shares: how much each opening lets through, 0 to 1. shut: shutters closed.
  set({air,shut,door,gloom,wick,night}){
   air.forEach((w,i)=>{u.casaAir.value[i].w=w});for(let i=0;i<5;i++)open[i]=air[i]
   lamp??=find(cabin)
   cabin.getWorldQuaternion(turn).invert()
   sun.copy(lamp.position).sub(target.copy(lamp.target.position)).normalize().applyQuaternion(turn)
   u.casaSun.value.copy(sun)
   u.casaSunTint.value.copy(lamp.color).multiplyScalar(night?0:lamp.intensity/Math.PI)
   u.casaChink.value.set(...shut,night?door*.07:door)
   u.casaGloom.value=gloom;u.casaWick.value=wick;u.casaGlow.value=night?door:0
  }}
}
const find=o=>{while(o.parent)o=o.parent;return o.children.find(l=>l.isDirectionalLight)}
export {spots}
