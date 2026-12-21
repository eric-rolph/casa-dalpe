import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Both halves have their own origin. Screw the upper chamber onto the same
// seat at the work table, over the fire and on the resting trivet.
export function moka(steel,black,iron,brass){
 const grouped=new Map()
 function part(m,g){
   if(!grouped.has(m))grouped.set(m,[])
   grouped.get(m).push(g.index?g.toNonIndexed():g)
 }
 function chamber(){
   const obj=new T.Group()
   for(const [m,geos] of grouped){
     const o=new T.Mesh(mergeGeometries(geos),m)
     o.castShadow=o.receiveShadow=true
     obj.add(o)
     for(const g of geos)g.dispose()
   }
   grouped.clear()
   return obj
 }
 function lathe(m,profile,n=8){
   const g=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),n)
   const {uv,position:p}=g.attributes
   for(let j=0;j<p.count;j++)uv.setY(j,p.getY(j)/(profile[1][1]>.11?.14:.19))
   part(m,g)
 }
 const rim=(m,y,r,w,n=8)=>part(m,new T.TorusGeometry(r,w,7,n).rotateX(Math.PI/2).translate(0,y,0))
 const knob=(m,y,r,h)=>part(m,new T.CylinderGeometry(r,r,h,12).translate(0,y-h*.5,0))
 const tube=(m,points,r)=>part(m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,12))
 lathe(steel,[[0,0],[.087,0],[.095,.012],[.068,.117],[.065,.132],[.059,.132],[.059,.115],[.083,.012],[0,.012]])
 for(let j=0;j<3;j++)rim(iron,.119+j*.005,.062,.002)
 part(brass,new T.CylinderGeometry(.011,.011,.017,6).rotateX(Math.PI/2).translate(0,.085,.072))
 part(iron,new T.SphereGeometry(.006,12,6).scale(1,1,.4).translate(0,.085,.082))
 knob(iron,.124,.058,.005)
 lathe(steel,[[.058,.123],[.058,.132],[.056,.134],[.052,.134],[.051,.132],[.051,.123]],48)
 rim(steel,.134,.054,.0018,48)
 const base=chamber()
 lathe(steel,[[0,0],[.065,0],[.068,.022],[.097,.153],[.094,.166],[.023,.19],[0,.19]])
 rim(iron,.011,.065,.006)
 rim(iron,.158,.096,.0025)
 knob(black,.21,.021,.024)
 knob(brass,.215,.022,.005)
 tube(black,[[.086,.133,0],[.131,.135,0],[.149,.121,0],[.139,.031,0]],.016)
 part(black,new T.SphereGeometry(.016,14,9).translate(.139,.031,0))
 part(steel,new RoundedBoxGeometry(.036,.022,.033,1,.005).translate(.097,.15,0))
 part(steel,new T.CylinderGeometry(.015,.03,.085,8).rotateZ(.735).translate(-.106,.143,0))
 part(iron,new T.CircleGeometry(.012,12).rotateX(-Math.PI/2).rotateZ(.735).translate(-.137,.177,0))
 return {base,top:chamber()}
}
