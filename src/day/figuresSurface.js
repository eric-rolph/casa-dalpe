import * as T from 'three'

// The same lighting, shadows, fog and exposure as the valley. These local
// standard-material changes happen before daylight's output transform.
const irises={
 teresa:0x694128,aldo:0x688698,viola:0x8a793e,jaco:0x8598a0,noemi:0x708272,
 delfina:0x492817,boubacar:0x381e14,nadia:0x563323,arben:0x587141,zaira:0x603824,
 marta:0x442519,costanzo:0x7793a4,lihua:0x48281b,irma:0x6a4127,mireille:0x765d3e,
 ada:0x754526,tobia:0x61452b,ornella:0x664331,beppe:0x674022
}
// Pass all effects through the valley's named material hooks. The light
// hook sees reflected radiance before occlusion, exposure and fog.
function eyes(m,id,u){
 m.roughness=.148
 m.defines={...m.defines,USE_UV:''}
 return {
  name:'fig-eyes',uniforms:{irisHue:{value:new T.Color(irises[id])},irisState:u.eyes},
  head:`
   uniform vec3 irisHue;
   uniform vec4 irisState;`,
  color:`
   // Radial fibres, inner collarette and limbal ring on the moving cornea.
   vec2 irisP=(vUv-.5)/.171;
   float irisR=length(irisP),irisAA=clamp(fwidth(irisR),.01,.35);
   float phi=atan(irisP.y,irisP.x+.00001);
   float spoke=sin(41.*phi+1.65*sin(13.*phi)+irisR*3.);
   float ripple=sin(97.*phi+spoke+irisR*8.)*.18+spoke*.24;
   float frill=irisState.x+.22+.052*sin(17.*phi);
   vec3 pigment=mix(irisHue*vec3(1.36,.87,.58),irisHue,smoothstep(frill-.09,frill+.13,irisR));
   pigment*=1.+ripple*(1.-smoothstep(.018,.08,irisAA));
   pigment*=1.-.8*smoothstep(.72,.99,irisR);
   float pupil=smoothstep(irisState.x-irisAA,irisState.x+irisAA,irisR);
   pigment=mix(vec3(.004,.0028,.002),pigment,pupil);
   vec3 sclera=mix(vec3(.65,.59,.53),vec3(.50,.30,.25),smoothstep(.95,2.4,abs(irisP.x)));
   // Occlusion from lid and lash roots follows gaze and closing lids.
   float irisY=irisP.y-irisState.z*2.55;
   float upperShade=mix(.34,1.,smoothstep(-.95+irisState.y,-.08+irisState.y,irisY));
   diffuseColor.rgb=mix(pigment,sclera,smoothstep(.95-irisAA,1.+irisAA,irisR))*upperShade;`,
  light:`
   // Soft reflection of the high sky. It vanishes with the incident light.
   vec3 eyeDir=normalize(vViewPosition);
   vec3 skyDir=normalize((viewMatrix*vec4(-.33,.79,.5,0.)).xyz+eyeDir);
   float high=pow(max(0.,dot(skyDir,normal)),205.);
   float catchLight=clamp(length(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*3.,0.,1.);
   reflectedLight.directSpecular+=catchLight*vec3(.69,.81,.91)*high*irisState.w*upperShade;`
 }
}
function skin(crease,u){
 const o={
  name:crease?'fig-skin-lines':'fig-skin',uniforms:{skinState:u.skin},
  head:'uniform vec4 skinState;',
  color:`
   diffuseColor.rgb*=vec3(.933,.978,1.);
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.035,.937,.919),skinState.z);`,
  light:`
   // Use the blue thickness channel for the warm edge of the pinna, nose
   // and fingertips. Only redistribute light that actually reaches the skin.
   float thinSkin=texture2D(roughnessMap,vRoughnessMapUv).b;
   float skim=1.-max(0.,dot(normal,normalize(vViewPosition)));
   vec3 skinGlow=vec3(1.)+vec3(.28,.073,.028)*thinSkin*skim*skim;
    reflectedLight.directDiffuse*=skinGlow;
    reflectedLight.indirectDiffuse*=skinGlow;`
 }
 if(crease){
  o.uniforms.foldMap={value:crease}
  o.head+='\nuniform sampler2D foldMap;'
  o.color+=`
     float eyeWeight=1.-smoothstep(.163,.196,vMapUv.y);
     float strength=mix(skinState.x,skinState.y,eyeWeight);
     vec3 folds=texture2D(foldMap,vMapUv).rgb;
     diffuseColor.rgb*=1.-vec3(.44,.54,.61)*folds.b*strength;`
  o.relief=`
   #ifdef USE_NORMALMAP_TANGENTSPACE
    mapN.xy+=(folds.xy*255.-128.)/127.*strength*vec2(1.,-1.);
    normal=normalize(tbn*mapN);
   #endif`
 }
 return o
}
function locks(m,newSheet,u){
 m.roughness=.68
 m.alphaTest=.32
 m.alphaToCoverage=true
 m.side=T.DoubleSide
 return {
  name:newSheet?'fig-locks':'fig-strand',uniforms:{hairDrift:u.drift},
  before:`
   attribute vec4 hairAlong,hairCare;
   uniform vec2 hairDrift;
   varying vec3 vFibre;
   varying vec4 vHair;`,
  shape:`
    vHair=hairCare;
    vFibre=normalMatrix*mat3(skinMatrix)*hairAlong.xyz;
    transformed.xz+=hairDrift*hairCare.w*hairCare.w;`,
  head:`
   varying vec3 vFibre;
   varying vec4 vHair;`,
  // The sheet holds strand data. Use the groom's own colour at the root.
  color:`
    vec4 lockTex=texture2D(map,vMapUv);
    vec2 fibreFootprint=fwidth(vMapUv)*vec2(textureSize(map,0));
    float distantHair=smoothstep(.75,5.,length(fibreFootprint));
    float cover=mix(lockTex.a,1.-pow(1.-lockTex.a,2.2),distantHair);
    diffuseColor.a=cover;
    diffuseColor.rgb=vColor.rgb;
    diffuseColor.rgb*=.75+.25*vHair.y;`+(newSheet?`
    diffuseColor.rgb*=.69+.71*lockTex.r;`:`
    diffuseColor.a*=.35+.65*vHair.x;
    float grey=mix(smoothstep(lockTex.b-.07,lockTex.b+.07,vHair.z),vHair.z,distantHair);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.469,.40),grey*.78);
    diffuseColor.rgb*=.83+.33*lockTex.r;`),
  relief:`
    normal=normalize(vNormal+vec3(.00001));
    nonPerturbedNormal=normal;`,
  light:`
    vec3 strandAxis=normalize(vFibre+vec3(.0001));
    float threadGlint=dot(strandAxis,normalize(vViewPosition))+.16*(lockTex.g-.5);
    vec3 fibreGlow=vec3(1.)+(.37*exp(-17.*threadGlint*threadGlint));
    reflectedLight.directDiffuse*=fibreGlow;
    reflectedLight.indirectDiffuse*=fibreGlow;`
 }
}
function fabric(u){
 return {
  name:'fig-garment',uniforms:{fabricState:u.cloth,wardrobeDye:u.dye},
  before:'varying vec3 vThread;',
  shape:'vThread=position;',
  head:`
   varying vec3 vThread;
   uniform vec3 fabricState,wardrobeDye;`,
  color:`
    vec2 threadP=vec2(vThread.x+.7*vThread.z,vThread.y-.33*vThread.z)*2550.;
    float fineCloth=1.-smoothstep(1.3,3.1,length(fwidth(threadP)));
    float rib=sin(threadP.x+.13*sin(threadP.y))*sin(threadP.y);
    diffuseColor.rgb*=(1.+.055*fineCloth*rib)*fabricState.x;
    // The approved club jersey has one cream band and red beneath it.
    vec3 dye=diffuseColor.rgb;
    float blueBand=smoothstep(.004,.039,dye.b-dye.r)*smoothstep(1.056,1.11,vThread.y);
    diffuseColor.rgb=mix(dye,vec3(.23,.034,.023)*(.34+3.8*dye.g),wardrobeDye.x*blueBand);
    // Worn rubber, grey across the toe and darker on the sole.
    float rubber=wardrobeDye.y*(1.-smoothstep(.225,.270,vThread.y))*smoothstep(.014,.046,vThread.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.50,.439)*(.70+.57*dye.g),.89*rubber);
    float lime=wardrobeDye.z*smoothstep(.208,.27,abs(vThread.x))*smoothstep(.027,.19,dye.g);
    diffuseColor.rgb=mix(diffuseColor.rgb,dye*vec3(.95,1.32,.87),.72*lime);
    diffuseColor.rgb*=1.-fabricState.y*mix(.23,.045,smoothstep(.13,.68,vThread.y));
    // Tobia's sweatshirt picks up plane shavings from autumn of year two.
    float front=(1.-smoothstep(-.105,-.02,vThread.z))*smoothstep(.89,1.12,vThread.y);
    float fleck=fract(sin(dot(floor(threadP*vec2(.089,.26)),vec2(12.9898,78.233)))*4312.);
    float specks=smoothstep(.963,1.,fleck)*front*fabricState.z;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.31,.146),specks*.75);`,
  light:`
    float woolEdge=1.-abs(dot(normal,normalize(vViewPosition)));
    vec3 woolGlow=vec3(1.)+(.14*woolEdge*woolEdge);
    reflectedLight.directDiffuse*=woolGlow;
    reflectedLight.indirectDiffuse*=woolGlow;`
 }
}
export function wardrobe(game,pack){
 const {maps,sheets,about}=pack,materials=new Map()
 const u={
  skin:{value:new T.Vector4()},eyes:{value:new T.Vector4(.34,0,0,1)},
  dye:{value:new T.Vector3(+(about.id==='ada'),+(about.id==='delfina'),+(about.id==='boubacar'))},
  drift:{value:new T.Vector2()},cloth:{value:new T.Vector3(about.clothGain,0,0)}
 }
 function get(piece){
  const {material:def,geometry}=piece,k=def.name,p=def.pbrMetallicRoughness
  const hasTint=!!geometry.attributes.color,key=k+(hasTint?'-dyed':'')
  if(materials.has(key))return materials.get(key)
  const tex=slot=>slot?maps[slot.index]:null,rough=tex(p.metallicRoughnessTexture)
  const m=new T.MeshStandardMaterial({
   name:'fig-'+key,map:sheets[k]||tex(p.baseColorTexture),normalMap:tex(def.normalTexture),
   roughnessMap:rough,aoMap:tex(def.occlusionTexture),aoMapIntensity:.83,
   metalnessMap:p.metallicFactor?rough:null,metalness:p.metallicFactor,
   roughness:p.roughnessFactor,vertexColors:hasTint,side:def.doubleSided?T.DoubleSide:T.FrontSide
  })
  materials.set(key,m)
  // The cord and folding rule tile along their length. UVs are kept
  // unbounded for those parts, including where they cross a repeat.
  if(geometry.attributes.uv?.array instanceof Float32Array){
   for(const t of [m.map,m.roughnessMap,m.normalMap])if(t)t.wrapS=t.wrapT=T.RepeatWrapping
  }
  // glTF's UV convention requires this sign for derivative tangents.
  const bump=k==='skin'?.78:.85
  m.normalScale.set(bump,-bump)
  let hooks
  if(k==='eyes')hooks=eyes(m,about.id,u)
  if(k==='skin')hooks=skin(tex(def.extras?.crease),u)
  if(k==='cloth')hooks=fabric(u)
  if(k==='strand'||k==='locks')hooks=locks(m,k==='locks',u)
  if(k==='under'||k==='detail'){m.roughness=.77;m.side=T.DoubleSide}
  if(k==='fringe'||k==='beard'){
   m.side=T.DoubleSide;m.alphaTest=.42;m.roughness=.8
  }
  if(k==='teeth')m.roughness=.34
  if(k==='glass'){
   m.transparent=true;m.opacity=.105;m.depthWrite=false
   m.roughness=.12;m.color.set(0xd5e3e5)
  }
  if(k==='bronze'||k==='gold'||k==='metal'){
   m.metalness=.76;m.roughness=.30
   if(!hasTint)m.color.set(k==='bronze'?0x926e51:k==='gold'?0xd6a05a:0xb6aba2)
  }
  if(hooks)game.dress?.(m,hooks)
  return m
 }
 function update(expression,swing,step,now,light){
  const {blink,smile,laugh,squint,pitch}=expression
  u.eyes.value.set(.435-.158*light,blink,pitch,.07+.93*light)
  u.skin.value.set(laugh+.55*smile,.49*laugh+.46*squint+.3*smile,now?.season==='winter'?1:0,0)
  u.drift.value.set(swing,step)
  u.cloth.value.y=now?.rain?1:0
  u.cloth.value.z=about.id==='tobia'&&now?.year>=2?1:0
 }
 return {get,update,dispose(){for(const m of materials.values())m.dispose();materials.clear()}}
}
