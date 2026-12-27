import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {texture} from './houses.js'
import {sketches} from './roomInk.js'

// Shared bench for everything that is handled inside the two cabins. A whole
// object becomes one mesh with one material: colour, polish and the kind of
// stuff travel with each vertex. The room's own firelight is worked out from
// where the thing stands, so a jug carried from desk to stove is lit by both.
export const V=(...a)=>new T.Vector3(...a)
export const TAU=Math.PI*2
const {PI,sin,cos,min,max,abs,hypot}=Math
const {clamp,lerp}=T.MathUtils
export const PLAIN=0,WOOD=1,CLOTH=2,PAPER=3,CLAY=4,METAL=5,BEATEN=6,EMBER=7,KNIT=8,HIDE=9,BARK=10,CHECK=11,PAGE=12,GLAZE=13,RUG=14,TIN=15

export const hearts={
 fire:{value:[new T.Vector4(),new T.Vector4()]},lamp:{value:[new T.Vector4(),new T.Vector4()]},
 cabin:{value:[new T.Vector4(),new T.Vector4()]},day:{value:1},clock:{value:0},air:{value:new T.Color(1,1,1)}
}
const common=`
 varying vec4 vSurf;varying vec3 vObj;varying vec3 vRoomP;varying vec3 vSpoke;
 uniform vec4 roomFire[2],roomLamp[2],roomFrame[2];uniform float roomDay,roomClock,charred,damp;uniform vec3 roomAir;uniform sampler2D page;
 float rh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float rn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  // The eight corners share their coordinates: four at a time, in a fraction of the code.
  const vec3 k=vec3(.1031,.1030,.0973);vec3 a=fract(i*k),b=fract((i+1.)*k);
  vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.yy,b.yy),D=X*(Y+33.33)+Y*(X+33.33),p=D+a.z*(a.z+33.33),q=D+b.z*(b.z+33.33);
  vec4 h=mix(fract((X+p+(Y+p))*(a.z+p)),fract((X+q+(Y+q))*(b.z+q)),f.z);
  vec2 g=mix(h.xy,h.zw,f.y);return mix(g.x,g.y,f.x);}
 // The same tilt from a known slope, smooth where a finite difference is not.
 vec3 rtilt(vec3 N,vec3 g){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,N),q=cross(N,a),x=dFdx(vObj),y=dFdy(vObj);float d=dot(a,r);
  return normalize(abs(d)*N-sign(d)*(dot(g,x)*r+dot(g,y)*q));}
 vec3 rbump(vec3 N,float h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,N),q=cross(N,a);float d=dot(a,r);
  return normalize(abs(d)*N-sign(d)*(dFdx(h)*r+dFdy(h)*q));}
 bool isKind(float k){return abs(vSurf.z*255.-k)<.5;}
`
// Every clone shares one program. Logs own their char, cloths their damp.
let blank=null
export function stuff({charred=0,damp=0,page=null,side=T.FrontSide}={}){
 if(!blank){blank=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);blank.needsUpdate=true}
 const mat=new T.MeshStandardMaterial({vertexColors:true,map:texture('larch'),normalMap:texture('larch-n'),normalScale:new T.Vector2(.42,.42),side})
 const own=mat.userData.own={charred:{value:charred},damp:{value:damp},page:{value:page||blank}}
 mat.customProgramCacheKey=()=>'room stuff'
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{roomFire:hearts.fire,roomLamp:hearts.lamp,roomFrame:hearts.cabin,roomDay:hearts.day,roomClock:hearts.clock,roomAir:hearts.air,...own})
  shader.vertexShader='attribute vec4 surf;varying vec4 vSurf;varying vec3 vObj;varying vec3 vRoomP;varying vec3 vSpoke;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=surf;vObj=position;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvec4 roomAt=vec4(transformed,1.),spokeAt=vec4(position.x,0.,position.z,0.);\n#ifdef USE_BATCHING\nroomAt=batchingMatrix*roomAt;spokeAt=batchingMatrix*spokeAt;\n#endif\nvRoomP=(modelMatrix*roomAt).xyz;vSpoke=(modelMatrix*spokeAt).xyz;')
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+common)
   .replace('#include <map_fragment>','')
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec4 grainy=texture2D(map,vMapUv);
    float reach=length(vViewPosition),close=1.-smoothstep(1.2,4.,reach);
    float big=rn(vObj*19.+7.),small=rn(vObj.zxy*57.+vObj*71.)*.5+rn(vObj.yzx*131.-vObj*89.)*.5,height=0.,weaveLine=0.;vec3 slope=vec3(0.);
    vec3 tone=vec3(.93+.14*big);float dull=0.;
    // Whatever compares a pixel with its neighbours stands out here. Inside a branch
    // it would make every pixel work out all fifteen kinds.
    vec2 stride=fwidth(vMapUv),sheet=vMapUv;float span=length(fwidth(vObj)),tall=vObj.y/vMapUv.y,taller=fwidth(tall);
    if(isKind(14.))sheet+=(vec2(rn(vec3(vMapUv*170.,1.)),rn(vec3(vMapUv*170.,9.)))-.5)*.0035;
    vec3 drawn=texture2D(page,sheet).rgb;
    if(isKind(1.)){
     // The photograph is soft at arm's length, so close by there are fibres and open pores.
     vec2 g=vMapUv*vec2(34.,430.),w=stride*vec2(34.,430.);float f=w.x+w.y,near=1.-smoothstep(.5,1.5,f),fine=1.-smoothstep(.17,.5,f),pore=0.,fibre=.5;
     if(near>.01)pore=near*smoothstep(.62,.86,rn(vec3(g,5.)));
     if(fine>.01){fibre=mix(.5,rn(vec3(g*vec2(1.7,3.1),11.)),fine);pore=max(pore,fine*smoothstep(.72,.84,rn(vec3(g*vec2(5.,2.3),2.))));}
     tone=grainy.rgb*(1.5+.22*big)*(1.-.34*pore)*(.8+.4*fibre);dull=.1*(small-.5)+.16*pore+.1*(fibre-.5);}
    else if(isKind(2.)||isKind(8.)||isKind(11.)){
     bool knit=isKind(8.);if(isKind(11.)){vec2 k=vMapUv/.036,f=stride/.036+.02,s=smoothstep(.5-f,.5+f,abs(fract(k)*2.-1.));diffuseColor.rgb=mix(vec3(.78,.72,.6),diffuseColor.rgb,.5*(s.x+s.y));}vec2 w=vMapUv*(knit?1130.:2300.);float soft=1.-smoothstep(.5,2.2,max(stride.x,stride.y)*(knit?1130.:2300.));
     weaveLine=knit?abs(sin(w.x*.5+(mod(floor(w.y/3.1416),2.)*2.-1.)*fract(w.y/3.1416)*.9))*(.55+.45*abs(sin(w.y))):.5+.25*(sin(w.x)*step(0.,sin(w.y))+sin(w.y)*step(sin(w.y),0.));
     // No thread is quite as thick as the next.
     float slub=knit?.5:.5*rn(vec3(vMapUv*vec2(55.,820.),1.))+.5*rn(vec3(vMapUv*vec2(820.,55.),4.));
     tone=vec3((.87+.2*big)*mix(1.,.66+.5*weaveLine,soft)*(1.+.5*(slub-.5)*(1.-smoothstep(.5,1.7,820.*(stride.x+stride.y)))));height=weaveLine*soft*(knit?.0011:.00035);}
    else if(isKind(3.)){float fibre=rn(vObj*vec3(320.,40.,210.));tone=vec3(.92+.1*big)*(1.-.06*fibre)*mix(vec3(1.),vec3(.94,.86,.7),.5*smoothstep(.55,.85,big));}
    else if(isKind(4.)){float grit=mix(.5,rn(vObj*830.),1.-smoothstep(.5,1.5,span*830.));tone=vec3(.68+.5*big*.7+.3*small)*(.84+.32*grit)*(1.+.7*smoothstep(.84,.92,grit));height=.0011*small+.0009*big;}
    else if(isKind(5.)){float tarnish=smoothstep(.2,.85,big*.7+small*.3);tone=mix(vec3(.62,.6,.62),vec3(1.1),tarnish);dull=.26*(1.-tarnish)-.08;height=.00016*small;
     // Cast and filed by hand, so no plate is truly flat.
     float black=1.-smoothstep(.05,.11,dot(diffuseColor.rgb,vec3(.34)));slope=(cos(vObj.yzx*83.+big*5.)*.07+cos(vObj.zxy*211.+2.)*.035)*mix(.3,1.,black);
     // Black iron keeps the grain of the sand it was cast in, polished where hands and pots go.
     float sand=black*(1.-smoothstep(.5,1.5,span*560.));
     if(sand>.01){vec3 p=vObj*560.;float s=rn(p),t=rn(p*.43+9.);slope+=sand*.42*(vec3(rn(p+vec3(.35,0.,0.)),rn(p+vec3(0.,.35,0.)),rn(p+vec3(0.,0.,.35)))-s);tone*=1.+sand*(.5*(s-.5)+.36*(t-.5));dull+=sand*(.1*(t-.5)-.14*smoothstep(.5,.8,big));}}
    else if(isKind(6.)){
     // Each blow of the hammer leaves a shallow dish with a soft ridge round it.
     vec3 q=vObj*68.,b=floor(q-.5),e=vec3(0.);float m1=9.,m2=9.;
     for(int i=0;i<8;i++){vec3 c=b+vec3(float(i&1),float((i>>1)&1),float(i>>2)),v=q-c-.5-.34*(vec3(rh(c),rh(c+17.),rh(c+31.))*2.-1.);float d=dot(v,v);if(d<m1){m2=m1;m1=d;e=v;}else if(d<m2)m2=d;}
     float ridge=smoothstep(.0,.16,m2-m1),tarnish=smoothstep(.25,.8,big*.7+small*.3);
     tone=mix(vec3(.66,.6,.62),vec3(1.08),tarnish)*(1.1-.2*ridge*(1.-m1));slope=e*ridge*.21;dull=.12*(1.-tarnish)+.05*(1.-ridge);}
    else if(isKind(15.)){
     // Tin wiped on by hand over copper: cloudy swathes, rings from the spoon, and
     // a red breath where it has worn thin.
     float R=length(vObj.xz),fine=1.-smoothstep(.0004,.0016,span);
     vec2 A=vObj.xz/max(R,.001);float wipe=rn(vec3(vObj.x*31.+vObj.z*12.,vObj.z*74.-vObj.x*20.,3.)),stir=mix(.5,rn(vec3(R*820.,A*1.7)),fine),scrape=fine*smoothstep(.76,.93,rn(vec3(R*430.,A*6.)));
     // Worn where the spoon goes round and where the bottom meets the wall.
     float worn=smoothstep(.52,.74,.34*rn(vObj*61.+5.)+.3*rn(vObj.zyx*137.+vObj*29.)+.2*wipe+.16*stir);
     tone=vec3(.86+.16*wipe+.2*(stir-.5)+.3*scrape);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.34,.2),.42*worn);
     dull=.16*wipe+.1*(stir-.5)-.05*scrape;slope=vec3(vObj.x,0.,vObj.z)/max(R,.004)*(stir-.5)*.13+(vec3(wipe,rn(vObj*41.),rn(vObj.zyx*37.))-.5)*vec3(.09,.05,.09);}
    else if(isKind(13.)){
     // Thrown and dipped by hand: raw clay at the foot, a run of glaze above it,
     // slip decoration, iron breaking through at the rim.
     float pat=floor(vMapUv.x/100.),seed=mod(vMapUv.x,100.),y=tall,a=atan(vObj.x,vObj.z),px=taller*1.2+.003;
     float drip=(pat>4.5?.77:.165)+.028*sin(a*3.+seed)+.022*sin(a*7.+seed*2.)+.03*rn(vec3(sin(a)*2.,cos(a)*2.,seed)),raw=1.-smoothstep(drip-px,drip+px,y);
     float turn=.93+.05*sin(vObj.y*(230.+seed*9.))+.05*sin(vObj.y*47.+a*2.+seed)+.06*big,mark=0.;
     if(pat>.5&&pat<1.5)mark=max(1.-smoothstep(.013,.013+px,abs(y-.6)),1.-smoothstep(.005,.005+px,abs(y-.565)));
     else if(pat<2.5&&pat>1.5)mark=max(1.-smoothstep(.014,.014+px,abs(y-.52-.032*sin(a*9.))),1.-smoothstep(.006,.006+px,min(abs(y-.62),abs(y-.42))));
     else if(pat<3.5&&pat>2.5){vec2 q=vec2(fract(a*1.9099+.5)-.5,(y-.52)*4.2);q=vec2(q.x*.8+q.y*.6*sign(sin(a*6.)),q.y*.8-q.x*.6);mark=max(1.-smoothstep(.0,.16,length(q*vec2(1.,2.6))-.32),1.-smoothstep(.005,.005+px,min(abs(y-.38),abs(y-.66))));}
     else if(pat>4.5)mark=1.-smoothstep(.007,.007+px,min(abs(y-.569),min(abs(y-.371),abs(y-.342))));
     else if(pat>3.5){vec2 q=vec2(fract(a*2.5465)-.5,(y-.55)*5.);mark=max(1.-smoothstep(.17,.23,length(q)),1.-smoothstep(.006,.006+px,min(abs(y-.47),abs(y-.63))));}
     float light=dot(diffuseColor.rgb,vec3(.3,.6,.1));mark*=.82+.3*small;
     vec3 slip=light>.3?vec3(.075,.045,.032):vec3(.66,.55,.36);
     vec3 body=mix(diffuseColor.rgb*turn*(1.-.34*exp(-pow((y-drip)/.03,2.))),slip,clamp(mark,0.,1.)*.88);
     body=mix(body,vec3(.27,.13,.06)*turn,smoothstep(.962,.985,y)*.5*step(y,1.01));
     float grit=mix(.5,rn(vObj*830.),1.-smoothstep(.5,1.5,span*830.));vec3 clay=vec3(.36,.2,.105)*(turn+.1*small)*(.8+.4*grit);
     // A cooking pot is glazed only above the shoulder. Below, the fire has blackened it.
     if(pat>4.5){float soot=mix(.2,1.,smoothstep(.0,.42,y+.045*sin(a*7.+seed)+.16*(small-.5)));clay=mix(vec3(.31,.115,.052)*(turn+.2*small)*(.78+.44*grit),vec3(.62,.44,.27)*(.8+.3*small),mark*.9)*mix(vec3(soot),vec3(1.),.12);}
     diffuseColor.rgb=mix(body,clay,raw);tone=vec3(1.);dull=.62*raw;height=.0009*sin(vObj.y*(230.+seed*9.))*.3+.0008*small*raw;
    }
    else if(isKind(14.)){
     // Flat-woven wool: the drawing underneath, the ribs of the weft on top.
     vec2 w=vMapUv*vec2(2670.,1738.)*.72,e=stride*vec2(2670.,1738.)*.72;float soft=1.-smoothstep(.5,2.4,max(e.x,e.y));
     weaveLine=abs(sin(w.y*.5+floor(w.x/6.2832)*1.5708))*(.6+.4*abs(sin(w.x*.5)));
     tone=drawn*(.8+.3*big)*(.92+.16*rn(vec3(vMapUv.y*330.,vMapUv.x*4.,3.)))*mix(1.,.6+.55*weaveLine,soft);height=weaveLine*soft*.0011;}
    else if(isKind(12.)){tone=drawn*(.95+.08*big);}
    else if(isKind(9.)){tone=vec3(.82+.18*big+.16*small);height=.0005*small;}
    else if(isKind(10.)){float ridge=rn(vec3(vObj.x*88.,vObj.y*88.,vObj.z*13.))*.65+rn(vec3(vObj.x*190.,vObj.y*190.,vObj.z*42.))*.35;ridge=smoothstep(.22,.8,ridge);tone=vec3(.34+1.05*ridge)*(.86+.28*big);height=.0062*ridge;}
    diffuseColor.rgb*=tone;
    // Coals know the fire of the nearer stove. When that is out, so are they.
    vec2 toA=vRoomP.xz-roomFrame[0].xy,toB=vRoomP.xz-roomFrame[1].xy;
    float ember=0.,hearth=dot(toA,toA)<dot(toB,toB)?roomFire[0].w:roomFire[1].w,alight=smoothstep(.004,.17,hearth);
    if(isKind(7.)){
     float bed=rn(vObj*vec3(38.,22.,38.)+vec3(0.,roomClock*.09,0.)),crack=rn(vObj*150.),edge=rn(vObj*76.+3.);
     ember=smoothstep(.5,.95,bed*.62+.3*edge+.24*crack+.07*sin(roomClock*1.7+big*9.))*alight;
     diffuseColor.rgb=mix(mix(vec3(.018,.015,.014),vec3(.17,.155,.145)*mix(.2,1.,alight),smoothstep(.55,.85,crack*.5+edge*.5)),vec3(.05,.02,.012),ember);
    }
    if(charred>0.){
     vec3 q=vObj*vec3(34.,34.,15.);float cell=rn(q)*.6+rn(q*2.6)*.4,line=1.-smoothstep(.0,.085,abs(cell-.5));
     float burn=clamp(charred*1.7-.7*big,0.,1.);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.02,.021)*(1.+.8*small)+vec3(.23,.22,.21)*smoothstep(.62,1.,charred)*smoothstep(.42,.75,big),smoothstep(.05,.45,burn));
     ember=max(ember,smoothstep(.12,.6,charred)*(.35*line+smoothstep(.56,.86,big+.12*sin(roomClock*1.3+small*5.)))*(1.-.35*smoothstep(.9,1.,charred))*alight);
     height+=.003*cell*burn;
    }
    diffuseColor.rgb*=1.-.5*damp;`)
   .replace('#include <normal_fragment_maps>',`
    if(isKind(1.)){vec3 g=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;g.xy*=normalScale;normal=normalize(tbn*g);}
    if(height!=0.)normal=rbump(normal,height*close);
    if(isKind(5.)||isKind(6.)||isKind(15.))normal=rtilt(normal,slope*close);`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(vSurf.x+dull-.45*damp*vSurf.x,.05,1.);`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
    // How metallic a piece is was set by eye against a room with nothing to mirror.
    metalnessFactor=isKind(5.)||isKind(6.)||isKind(15.)?min(.95,vSurf.y*2.1):vSurf.y;`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {
     // The same two pools of warm light the walls were painted with. They
     // follow the stove door and wherever the desk lantern has been carried.
     vec3 warm=vec3(0.),mirror=vec3(0.),toEye=normalize(vViewPosition);
     vec3 ray=inverseTransformDirection(reflect(-toEye,normal),viewMatrix),up=inverseTransformDirection(normal,viewMatrix);
     float inside=0.,gloss=1.-roughnessFactor,fres=pow(1.-clamp(dot(normal,toEye),0.,1.),5.),fireNear=0.;
     // Tin was wiped on in rings. They draw every light out into a fan across the pan.
     bool tin=isKind(15.);vec3 eyeward=inverseTransformDirection(toEye,viewMatrix),ringed=vec3(1.,0.,0.),spoke=vSpoke-up*dot(vSpoke,up);
     float fan=tin?smoothstep(.003,.03,length(vObj.xz)):0.;if(tin){spoke=normalize(spoke+1e-6);ringed=cross(up,spoke);}
     for(int i=0;i<2;i++){
      vec2 d=vRoomP.xz-roomFrame[i].xy;vec2 q=abs(vec2(d.x*roomFrame[i].z-d.y*roomFrame[i].w,d.y*roomFrame[i].z+d.x*roomFrame[i].w));
      vec2 q2=vec2(d.x*roomFrame[i].z-d.y*roomFrame[i].w,d.y*roomFrame[i].z+d.x*roomFrame[i].w);
      float here=(1.-smoothstep(3.6,3.82,q.x))*(1.-smoothstep(2.43,2.63,q.y));
      vec3 f=roomFire[i].xyz-vRoomP,l=roomLamp[i].xyz-vRoomP;float fd=length(f),ld=length(l);
      float facing=.62+.38*dot(up,f/max(fd,.01)),lit=.55+.45*dot(up,l/max(ld,.01));
      warm+=here*roomFire[i].w*vec3(.35,.127,.041)*(1.-smoothstep(.2,3.47,fd))*facing;
      warm+=roomLamp[i].w*vec3(.29,.159,.063)*(1.-smoothstep(.06,2.6,ld))*lit*mix(.7,1.,here);
      float sharp=mix(3.,46.,gloss*gloss);
      mirror+=here*roomFire[i].w*vec3(1.05,.42,.13)*pow(max(0.,dot(ray,f/max(fd,.01))),sharp)/(1.+2.2*fd*fd);
      mirror+=roomLamp[i].w*vec3(1.2,.72,.3)*pow(max(0.,dot(ray,l/max(ld,.01))),sharp*1.6)/(1.+5.*ld*ld);
      // Panes by the door and in the gables show as pale squares on anything glazed.
      vec2 r=vec2(ray.x*roomFrame[i].z-ray.z*roomFrame[i].w,ray.z*roomFrame[i].z+ray.x*roomFrame[i].w);
      float pane=smoothstep(.12,.0,abs(abs(r.x*2.6)-1.)-.34)*smoothstep(.0,.3,r.y)*smoothstep(.55,.3,abs(ray.y-.02));
      if(fan*here>0.){
       pane*=1.-.85*fan;
       vec3 me=vec3(q2.x,vRoomP.y,q2.y);
       for(int j=0;j<5;j++){
        // Door, two front windows, fire and lamp.
        vec3 L=j<3?vec3(j==0?0.:j==1?-2.38:2.38,j==0?1.3:1.75,2.4)-me:j==3?f:l,tint=j<3?vec3(.62,.72,.84)*roomDay*(j==0?1.6:1.1):j==3?vec3(1.05,.42,.13)*roomFire[i].w*.8:vec3(1.2,.72,.3)*roomLamp[i].w;
        if(j<3)L=vec3(L.x*roomFrame[i].z+L.z*roomFrame[i].w,L.y,L.z*roomFrame[i].z-L.x*roomFrame[i].w);
        float far=dot(L,L);L*=inversesqrt(far);vec3 H=normalize(eyeward+L);float a=dot(H,ringed);
        mirror+=fan*tint*(exp(-46.*a*a)+.22*exp(-5.*a*a))*pow(max(0.,dot(H,up)),4.)*smoothstep(-.05,.5,dot(L,up))*2.1/(1.+.45*far);
       }
      }
      mirror+=here*roomDay*vec3(.44,.5,.55)*pane*smoothstep(.25,.85,gloss);
      inside=max(inside,here);
      if(here>.5)fireNear=roomFire[i].w;
     }
     vec3 around=mix(roomAir*(.55+.45*ray.y)*step(0.,ray.y)+vec3(.05,.045,.03),vec3(.085,.072,.06)*(1.+.5*ray.y),inside);
     // Bare metal always has a wall, a beam and a doorway to show.
     float seen=rn(ray*2.7+3.);if(tin)seen=mix(seen,.5*(rn(reflect(-eyeward,normalize(up+.3*spoke))*2.7+3.)+rn(reflect(-eyeward,normalize(up-.3*spoke))*2.7+3.))+.08,.6*fan);around*=mix(vec3(1.),vec3(1.12,1.,.84)*(.35+9.*seen*seen*seen+1.5*smoothstep(.1,.7,ray.y)),min(1.,metalnessFactor*2.));
     mirror+=around*(.2+.8*gloss);
     vec3 spec=mix(vec3(.04+.5*fres*gloss),diffuseColor.rgb*1.25,metalnessFactor);
     totalEmissiveRadiance+=diffuseColor.rgb*warm+mirror*spec*gloss*(isKind(1.)?.35:1.);
     totalEmissiveRadiance+=diffuseColor.rgb*vSurf.w*3.2;
     float glowing=isKind(7.)?max(.3,hearth):1.;
     totalEmissiveRadiance+=ember*ember*mix(vec3(.62,.05,.005),vec3(1.25,.34,.05),ember)*glowing*(isKind(7.)?.85:.35+.65*max(hearth,.25));
     totalEmissiveRadiance+=damp*gloss*around*.4;
    }`)
 }
 return mat
}
let shared=null
// The shared sheet carries every small drawing, so labels and pages cost nothing.
export const roomStuff=()=>shared??=stuff({page:sketches()})

