import * as T from 'three'

// Keep the colour and roughness of a scratch together through the mip chain.
// RGB is sRGB paint, A is linear roughness. All work sessions reuse the maps.
const maps=new Map()
const clamp=x=>Math.min(1,Math.max(0,x))
function finishMap(kind){
 if(maps.has(kind))return maps.get(kind)
 const w=256,h=kind==='hob'?192:128,data=new Uint8ClampedArray(4*w*h)
 let seed=4932
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let y=0;y<h;y++){
   const v=y/(h-1),brush=13*noise()+3*Math.cos(.61*y)
   for(let x=0;x<w;x++){
     const u=x/(w-1),a=u*Math.PI*2,grain=noise()
     const cloud=.32*Math.sin(7*a+v*25)+.21*Math.sin(13*a-v*42)+.25*Math.sin(4*a-v*17)+.22*grain
     const foot=clamp(1-5*v+cloud*.32)
     const edge=Math.min(v,1-v)
     let r,g,b,rough
     if(kind==='enamel'){
       const chip=clamp(1-35*edge+1.8*cloud+grain-.88)
       const shade=cloud*5+grain*6-6*clamp(1-12*edge)
       r=185+shade-97*foot-117*chip
       g=65+shade-28*foot+5*chip
       b=39+shade-11*foot+21*chip
       rough=.205+.055*cloud+.4*foot+.34*chip
     }else if(kind==='moka'||kind==='brass'){
       const wear=clamp(1-edge*38+cloud*.5)
       const value=brush*.3+grain*5+cloud*9+22*wear
       if(kind==='brass'){
         r=205+value;g=140+value;b=62+value
         rough=.465-.15*wear+.08*cloud
       }else{
         r=198+value-20*foot;g=207+value-40*foot;b=209+value-58*foot
         rough=.325-.14*wear+.09*foot+brush*.002+grain*.02
       }
     }else{
       const rim=Math.min(edge,u,1-u)
       const damp=clamp(1-9*rim+cloud*.22)
       // Rust starts where water stands, along the edges. The plate itself is blackleaded.
       const oxide=clamp(cloud*.44+grain*.1+.5*damp-.3)
       let polish=clamp(1-33*Math.min(edge,u,1-u)+cloud*.5+grain*.2)
       let soot=0
       if(kind==='hob'){
         // Two rubbed rings on the plate, around the idle vessels.
         const X=(u-.5)*1.12,Z=(.5-v)*.756
         const d=Math.min(Math.hypot(X+.21,Z-.1)-.123,Math.hypot(X-.241,Z)-.175)
         soot=clamp(.68-d*11+cloud*.37)
         polish+=clamp(1-85*Math.abs(d-.014)+.44*cloud)*.74
       }else if(kind==='lid'){
         const radius=Math.hypot(2*u-1,2*v-1)
         polish=clamp(1-29*Math.abs(radius-.965)+cloud*.4)+.19*Math.cos(87*radius)
         soot=clamp(1.5-4*radius)
       }
       const iron=(kind==='hob'?53:62)+grain*6+cloud*7+polish*34-soot*22
       r=iron+oxide*55;g=iron+oxide*16;b=iron+3-oxide*12
       rough=(kind==='lid'?.39:.715)+grain*.05+oxide*.19-.21*polish
     }
     const i=4*(y*w+x)
     data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255*clamp(rough)
   }
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=4;map.needsUpdate=true
 maps.set(kind,map)
 return map
}

