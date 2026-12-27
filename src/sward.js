import * as T from 'three'
import {ground,path,trodden,snowAt,lying,lid,held,lidLore,snowLore} from './landscape.js'
import {gentians} from './alpina.js'
import {matter} from './wildModels.js'

// The pasture underfoot. Tufts travel with the walker and always stand on
// the same spots. Two small maps tell them where: one of the bare terrain
// from above, one of whatever rests on it, seen from below. Blades stop at a
// stone, stay short under a bench and grow long where no scythe can reach.
// Whatever is laid on them presses them flat, and they get up again slowly.
const cabins=[{x:-3,z:0,angle:.79,door:0},{x:-15,z:-8,angle:-.22,door:0}]
const X0=-32,Z0=-15,W=46,D=52,RES=1024
const TROD=128,SPAN=16,LANE=.5
const {floor,min,max,sin,cos,PI,hypot}=Math,FAR=99,SHADES=[.35,8,18,28,40,56]

const heights=(only,bias=0,snow=false)=>new T.ShaderMaterial({side:T.DoubleSide,...only?{}:{depthTest:false,depthWrite:false,blending:T.CustomBlending,blendEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor},vertexShader:`
  varying vec4 v;
  #ifdef PAINT
   attribute vec3 color;
  #endif
  #ifdef BANK
   attribute vec3 bank;
  #endif
  void main(){
   vec4 w=vec4(position,1.);
   #ifdef USE_INSTANCING
    w=instanceMatrix*w;
   #endif
   w=modelMatrix*w;
   #ifdef PAINT
    v=vec4(w.y,color);
   #elif defined(BANK)
    v=vec4(bank.y,0.,0.,1.);
   #else
    v=vec4(w.y+BIAS,-w.y,0.,1.);
   #endif
   gl_Position=projectionMatrix*viewMatrix*w;
  }`,fragmentShader:'varying vec4 v;void main(){gl_FragColor=v;}',defines:only?{PAINT:1}:{BIAS:bias.toFixed(1),...snow?{BANK:1}:{}}})