const paint=new Map(),tone=hex=>{if(hex instanceof T.Color)return hex;if(!paint.has(hex))paint.set(hex,new T.Color(hex));return paint.get(hex)}
const e=new T.Euler(),q=new T.Quaternion(),a=V(),b=V()
export const at=(p=[0,0,0],turn=[0,0,0],size=1)=>new T.Matrix4().compose(V(...p),turn.isQuaternion?turn:new T.Quaternion().setFromEuler(new T.Euler(...turn)),Array.isArray(size)?V(...size):V(size,size,size))

// Collects parts. put() takes any geometry, everything else shapes one.
export class Model{
 constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];this.s=[];this.i=[];this.frame=new T.Matrix4();this.k=.37}
 // Work inside a turned frame for a moment.
 in(matrix,fn){const was=this.frame;this.frame=was.clone().multiply(matrix);fn(this);this.frame=was;return this}
 put(g,{c=0xffffff,kind=PLAIN,r=.72,m=0,glow=0,at:where,turn,size,shade,grain=2.6,along,keepUv,uvBox,glaze:o_glaze}={}){
  const pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv,base=this.p.length/3,col=tone(c)
  const local=at(where,turn,size),full=this.frame.clone().multiply(local),nm=new T.Matrix3().getNormalMatrix(full)
  if(kind===WOOD&&!keepUv){g.computeBoundingBox();g.boundingBox.getSize(a);along??=a.x>=a.y&&a.x>=a.z?0:a.y>=a.z?1:2}
  if(o_glaze){const [pat,seed,H]=o_glaze;keepUv=true;for(let i=0,u=g.attributes.uv;i<u.count;i++)u.setXY(i,pat*100+seed,H)}
  this.k=(this.k*7.13+.291)%1
  const [u0,v0]=[this.k*3.1,(this.k*17.7)%1]
  for(let i=0;i<pos.count;i++){
   a.fromBufferAttribute(pos,i);b.fromBufferAttribute(nor,i)
   let u=uv?uv.getX(i):0,v=uv?uv.getY(i):0,end=1
   if(uvBox){u=uvBox[0]+u*uvBox[2];v=uvBox[1]+(1-v)*uvBox[3]}
   if(kind===WOOD&&!keepUv){
    const x=a.getComponent(along),o1=a.getComponent((along+1)%3),o2=a.getComponent((along+2)%3),n1=abs(b.getComponent((along+1)%3)),n2=abs(b.getComponent((along+2)%3)),n0=abs(b.getComponent(along))
    if(n0>.8){u=o1*grain*.6+u0;v=o2*grain*1.4+v0;end=.7}else{u=x*grain*.36+u0;v=(n1>n2?o2:o1)*grain+(n1>n2?.31:0)+v0}
   }
   a.applyMatrix4(full);b.applyMatrix3(nm).normalize()
   let k=shade?shade(a,b,u,v):1;if(typeof k==='number')k=[k,k,k]
   this.p.push(a.x,a.y,a.z);this.n.push(b.x,b.y,b.z);this.uv.push(u,v)
   this.c.push(col.r*k[0]*end,col.g*k[1]*end,col.b*k[2]*end)
   this.s.push(Math.round(clamp(r,0,1)*255),Math.round(clamp(m,0,1)*255),kind,Math.round(clamp(glow,0,1)*255))
  }
  const flip=full.determinant()<0,n=g.index?g.index.count:pos.count,I=j=>base+(g.index?g.index.getX(j):j)
  for(let j=0;j<n;j+=3)flip?this.i.push(I(j),I(j+2),I(j+1)):this.i.push(I(j),I(j+1),I(j+2))
  g.dispose();return this
 }
 box(w,h,d,o={}){const bev=min(o.bevel??.004,w*.45,h*.45,d*.45);return this.put(new RoundedBoxGeometry(w,h,d,o.steps??2,bev),o)}
 // profile: [radius,height] pairs from the foot up.
 lathe(profile,o={}){
  const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(max(0,x),y)),o.steps??40,o.from??0,o.arc??TAU)
  const ys=profile.map(p=>p[1]),flat=max(...ys)-min(...ys)<.7*max(...profile.map(p=>p[0]))
  if(o.kind===WOOD&&!flat){const {uv}=g.attributes,n=profile.length,R=max(...profile.map(p=>p[0])),g0=o.grain??2.6;this.k=(this.k*5.3+.17)%1
   for(let i=0;i<uv.count;i++)uv.setXY(i,profile[i%n][1]*g0*.36+this.k,uv.getX(i)*max(1,Math.round(R*TAU*g0*3))/3+this.k*.7);return this.put(g,{...o,keepUv:true})}
  return this.put(g,o)
 }
 // Straight bar with softened ends.
 rod(p,to,r,o={}){
  const A=V(...p),B=V(...to),L=A.distanceTo(B),r2=o.r2??r,s=min(o.bevel??.0025,r*.4,r2*.4,L*.3)
  const turn=new T.Quaternion().setFromUnitVectors(V(0,1,0),B.sub(A).normalize())
  return this.lathe([[0,0],[r-s,0],[r,s],[r2,L-s],[r2-s,L],[0,L]],{steps:18,...o,at:p,turn})
 }
 ball(r,o={}){return this.put(new T.SphereGeometry(r,o.steps??20,o.rows??14),o)}
 ring(r,w,o={}){return this.put(new T.TorusGeometry(r,w,o.sides??10,o.steps??40),o)}
 // A bent bar. r may be a function of the way along.
 tube(points,r,o={}){return this.put(bent(points,r,o),o)}
 slab(outline,depth,o={}){
  const shape=outline instanceof T.Shape?outline:new T.Shape(outline.map(p=>new T.Vector2(...p))),bev=o.bevel??.003
  const g=new T.ExtrudeGeometry(shape,{depth:depth-bev*2,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelOffset:-bev,bevelSegments:2,curveSegments:o.curve??16}).translate(0,0,bev-depth/2)
  return this.put(g,o)
 }
 sheet(nu,nv,fn,o={}){const g=new Sheet(nu,nv,o).shape(fn).geometry;return this.put(g,{side:0,...o})}
 geometry(){
  const g=new T.BufferGeometry(),n=this.p.length/3
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('surf',new T.BufferAttribute(new Uint8Array(this.s),4,true));g.setIndex(n>65535?new T.Uint32BufferAttribute(this.i,1):new T.Uint16BufferAttribute(this.i,1))
  return g
 }
 mesh(name='',mat=roomStuff()){const m=new T.Mesh(this.geometry(),mat);m.name=name;m.castShadow=m.receiveShadow=true;return m}
}
export const model=fn=>{const m=new Model();fn(m);return m}