// What stands round the yard, as bare metal sees it: meadow, the dark ridge, a
// bright horizon and paler air above, the two stone houses, the cream tent and
// the side the sun is on. Direction and place are in the world, so a reflection
// slides over a pail as one walks round it. The light in it is the light of the
// hour. Rough metal gets the same picture out of focus.
export const surroundings=`
 float mwHash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float mwNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  // The eight corners share their coordinates: four at a time, in a fraction of the code.
  vec3 a=fract(i*.3183099+vec3(.11,.17,.13))*17.,b=fract((i+1.)*.3183099+vec3(.11,.17,.13))*17.;
  vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.yy,b.yy),P=X*Y,S=X+Y,h=mix(fract(P*a.z*(S+a.z)),fract(P*b.z*(S+b.z)),f.z);
  vec2 g=mix(h.xy,h.zw,f.y);return mix(g.x,g.y,f.x);}
 // A wall or a tent of a certain width and height at a certain place.
 float mwMass(vec2 way,float rise,vec2 off,float wide,float tall,float soft){
  float l=max(length(off),wide*1.05),h=wide/l,side=sqrt(1.-h*h);
  return smoothstep(side-soft,side+soft*.5,dot(way,off/l))*(1.-smoothstep(tall/l-soft,tall/l+soft,rise));}
 float mwRoom(vec2 p,float c,float s){vec2 q=abs(vec2(p.x*c-p.y*s,p.y*c+p.x*s));return (1.-smoothstep(3.7,3.95,q.x))*(1.-smoothstep(2.5,2.75,q.y));}
 vec3 mwSee(vec3 ray,vec3 at,float rough){
  #if NUM_HEMI_LIGHTS>0
   vec3 air=hemisphereLights[0].skyColor,low=hemisphereLights[0].groundColor;
  #else
   vec3 air=ambientLightColor,low=air;
  #endif
  float soft=.035+1.45*rough*rough,crisp=1.-smoothstep(.1,.4,rough),az=atan(ray.z,ray.x);
  vec2 way=ray.xz/max(length(ray.xz),.001);
  float ridge=.14+.055*sin(az*2.+1.)+.03*sin(az*5.+.6)+crisp*(.016*sin(az*29.)*sin(az*13.)+.008*sin(az*71.));
  vec3 sky=air*mix(vec3(1.62,1.5,1.34),vec3(.58,.68,.84),smoothstep(ridge,.9,ray.y))*(.92+.17*sin(az*3.+ray.y*5.)*sin(ray.y*8.-az*2.));
  vec3 land=low*mix(vec3(.44,.42,.29),vec3(.25,.235,.18),1.-smoothstep(-.85,-.05,ray.y))*(.85+.3*sin(ray.x*7./(.3-min(ray.y,0.)))*sin(ray.z*5./(.3-min(ray.y,0.)))*crisp);
  vec3 seen=mix(land,air*vec3(.19,.22,.215),smoothstep(-.02-soft*.5,.03+soft*.4,ray.y));
  seen=mix(seen,sky,smoothstep(ridge-soft,ridge+soft,ray.y));
  float walls=max(mwMass(way,ray.y,vec2(-3.,0.)-at.xz,3.6,3.4,soft),mwMass(way,ray.y,vec2(-15.,-8.)-at.xz,3.6,3.4,soft));
  seen=mix(seen,low*vec3(.34,.31,.28),walls*smoothstep(-.12-soft,0.,ray.y));
  seen=mix(seen,air*vec3(1.02,.94,.78),mwMass(way,ray.y,vec2(6.,1.)-at.xz,2.4,3.,soft)*smoothstep(-.1-soft,.02,ray.y)*.85);
  #if NUM_DIR_LIGHTS>0
   vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
   seen+=directionalLights[0].color*(.05+.2*crisp)*pow(max(dot(ray,sun),0.),mix(40.,2.5,smoothstep(0.,.5,rough)));
  #endif
  // Under a roof only the panes are bright.
  float roof=max(mwRoom(at.xz-vec2(-3.,0.),.7038,.7104),mwRoom(at.xz-vec2(-15.,-8.),.9759,-.2182))*step(at.y,3.6);
  if(roof>.01){float pane=(1.-smoothstep(.1,.18+soft*.5,abs(abs(sin(az*1.5+.4))-.55)))*(1.-smoothstep(.16,.24+soft*.5,abs(ray.y-.05)));
   seen=mix(seen,air*(vec3(.075,.064,.055)*(1.+.6*ray.y)+vec3(.75,.8,.85)*pane)+vec3(.02,.013,.007),roof);}
  // The canvas glows all round for whatever is kept in the tent.
  float tent=1.-smoothstep(2.2,2.5,length(at.xz-vec2(6.,1.)));
  seen=mix(seen,air*vec3(.62,.55,.43)*(.45+.55*smoothstep(-.3,.5,ray.y)),tent*.85);
  return seen*.34;}
 // Light coming back off a surface that way: the whole colour of a metal, a
 // little skin of it on paint and glaze.
 vec3 mwShine(vec3 base,float metal,float rough,vec3 n,vec3 eye,vec3 at){
  float edge=pow(1.-saturate(dot(eye,n)),5.),gloss=1.-rough;
  vec3 ray=inverseTransformDirection(reflect(-eye,n),viewMatrix);
  // The yard is some twelve metres wide, so near things do not all show the same.
  ray=normalize(ray*11.+vec3(at.x+4.,at.y-1.,at.z-4.)*.55);
  return mwSee(ray,at,rough)*mix(vec3(.13+.9*edge)*gloss*gloss,mix(base,vec3(1.),edge*gloss)*1.12,metal);}
`
const point=(shader,uses)=>{
 shader.vertexShader='varying vec3 mwAt;'+(uses?'varying vec3 mwObj,mwUp,mwLay;':'')+'\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmwAt=(modelMatrix*vec4(transformed,1.)).xyz;'+(uses?'mwObj=position;mwUp=normal;mwLay=normalMatrix*(abs(normal.y)>.75?vec3(position.x,0.,position.z)*20.:vec3(0.,1.,0.));':''))
 shader.fragmentShader='varying vec3 mwAt;'+(uses?'varying vec3 mwObj,mwUp,mwLay;uniform float mwKind;vec3 mwTilt=vec3(0.);':'')+'\n'+shader.fragmentShader.replace('void main() {',surroundings+'\nvoid main() {')
}
export const reflectsYard=point