// A tuft: narrow folded blades leaning out from one crown.
function tuft(blades,{lean=.5,wide=1,seed=1,cuts=3,taper=t=>1-t*t*.55}={}){
 let n=seed*7919
 const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const pos=[],way=[],index=[]
 for(let b=0;b<blades;b++){
  const a=b*2.39996+rand()*.7,r=.012+.05*Math.sqrt(rand()),tall=.55+.45*rand(),tip=(lean*(.35+.9*rand())),w=wide*(.75+.5*rand()),twist=a+PI/2+(rand()-.5)*1.1
  const at=pos.length/3
  for(let k=0;k<=cuts;k++){
   const t=k/cuts
   for(const side of k===cuts?[0]:[-1,1]){
    pos.push(side*w*taper(t),t,tall)
    way.push(cos(a),sin(a),r,tip,twist)
   }
   if(k&&k<cuts)index.push(at+2*k-2,at+2*k-1,at+2*k,at+2*k,at+2*k-1,at+2*k+1)
  }
  index.push(at+2*cuts-2,at+2*cuts-1,at+2*cuts)
 }
 return {pos,way,index}
}
function field(count,size,shape,seed,spots){
 const g=new T.InstancedBufferGeometry(),way=new T.InterleavedBuffer(new Float32Array(shape.way),5)
 g.setIndex(shape.index)
 g.setAttribute('position',new T.Float32BufferAttribute(shape.pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(new Float32Array(shape.pos.length).map((_,i)=>i%3===1?1:0),3))
 g.setAttribute('crown',new T.InterleavedBufferAttribute(way,4,0))
 g.setAttribute('twist',new T.InterleavedBufferAttribute(way,1,4))
 let n=seed
 const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const slot=new Float32Array(count*4),cells=Math.ceil(Math.sqrt(count))
 // A jittered grid has no bald gaps. Shuffle it so fewer tufts thin evenly.
 const order=Array.from({length:cells*cells},(_,i)=>i)
 for(let i=order.length-1;i>0;i--){const j=floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 if(spots)spots.forEach((p,i)=>slot.set([p[0],p[1],rand(),rand()],i*4))
 else for(let i=0;i<count;i++){
  const c=order[i];slot.set([((c%cells)+rand())/cells*size,(floor(c/cells)+rand())/cells*size,rand(),rand()],i*4)
 }
 g.setAttribute('slot',new T.InstancedBufferAttribute(slot,4));g.instanceCount=count
 g.boundingSphere=new T.Sphere(new T.Vector3(),1e5)
 return g
}

export function sward({game,state:s,walk,hands,world}){
 const {renderer,scene}=game,turf=[]
 scene.traverse(o=>{if(o.name==='Piedmont pasture')turf.push(o)})
 const ask=m=>{const q={uniforms:{},vertexShader:'',fragmentShader:''};m.onBeforeCompile(q,renderer);return q.uniforms}
 const earth=ask(turf[0].material),leaves=ask(scene.getObjectByName('Meadow · Canopy').material)

 const map=(o={})=>new T.WebGLRenderTarget(RES,RES,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...o})
 // The undersides are drawn over each other and the lowest one stays, and
 // beside it the highest top, upside down.
 const land=map({depthBuffer:true}),still=map({format:T.RGFormat}),laid=map({format:T.RedFormat}),crust=map({format:T.RedFormat}),across=map(),dent=map({type:T.UnsignedByteType})
 let lids=[map(),map()]
 // These pictures need no light. But if the lamps are missing in them, the next
 // shadows believe that there are none, and every one asks for a new program.
 scene.traverse(o=>{if(o.isLight)o.layers.enable(7)})
 const eye=new T.OrthographicCamera(-W/2,W/2,D/2,-D/2,.1,200),empty=new T.Color(),was={c:new T.Color()}
 function shoot(target,meshes,material,below,more=false){
  // Up in the first picture is always -z, east is to the right in both.
  eye.left=below?W/2:-W/2;eye.right=-eye.left;eye.updateProjectionMatrix()
  eye.position.set(X0+W/2,below?-60:80,Z0+D/2);eye.up.set(0,0,-1);eye.lookAt(X0+W/2,below?80:-60,Z0+D/2);eye.updateMatrixWorld(true)
  const layers=[]
  for(const o of meshes){layers.push([o,o.layers.mask,o.frustumCulled]);o.layers.mask=1<<7;o.frustumCulled=false}
  eye.layers.set(7)
  scene.overrideMaterial=material;scene.background=null;scene.fog=null
  renderer.setRenderTarget(target);renderer.setClearColor(empty.setRGB(below?FAR:0,below?FAR:0,0),below?1:0);renderer.autoClear=!more
  renderer.render(scene,eye)
  for(const [o,mask,cull] of layers){o.layers.mask=mask;o.frustumCulled=cull}
 }
 function aside(fn){
  Object.assign(was,{t:renderer.getRenderTarget(),a:renderer.getClearAlpha(),o:scene.overrideMaterial,b:scene.background,f:scene.fog,auto:renderer.autoClear,sh:renderer.shadowMap.needsUpdate,sa:renderer.shadowMap.autoUpdate});renderer.getClearColor(was.c)
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  fn()
  scene.overrideMaterial=was.o;scene.background=was.b;scene.fog=was.f;renderer.autoClear=was.auto;renderer.shadowMap.autoUpdate=was.sa;renderer.shadowMap.needsUpdate=was.sh
  renderer.setClearColor(was.c,was.a);renderer.setRenderTarget(was.t)
 }
 // ── What lies on the grass ───────────────────────────────────────────
 // Two short sweeps over the pictures give every spot the room it has, how
 // near the next wall is, and since when. A thing leaves its print there.
 const plate=new T.Mesh(new T.PlaneGeometry(2,2)),stage=new T.Scene(),front=new T.OrthographicCamera(-1,1,1,-1,0,1);plate.frustumCulled=false;stage.add(plate)
 const pass=(uniforms,body)=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:lidLore+`
  uniform sampler2D still,laid,crust,across,prev;uniform float uSnow,uFirst;varying vec2 vUv;
  const vec2 STEP=vec2(${1/RES}),TEXEL=vec2(${W/RES},${D/RES});
  float bell(float d){return exp(-d*d*180.);}
  void main(){${body}}`})
 const uniforms={still:{value:still.texture},laid:{value:laid.texture},crust:{value:crust.texture},across:{value:across.texture},prev:{value:null},uLid:{value:null},uLand:{value:land.texture},uNow:lid.now,uSnow:{value:0},uFirst:{value:1}}
 const sweep=pass(uniforms,`
   float room=1.5,wall=1.,soft=0.,firm=0.,sum=0.;
   for(int i=-4;i<=4;i++){
    vec2 p=vUv+vec2(STEP.x*float(i),0.);float d=TEXEL.x*float(i),w=bell(d);vec4 own=texture2D(still,p);float g=texture2D(uLand,p).r,a=own.r-g,b=texture2D(laid,p).r-g,snow=min(.3,texture2D(crust,p).r)*uSnow;
    if(b<1.2)room=min(room,max(0.,b)+30.*d*d);
    if(a>.03&&a<1.2)room=min(room,a+30.*d*d);
    if(a<=.03)wall=min(wall,d*d*25.);
    soft+=w*(1.-smoothstep(.02,.05,b-snow));
    // A stone that the snow has closed over throws no shade on it.
    firm+=w*step(a,.03)*step(.008+snow,-own.g-g);sum+=w;
   }
   gl_FragColor=vec4(room,wall,soft/sum,firm/sum);`)
 const settle=pass(uniforms,`
   float room=1.5,wall=1.;
   for(int j=-4;j<=4;j++){vec4 q=texture2D(across,vUv+vec2(0.,STEP.y*float(j)));float d=TEXEL.y*float(j);room=min(room,q.r+30.*d*d);wall=min(wall,q.g+d*d*25.);}
   float edge=1.-smoothstep(.5,1.,wall);
   if(texture2D(still,vUv).r-texture2D(uLand,vUv).r<=.03)edge=2.;
   vec4 old=texture2D(prev,vUv);float age=uNow-old.b,since=max(-60.,-age);
   if(uFirst>.5)gl_FragColor=vec4(room,edge,-60.,step(room,1.45));
   else if(room<1.45)gl_FragColor=vec4(room,edge,old.a>.5?since:0.,1.);
   else if(old.a>.5)gl_FragColor=vec4(old.r,edge,0.,0.);
   else gl_FragColor=vec4(age>58.?1.5:old.r,edge,since,0.);`)
 const press=pass(uniforms,`
   vec2 mid=vec2(0.);vec4 side=vec4(0.);float sum=0.,n=0.,s=0.;
   for(int j=-5;j<=5;j++){
    vec2 p=vUv+vec2(0.,STEP.y*float(j));float w=bell(TEXEL.y*float(j));sum+=w;
    vec2 c=texture2D(across,p).ba,e=texture2D(across,p+vec2(STEP.x,0.)).ba,f=texture2D(across,p-vec2(STEP.x,0.)).ba;
    float m=max(c.x,c.y),v=max(texture2D(across,p+vec2(0.,STEP.y)).b,texture2D(across,p+vec2(0.,STEP.y)).a)-max(texture2D(across,p-vec2(0.,STEP.y)).b,texture2D(across,p-vec2(0.,STEP.y)).a);
    mid+=w*c;n+=w*(max(e.x,e.y)-max(f.x,f.y));s-=w*v;
   }
   mid/=sum;gl_FragColor=vec4(max(mid.x,mid.y),.502+.5*clamp(vec2(n,s)/sum*1.2,-1.,1.),mid.x/max(.001,mid.x+mid.y));`)
 const run=(material,target)=>{plate.material=material;renderer.setRenderTarget(target);renderer.autoClear=false;renderer.render(stage,front)}
 // Pencils and spoons are narrower than a grain of these pictures.
 const slim=new T.InstancedMesh(new T.BoxGeometry(1,1,1),plate.material,256),small=new T.Scene();slim.frustumCulled=false;slim.layers.set(7);small.add(slim)
 const plain=heights(false),sunk=heights(false,-1),painted=heights(true),m4=new T.Matrix4(),size=new T.Vector3(),mid=new T.Vector3()
 let mapped=false,dirty=true,due=true,wait=0,look=0,seal=0,stir=0
 const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true}
 // Laid on the grass, or on its way there. Never what hangs or is carried.
 const lies=t=>(t.kind==='loose'||t.kind==='cloth')&&t.shown&&!t.held&&!t.travel&&!t.peg&&!t.carried
 const low=t=>{const p=t.root.position;return t.kind==='cloth'||p.x>X0&&p.x<X0+W&&p.z>Z0&&p.z<Z0+D&&p.y-(t.size||0)<ground(p.x,p.z)+1.3}
 function survey(){
  aside(()=>{
   if(dirty){dirty=false;
    // A stone belongs to the ground. A fern may lean over it, and the hollow
    // under its rim is no roof.
    const list=[],stones=[];for(const q of hands.physics.sources)if(q.mesh.name!=='Piedmont pasture'&&seen(q.mesh))(q.kind==='stone'?stones:list).push(q.mesh)
    shoot(still,stones,sunk,true);shoot(still,list,plain,true,true)
   }
   const list=[];slim.count=0
   for(const t of hands.things)if(lies(t)&&low(t)){
    t.root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&seen(o))list.push(o)})
    if(!t.box||slim.count===256)continue
    t.box.getSize(size);if(size.x+size.y+size.z-max(size.x,size.y,size.z)>.2)continue
    slim.setMatrixAt(slim.count++,m4.compose(t.box.getCenter(mid),t.root.quaternion.clone().identity(),size.set(max(.05,size.x),size.y,max(.05,size.z))).premultiply(t.root.matrixWorld))
   }
   shoot(laid,list,plain,true)
   if(slim.count){slim.instanceMatrix.needsUpdate=true;slim.material=plain;renderer.autoClear=false;renderer.render(small,eye)}
   uniforms.prev.value=lids[0].texture;uniforms.uSnow.value=lying.value
   run(sweep,across);run(settle,lids[1]);run(press,dent)
   lids.reverse();lid.map.value=lids[0].texture;uniforms.uFirst.value=0;lid.now.value=0
  })
 }
 // Changes when something was put down, taken away or shifted a centimetre.
 function trace(){
  let h=Math.round(lying.value*50);const mix=v=>h=Math.imul(h,31)+Math.round(v*80)|0
  for(const t of hands.things)if(lies(t)){
   const p=t.root.position,q=t.root.quaternion
   if(t.kind==='cloth'){const a=t.root.children[0].geometry.attributes.position;mix(t.root.visible?1:0);for(let i=0;i<5;i++){const k=Math.round(i*(a.count-1)/4);mix(a.getX(k)*.5);mix(a.getZ(k)*.5)}}
   else{mix(p.x);mix(p.y);mix(p.z);mix(q.x);mix(q.y);mix(q.z);mix(q.w)}
  }
  return h
 }

 // ── Where feet and falling things press ──────────────────────────────
 const trod=new Uint8Array(TROD*TROD*4).fill(0),pressed=new T.DataTexture(trod,TROD,TROD,T.RGBAFormat)
 pressed.wrapS=pressed.wrapT=T.RepeatWrapping;pressed.minFilter=pressed.magFilter=T.LinearFilter;pressed.needsUpdate=true
 const level=new Float32Array(TROD*TROD)
 let live=0
 function stamp(x,z,r,dx,dz,amount=1){
  const k=TROD/SPAN,n=Math.ceil(r*k),ci=floor(x*k),cj=floor(z*k)
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
   const px=(ci+i+.5)/k-x,pz=(cj+j+.5)/k-z,d=hypot(px,pz)/r
   if(d>1)continue
   const c=((ci+i)%TROD+TROD)%TROD+(((cj+j)%TROD+TROD)%TROD)*TROD,a=amount*(1-d*d)
   if(a<level[c])continue
   level[c]=a
   const l=hypot(px,pz)||1,u=.45*dx+.55*px/l,v=.45*dz+.55*pz/l
   trod[c*4]=a*255;trod[c*4+1]=127+u*127;trod[c*4+2]=127+v*127
  }
  live=1;pressed.needsUpdate=true
 }
 let cx=1e9,cz=1e9,relax=0
 function roll(x,z){
  // Squares that have wrapped round to the far side start upright.
  const k=TROD/SPAN,i=floor(x*k),j=floor(z*k)
  if(i===cx&&j===cz)return
  const wipe=(a,b)=>{const c=((a%TROD)+TROD)%TROD+(((b%TROD)+TROD)%TROD)*TROD;if(level[c]){level[c]=0;trod[c*4]=0;pressed.needsUpdate=true}}
  if(Math.abs(i-cx)>TROD/2||Math.abs(j-cz)>TROD/2){level.fill(0);trod.fill(0);pressed.needsUpdate=true}
  else{
   const h=TROD/2,di=Math.sign(i-cx),dj=Math.sign(j-cz)
   for(let a=cx;a!==i;a+=di)for(let b=-h;b<h;b++)wipe(a+di*h,cz+b)
   for(let b=cz;b!==j;b+=dj)for(let a=-h;a<h;a++)wipe(i+a,b+dj*h)
  }
  cx=i;cz=j
 }
 function recover(dt){
  if(!live)return
  if((relax+=dt)<.12)return
  const f=Math.exp(-relax/26);relax=0;let any=0
  for(let c=0;c<level.length;c++)if(level[c]){let v=level[c]*f;if(v<.03)v=0;else any=1;level[c]=v;trod[c*4]=v*255}
  live=any;pressed.needsUpdate=true
 }

 // ── The way you usually go ───────────────────────────────────────────
 // Every pass wears a line a little. It grows back slowly.
 const nx=Math.ceil(W/LANE),nz=Math.ceil(D/LANE),worn=new Uint8Array(nx*nz*4),ways=earth.uWays?.value||new T.DataTexture(worn,nx,nz,T.RGBAFormat)
 ways.image={data:worn,width:nx,height:nz};ways.format=T.RGBAFormat;ways.minFilter=ways.magFilter=T.LinearFilter;ways.needsUpdate=true
 let book=null,step=-1
 function read(){
  book=s.trod??={};worn.fill(0)
  for(const k in book)worn[k*4]=min(255,book[k]*5)
  ways.needsUpdate=true
 }
 function tread(x,z){
  const i=floor((x-X0)/LANE),j=floor((z-Z0)/LANE),c=i+j*nx
  if(i<0||j<0||i>=nx||j>=nz||c===step)return
  step=c;book[c]=min(51,(book[c]||0)+1);worn[c*4]=book[c]*5;ways.needsUpdate=true
 }

 // ── Blades ───────────────────────────────────────────────────────────
 const shared={
  uLand:lid.land,uLid:lid.map,uNow:lid.now,pressed:{value:pressed},ways:{value:ways},
  frame:{value:new T.Vector4(X0,Z0,W,D)},walker:{value:new T.Vector3()},clear:{value:new T.Vector4(0,0,0,0)},
  uTime:leaves.uWind,uSpring:earth.uSpring,uFrost:earth.uFrost,uRain:earth.uRain,uBare:leaves.uBare,
  litter:{value:turf[0].material.map},moss:earth.moss,gale:{value:new T.Vector3(0,0,.2)},px:{value:.0015},toSun:{value:new T.Vector3(0,1,0)}
 }
 function blades(name,count,size,shape,seed,{tall,near=0,herb=0,spots=null,girth=1}){
  const m=new T.MeshLambertMaterial({side:T.DoubleSide})
  const own={size:{value:size},tall:{value:tall},near:{value:near},stout:{value:girth}}
  if(spots)m.defines={ROOTED:1}
  m.customProgramCacheKey=()=>'alpe/sward'+herb
  m.onBeforeCompile=q=>{
   Object.assign(q.uniforms,shared,own)
   q.vertexShader=lidLore+snowLore+`attribute vec4 slot,crown;attribute float twist;
    uniform sampler2D pressed,ways,litter,moss;uniform vec4 frame,clear;uniform vec3 walker,gale;
    uniform float size,tall,near,stout,uTime,uSpring,uFrost,uRain,uBare,px;varying vec3 bladeTint;varying float bladeUp;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.31,289.17)))*43758.5453);}
    vec2 seat(vec2 p){return vec2((p.x-frame.x)/frame.z,1.-(p.y-frame.y)/frame.w);}
   `+q.vertexShader.replace('#include <beginnormal_vertex>',`
    // Where this tuft stands, and what the ground there is like.
    #ifdef ROOTED
     vec2 at=slot.xy;
    #else
     vec2 at=slot.xy+size*floor((walker.xz-slot.xy)/size+.5);
    #endif
    float away=distance(at,walker.xz);
    vec2 cell=floor(at/size*7.);
    float r1=fract(slot.z+hash(cell)),r2=fract(slot.w+hash(cell.yx+3.1));
    vec2 uv0=seat(at);
    vec4 floorAt=texture2D(uLand,uv0),hold=texture2D(uLid,uv0);
    float room=lidRoom(hold),edge=min(1.,hold.g);
    float trail=texture2D(ways,vec2((at.x-frame.x)/frame.z,(at.y-frame.y)/frame.w)).r;
    vec3 leafy=textureLod(moss,at*.0772+.13,3.).rgb,dead=textureLod(litter,at*.33,3.5).rgb;
    float bare=clamp(floorAt.g+(leafy.g-.1)*1.25+(dead.r-.22)*.53+.85*trail*(1.-edge),0.,1.2);
    float mown=1.-smoothstep(.27,.82,bare+.3*(r2-.5));
    mown=max(mown,edge*.8*step(.3,r1)*(1.-.75*step(.7,floorAt.g)));
    // Patches of longer and shorter growth, as grazing leaves them.
    float drift=.5+.5*sin(at.x*.9+1.7*sin(at.y*.63))*sin(at.y*1.13-.6*at.x);
    float len=tall*(.5+.62*r1)*(.62+.58*drift)*mown*(1.+1.05*edge*(.4+r2));
    #ifdef ROOTED
     len=tall*(.55+.65*r1);
    #endif
    // Snow buries what stands in a hollow long before it reaches a knoll.
    float white=smoothstep(-.13,.13,hollowAt(at)+.2*(r1-.5)-snowEdge(uFrost));
    len*=mix(1.,1.32,uSpring)*(1.-uFrost*mix(.35,1.,white)*(.62+.3*step(.24,r2)));
    len*=step(hold.g,1.35);
    // Under a slab or a cloth a blade keeps its length and lies down.
    float flatly=clamp(1.-(room-.012)/max(.02,len),0.,1.);
    #ifndef ROOTED
     float reach=size*.5;
     len*=1.-smoothstep(reach*.72,reach*.98,away);
     len*=smoothstep(near-.5,near+.4,away+.01);
    #else
     len*=1.-smoothstep(26.,30.,away);
    #endif
    len*=smoothstep(clear.w,clear.w+.3,distance(at,clear.xz)+(clear.w>0.?0.:9.));
    len*=step(frame.x+.4,at.x)*step(at.x,frame.x+frame.z-.4)*step(frame.y+.4,at.y)*step(at.y,frame.y+frame.w-.4);
    vec4 push=texture2D(pressed,at/${SPAN.toFixed(1)});
    vec2 shove=(push.gb-.498)*2.*push.r;
    float t=position.y;
    vec2 out2=crown.xy;
    float spinA=6.283*r2,cs=cos(spinA),sn=sin(spinA);
    out2=mat2(cs,sn,-sn,cs)*out2;
    float tw=twist+spinA;
    vec2 side=vec2(cos(tw),sin(tw));
    // One long wave crosses the meadow, short shivers ride on it.
    float phase=dot(at,vec2(.42,.31));
    float swell=.55+.45*sin(phase*2.1-uTime*1.7)+.22*sin(phase*7.3-uTime*3.9+r1*4.);
    // Beside a deck, a wall or a book it leans away. Bent inward it would
    // come up through the boards.
    vec2 lean=out2*crown.w*(.85+.5*r1),tip2=at+out2*crown.z+lean*len*position.z;
    vec4 far2=texture2D(uLid,seat(tip2)),half2=texture2D(uLid,seat(mix(at,tip2,.55)));
    float barred=max(step(1.3,max(far2.g,half2.g)),1.-smoothstep(.05,.3,min(lidRoom(far2),lidRoom(half2))));
    lean*=1.-1.7*barred;
    vec2 bow=lean+gale.xy*(.35+1.5*swell)*(1.-.6*uFrost)*(1.-.8*barred)+vec2(sin(uTime*2.3+r1*19.),cos(uTime*2.9+r2*17.))*.035*(.4+gale.z);
    bow=mix(bow,shove*2.6+out2*.25,clamp(push.r*1.25,0.,1.));
    bow=mix(bow,(out2+.8*vec2(cos(phase*3.),sin(phase*3.)))*1.15,flatly);
    float lay=length(bow);
    float h=len*position.z;
    float down=1./(1.+.85*lay*lay);
    vec3 blade=vec3(0.);
    blade.xz=out2*crown.z+bow*h*mix(t*t,t,flatly)*.78;
    blade.y=h*t*mix(1.,down,t)*(1.-.72*clamp(push.r,0.,1.));
    blade.y=min(blade.y,max(0.,room)*(.25+.75*t)+.006);
    float girth=max(.0031*stout*(.7+.6*r1)*(1.+.4*edge),away*px*.7);
    blade.xz+=side*position.x*girth*step(.006,len);
    vec3 stand=vec3(at.x,floorAt.r-.006,at.y)+blade*step(.006,len);
    // Bent over the edge of what lies beside it, it stays below that too.
    #ifndef ROOTED
     if(hold.r<1.45)
    #endif
    {vec2 over=lidSeat(stand.xz);vec4 roof=texture2D(uLid,over);stand.y=min(stand.y,texture2D(uLand,over).r+lidRoom(roof)*mix(1.,.7,roof.a)-mix(.004,.014,roof.a));}
    if(len<.006)stand=vec3(0.,-90.,0.);
    vec3 objectNormal=normalize(vec3(-bow.x*t*.55+side.y*.22*position.x,1.,-bow.y*t*.55-side.x*.22*position.x));
    // Take the root colour from the turf itself, then let the season in.
    float green=clamp(.09+.35*floorAt.b+1.3*(leafy.r-.11),0.,.82);
    vec3 turfTint=mix(dead*mix(vec3(.76,.75,.44),vec3(.55,1.16,.48),uSpring),leafy*vec3(1.14,1.42,1.24),green);
    vec3 fresh=mix(vec3(.155,.19,.045),vec3(.13,.27,.045),uSpring);
    vec3 straw=mix(vec3(.46,.34,.14),vec3(.40,.21,.08),uRain);
    float dry=clamp(step(.62-.28*drift*(1.-uSpring),r2)*mix(1.,.28,uSpring)+uBare*.8,0.,1.);
    vec3 tip=mix(fresh*(.85+.55*r1),straw*(.62+.6*r1),dry*(.55+.45*t));
    bladeTint=mix(turfTint*.62,tip,smoothstep(.02,.72,t+.18*(r1-.5)))*(.62+.5*t);
    bladeTint=mix(bladeTint,vec3(.74,.81,.88),white*min(1.,uFrost*3.)*smoothstep(.2,.9,t+.3*(r2-.5))*.86);
    bladeTint*=mix(1.,.74,uRain)*floorAt.a;
    bladeUp=t;
   `).replace('#include <begin_vertex>','vec3 transformed=stand;')
   q.fragmentShader='uniform vec3 toSun;uniform float uRain;varying vec3 bladeTint;varying float bladeUp;\n'+q.fragmentShader.replace('#include <color_fragment>',`
    // At the rim of a hair-thin blade the colour is read from beside it, and
    // may come out below nothing. That was a black pixel here and there.
    diffuseColor.rgb=max(bladeTint,vec3(.003));
   `).replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    normal=normalize(vNormal);
   `).replace('#include <opaque_fragment>',`
    // Low sun shines through the upper half of a blade.
    float through=pow(max(0.,dot(normalize(-vViewPosition),normalize((viewMatrix*vec4(toSun,0.)).xyz))),5.);
    outgoingLight*=1.+1.7*through*bladeUp*(1.-.6*uRain);
    #include <opaque_fragment>
   `)
  }
  const mesh=new T.Mesh(field(count,size,shape,seed,spots),m)
  mesh.name='Sward blades';mesh.userData.soft=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.visible=false
  mesh.userData.full=count;scene.add(mesh);return mesh
 }
 const rings=[
  blades('close',10000,9,tuft(7,{lean:.72,seed:3}),271,{tall:.2}),
  blades('middle',10500,17,tuft(6,{lean:.66,wide:1.35,seed:5}),613,{tall:.21,near:3.3}),
  blades('far',9500,34,tuft(5,{lean:.6,wide:2.1,seed:8}),977,{tall:.23,near:6.6})
 ]
 // Seedheads and stray blades stand where nobody can mow: along the walls,
 // round the pallets, the trough and the foot of every post. Cattle leave the
 // bitter yellow gentian alone, so it stands there in small groups as well.
 let rough=[],herbs=null
 const half=h=>{const e=h>>10&31,f=h&1023;return (h>>15?-1:1)*(e?2**(e-15)*(1+f/1024):f*2**-24)}
 const at=(x,z)=>(floor((x-X0)/W*RES)+floor((1-(z-Z0)/D)*RES)*RES)*4
 // How much air there is over the ground at each place, as things stand now.
 function roof(){
  const B=new Uint16Array(RES*RES*4);renderer.readRenderTargetPixels(lids[0],0,0,RES,RES,B)
  return (x,z)=>{const i=at(x,z);return half(B[i+1])>1.35?0:half(B[i])}
 }
 function edges(){
  const A=new Uint16Array(RES*RES*4),room=roof()
  renderer.readRenderTargetPixels(land,0,0,RES,RES,A)
  let n=4711
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const tall=[],broad=[]
  for(let k=0;k<90000&&tall.length+broad.length<760;k++){
   const x=-22+rand()*32,z=-13+rand()*33
   if(room(x,z)<.6||half(A[at(x,z)+1])>.42||path(x,z)<1.15)continue
   const a=rand()*7,near=[0,1,2].some(i=>room(x+cos(a+i*2.09)*.15,z+sin(a+i*2.09)*.15)<.08)
   if(!near||cabins.some(h=>{const u=(x-h.x)*cos(h.angle)-(z-h.z)*sin(h.angle),w=(z-h.z)*cos(h.angle)+(x-h.x)*sin(h.angle);return w>2.5&&w<4.2&&Math.abs(u-h.door)<1}))continue
   if(game.spots?.some?.(q=>q.pos&&hypot(q.pos.x-x,q.pos.z-z)<.5))continue
   // The way round the back of the house is kept open as well.
   const list=rand()<.62?tall:broad;if(trodden(x,z)>1.1&&!world.open?.some(([a,b,r])=>hypot(a-x,b-z)<r))list.push([x,z])
  }
  const plume=t=>t<.62?.5-.1*t:t<.8?1.9:1.2
  rough=[blades('seedheads',tall.length,1,tuft(9,{lean:.34,cuts:5,seed:21,taper:plume}),31,{tall:.62,spots:tall})]
  const free=(x,z)=>room(x,z)>.9&&half(A[at(x,z)+1])<.42&&path(x,z)>1.25
  herbs=gentians(broad,free,(x,z)=>half(A[at(x,z)]),matter({scale:190,grain:.2,bump:.0004,rough:.66,side:T.DoubleSide,glow:.6,frost:.1,laid:held}));scene.add(herbs.root)
  rough.forEach(m=>m.visible=true);for(const m of rough)rings.push(m)
 }
 // Slower machines keep the grass and thin it out.
 let thin=1,slow=0,quick=0
 function pace(dt){
  if(dt>.05)return
  if(dt>.0215)slow+=dt;else slow=max(0,slow-dt*.5)
  if(slow>2.5&&thin>.3){thin=max(.3,thin*.72);slow=0;for(const m of rings)m.geometry.instanceCount=floor(m.userData.full*thin)}
 }

 const last=new T.Vector3(),sun=scene.children.find(o=>o.isDirectionalLight)
 let kept='',grown='',year=0
 world.rules.push((dt,t,on)=>{
  if(!hands.ready)return
  if(book!==s.trod||!book)read()
  if(!mapped){
   mapped=true;aside(()=>{shoot(land,turf,painted,false);shoot(crust,turf,heights(false,0,true),true)});lid.land.value=land.texture;earth.uDent.value=dent.texture
   for(const m of rings)m.visible=true
  }
  // While something still rolls or slides, the grass follows it.
  wait-=dt;lid.now.value+=dt
  // Shadows are only drawn when asked, and these get up over a minute.
  if(stir<SHADES.length&&lid.now.value>SHADES[stir]){stir++;hands.shadow()}
  if((look-=dt)<0){
   look=.12
   const now=JSON.stringify([s.farm,s.build,s.slates,s.beds,s.wood]),h=trace()
   if(now!==kept){kept=now;dirty=due=true}
   if(h!==seal){seal=h;due=true}
  }
  if(due&&wait<0){
   due=false;wait=.24;stir=0;survey()
   // Where a floor is laid or a wall goes up, no gentian stays.
   const sites=JSON.stringify([s.farm,s.build,s.beds])
   if(!rough.length)edges();else if(grown!==sites)herbs.yield(roof())
   grown=sites
  }
  const p=walk.data,cam=game.camera.position
  shared.walker.value.set(cam.x,cam.y,cam.z)
  if(herbs&&(year-=dt)<0){year=.8;herbs.season(world.sky().index)}
  shared.px.value=2*Math.tan(game.camera.fov*PI/360)/innerHeight
  const g=world.wind(cam);shared.gale.value.set(g.x*.2,g.z*.2,g.power)
  if(sun)shared.toSun.value.copy(sun.position).sub(sun.target.position).normalize()
  const task=hands.task
  shared.clear.value.set(task?.pos?.x||0,0,task?.pos?.z||0,task?.pos?1.15:0)
  roll(cam.x,cam.z)
  if(on){
   const dx=p.x-last.x,dz=p.z-last.z,d=hypot(dx,dz)
   if(d>.02&&d<1){
    const side=(walk.stride=(walk.stride||0)+d)%1.3<.65?.09:-.09,l=d||1
    stamp(p.x-dz/l*side,p.z+dx/l*side,.21,dx/l,dz/l);tread(p.x,p.z);last.set(p.x,0,p.z)
   }else if(d>=1)last.set(p.x,0,p.z)
   for(const o of hands.physics.awake)if(!o.held&&o.mass>.05){const q=o.root.position;if(hypot(q.x-cam.x,q.z-cam.z)<7&&q.y-ground(q.x,q.z)-snowAt(q.x,q.z)<.22)stamp(q.x,q.z,min(.4,max(.08,o.size*.5)),0,0,.9)}
  }
  recover(dt);pace(dt)
 })
 hands.sward={rings,maps:()=>({land,lid:lids[0],dent}),dawn(days){for(const k in s.trod||{}){s.trod[k]-=days;if(s.trod[k]<=0)delete s.trod[k]}book=null},stamp,survey:()=>{dirty=due=true;wait=0},report:()=>({thin,worn:Object.keys(s.trod||{}).length,shown:rings.map(m=>m.visible&&m.geometry.instanceCount)})}
}
