import * as T from 'three'

// Keep the same wood, flax and washed duck as the finished camp. Build the
// temporary objects last so they never change the terrain or forage seeds.
export function firstCamp({standard,cotton,mesh,batch,box,pole,solid,woods,dark,brass,rope}){
 const {sin,cos,PI}=Math,turn=2*PI
 const oilcloth=standard(0x677867,{map:cotton,bumpMap:cotton,bumpScale:.006,side:T.DoubleSide})
 const torus=(m,x,y,z,r,t)=>mesh(new T.TorusGeometry(r,t,6,32),m,x,y,z,PI/2)
 const named=name=>{const item=batch();item.name=name;item.visible=false;return item}
 // The rolls, poles, crates and what is packed in them can all be handled.
 // touchArrival.js makes them. These groups still say when each load is here
 // and keep the way round it clear.
 const kit=named('Packed bell tent')
 // A water-resistant groundsheet. Stitched bands follow the circular edge
 // of the deck. The loose spars are laid next to their future sockets.
 const sheet=new T.CircleGeometry(2.28,64)
 mesh(sheet,oilcloth,6,.188,1,-PI/2)
 torus(rope,6,.191,1,2.269,.01)
 for(let i=0;i<16;i++){
   const a=turn*(i+.5)/16,x=6+2.167*sin(a),z=1+2.167*cos(a)
   torus(brass,x,.192,z,.031,.006)
   if(i===1||i===14){
     pole(woods[2],[x,.15,z],[x,.237,z],.021,.026)
     box(dark,x,.239,z,.109,.031,.079,0,a,0,.007)
     torus(brass,x,.212,z,.027,.005)
   }
 }
 const floor=named('Green oilcloth and brass eyes')
 const spread=named('Groundsheet and loose tent poles')
 const bedroll=named('Bedroll on deck')
 const offset=-1.34,crate=(x,z,w,d)=>solid(x+offset-w*.5-.06,z-d*.5-.04,x+offset+w*.5+.06,z+d*.5+.04)
 crate(2.101,9,.921,.69);crate(3.019,8.77,.677,.635)
 solid(1.596+offset,8.252,3.451+offset,8.42)
 const delivery=named('Pack delivery · schist and larch')
 // After sorting the stacks, the last covered parcel waits near the table.
 crate(2.876,8.884,.768,.511)
 const provision=named('Final box · kitchen tools')
 return f=>{
   kit.visible=!!f&&f.clear>=3&&f.camp===0
   floor.visible=!f||f.camp>=1
   spread.visible=f?.camp===1
   bedroll.visible=f?.camp===2
   delivery.visible=f?.camp>=2&&f.cargo<2
   provision.visible=f?.cargo===2
 }
}