// Plain metals of the yard: forged iron, zinc-grey steel, cast brass, oil paint
// on iron and galvanized sheet. The wear is worked out from where a point lies on
// the thing, and every size of mark fades before it is smaller than a pixel.
const finishes={iron:0,steel:1,brass:2,paint:3,sheet:4,spun:5,glaze:6,strap:7,fitting:8}
const worn=`
 {vec3 p=mwObj;float foot=length(fwidth(p)),n1=1.-smoothstep(.0011,.004,foot),n2=1.-smoothstep(.005,.02,foot),n0=1.-smoothstep(.0005,.0014,foot);
  float big=mwNoise(p*6.5+2.),mid=mix(.5,mwNoise(p*34.),n2),fine=mix(.5,mwNoise(p*230.),n1);
  vec3 c=diffuseColor.rgb;
  // A tap carries its own colours: red is paint, the rest is brass. Dark bars among
  // the turned metal come from the forge.
  if(mwIs>7.5)mwIs=c.r>c.g*5.?3.:2.;else if(mwIs>4.5&&mwIs<5.5&&max(c.r,c.b)<.15)mwIs=0.;
  mwTilt=(vec3(mwNoise(p*19.+7.),mwNoise(p*19.+31.),mwNoise(p*19.+53.))-.5)*.09;
  if(mwIs<.5){
   // Black from the forge, brown where the oil has gone.
   float rust=smoothstep(.56,.8,.52*big+.3*mid+.18*fine),pit=smoothstep(.62,.85,fine)*n1;
   c=c*2.5*(.62+.4*mid+.35*fine)*(1.-.5*pit);c=mix(c,vec3(.17,.07,.03)*(.6+.8*fine),rust*.62);
   mwRough=.47+.2*mid+.12*fine+.24*rust;mwMetal=.88*(1.-.8*rust);mwTilt*=1.6;
  }else if(mwIs>6.5){
   // Oiled harness leather, and in the same piece the iron of its buckle.
   float bar=step(c.r,c.b*1.3),pore=n0*smoothstep(.6,.8,mwNoise(p*640.)),crease=n2*smoothstep(.86,.97,1.-abs(2.*mwNoise(p*vec3(38.,70.,70.)+6.)-1.))*smoothstep(.45,.7,big);
   float rust=smoothstep(.5,.75,.6*mid+.4*fine);
   vec3 hide=c*(.72+.36*mid+.26*fine)*(1.-.35*pore)*(1.-.4*crease)*(.8+.4*big);
   c=mix(hide,mix(c*(.7+.4*fine),vec3(.15,.055,.024),rust*.55),bar);
   mwRough=mix(.5+.22*mid+.12*pore+.1*crease,.4+.3*rust,bar);mwMetal=bar*(.9-.6*rust);mwTilt*=1.4;
  }else if(mwIs>5.5){
   // Fired glaze and hard enamel: even, a little crazed, scratched by use.
   float scratch=n0*smoothstep(.82,.95,mwNoise(p*vec3(70.,760.,70.)+4.));
   c*=.93+.1*mid+.06*fine;c=mix(c,c*1.25+.01,scratch*.5);mwRough=roughness+.08*mid+.25*scratch;mwTilt*=.5;
  }else if(mwIs<1.5||mwIs>4.5){
   float side=step(abs(mwUp.y),.75),turn=mwIs>4.5?mix(length(p.xz),p.y,side):p.y+.35*p.x;
   float hair=mix(.5,.62*mwNoise(vec3(turn*1500.,3.,1.))+.38*mwNoise(vec3(turn*1150.,p.x*34.,p.z*34.)),n1*(1.-smoothstep(.0004,.0012,foot))),scratch=n0*smoothstep(.79,.93,mwNoise(p*vec3(60.,820.,60.)+9.));
   float dull=smoothstep(.45,.8,.6*big+.4*mid);
   c*=(.88+.2*hair+.12*fine)*(1.+.35*scratch);c=mix(c,c*vec3(.7,.69,.66),dull*.7);
   mwRough=roughness*(.72+.3*hair)+.2*dull-.08*scratch;mwMetal=.96-.12*dull;mwTilt*=mwIs>4.5?.35:1.;
   if(mwIs>4.5)mwTilt+=(hair-.5)*.13*(side>.5?vec3(0.,1.,0.):vec3(p.x,0.,p.z)/max(.001,length(p.xz)));
  }else if(mwIs<2.5){
   // Cast in sand and never polished again: brown skin, a green breath, bright
   // only where something rubs it.
   float skin=smoothstep(.34,.72,.55*big+.3*mid+.15*fine),green=smoothstep(.62,.84,.6*mwNoise(p*15.+40.)+.4*mid);
   c=c*vec3(1.32,1.42,1.5)*(.8+.22*fine+.1*mid);c=mix(c,c*vec3(.5,.42,.36),skin*.8);c=mix(c,vec3(.13,.2,.145)*(.7+.6*fine),green*.42);
   mwRough=roughness*.8+.2*skin+.24*green+.1*(fine-.5);mwMetal=.96*(1.-.65*green)-.1*skin;mwTilt+=(vec3(fine,mwNoise(p*230.+9.),mid)-.5)*.1*n1;
  }else if(mwIs<3.5){
   float chip=smoothstep(.735,.765,.44*mid+.3*fine+.3*mwNoise(p*71.+5.)),fade=smoothstep(.4,.85,big);
   c*=.9+.16*mid;c=mix(c,c*1.18+.018,fade*.5);c=mix(c,mix(vec3(.05,.043,.04),vec3(.15,.055,.024),mid),chip);
   mwRough=mix(.3+.14*fade+.08*fine,.74,chip);mwMetal=.4*chip;
  }else{
   // Hot dipped sheet. The zinc froze in flat flowers the size of a thumbnail.
   vec3 q=p*vec3(58.)+.5*mid,b=floor(q-.5);float d1=9.,d2=9.;vec3 who=vec3(0.);
   for(int i=0;i<8;i++){vec3 o=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));float h=mwHash(o),d=length(q-o-.5-.42*(vec3(h,fract(h*7.13),fract(h*13.7))*2.-1.));if(d<d1){d2=d1;d1=d;who=o;}else d2=min(d2,d);}
   float one=mwHash(who+3.),frost=mix(.5,mwNoise(vec3(dot(p,vec3(sin(one*6.),cos(one*9.),sin(one*13.)))*520.,one*40.,1.)),n0);
   float dull=smoothstep(.42,.78,.6*big+.4*mid),far=mix(.5,one,n2);
   float drag=n0*smoothstep(.74,.92,mwNoise(p*vec3(700.,700.,16.)+3.));
   c*=.855+.13*far+.12*(frost-.5)-.07*n2*(1.-smoothstep(.0,.06,d2-d1));c=mix(c,c*vec3(.74,.73,.7),dull*.55);c*=1.+.4*drag;
   // The map carries what happened to it: rust along seams and rim.
   float rust=smoothstep(.10,.34,(sampledDiffuseColor.r-sampledDiffuseColor.b)/max(.02,sampledDiffuseColor.r));
   mwRough=mix(.37+.13*far+.14*dull-.08*drag,.88,rust);mwMetal=(.74-.22*dull)*(1.-rust);
   mwTilt+=(vec3(one,fract(one*7.),fract(one*13.))-.5)*.095*n2;
  }
  diffuseColor.rgb=c;mwRough=clamp(mwRough,.08,1.);}`
