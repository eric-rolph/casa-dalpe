import * as T from 'three'
import {morsel} from '../src/morsel.js'
import {produce} from '../src/ricette.js'

// Bake the actual pot models into a transparent pantry sprite sheet.
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
const tile=144
renderer.setSize(tile*10,tile*9)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-.69,.69,.69,-.69,.01,12)
camera.position.set(1.9,2.9,4.4)
camera.lookAt(0,0,0)
const sun=new T.DirectionalLight(0xfff1cd,2.7)
sun.position.set(-2,5,3)
const edge=new T.DirectionalLight(0xffe8ad,1.63)
edge.position.set(4,1,-3)
scene.add(new T.HemisphereLight(0xfff9ea,0xb1a087,1.8),sun,edge)
const r={
 group(p,parent){const g=new T.Group();g.position.set(...p);parent.add(g);return g},
 mat(color,opts){return new T.MeshStandardMaterial({color,...opts})},
 mesh(g,m,p,parent){const o=new T.Mesh(g,m);o.position.set(...p);parent.add(o);return o}
}
renderer.setScissorTest(true)
for(const [i,n] of produce.entries()){
 const o=morsel(r,n,scene,1)
 o.rotation.y=.09-.24*Math.sin(i*2.9)
 const bounds=new T.Box3().setFromObject(o)
 o.position.sub(bounds.getCenter(new T.Vector3()))
 const x=(i%10)*tile,y=(8-Math.floor(i/10))*tile
 renderer.setScissor(x,y,tile,tile);renderer.setViewport(x,y,tile,tile)
 renderer.render(scene,camera);scene.remove(o)
}
window.atlas=renderer.domElement.toDataURL('image/webp',.95)
