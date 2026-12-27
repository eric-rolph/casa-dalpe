// The smallest world that keeps the contract: level grass at height 0, one
// box to walk round and put things on, and a clock that moves when told to.
// It draws nothing. Everything here answers for a file that will be written
// again, so a new file can be tried against it before the others exist.
import * as T from 'three'
import {WebGLRenderer} from './blind.mjs'
import {asked,fixings,deedFaults,guard,names,spotIds,classOf,plan as form,BODY} from '../../src/contract.js'
const V=(...a)=>new T.Vector3(...a),{max,min,hypot,sin,cos}=Math

// ── Ground ────────────────────────────────────────────────────────────
export const BOX={x:3,z:-2,w:1.2,d:.8,h:.72}
const over=(x,z,r=0)=>Math.abs(x-BOX.x)<BOX.w/2+r&&Math.abs(z-BOX.z)<BOX.d/2+r
export const ground=()=>0,earth=()=>-.02,pastureAt=()=>0
export const standing=(x,y,z)=>over(x,z)&&y+BODY.up>=BOX.h?{y:BOX.h,id:'box',surface:'wood'}:{y:0,id:'ground',surface:'turf'}
// Where the paths of the hillside go. Here there are none, and all is far.
export const path=()=>9,trodden=()=>9,stand=[]
export const trail=Array.from({length:18},(_,i)=>[12*cos(i*Math.PI/8.5),24+8*sin(i*Math.PI/8.5)])
export const gatheringSites=Array.from({length:14},(_,i)=>[12*cos(i*.45),22+6*sin(i*.45)]),pathSide=gatheringSites.map((_,i)=>i*.45)
export const treeFeet=gatheringSites.map(([x,z],i)=>[x-.95*cos(pathSide[i]),z-.95*sin(pathSide[i])])
export const brushed={press:Array.from({length:4},()=>new T.Vector4(0,-99,0,0)),bough:new T.Vector4(0,-99,0,.01),pull:V()}
// No snow, and nothing that lies on the grass.
export const lying={value:0},BEARS=.95,snowAt=()=>0,turfAt=(x,z,out=[0,0])=>{out[0]=out[1]=0;return out},lidLore='',snowLore=''
export const lid={map:{value:new T.Texture()},land:{value:new T.Texture()},now:{value:0}},held={lore:'',uniforms:{}}
export const cabins=[{id:'A',x:-12,z:-6,y:0,angle:0},{id:'B',x:-24,z:-6,y:0,angle:0}]
export const coords=(h,u,w)=>[h.x+u*cos(h.angle)+w*sin(h.angle),h.z+w*cos(h.angle)-u*sin(h.angle)]
export const indoors=()=>''

// ── Clock and seasons ─────────────────────────────────────────────────
export const hours=['Morning','High sun','Golden hour','Moonrise'],seasons=['Autumn','Winter','Spring','Summer'],key='stub'
export const climate=(s,add=0)=>({day:s.day+add,season:3,index:3,snow:0,sky:'Clear skies',night:s.hour===3?1:0,daylight:1,fog:false,rain:false,flakes:false})
export const fresh=()=>({day:0,hour:1,weather:'',rainJar:0,build:{},harvest:{},pantry:{},book:{},plates:{},drawings:{},log:[],visits:[],activity:{},muted:true,started:true})
export const sum=()=>0,harvest=seasons.map(s=>Array.from({length:14},(_,i)=>s+' '+i)),growing=harvest,visitors=[],caller=()=>-1

// ── Stuff ─────────────────────────────────────────────────────────────
export const texture=()=>new T.Texture(),aggregate=()=>new T.Texture(),wetWood=()=>({value:0}),jointProfile=()=>[],landmarks=[]
export const spots=[[0,1.2,2.3]],roomlight=()=>({}),stones=()=>{},stakes=()=>{},hides=()=>{}