export function burnish(material,finish){
 const kind={value:finishes[finish]}
 material.customProgramCacheKey=()=>'burnished-7'+(finish==='sheet')
 material.onBeforeCompile=shader=>{
  shader.uniforms.mwKind=kind;point(shader,true)
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat mwIs=mwKind,mwRough=roughness,mwMetal=metalness;\n'+(finish==='sheet'?worn:worn.replace(/sampledDiffuseColor/g,'diffuseColor')))
   .replace('#include <roughnessmap_fragment>','#define roughness mwRough\n#include <roughnessmap_fragment>')
   // Snow that lies on it is not metal. Rain and frost come in between.
   .replace('#include <metalnessmap_fragment>','#undef roughness\n#include <metalnessmap_fragment>\nmetalnessFactor=mwMetal*(1.-smoothstep(.9,.94,roughnessFactor));')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(mwTilt,0.)).xyz);')
   .replace('#include <opaque_fragment>',`vec3 mwGot=mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normal,geometryViewDir,mwAt);
    // Turned metal is full of fine rings. They draw a reflection out across them.
    if(mwIs>4.5&&mwIs<5.5){vec3 lay=mwLay*(.42/max(length(mwLay),.3));mwGot=.36*mwGot+.32*(mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normalize(normal+lay),geometryViewDir,mwAt)+mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normalize(normal-lay),geometryViewDir,mwAt));}
    outgoingLight+=mwGot;
    {vec3 hot=max(vec3(0.),outgoingLight-.75);outgoingLight+=hot/(1.+hot*2.6)-hot;}
    #include <opaque_fragment>`)
 }
 return material
}

