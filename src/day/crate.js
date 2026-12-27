import * as T from 'three'
import {ground,lean} from '../site.js'
import {place} from '../places.js'
import {BOARD,CRATE,crate as wood,crateShape,lid,part} from './coffeeWare.js'

// The crate somebody has put down beside the path. It is a thing like any
// other: nine kilograms with what is in it, a box to carry, and with the board
// over its one half a table wherever there is none.
const {atan2,cos,hypot,max,min,sin}=Math,V=(...a)=>new T.Vector3(...a)
// Where it stands at the start, from the flat stone on, in metres ahead and to
// the right for somebody who looks down at the houses.
export const START={ahead:2.9,right:-.6}
export function start(){
 const at=place('flatStone'),to=place('terrace'),l=hypot(to.x-at.x,to.z-at.z),fx=(to.x-at.x)/l,fz=(to.z-at.z)/l,x=at.x+fx*START.ahead-fz*START.right,z=at.z+fz*START.ahead+fx*START.right
 return {x,z,yaw:atan2(at.x-x,at.z-z)+.22}
}
const HOLD=[0,-.35,-.40]
export function crates(game,seats){
 const {scene,hands}=game,root=new T.Group(),top=new T.Group(),s=start(),n=[0,1,0];root.name='Coffee crate';top.name='Coffee crate board'
 root.add(wood());top.add(lid())
 // The meadow is steep. Whoever left it here has pushed a stone under the side
 // that looks down the valley, so that it stands level.
 const c=cos(s.yaw),q=sin(s.yaw),at=(x,z)=>[s.x+x*c+z*q,s.z-x*q+z*c],high=(x,z)=>ground(...at(x,z)),hx=CRATE.x/2,hz=CRATE.z/2
 let y=-99;for(const a of [-1,-.5,0,.5,1])for(const b of [-1,0,1])y=max(y,high(a*hx,b*hz));y-=.012
 lean(s.x,s.z,n);const down=V(n[0],0,n[2]);down.applyAxisAngle(V(0,1,0),-s.yaw);const gap=y-min(high(-hx,-hz),high(hx,-hz),high(-hx,hz),high(hx,hz))
 let stone=null
 if(gap>.03){stone=wedge(down.x,down.z,y,high);stone.position.set(s.x,0,s.z);stone.rotation.y=s.yaw;stone.name='Stone under the crate';Object.assign(stone.userData,{solid:true,surface:'stone'});game.name?.('Stone under the crate',stone);scene.add(stone);stone.updateMatrixWorld(true)}
 root.position.set(s.x,y,s.z);root.rotation.y=s.yaw;scene.add(root);root.updateMatrixWorld(true)
 const box=new T.Box3(V(-hx,0,-hz),V(hx,CRATE.y,hz)),bare=4.17
 const crate=hands.loose('coffee crate',root,{sort:'crate',material:'wood',mass:bare,shape:crateShape,box,boxy:true,hold:HOLD,well:{x:0,z:0,low:CRATE.floor,top:CRATE.y+.013,r:.192},
  // Its weight is what lies in it. Round things may lie in its corners too, and
  // what stands beside it stays there.
  taken(){let m=bare;for(const t of riding(crate))m+=t.mass;crate.mass=m;outside()}})
 const local=V(),inv=new T.Matrix4()
 function outside(){
  if(!crate.cargo)return;inv.copy(root.matrixWorld).invert()
  crate.cargo=crate.cargo.filter(({o})=>{local.copy(o.root.position).applyMatrix4(inv);if(Math.abs(local.x)<hx+.02&&Math.abs(local.z)<hz+.02)return true;o.aboard=null;o.body.setEnabled(true);hands.physics.awake.add(o);return false})
 }
 // Everything that stands in or on a thing, also what stands on that.
 function* riding(t){for(const o of hands.things)if(o.peg?.seat?.host?.thing===t){yield o;yield* riding(o)}}
 const plank=hands.loose('crate board',Object.assign(top,{}),{sort:'board',material:'wood',mass:.55,boxy:true,hang:V(),hold:[0,-.27,-.5],well:{x:0,z:0,low:BOARD.y,top:BOARD.y,r:.165},
  box:new T.Box3(V(-BOARD.x/2,0,-BOARD.z/2),V(BOARD.x/2,BOARD.y,BOARD.z/2)),startPeg:seats.on(crate,'crate board',{at:V(.112,CRATE.y-BOARD.top,0),r:.13,takes:t=>t===plank||t.id==='crate board'}),
  shape:R=>{const {x,y,z,top:h}=BOARD;return [R.ColliderDesc.cuboid(x/2,(y-h)/2,z/2).setTranslation(0,(y+h)/2,0),R.ColliderDesc.cuboid(x/2-.011,h/2,.015).setTranslation(0,h/2,.108),R.ColliderDesc.cuboid(x/2-.011,h/2,.015).setTranslation(0,h/2,-.108)]}})
 return {crate,board:plank,riding,stone,dispose(){if(stone)game.name?.('Stone under the crate',null);stone?.removeFromParent();stone?.geometry.dispose();for(const r of [root,top])for(const m of r.children)m.geometry?.dispose()}}
}
// Two flat stones on each other, broken out of the slope, the upper one level.
function wedge(dx,dz,y,high){
 return part('Stone under the crate',47,b=>{
  const l=hypot(dx,dz)||1,ux=dx/l,uz=dz/l,far=CRATE.z/2*Math.abs(uz)+CRATE.x/2*Math.abs(ux)
  const slab=(cx,cz,rx,rz,top,low,seed,turn)=>{
   const n=9,r=i=>{const a=i/n*Math.PI*2;return [cos(a)*rx*(1+.11*sin(i*2.3+seed)),sin(a)*rz*(1+.13*sin(i*3.7+seed*2))]},rows=[[.0,top],[.55,top+.0006],[.9,top-.0006],[1,top-.008],[1.045,(top*2+low)/3],[1,(top+low*2)/3],[1.06,low]],pos=[],idx=[]
   rows.forEach(([k,h],j)=>{for(let i=0;i<=n;i++){const [px,pz]=r(i%n),wob=j>2?.006*sin(i*5.1+j*2.7+seed):0;pos.push(px*k+wob,h+(j>2&&j<6?.004*sin(i*4.3+j+seed):0),pz*k-wob)}if(j)for(let i=0;i<n;i++){const a=j*(n+1)+i,c=a-n-1;idx.push(c,c+1,a,c+1,a+1,a)}})
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
   const flat=g.toNonIndexed();flat.computeVertexNormals();b.put(['stone',{c:0x57575a,r:.9}],flat,{at:[cx,0,cz],rot:[0,turn,0],shade:(p,nn)=>.72+.4*max(0,nn.y)-.12*sin(p.x*60+p.z*44)})
  }
  const cx=ux*far*.62,cz=uz*far*.62,low=min(high(cx*1.5,cz*1.5),high(cx,cz))-.09,turn=atan2(ux,uz),mid=(y+high(cx*1.35,cz*1.35))/2
  slab(cx,cz,.17,.095,y-.0008,mid-.004,1,turn);slab(cx*1.12,cz*1.12,.205,.13,mid,low,4,turn+.2)
 })
}