// ── game ──────────────────────────────────────────────────────────────
const node=(name,...inside)=>{const g=new T.Group();g.name=name;if(inside.length)g.add(...inside);return g}
const none=()=>{}
export function world(canvas,state=fresh()){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.05,400),renderer=new WebGLRenderer({canvas})
 camera.rotation.order='YXZ';camera.position.set(0,1.635,2);scene.add(camera)
 const stuff=(color,o={})=>new T.MeshStandardMaterial({color,...o})
 const grass=new T.Mesh(new T.PlaneGeometry(60,60,20,20).rotateX(-Math.PI/2),stuff(0x7d8a55)),box=new T.Mesh(new T.BoxGeometry(BOX.w,BOX.h,BOX.d),stuff(0x9a7a55))
 box.position.set(BOX.x,BOX.h/2,BOX.z)
 Object.assign(grass.userData,{solid:true,surface:'turf'});Object.assign(box.userData,{solid:true,surface:'wood'})
 scene.add(grass,box)

 const solids=[],obstacles=[]
 const block=(a,b,c,d,h,owner,low=0,high=2)=>solids.push([min(a,c),min(b,d),max(a,c),max(b,d),h,owner,low,high])
 block(BOX.x-BOX.w/2,BOX.z-BOX.d/2,BOX.x+BOX.w/2,BOX.z+BOX.d/2,null,box,0,BOX.h)
 function blocked(...a){
  const {x,y,z,r}=asked(a),feet=y??0
  if(hypot(x,z)>29)return true
  return solids.some(([x1,z1,x2,z2,,owner,low,high])=>owner?.visible!==false&&feet+BODY.tall>low&&feet+BODY.up<high&&x>x1-r&&x<x2+r&&z>z1-r&&z<z2+r)||obstacles.some(fn=>fn(x,z,r))
 }

 // Names are written down by their makers.
 const made=new Map(),name=(id,o)=>{if(o){o.name=id;made.set(id,o)}else made.delete(id);return o}
 name('Piedmont pasture',grass);name('The box',box)
 // An empty piece for each name that a replaced file has to give.
 for(const [id,[maker]] of Object.entries(names))if('CD'.includes(classOf(maker)||'-')&&!made.has(id)){
  const o=new T.Mesh(new T.BufferGeometry(),box.material);o.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));o.userData.solid=false;scene.add(name(id,o))
 }
 const list=Object.keys(spotIds).map((id,i)=>({id,pos:V(-4-i,.8,-4),label:id,verb:id}))

 const places={rows:{},bed:node('bed'),plot:{basket:node(''),bees:node(''),cover:node(''),plants:[],pots:[],soil:stuff(0x443322),update:none},
  fire:{root:node('fire'),lit:node('lit'),pot:node('pot'),soup:node('soup'),serve:node('serve'),second:node('second'),update:none,tick:none}}
 places.fire.lit.visible=false
 const drawer={
  bellTent:{canvas:node('canvas'),tieDowns:[]},sleepKit:{floorLamp:node(''),blanket:node(''),insert:[],flame:[],glass:node('')},shop:{kit:()=>({}),mats:{}},
  campKit:{lamps:[],pot:{},espresso:{},shadow:stuff(0),led:stuff(0),linen:stuff(0),valance:stuff(0),
   ...Object.fromEntries('range tray flue serving tableTools tart tea notebook timberPile horses scaffold bedding snowCap'.split(' ').map(k=>[k,node(k)]))},
  ...Object.fromEntries('espressoBody stoveBody door snowCap stream bucket valve cart reading panel stand crank pin'.split(' ').map(k=>[k,node(k)])),
  patches:[],halos:[],clearTable:true,visitorAtTable:false,spring:{pail:node('pail'),wheel:node('wheel'),uniforms:{},active:false,splash:false},breadBoard:false,sharing:false,tableInUse:false}
 const base=k=>({base:node(k),update:none,tick:none})
 const game={
  scene,camera,renderer,state,weather:()=>climate(state),block,blocked,crowded:()=>false,solids,obstacles,spots:list,props:drawer,places,
  washstand:{...base('washstand'),tub:node(''),tap:node(''),wheel:node(''),basket:node(''),hidePortion:none},conserva:{...base('conserva'),clear:none},
  micio:{root:node('cat'),cat:node(''),hand:node(''),act:{},update:none,tick:none},cask:{root:node('cask'),handle:node(''),bounds:[],position:[],sync:none,tick:none},
  solar:{sweep:none,brush:none,refresh:none,commit:none,dirtyGlass:()=>0,sync:none},woodlot:{apply:none,start:none},birds:{report:()=>({birds:[]}),sing:none,tick:none},
  workLights:[new T.PointLight(0xffffff,0),new T.PointLight(0xffffff,0)],basketCenter:V(0,-999,0),dress:m=>m,apply:none,resize:none,render:none,setClayMode:none
 }
 scene.add(...game.workLights)
 Object.assign(game,shares(game,state,made,name))
 return game
}

