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
       const value=brush+grain*15+cloud*9+22*wear
       if(kind==='brass'){
         r=205+value;g=140+value;b=62+value
         rough=.465-.15*wear+.08*cloud
       }else{
         r=198+value-20*foot;g=207+value-40*foot;b=209+value-58*foot
         rough=.325-.14*wear+.09*foot+brush*.007+grain*.07
       }
     }else{
       const rim=Math.min(edge,u,1-u)
       const damp=clamp(1-9*rim+cloud*.22)
       const oxide=clamp(cloud*.38+grain*.37+.45*damp-.21)
       let polish=clamp(1-33*Math.min(edge,u,1-u)+cloud*.5+grain*.54)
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
       const iron=(kind==='hob'?53:66)+grain*28+cloud*8+polish*37-soot*22
       r=iron+oxide*55;g=iron+oxide*16;b=iron+3-oxide*12
       rough=(kind==='lid'?.39:.715)+grain*.17+oxide*.19-.21*polish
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

// An analytic reflection of cool open sky and the cream tent, driven by the
// existing hemisphere light so the metal darkens along with the valley.
export function cookware(make,kind){
 const metalness={enamel:0,iron:.4,hob:.43,lid:.51,moka:.62,brass:.47}[kind]
 const m=make(0xffffff,{map:finishMap(kind),metalness})
 m.customProgramCacheKey=()=>'cookware-1'
 m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader
     .replace('#include <roughnessmap_fragment>',`
       float roughnessFactor=sampledDiffuseColor.a;
       diffuseColor.a=opacity;
     `)
     .replace('#include <opaque_fragment>',`
       vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
       float skyLight=smoothstep(-.08,.19,ray.y);
       float canvas=1.-smoothstep(.09,.19+roughnessFactor*.44,abs(ray.x-.69));
       float strip=1.-smoothstep(.0,.04+roughnessFactor*.24,abs(ray.x+.49));
       float fresnel=pow(1.-saturate(dot(geometryViewDir,normal)),4.);
       vec3 landscape=vec3(.18,.12,.085)+skyLight*vec3(.56,.78,1.);
       landscape+=vec3(1.,.89,.69)*(.82*canvas+1.24*strip)*smoothstep(-.85,-.14,ray.y);
       float gloss=1.-roughnessFactor;
       vec3 shine=landscape*irradiance*gloss*gloss;
       vec3 mirror=mix(vec3(.093),.63*diffuseColor.rgb,metalnessFactor);
       outgoingLight+=shine*mix(mirror,vec3(.51),fresnel);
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
