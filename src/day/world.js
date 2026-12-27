import * as T from 'three'
import {panes} from './panes.js'
import {daily} from './daily.js'
import {openStore} from '../store.js'
import {startJourney} from '../journey.js'
import {sound} from '../sound.js'
import {weather} from './forecast.js'
import {make as light} from '../daylight.js'
import {make as land} from './landscape.js'
import {make as walk} from './walk.js'
import {make as hands} from './handiwork.js'
import {make as things} from './things.js'
import {make as coffee} from './coffee.js'
import {make as road} from './road.js'
import {make as winter} from './winter.js'
import {make as dwelling} from './dwelling.js'
import {make as path} from './path.js'
import {make as table} from './table.js'
import {make as company} from './company.js'
import {make as joins} from './joins.js'
import {make as tandem} from './tandem.js'
import {make as night} from '../night.js'
import './quick.js'
export {ground} from '../site.js'

// Everything there is, as a list. Each part is one function make(game,plan)
// in a file of its own, and docs/contract.md says whose it is. The order
// counts: a part finds on game what the parts above it have put there.
export const makers={light,land,walk,hands,things,coffee,road,winter,dwelling,path,table,company,joins,tandem,night}
export function assemble(game,plan,list=Object.values(makers)){
 if(!game.weather&&game.journey)game.weather=weather(game.journey)
 const parts=list.map(make=>make(game,plan))
 const touch=parts[list.indexOf(hands)],boots=parts[list.indexOf(walk)],guest=parts[list.indexOf(tandem)]
 // The land makes the bank. Once the last thing is in place, lift all
 // supports together, then check the two walkers against the same ground.
 const coupled=!!(touch&&list.includes(land)&&game.weather)
 let day=0,depth=0
 function morning(first=false){
  const w=game.weather(),now=game.journey?.now.day||1,snow=w?.snow||0
  if(!first&&day===now&&depth===snow)return
  const moved=depth!==snow
  day=now;depth=snow
  touch.refresh(null,plan)
  if(moved){boots?.refresh(null,plan);guest?.refresh(null,plan)}
 }
 if(coupled)morning(true)
 return {
  tick(dt){
   if(coupled)morning()
   for(const p of parts)p.tick(dt)
  },
  // Changes to a roof can uncover a patch of ground at constant depth.
  refresh(deed,next){
   plan=next
   for(const p of parts)p.refresh(deed,plan)
   if(coupled&&depth)boots?.refresh(deed,plan)
  },
  dispose(){for(let i=parts.length;i--;)parts[i].dispose()}
 }
}