function bent(points,r,{n,sides=10,closed=false,flat=1,caps=true}={}){
 const curve=new T.CatmullRomCurve3(points.map(p=>p.isVector3?p:V(...p)),closed,'centripetal'),N=n??max(6,points.length*5),{normals,binormals}=curve.computeFrenetFrames(N,closed)
 const P=[],M=[],U=[],I=[],len=curve.getLength(),c=V(),d=V()
 for(let i=0;i<=N;i++){
  const t=i/N,R=typeof r==='function'?r(t):r;curve.getPointAt(t,c)
  for(let j=0;j<=sides;j++){const u=j/sides*TAU;d.copy(normals[i]).multiplyScalar(cos(u)*flat).addScaledVector(binormals[i],sin(u))
   P.push(c.x+d.x*R,c.y+d.y*R,c.z+d.z*R);d.normalize();M.push(d.x,d.y,d.z);U.push(t*len,j/sides*R*TAU)}
 }
 for(let i=0;i<N;i++)for(let j=0;j<sides;j++){const k=i*(sides+1)+j;I.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1)}
 if(!closed&&caps)for(const end of [0,1]){
  const k=P.length/3,t=curve.getTangentAt(end),R=typeof r==='function'?r(end):r,s=end?1:-1;curve.getPointAt(end,c)
  P.push(c.x+t.x*R*.45*s,c.y+t.y*R*.45*s,c.z+t.z*R*.45*s);M.push(t.x*s,t.y*s,t.z*s);U.push(0,0)
  for(let j=0;j<=sides;j++){const o=3*((end?N:0)*(sides+1)+j);P.push(P[o],P[o+1],P[o+2]);d.set(M[o],M[o+1],M[o+2]).addScaledVector(t,s*.9).normalize();M.push(d.x,d.y,d.z);U.push(j*.001,R*TAU)}
  for(let j=0;j<sides;j++)end?I.push(k,k+1+j,k+2+j):I.push(k,k+2+j,k+1+j)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(M,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return g
}

// Cloth and paper with two faces and a real edge. shape() may be called again
// at any time to fold, lift or roll it.
export class Sheet{
 constructor(nu,nv,{thick=.004,wide=1,long=1}={}){
  Object.assign(this,{nu,nv,thick});const n=(nu+1)*(nv+1),g=this.geometry=new T.BufferGeometry(),I=[],uv=new Float32Array(n*4)
  this.pos=new Float32Array(n*6);this.nor=new Float32Array(n*6);this.mid=new Float32Array(n*3)
  for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,k++){uv[2*k]=uv[2*(k+n)]=i/nu*wide;uv[2*k+1]=uv[2*(k+n)+1]=j/nv*long}
  const id=(i,j)=>j*(nu+1)+i,quad=(a,b,c,d)=>I.push(a,b,c,a,c,d)
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){quad(id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1));quad(id(i,j)+n,id(i,j+1)+n,id(i+1,j+1)+n,id(i+1,j)+n)}
  for(let i=0;i<nu;i++){quad(id(i,0)+n,id(i+1,0)+n,id(i+1,0),id(i,0));quad(id(i,nv),id(i+1,nv),id(i+1,nv)+n,id(i,nv)+n)}
  for(let j=0;j<nv;j++){quad(id(0,j),id(0,j+1),id(0,j+1)+n,id(0,j)+n);quad(id(nu,j)+n,id(nu,j+1)+n,id(nu,j+1),id(nu,j))}
  g.setAttribute('position',new T.BufferAttribute(this.pos,3));g.setAttribute('normal',new T.BufferAttribute(this.nor,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(I)
 }
 // fn(u,v,out) writes the middle of the cloth. The up side is +n.
 shape(fn){
  const {nu,nv,mid,pos,nor,thick}=this,n=(nu+1)*(nv+1),o=this.o??=V(),id=(i,j)=>3*(clamp(j,0,nv)*(nu+1)+clamp(i,0,nu))
  for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,k+=3){const r=fn(i/nu,j/nv,o);if(Array.isArray(r))o.set(r[0],r[1],r[2]);mid[k]=o.x;mid[k+1]=o.y;mid[k+2]=o.z}
  for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++,k+=3){
   const l=id(i-1,j),r=id(i+1,j),d=id(i,j-1),u=id(i,j+1)
   const ax=mid[r]-mid[l],ay=mid[r+1]-mid[l+1],az=mid[r+2]-mid[l+2],bx=mid[u]-mid[d],by=mid[u+1]-mid[d+1],bz=mid[u+2]-mid[d+2]
   let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;const s=1/(hypot(x,y,z)||1);x*=s;y*=s;z*=s
   for(let c=0;c<3;c++){const e=c?c>1?z:y:x;pos[k+c]=mid[k+c]+e*thick/2;pos[k+c+3*n]=mid[k+c]-e*thick/2;nor[k+c]=e;nor[k+c+3*n]=-e}
  }
  const g=this.geometry;g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.boundingSphere=null;g.boundingBox=null;return this
 }
 // Give a bare sheet the attributes of the shared stuff.
 dress({c=0xffffff,kind=CLOTH,r=.95,m=0,shade}={}){
  const g=this.geometry,n=g.attributes.position.count,col=tone(c),C=new Float32Array(n*3),S=new Uint8Array(n*4),{uv}=g.attributes
  for(let i=0;i<n;i++){let k=shade?shade(i%(n/2)%(this.nu+1)/this.nu,Math.floor(i%(n/2)/(this.nu+1))/this.nv,i>=n/2):1;if(typeof k==='number')k=[k,k,k]
   C[3*i]=col.r*k[0];C[3*i+1]=col.g*k[1];C[3*i+2]=col.b*k[2];S[4*i]=r*255;S[4*i+1]=m*255;S[4*i+2]=kind}
  g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('surf',new T.BufferAttribute(S,4,true));return this
 }
 mesh(name,mat){const m=new T.Mesh(this.geometry,mat||roomStuff());m.name=name;m.castShadow=m.receiveShadow=true;return m}
}
// A smooth line through a few profile points.
export const curve=(points,n=24)=>new T.CatmullRomCurve3(points.map(([x,y])=>V(x,y,0)),false,'centripetal').getPoints(n).map(p=>[p.x,p.y])
export function noise(seed){let n=seed*7919+13;return (lo=0,hi=1)=>lo+(hi-lo)*((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}

// ── Taking drawn-in things out of the cabin batches ───────────────────────
// Folds every triangle inside the boxes onto one corner in a single pass. The
// untouched outline stays in geometry.userData.whole for the building jobs.
export function strip(mesh,boxes){
 const g=mesh.geometry,p=g.attributes.position,arr=p.array,first=boxes.map(()=>-1)
 g.userData.whole??=arr.slice()
 const src=g.userData.whole
 for(let t=0;t<arr.length;t+=9)for(let k=0;k<boxes.length;k++){
  const o=boxes[k];let ok=true
  for(let i=0;i<9&&ok;i+=3)ok=src[t+i]>=o[0]&&src[t+i]<=o[3]&&src[t+i+1]>=o[1]&&src[t+i+1]<=o[4]&&src[t+i+2]>=o[2]&&src[t+i+2]<=o[5]
  if(!ok)continue
  if(first[k]<0)first[k]=t/3
  for(let i=3;i<9;i+=3){arr[t+i]=arr[t];arr[t+i+1]=arr[t+1];arr[t+i+2]=arr[t+2]}
  break
 }
 p.needsUpdate=true
 if(first.includes(-1))console.warn('Nothing to clear in '+mesh.name,boxes[first.indexOf(-1)])
 return first.map(start=>()=>{for(let o=mesh;o;o=o.parent)if(!o.visible)return false;const {start:s,count}=g.drawRange;return start>=s&&start<s+count})
}

// The same for a known run of points, where boxes would catch a neighbour.
export function foldRun(mesh,first,count){
 const p=mesh.geometry.attributes.position,a=p.array;mesh.geometry.userData.whole??=a.slice()
 for(let t=first*3;t<(first+count)*3;t+=9)for(let i=3;i<9;i++)a[t+i]=a[t+i%3]
 p.needsUpdate=true
}

// ── What the two rooms share ──────────────────────────────────────────────
export function roomKit({game,state:s,hands,world,sound,walk,save}){
 const {scene,camera}=game,homes={}
 const farm=id=>!s.farm||s.farm.base[id]===8
 for(const [n,id] of ['A','B'].entries()){
  const root=scene.getObjectByName('Baita '+id);root.updateMatrixWorld(true)
  const yaw=root.rotation.y,batch=name=>root.children.find(o=>o.name===id+name)
  const p=(u,y,w)=>root.localToWorld(V(u,y,w)),centre=p(0,1.2,0)
  hearts.cabin.value[n].set(root.position.x,root.position.z,cos(yaw),sin(yaw))
  const h=homes[id]={id,n,root,yaw,p,batch,centre,built:()=>farm(id),home:k=>farm(id)&&s.build[id+'home']>=k,
   local:v=>root.worldToLocal(v.clone()),inside:v=>{const l=root.worldToLocal(a.copy(v));return abs(l.x)<3.9&&abs(l.z)<2.7&&l.y<4},
   lights:root.children.filter(o=>o.isPointLight),near:false,far:99}
  h.stove=()=>farm(id)&&(!s.farm||id==='A'&&s.farm.heat>=3)
 }
 const kit={T,game,s,scene,camera,hands,world,sound,walk,save,homes,V}
 // Something with its base at a cabin point, turned with the room.
 kit.stand=(h,where,turn=0,...parts)=>{
  const root=new T.Group();root.position.copy(h.p(...where))
  root.quaternion.setFromAxisAngle(V(0,1,0),h.yaw).multiply(turn.isQuaternion?turn:q.setFromEuler(Array.isArray(turn)?e.set(...turn):e.set(0,turn,0)))
  for(const o of parts)root.add(o instanceof Model?o.mesh():o)
  return root
 }
 kit.pan=p=>hands.pan(p);kit.near=p=>hands.near(p)
 kit.tell=(name,vol,p,extra)=>sound(name,vol*hands.near(p),{pan:hands.pan(p),...extra})
 // The stove shelf and the desk are cleared for the cook and the pencil.
 const desk=homes.A.p(1.5,.95,-1.85),hob=homes.A.p(-2.88,1.15,-1.72)
 // Furniture blocks the way where it stands and nowhere else.
 kit.bulk=(h,t,w,d,old)=>{
  const {solids}=game,cabin=solids.find(o=>o[4]&&hypot(o[4].x-h.root.position.x,o[4].z-h.root.position.z)<.01)?.[4]
  let owner={visible:true},x=t.root.position.x,z=t.root.position.z,yaw=0,wait=0
  const first=old&&solids.find(o=>o[4]===cabin&&old.every((n,i)=>abs(o[i]-n)<.012)),was=first?.[5]
  if(first)first[5]=owner={get visible(){return (was?was.visible:true)&&t.shown&&!t.away}}
  else game.block(...old||[-w/2,-d/2,w/2,d/2],cabin,owner)
  world.rules.push(dt=>{
   if((wait-=dt)>0||h.far>30&&!t.away)return;wait=.4
   const p=t.root.position,moved=hypot(p.x-t.home.p.x,p.z-t.home.p.z)>.05
   t.away=t.held||moved
   if(t.filed&&(t.held||!moved||hypot(p.x-x,p.z-z)>.05)){t.filed.visible=false;t.filed=null}
   if(moved&&!t.held&&!t.travel&&!t.filed&&t.body?.isSleeping()!==false&&hypot(p.x-camera.position.x,p.z-camera.position.z)>hypot(w,d)/2+.3){
    yaw=e.setFromQuaternion(t.root.quaternion,'YXZ').y;const c=abs(cos(yaw)),k=abs(sin(yaw)),u=(w*c+d*k)/2,v=(w*k+d*c)/2;x=p.x;z=p.z
    game.block(x-u,z-v,x+u,z+v,undefined,t.filed={visible:true})}
  })
 }
 // Settling into a seat, the eyes come round to what is in front of it.
 let gaze=null
 kit.sit=({yaw,pitch,...o})=>{hands.sit(o);gaze={yaw,pitch,t:0}}
 world.rules.push(dt=>{
  if(!gaze)return
  if(!walk.seat||(gaze.t+=dt)>1.2)return gaze=null
  const d=walk.data,k=1-Math.exp(-dt*4.6),turn=Math.atan2(sin(gaze.yaw-d.yaw),cos(gaze.yaw-d.yaw))
  walk.aim(-turn*k,-(gaze.pitch-d.pitch)*k)
 })
 // Sitting at the desk, what is in the hands rests on it instead of going through.
 const edge=V()
 world.rules.push(()=>{
  const o=hands.held,h=walk.seat&&(homes.A.near?homes.A:homes.B);if(!o?.room||!h)return
  o.root.updateMatrixWorld(true);let low=0;const top=h.p(0,.962,0).y
  for(let i=0;i<28;i++){edge.set(i&1?o.box.max.x:o.box.min.x,i&2?o.box.max.y:o.box.min.y,lerp(o.box.min.z,o.box.max.z,(i>>2)/6));o.root.localToWorld(edge);const y=edge.y,l=h.local(edge);if(l.z<-1.44&&l.x>.5&&l.x<2.72)low=max(low,top-y)}
  if(low){o.root.position.y+=low;o.root.updateMatrixWorld(true)}
 })
 // Sip, or tip it out over whatever is close by.
 kit.drink=(t,{sip=.17,hot=true}={})=>{
  t.sign=(_,hit)=>t.vessel.level<.03?null:hit&&hit.distance<1.25&&!hit.thing?.accepts?.(t,hit)&&(hit.thing?.vessel||hit.normal.y>.5||hit.thing?.watered)?'pour':'eat'
  t.use=hit=>{if(t.vessel.level<.03)return;if(t.sign(null,hit)==='pour'){t.pouring=true;return}
   const v=t.vessel
   hands.taste(t,{time:1.3,at:.45,tilt:min(.95,Math.atan((1-v.level)*(v.rim-v.floor)/(v.radius*.9))*.93+.05),done(){world.add(t,-sip);sound('sip',.7);if(hot&&(t.temp||0)>.35)world.emit('steam',{at:t.root.position.clone().add(V(0,.1,0)),n:3,dir:V(0,1,0),speed:.2,spread:.4})}})}
 }
 kit.work=t=>task=>{
  if(!task)return true
  if(task.kind==='cook'&&s.farm){const p=t.root.position;return !(Math.hypot(p.x-desk.x,p.z-desk.z)<1.25&&p.y>.85+homes.A.root.position.y||Math.hypot(p.x-hob.x,p.z-hob.z)<.75&&p.y>1+homes.A.root.position.y)}
  if(task.pos&&t.kind==='loose'&&!t.peg&&!t.nest&&t.root.position.distanceTo(t.home.p)>.06&&t.root.position.distanceTo(task.pos)<1.35)return false
  return true
 }
 kit.loose=(id,h,root,o={})=>{
  root.name=root.name||id;scene.add(root);root.updateMatrixWorld(true)
  const t=hands.loose(id,root,{when:()=>h.built(),...o,room:h});if(!o.work)t.work=kit.work(t)
  // Piles and rows stay as they were stacked until something moves beside them.
  Object.defineProperty(t,'rest',{get:()=>t.root.position.distanceToSquared(t.home.p)<.002})
  kit.things.push(t);return t
 }
 kit.things=[]

 // ── One thing kept in another: a lid on its pot, pencils in a box ─────────
 // Whatever was put in its place on purpose stays exactly there. The moment
 // anything stirs next to it, it is free to roll, topple or be pushed.
 const wide=(p,r,not)=>{for(const o of kit.things)if(o.frozen&&o!==not&&o.root.position.distanceTo(p)<r+o.size*.5)thaw(o)}
 function thaw(t){if(t.frozen&&!t.held&&!t.peg&&!t.nest)t.lain={p:t.root.position.clone(),q:t.root.quaternion.clone()};t.frozen=false;t.stirred=true;if(!t.body||t.held||t.peg||t.nest)return;t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);if(t.body.isEnabled())hands.physics.awake.add(t)}
 kit.free=thaw
 function still(){
  const ph=hands.physics;if(!ph)return
  for(const t of ph.awake)if(!t.carried&&!t.travel&&!t.frozen)wide(t.root.position,t.size*.5+.07,t)
  for(const t of ph.movers)if(t.pushes&&abs(t.v)>.02)wide(t.root.getWorldPosition(mp),t.pushes,t)
  for(const t of kit.things){
   if(!t.body||t.frozen||t.held||t.carried||t.travel||t.peg||t.nest||!t.shown||!t.rest)continue
   if(t.stirred&&!t.body.isSleeping())continue
   t.stirred=false;t.frozen=true;
   // Let go for a moment and not moved by anything: it goes back to the hair's breadth it lay at.
   if(t.lain){if(t.lain.p.distanceToSquared(t.root.position)<4e-5&&abs(t.lain.q.dot(t.root.quaternion))>.99985){t.root.position.copy(t.lain.p);t.root.quaternion.copy(t.lain.q)}t.lain=null}
   t.body.setLinvel({x:0,y:0,z:0},false);t.body.setAngvel({x:0,y:0,z:0},false);t.body.setBodyType(ph.R.RigidBodyType.Fixed,false);t.body.setTranslation(t.root.position,false);t.body.setRotation(t.root.quaternion,false);t.root.updateMatrixWorld(true);ph.awake.delete(t)
  }
 }
 const nests=new Set(),m=new T.Matrix4(),mp=V(),mq=new T.Quaternion(),ms=V()
 kit.nest=(t,on,p,r,quiet)=>{
  if(t.held)return
  if(!t.room&&!t.loosens){t.loosens=true;const was=t.taken;t.taken=()=>{kit.unnest(t);was?.()}}
  t.frozen=false;on.root.updateMatrixWorld(true)
  if(!p){m.copy(on.root.matrixWorld).invert().multiply(t.root.matrixWorld);m.decompose(mp,mq,ms);p=mp.clone();r=mq.clone()}
  t.nest={on,p:p.clone(),r:(r||new T.Quaternion()).clone(),was:new T.Matrix4()};t.carried=true;nests.add(t);seat(t,true)
  if(!quiet){hands.store(t);on.filled2?.(t)}
 }
 kit.unnest=t=>{if(!t.nest)return;const on=t.nest.on;t.nest=null;nests.delete(t);t.carried=hands.held===t;if(t.body){t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true);solid(t,0xffffffff)}on.emptied2?.(t)}
 kit.inside=on=>[...nests].filter(o=>o.nest?.on===on&&hands.get(o.id)===o&&o.gone==null)
 // Drop a lid, a cork or a spill of twigs into its place from a finger's height.
 kit.fit=(t,on,p,r,name)=>{hands.release(t);kit.nest(t,on,p,r);t.nest.fall=.055;t.nest.lift=.055;t.nest.end=name}
 // Things in a jar touch it without shoving it over.
 const solid=(t,bits)=>{for(let i=t.body.numColliders();i--;)t.body.collider(i).setSolverGroups(bits)}
 function seat(t,force){
  const {on,p,r,was}=t.nest,w=on.holder||on.root
  if(!force&&was.equals(w.matrixWorld)&&!t.nest.lift&&!!t.nest.kin===!!t.body)return
  was.copy(w.matrixWorld);if(t.body&&!t.nest.kin){t.nest.kin=true;t.body.setBodyType(hands.physics.R.RigidBodyType.KinematicPositionBased,true);solid(t,0)}
  t.root.position.copy(p);if(t.nest.lift)t.root.position.y+=t.nest.lift
  t.root.position.applyMatrix4(w.matrixWorld);w.matrixWorld.decompose(mp,mq,ms);t.root.quaternion.copy(mq).multiply(r);if(t.nest.rock)t.root.quaternion.multiply(q.setFromEuler(e.set(t.nest.rock*.8,0,t.nest.rock)))
  t.root.updateMatrixWorld(true)
  if(t.body){t.body.setTranslation(t.root.position,true);t.body.setRotation(t.root.quaternion,true);hands.physics.touch()}
 }
 // Nested things say so in the save. Their holder is looked up by name.
 kit.nests=(t,find)=>{
  const taken=t.taken,keep=t.keep,restore=t.restore
  t.taken=()=>{kit.unnest(t);if(t.frozen){t.frozen=false;t.stirred=true;t.body.setBodyType(hands.physics.R.RigidBodyType.Dynamic,true)}wide(t.root.position,t.size*.5+.06,t);taken?.()}
  t.keep=()=>[t.nest?[t.nest.on.id,...[...t.nest.p.toArray(),...t.nest.r.toArray()].map(n=>Math.round(n*1000)/1000)]:0,keep?.()]
  t.restore=k=>{
   kit.unnest(t);const at=k?k[0]:t.startNest;restore?.(k?.[1])
   if(!at)return
   const on=hands.get(at[0]);if(!on){late.push([t,at]);return}
   kit.nest(t,on,V(...at.slice(1,4)),new T.Quaternion(...at.slice(4,8)),true)
  }
  t.restore(s.things?.[t.id]?.[7])
 }
 const late=[]
 // Marks out a box of the drawn cabin that a loose thing now stands in for. All
 // boxes of a room are folded away together, in one walk over its triangles.
 const cuts={A:[],B:[]}
 kit.clear=(h,...boxes)=>{cuts[h.id].push(...boxes)}
 function cut(h){
  const boxes=cuts[h.id],hits=boxes.map(()=>({}));if(!boxes.length)return
  const bb=new T.Box3(),bs=boxes.map(o=>new T.Box3(V(o[0],o[1],o[2]),V(o[3],o[4],o[5])))
  for(const mesh of h.root.children){
   if(!mesh.isMesh||mesh.userData.room||mesh.geometry.index||mesh.geometry.attributes.position.isInterleavedBufferAttribute||!/^[AB][a-zA-Z]*\/(larch|plain|iron|glow|botany|ticking)$/.test(mesh.name))continue
   const g=mesh.geometry,p=g.attributes.position,arr=p.array,src=g.userData.whole||arr;let own=null
   bb.setFromBufferAttribute(p);const list=boxes.map((o,k)=>k).filter(k=>bs[k].intersectsBox(bb)&&!(boxes[k][6]&&!boxes[k][6].test(mesh.name)));if(!list.length)continue
   for(let t=0;t<arr.length;t+=9){const x=src[t],y=src[t+1],z=src[t+2]
    for(const k of list){const o=boxes[k]
     if(x<o[0]||x>o[3]||y<o[1]||y>o[4]||z<o[2]||z>o[5])continue
     let ok=true;for(let i=3;i<9&&ok;i+=3)ok=src[t+i]>=o[0]&&src[t+i]<=o[3]&&src[t+i+1]>=o[1]&&src[t+i+1]<=o[4]&&src[t+i+2]>=o[2]&&src[t+i+2]<=o[5]
     if(!ok)continue
     if(!own){own=true;g.userData.whole??=arr.slice()}
     hits[k][mesh.name]=(hits[k][mesh.name]||0)+1
     for(let i=3;i<9;i+=3){arr[t+i]=arr[t];arr[t+i+1]=arr[t+1];arr[t+i+2]=arr[t+2]}
     break
    }
   }
   if(own)p.needsUpdate=true
  }
  kit.cleared[h.id]=boxes.map((o,k)=>[o.slice(0,6),hits[k]])
 }
 kit.cleared={}

 // Things of the shared stuff are drawn together in one go, still or moving. The
 // meshes themselves stay where they are for the hand, the glow and the hull.
 const flock=[],same=new T.Matrix4()
 function gather(){
  const seen=new Set();let v=0,i=0
  for(const o of [...kit.things.map(t=>t.root),...kit.fittings.map(t=>t.root),...kit.fixtures])o.traverse(o=>{
   if(!o.isMesh||o.material!==shared||seen.has(o)||o.userData.live||!o.geometry.index||!o.geometry.attributes.surf)return
   seen.add(o);v+=o.geometry.attributes.position.count;i+=o.geometry.index.count})
  if(!seen.size)return
  const all=new T.BatchedMesh(seen.size,v,i,shared);all.name='small things';all.sortObjects=false;all.frustumCulled=false;all.castShadow=all.receiveShadow=true
  Object.assign(all.userData,{soft:true,trim:true})
  for(const o of seen){const n=all.addInstance(all.addGeometry(o.geometry));all.setVisibleAt(n,false);o.layers.set(31);o.userData.flock=true;flock.push({o,n,on:false,m:new T.Matrix4().makeScale(0,0,0)})}
  const draw=all.onBeforeRender;let last=-1
  all.onBeforeRender=function(renderer,...a){
   if(last!==renderer.info.render.frame||!a[0]){last=renderer.info.render.frame
    for(const f of flock){
     // In the hand it is drawn by itself, in front of everything.
     let on=!f.o.userData.alone;for(let o=f.o;o&&on;o=o.parent)on=o.visible&&!o.userData.rest
     if(on!==f.on)all.setVisibleAt(f.n,f.on=on)
     if(on&&!f.m.equals(f.o.matrixWorld)){f.m.copy(f.o.matrixWorld);all.setMatrixAt(f.n,f.m)}
    }
   }
   draw.call(this,renderer,...a)
  }
  scene.add(all);kit.flock=all
 }
 // What stands still in one piece needs no arithmetic until it is moved.
 function steady(t){
  const {root}=t,only=root.children[0],up=root.updateMatrixWorld;if(root.children.length!==1||!only.isMesh||only.children.length||only.userData.live)return
  root.updateMatrixWorld=function(force){if(force||!t.frozen&&!t.peg||t.held)up.call(this,force)}
 }
 kit.settle=()=>{cut(homes.A);cut(homes.B);gather();for(const t of kit.things)steady(t);for(const t of kit.things)kit.nests(t);for(const [t,at] of late.splice(0)){const on=hands.get(at[0]);if(on)kit.nest(t,on,V(...at.slice(1,4)),new T.Quaternion(...at.slice(4,8)),true)}}
 hands.on('place',(t,on)=>{if(on?.holds&&t.room&&!t.peg&&on.holds(t)!==false)kit.nest(t,on)})

 // ── Soft contact under whatever stands about ──────────────────────────────
 const N=110,pad=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
  // Multiplied into the floor, so that it can only darken, by lamplight or by none.
  transparent:true,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,
  vertexShader:'varying vec2 st;varying float k;void main(){st=uv*2.-1.;k=length(instanceMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position.x,0.,position.z,1.);}',
  fragmentShader:'varying vec2 st;varying float k;void main(){vec2 q=max(abs(st)-vec2(.42),0.)/.58;float d=length(q);float a=(1.-smoothstep(0.,1.,d));a*=a*k;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.),vec3(.2,.17,.16),a),1.);}'}),N)
 pad.name='contact shade of small things';pad.frustumCulled=false;pad.renderOrder=2;pad.count=0;scene.add(pad)
 let padWait=0;const up=V()
 function pads(dt){
  if((padWait-=dt)>0)return;padWait=.09
  let n=0
  for(const t of kit.things){
   if(n>=N)break
   if(!t.shown||t.aside||t.held||t.travel||t.peg||t.flat||t.root.position.distanceToSquared(camera.position)>90)continue
   if(t.nest&&!t.nest.on.tray)continue
   up.set(0,1,0).applyQuaternion(t.root.quaternion);const c=t.box
   let sx,sz,y
   if(up.y>.9){sx=c.max.x-c.min.x;sz=c.max.z-c.min.z;y=t.root.position.y+c.min.y}
   else{sx=sz=t.size*.8;y=t.root.position.y-Math.min(c.max.x-c.min.x,c.max.z-c.min.z,c.max.y-c.min.y)*.5;if(t.body&&!t.body.isSleeping())continue}
   c.getCenter(mp);mp.y=0;mp.applyQuaternion(t.root.quaternion).add(t.root.position);mp.y=y+.0016
   m.compose(mp,t.root.quaternion,ms.set(sx*1.3+.012,t.shade??.62,sz*1.3+.012));if(up.y<=.9)m.compose(mp,mq.identity(),ms.set(sx*1.1,.5,sz*1.1))
   pad.setMatrixAt(n++,m)
  }
  pad.count=n;if(n)pad.instanceMatrix.needsUpdate=true
 }
 // Out in the meadow nothing in here needs drawing.
 let look=0
 function doze(dt){
  if((look-=dt)>0)return;look=.23
  for(const id in homes){const h=homes[id];h.far=h.centre.distanceTo(camera.position);h.near=h.far<13}
  for(const t of kit.things){if(!t.skin)t.skin=t.root.children.filter(o=>!o.isLight);const on=t.held||t.root.position.distanceToSquared(camera.position)<(t.lit?700:t.size<.2?70:170);if(on!==(t.drawn??true)){t.drawn=on;for(const o of t.skin)if(on)o.visible=o.name==='liquid'?t.vessel.level>.02:o.userData.seen;else{o.userData.seen=o.visible;o.visible=false}}}
  // The ground keeps track of what is visible, so far fixtures only rest.
  for(const o of kit.fixtures){o.userData.rest=!o.userData.room.near;const on=(!o.userData.when||o.userData.when())&&(o.layers.mask===1?!o.userData.rest:true);if(o.visible!==on)o.visible=on}
  for(const t of kit.fittings)t.root.visible=t.shown&&!t.aside&&t.room.near
 }
 kit.fixtures=[];kit.fittings=[]
 // Doors, drawers and dials. They rest, like the fixtures, while nobody is by.
 for(const kind of ['hinge','slide','press','axis','spin'])kit[kind]=(id,h,root,o={})=>{
  root.name||=id;if(!root.parent)scene.add(root);root.updateMatrixWorld(true)
  if(kind==='slide'&&root.parent===scene)o.along=o.along.clone().applyAxisAngle(V(0,1,0),h.yaw)
  const t=kind==='axis'?hands.axis(id,{root,...o}):hands[kind](id,root,{when:()=>h.built(),...o});t.room=h;kit.fittings.push(t);return t
 }
 // Bench-made fixtures belong to the batch they replace, so they come and go
 // with the same building stage.
 kit.fix=(h,mesh,parent)=>{mesh.userData.room=h;(parent||h.root).add(mesh);mesh.updateMatrixWorld(true);kit.fixtures.push(mesh);return mesh}
 world.rules.push((dt,t,on)=>{
  hearts.clock.value=t%1000
  const w=world.sky();hearts.day.value=lerp(1,.05,w.night?1:0)*(w.rain||w.fog?.6:1);hearts.air.value.set(w.night?0x141c2c:w.rain||w.fog?0x8b979c:0xb9c6cc)
  for(const o of nests){if(hands.get(o.id)!==o){nests.delete(o);continue}if(o.nest.on.gone!=null){kit.unnest(o);if(o.body)hands.physics.awake.add(o);hands.store(o);continue}const n=o.nest;if(n.fall){n.speed=(n.speed||0)+dt*5;n.lift=max(0,n.lift-n.speed*dt);if(!n.lift){n.fall=0;n.was.elements[0]=9;kit.tell(n.end||'ceramic',.5,o.root.position)}}seat(o)}
  still();pads(dt);doze(dt)
 })
 // A knock on a table sets everything on it chattering.
 kit.jolt=(at,force,t,other)=>{
  for(const o of kit.things){
   if(o===t||o===other||!o.shown||o.held||!o.rattle)continue
   const d=o.root.position.distanceTo(at);if(d>1.1||abs(o.root.position.y-at.y)>.35)continue
   const k=min(1,force*.12)*(1-d/1.2);if(k<.06)continue
   if(o.vessel?.level>.02)o.vessel.wave=min(1,o.vessel.wave+k)
   setTimeout(()=>hands.knock(o.material,'wood',.14*k,o.size*.7,hands.pan(o.root.position),hands.near(o.root.position)),30+d*90+Math.random()*60)
  }
 }
 hands.on('knock',({thing:t,other,speed,at})=>{if(speed*(t.mass||1)>1.5)kit.jolt(at,speed*t.mass,t,other)})
 hands.rooms=kit
 return kit
}
export {clamp,lerp}