// What make(game,plan) finds on game besides. Each one keeps what it was
// asked in a list, and a test reads the list.
function shares(game,state,made,name){
 const deeds=[],things={},waits=new Map(),asks={shadow:[],lamps:[],daylight:[]}
 const now={day:1,month:9,hour:9}
 return {
  asks,name,find:id=>made.get(id)||null,
  daily:{book:(k,s)=>s,bag:{},give:none,take:none,count:()=>0,spend:none,on:()=>none,emit:none,guide:()=>none,hints:()=>[],save:none},
  road:{arrive:none,report:()=>({})},winter:{report:()=>({}),heatAt:()=>0,source:()=>false,fillAt:()=>null,waterLine:()=>({})},joins:{report:()=>({}),fall:none,hand:none},dwelling:{report:()=>({}),cooperate:none},
  tandem:{camera:null,toggle:none,event:none,stop:none,before:none,after:none,report:()=>({active:false})},
  company:{report:()=>({}),cooperate:none,present:()=>false,offering:()=>[0,0,0]},path:{report:()=>({}),fieldCall:()=>true},table:{report:()=>({}),intent:none,use:none,cooperate:none,rainTop:()=>-Infinity},
  walk:walker(game),sound:none,
  store:{deeds,things,days:null,walk:null,tick:none,write:none,thing:id=>things[id]||null,put:(id,t)=>things[id]={turn:[0,0,0,1],state:'lying',held:null,...things[id],...t},drop:id=>delete things[id],deed(d){
   const full={n:deeds.length+1,day:now.day,...d},wrong=deedFaults(full)
   if(wrong.length)return wrong.join(', ')
   deeds.push(full);return true}},
  journey:{now,waits,tick:none,keep:()=>({day:now.day}),wait:(id,done)=>{waits.set(id,done);return ()=>waits.delete(id)},worked(minutes){
   // The clock stands still while anything it waits for is not done.
   if([...waits.values()].some(done=>!done()))return false
   now.hour+=minutes/60;while(now.hour>=24){now.hour-=24;now.day++}
   return true}},
  shadow:{ask(at,r){asks.shadow.push([at,r]);game.renderer.shadowMap.needsUpdate=true}},
  lamps:{claim:(owner,weight)=>asks.lamps.push([owner,weight])},daylight:{fill:none,roof:none,wick:none,mix:(opening,k)=>asks.daylight.push([opening,k])}
 }
}
// A pair of feet that goes where it is put.
export function walker(game){
 const data={x:0,y:0,z:2,yaw:0,pitch:0,level:1,room:'',vx:0,vz:0,route:null,get location(){return this.room}}
 let seat=null
 const at=(x,z)=>{data.y=standing(x,data.y,z).y;data.x=x;data.z=z;game.camera.position.set(x,data.y+(seat?.eye??1.635),z)}
 const walk={
  data,keys:new Set(),joy:{x:0,y:0},stride:0,get seat(){return seat},get moving(){return hypot(data.vx,data.vz)>.01},
  // How far to turn, not where to.
  aim(dx,dy){data.yaw-=dx;data.pitch-=dy},place(x,z,yaw,pitch,y){seat=null;data.y=y??data.y;at(x,z);data.yaw=yaw??data.yaw;data.pitch=pitch??data.pitch},
  sit(place){seat={eye:1.2,...place};at(place.x,place.z)},lie(place){seat={eye:.45,...place};at(place.x,place.z)},stand(){seat=null;at(data.x,data.z)},
  shove(x,z){if(!game.blocked(data.x+x,data.y,data.z+z,BODY.radius))at(data.x+x,data.z+z)},
  plan:()=>[],route(){},stop(){data.vx=data.vz=0},draw(){},tick(dt){walk.shove(data.vx*dt,data.vz*dt)}
 }
 return walk
}
// Fixing takes a second thing and never a key.
export const fix=(thing,by)=>{if(!fixings.includes(by))throw new Error('Nothing is fixed with '+by);return Object.assign(thing,{state:'fixed',by})}
// Two empty cabins far out on the grass, with every field a record has.
const blank=f=>typeof f==='object'?Object.fromEntries(Object.entries(f).map(([k,v])=>[k,blank(v)])):f.endsWith('?')?null:{list:[],bag:{},number:0,text:'x'}[f]
export const plan=blank(form)
plan.faggio.box=[-14,-8,-10,-4];plan.sole.box=[-26,-8,-22,-4]
// The bag for one part. Members of game outside the contract are an error.
export function kit(state=fresh(),extra){
 const game=world(null,state)
 return {game:guard(game,['asks',...extra||[]]),state,save:none,sound:none,walk:game.walk,toast:none,visitor:()=>-1,busy:()=>false}
}