// The last look at a picture before it is shown: the dark where things touch, a
// little glow round what is bright, and the curve of the old game, which turns
// light into tones. All the brightness of rooms and lamps is set for this curve.
// The glow is what a lens and an eye make of a light in the dark: a wide soft
// cloud, not a second picture. So it comes from two small copies, each blurred
// along and across, a quarter and a sixteenth as large as the picture. At
// night a lit door is enough to make it, by day only what dazzles.
function finish(renderer,{near,far}){
 const soft=[4,16].map(k=>({k,a:new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false}),b:new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false})})),plain='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const less=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{from:{value:null},by:{value:new T.Vector2()},cut:{value:1},least:{value:.62}},vertexShader:plain,fragmentShader:`varying vec2 st;uniform sampler2D from;uniform vec2 by;uniform float cut,least;
  void main(){vec3 sum=vec3(0.);for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec3 c=min(texture2D(from,st+(vec2(i,j)-1.5)*by).rgb,vec3(1.35));float m=max(c.r,max(c.g,c.b));sum+=c*mix(1.,smoothstep(least,least*2.,m),cut);}gl_FragColor=vec4(sum/16.,1.);}`})
 const blur=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{from:{value:null},by:{value:new T.Vector2()}},vertexShader:plain,fragmentShader:`varying vec2 st;uniform sampler2D from;uniform vec2 by;
  void main(){vec3 sum=texture2D(from,st).rgb*.1964;for(int i=0;i<3;i++){vec2 o=by*(i==0?1.4117:i==1?3.2941:5.1765);sum+=(texture2D(from,st+o).rgb+texture2D(from,st-o).rgb)*(i==0?.2969:i==1?.0945:.0104);}gl_FragColor=vec4(sum,1.);}`})
 const target=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(2,2),samples:4}),sheet=new T.PlaneGeometry(2,2),flat=new T.Scene(),front=new T.OrthographicCamera(-1,1,1,-1,0,1),pixel=new T.Vector2()
 const last=new T.ShaderMaterial({uniforms:{near:{value:soft[0].a.texture},wide:{value:soft[1].a.texture},frame:{value:target.texture},dep:{value:target.depthTexture},pixel:{value:pixel},air:{value:0}},vertexShader:plain,
  fragmentShader:`varying vec2 st;uniform sampler2D frame,dep,near,wide;uniform vec2 pixel;uniform float air;
   float z(vec2 p){return ${(near*far).toFixed(3)}/(${far.toFixed(1)}-texture2D(dep,p).x*${(far-near).toFixed(3)});}
   void main(){
    vec3 c=texture2D(frame,st).rgb;
    float dist=z(st),occ=0.;
    if(dist<34.){
     float ra=clamp(.12/dist,.002,.039);
     // Two neighbours take turns on the spiral and share what they find, and
     // its far end counts for nothing. Seven steps alone drew the outline of a
     // ball seven times on the snow around it.
     float odd=mod(floor(gl_FragCoord.x),2.),spin=odd*.5;
     for(int i=0;i<7;i++){
       float ang=(float(i)+spin)*2.4,far=(float(i)+spin)/7.;
       vec2 off=vec2(cos(ang)*pixel.x/pixel.y,sin(ang))*ra*(.1+1.35*far);
       float a=dist-z(st+off), b=dist-z(st-off);
       occ+=1.5*(1.-far*far)*max(0.,smoothstep(.004,.094,a)*exp(-abs(a)*1.92)+smoothstep(.004,.094,b)*exp(-abs(b)*1.92)-smoothstep(.001,.13,abs(a-b))*.62);
     }
     occ-=(odd-.5)*dFdx(occ);
     // Fog lies before it too. And far away a crest in the meadow is no corner.
     occ*=exp(-air*air*dist*dist)*(1.-smoothstep(14.,34.,dist));
    }
    c*=clamp(1.-occ*.099,.46,1.);
    c+=texture2D(near,st).rgb*.10+texture2D(wide,st).rgb*.11;
    float vign=dot(st-.5,st-.5);
    c=c*(1.-vign*.33);
    c=min(c,vec3(.66))+max(c-.66,0.)/(1.+max(c-.66,0.)*2.87);
    c=pow(c,vec3(.455));float lum=dot(c,vec3(.22,.68,.1));
    c=mix(vec3(lum),c,1.025);c=(c-.4)*1.10+.4;
    c+=vec3(.011,.024,.037)*(1.-smoothstep(.04,.47,lum));
    c+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)*.013;
    gl_FragColor=vec4(c,1.);
   }`})
 const page=new T.Mesh(sheet,last);flat.add(page)
 const go=(material,from,x,y,to)=>{const u=material.uniforms;u.from.value=from.texture;u.by.value.set(x,y);page.material=material;renderer.setRenderTarget(to);renderer.render(flat,front)}
 // Everything a frame needs is made and handed to the card here, once.
 function glow(least){
  let from=target;less.uniforms.least.value=least;for(const {a,b} of soft){less.uniforms.cut.value=from===target?1:0;go(less,from,1/from.width,1/from.height,a);go(blur,a,1/a.width,0,b);go(blur,b,0,1/a.height,a);from=a}
  page.material=last
 }
 // A picture is drawn in two goes and counted as one.
 renderer.info.autoReset=false
 return {
  // The card may translate many materials at once, and does so beside the page.
  // It has to know into which picture they are going to be drawn.
  translate(scene,camera){renderer.setRenderTarget(target);const all=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);return all},
  render(scene,camera,output=null,continuation=false){if(!continuation)renderer.info.reset();last.uniforms.air.value=scene.fog?.density||0;renderer.setRenderTarget(target);renderer.render(scene,camera);const b=scene.background;glow(.26+.36*Math.min(1,(b?.g??1)/.26));renderer.setRenderTarget(output);renderer.render(flat,front)},
  resize(w,h){target.setSize(w,h);for(const {k,a,b} of soft)for(const t of [a,b])t.setSize(Math.ceil(w/k),Math.ceil(h/k));pixel.set(1/w,1/h)},
  dispose(){target.dispose();for(const {a,b} of soft){a.dispose();b.dispose()}less.dispose();blur.dispose();target.depthTexture.dispose();sheet.dispose();last.dispose()}
 }
}

// The empty scene and what all parts share. `box` is where the save lies.
export function world(canvas,{box,weather}={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.05,400),renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'}),end=finish(renderer,camera)
 camera.rotation.order='YXZ';scene.add(camera)
 const store=openStore({box});store.load()
 const journey=startJourney({kept:store.days}),names=new Map(),solids=[],obstacles=[],{min,max}=Math
 const game={
  scene,camera,renderer,store,journey,weather,sound,solids,obstacles,daily:daily(store),
  // The maker writes a name down, the reader asks for it. Whoever takes the
  // thing away takes the name back with null.
  name(id,o){if(o){o.name=id;names.set(id,o)}else names.delete(id);return o},find:id=>names.get(id)||null,
  block:(a,b,c,d,h,owner,low=-Infinity,high=Infinity)=>solids.push([min(a,c),min(b,d),max(a,c),max(b,d),h,owner,low,high])
 }
 const parts=assemble(game,store.plan),deaf=store.hear(parts.refresh)
 // How far the first picture is: not begun, with the card, translated, there.
 let shown=0,left=120
 const first=()=>{shown=3;game.daylight?.warm?.(()=>end.render(scene,camera))}
 let width=1,height=1,scale=1,views=null,guest=null
 function fit(other){
  guest=other
  views=panes(width,height,scale,!!other)
  const a=views[0]
  end.resize(a.px,a.py)
  for(let i=0;i<views.length;i++){
   const c=i?guest:camera,v=views[i]
   c.aspect=v.px/v.py;c.updateProjectionMatrix()
  }
 }
 // One household step and shadow solution. Clear and finish each region
 // separately, so depth, glow and adaptation never cross the fold.
 function pair(){
  const td=game.tandem
  renderer.setScissorTest(true)
  try{
   for(let i=0;i<2;i++){
    const v=views[i]
    // WebGLRenderer rounds at setViewport and floors on its return
    // from a texture. Leave a fraction of a device pixel for both.
    const bias=.125/scale
    renderer.setViewport(v.x+bias,v.y+bias,v.w+bias,v.h+bias)
    renderer.setScissor(v.x+bias,v.y+bias,v.w+bias,v.h+bias)
    try{
     td.before(i+1)
     end.render(scene,i?guest:camera,null,i===1)
    }finally{td.after(i+1)}
   }
  }finally{
   renderer.setRenderTarget(null);renderer.setScissorTest(false)
   renderer.setViewport(0,0,width,height);renderer.setScissor(0,0,width,height)
  }
 }
 // The pane changes at join, leave and resize. Copying the getter
 // through Object.assign would only keep its initial, single-player value.
 Object.defineProperty(game,'hostPane',{get:()=>guest?views[0]:null,enumerable:true})
 return Object.assign(game,{
  tick(dt){
   parts.tick(dt)
   const other=game.tandem?.camera||null
   if(other!==guest)fit(other)
  },
  // The page asks this before every picture until it says yes. Falling things
  // arrive a little later than the rest, and their first step takes long, so
  // they get two seconds more. While `laid` is false the parts go on with what
  // they do in slices, because the card has to see every material there is.
  open(laid=true){
   if(!shown){parts.tick(0);if(!laid)return false;shown=1;end.translate(scene,camera).then(()=>shown=2,()=>shown=2)}
   if(shown===2&&(game.hands?.physics||!left--))first()
   return shown===3
  },
  // The sighting stone keeps an exact 3:2 image, also on a narrow
  // screen. Nothing from this pass goes into the display buffer.
  async print(stone){
   const lens=new T.PerspectiveCamera(60,1.5,camera.near,camera.far)
   lens.setFocalLength(stone.lens);lens.position.set(stone.x,stone.y+1.59,stone.z)
   lens.lookAt(...stone.to);lens.updateMatrixWorld()
   const width=1440,height=960,pixels=new Uint8Array(width*height*4)
   const output=new T.WebGLRenderTarget(width,height,{depthBuffer:false})
   const hide=scene.children.filter(o=>o.visible&&o.name==='Held arm')
   const prop=game.hands.held?.root
   if(prop?.visible)hide.push(prop)
   // What stands in the held thing, or on what stands in it, is no part of the view.
   const held=game.hands.held
   if(held){
    for(const t of game.hands.things)for(let h=t.peg?.seat?.host?.thing;h;h=h.peg?.seat?.host?.thing)if(h===held){if(t.root.visible)hide.push(t.root);break}
    for(const c of held.cargo||[])if(c.o.root.visible&&!hide.includes(c.o.root))hide.push(c.o.root)
   }
   const before=renderer.getRenderTarget()
   let read
   try{
    try{
     for(const o of hide)o.visible=false
     end.render(scene,lens,output)
     read=renderer.readRenderTargetPixelsAsync(output,0,0,width,height,pixels)
    }finally{
     for(const o of hide)o.visible=true
     renderer.setRenderTarget(before)
    }
    await read
   }finally{output.dispose()}
   const paper=document.createElement('canvas')
   paper.width=width;paper.height=height
   const ink=paper.getContext('2d'),image=ink.createImageData(width,height)
   for(let j=0;j<height;j++)image.data.set(pixels.subarray((height-1-j)*width*4,(height-j)*width*4),j*width*4)
   ink.putImageData(image,0,0)
   return new Promise(ok=>paper.toBlob(ok,'image/jpeg',.94))
  },
  render(){if(!shown)first();if(guest)pair();else end.render(scene,camera)},
  resize(w,h,sharp=1){
   width=w;height=h;scale=sharp
   renderer.setPixelRatio(sharp);renderer.setSize(w,h,false)
   fit(game.tandem?.camera||null)
  },
  dispose(){deaf();parts.dispose();game.daily.dispose();end.dispose();renderer.dispose()}
 })
}
