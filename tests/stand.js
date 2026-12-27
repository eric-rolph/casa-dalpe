// The hands on a bare board floor, with stand-ins for page, walk and game.
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
export {T}
const g=globalThis
g.window=g;g.innerWidth=1280;g.innerHeight=720;g.devicePixelRatio=1
g.addEventListener=()=>{};g.removeEventListener=()=>{};g.matchMedia=()=>({matches:false,addEventListener(){}})
const el=()=>new Proxy(function(){},{get:(t,k)=>k in t?t[k]:k===Symbol.toPrimitive?()=>0:k==='style'||k==='dataset'?{}:el(),apply:()=>el(),set:(t,k,v)=>(t[k]=v,true)})
g.document=new Proxy({hidden:false,addEventListener(){},querySelectorAll:()=>[]},{get:(t,k)=>k in t?t[k]:el()})
g.localStorage={getItem:()=>null,setItem(){},removeItem(){}}
const said=console.warn;console.warn=(...a)=>String(a[0]).includes('deprecated')||said(...a)
await R.init();g.CASA_PHYSICS=R
const {reach}=await import('../src/reach.js')
export function stand(state={}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1280/720,.05,200)
 const floor=new T.Mesh(new T.BoxGeometry(12,.4,12),new T.MeshStandardMaterial());floor.name='Larch board floor';floor.position.set(-8,3.8,8);scene.add(floor)
 const s={day:3,things:{},farm:null,build:{},...state}
 const walk={data:{x:-8,z:10,vx:0,vz:0,yaw:0,pitch:0,location:null},keys:new Set(),moving:false,sit(){},aim(){}}
 camera.position.set(-8,5.6,10);camera.lookAt(-8,4.6,8.6);scene.add(camera);scene.updateMatrixWorld(true)
 const game={scene,camera,weather:()=>({snow:0,index:2}),renderer:{shadowMap:{}},blocked:()=>false}
 const hands=reach({game,state:s,save(){},sound(){},walk});let t=0
 const step=(n=1,dt=1/60)=>{for(let i=0;i<n;i++)hands.tick(dt,t+=dt,true)}
 const ready=async()=>{step(10);await new Promise(r=>setTimeout(r,50));step(90)}
 const px=p=>{const v=new T.Vector3(...p).project(camera);return [(v.x+1)*640,(1-v.y)*360]}
 return {scene,camera,s,walk,game,hands,step,ready,px}
}
export const box=(w,h,d,at,name)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,h/2,0),new T.MeshStandardMaterial()),r=new T.Group();m.name=r.name=name;r.add(m);r.position.set(...at);return r}
export const press=(x,y,t)=>({clientX:x,clientY:y,pointerId:1,pointerType:'mouse',button:0,timeStamp:t})