// Cookware keeps its painted map: soot, rubbed rings, chips at the rim.
export function cookware(make,kind){
 const metalness={enamel:0,iron:.72,hob:.7,lid:.8,moka:.96,brass:.94}[kind]
 const m=make(0xffffff,{map:finishMap(kind),metalness})
 const cast=kind==='iron'||kind==='hob',skin=cast?`
       float s=mix(.5,mwNoise(p*540.),n0);diffuseColor.rgb*=.8+.24*s+.16*fine;roughnessFactor+=.14*(s-.5)-.1*smoothstep(.5,.8,mwNoise(p*9.));
       if(n0>.01)mwTilt=n0*.3*(vec3(mwNoise(p*540.+vec3(.4,0.,0.)),mwNoise(p*540.+vec3(0.,.4,0.)),mwNoise(p*540.+vec3(0.,0.,.4)))-s);`:kind==='enamel'?`
       mwTilt=.03*(vec3(mwNoise(p*90.),mwNoise(p*90.+31.),mwNoise(p*90.+57.))-.5)*n1;roughnessFactor+=.05*(fine-.5);`:`
       float hair=mix(.5,mwNoise(vec3(p.x*30.,p.y*1300.,p.z*30.)),n0),scratch=n0*smoothstep(.8,.93,mwNoise(p*vec3(80.,760.,80.)+9.));diffuseColor.rgb*=.86+.2*hair+.1*fine+.2*scratch;roughnessFactor+=.1*(hair-.5)+.05*(fine-.5);`
 const own={value:-1}
 m.customProgramCacheKey=()=>'cookware-3'+(cast?'c':kind==='enamel'?'e':'m')
 m.onBeforeCompile=shader=>{
   shader.uniforms.mwKind=own;point(shader,true)
   shader.fragmentShader=shader.fragmentShader
     .replace('#include <roughnessmap_fragment>',`
       float roughnessFactor=sampledDiffuseColor.a;
       diffuseColor.a=opacity;
       // The map is coarse. What is finer comes from the place
       // on the thing itself: sand from the mould, or the lines of the lathe.
       {vec3 p=mwObj;float foot=length(fwidth(p)),n0=1.-smoothstep(.0006,.0017,foot),n1=1.-smoothstep(.0012,.005,foot),fine=mix(.5,mwNoise(p*210.),n1);${skin}
       roughnessFactor=clamp(roughnessFactor,.08,1.);}
       // Black iron is drawn dark for the eye. As a mirror it gives back more.
       diffuseColor.rgb*=mix(1.,1.9,metalness*(1.-smoothstep(.04,.12,dot(diffuseColor.rgb,vec3(.33)))));
     `)
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(mwTilt,0.)).xyz);')
     .replace('#include <opaque_fragment>',`
       outgoingLight+=mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normal,geometryViewDir,mwAt);
       // Roll off the small hot spots from the nearby task light.
       vec3 hot=max(vec3(0.),outgoingLight-.68);
       outgoingLight+=hot/(1.+hot*3.1)-hot;
       #include <opaque_fragment>
     `)
 }
 return m
}

// A soft falloff across both edges and ends of each moving steam ribbon.
export function vapourMask(){
 if(!maps.has('steam')){
   const data=new Uint8Array(64*32*4)
   for(let y=0;y<32;y++)for(let x=0;x<64;x++){
     data[4*(y*64+x)+1]=255*Math.sin(Math.PI*x/63)**2*Math.sin(Math.PI*y/31)**.5
   }
   const map=new T.DataTexture(data,64,32)
   map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
   maps.set('steam',map)
 }
 return maps.get('steam')
}
