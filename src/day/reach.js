import * as T from 'three'
import {reach as hands,materials} from './holding.js'
import {blank,body,cut,groups,move} from './bodies.js'
import {earth,lean,limits,lost,standing} from '../site.js'
import {named} from '../store.js'
export {materials,mend,flicks,heavy} from './holding.js'

// The hands of the old farm on the new ground. Everything they know of it
// comes from here: how far it goes, what lies below what, and where a thing is
// written down. That also turns on the new manners, where letting go never
// throws. And they learn two things that nobody needed on the farm: to take
// one slab out of a roof, and to work from a heap.
const ONE=new T.Vector3(1,1,1),V=(...a)=>new T.Vector3(...a),{abs,round}=Math
export function reach(o){
 const {game}=o,{store}=game,h=hands({...o,site:{limits,lost,earth,lean,standing,store,named,by:1}}),lent=new Map(),heaps=new Map(),EACH=8
 const hull=(R,verts)=>{const f=new Float32Array(verts.length*3);verts.forEach((v,i)=>v.toArray(f,i*3));return R.ColliderDesc.convexHull(f)}
 const stuff=({mesh:{geometry:g,material:m},from=0})=>Array.isArray(m)?m[g.groups.find(k=>from>=k.start&&from<k.start+k.count)?.materialIndex||0]:m

 // ── Lending ──────────────────────────────────────────────────────────
 // What a piece is like once it is out: its closed body about its own middle,
 // flat side down, and its weight. For a heap it is asked in the same way. While
 // it is out its place in the mesh is empty, and it is remembered. Null where
 // nothing was drawn.
 const same=(l,{mesh,from,i})=>l.drawn===mesh.geometry&&l.piece.mesh===mesh&&l.piece.from===from&&l.piece.i===i
 function likeness(piece){
  const l=lent.get(piece.id);if(l&&same(l,piece))return l.like
  const k=cut(piece);if(!k)return null
  const material=piece.material||'slate'
  return {k,geometry:body(k),verts:k.verts,p:k.p,q:k.q,mass:piece.mass??Math.max(.02,k.volume*(materials[material]||materials.stone)[0]),stuff:stuff(piece)}
 }
 function own(id,like,o={}){
  const root=new T.Mesh(like.geometry,like.stuff);root.name=id;root.castShadow=root.receiveShadow=true;game.scene.add(root)
  return [id,root,{shape:R=>[hull(R,like.verts)].filter(Boolean),mass:like.mass,...o}]
 }
 // piece: {id, mesh, from, count} or {id, mesh, i}, and with it material, mass
 // and whatever else hands.loose takes. It lies where it was, as fast as the
 // mesh, until somebody takes it or says loosen(). After a reload whoever draws
 // the mesh lends it once more if the store has a line for it, and then it lies
 // where it was left. The same goes for a mesh that was drawn anew while the
 // piece was out: lent again, its place there is emptied, and it stays the
 // thing it is. One that lies in a heap is no thing unless it is the top one:
 // then its place is emptied all the same, and the answer is null.
 function lend(piece){
  const {id,mesh,from,count,i,deep,sort='piece',...rest}=piece,known=h.get(id),old=lent.get(id),still=!!old&&same(old,piece),heaped=inHeap(id);if(still&&(known||heaped))return known||null
  const like=likeness(piece);if(!like)return null
  const back=still?old.back:blank(piece);lent.set(id,{piece,like,back,drawn:mesh.geometry})
  if(heaped||known&&(old||known.n!==undefined&&known.n===piece.n)){if(old&&old.like!==like&&old.like.geometry!==known?.root.geometry)old.like.geometry.dispose();h.physics?.refile(mesh);h.shadow(...disc(like));return known||null}
  const [,root,more]=own(id,like,{material:'slate',sort,...rest});root.position.copy(like.p);root.quaternion.copy(like.q)
  const {taken}=rest,t=h.loose(id,root,{...more,bed:!store.thing(id),taken(){t.loosen();taken?.()},loosen(){if(!t.bed)return;t.bed=false;if(t.body){t.body.setBodyType(h.physics.R.RigidBodyType.Dynamic,true);if(!t.held)h.physics.rest(t)}}})
  h.physics?.refile(mesh);h.shadow(t)
  return t
 }
 // The place of a piece as it was drawn, for the shadow of it.
 const disc=({p,geometry:g})=>{g.boundingSphere||g.computeBoundingSphere();return [[p.x,p.z],g.boundingSphere.center.length()+g.boundingSphere.radius]}
 // A fixed mesh was drawn anew, or is gone. The sun hears of both its shapes.
 function refile(mesh){
  const box=new T.Box3(),now=new T.Box3();for(const s of h.physics?.sources||[]){let o=s.mesh;while(o&&o!==mesh)o=o.parent;if(o)box.union(s.box)}
  h.physics?.refile(mesh);box.union(now.setFromObject(mesh))
  if(box.isEmpty())h.shadow();else h.shadow([(box.min.x+box.max.x)/2,(box.min.z+box.max.z)/2],Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)/2)
 }
 // Whether a piece is somewhere else than where it is drawn: it has a line of
 // its own in the store, or it is a row of a heap, also of one that nobody has
 // made yet on this page. Whoever draws a mesh with pieces to lend asks this for
 // each of them, and lends again what is away.
 const away=id=>!!store.thing(id)||inHeap(id)
 function inHeap(id){
  for(const k in store.things){
   const {rows,name}=store.things[k].keep||{};if(!rows||!name||!id.startsWith(name))continue
   const n=id.slice(name.length);for(let i=0;i<rows.length;i+=EACH)if(String(rows[i])===n)return true
  }
  return false
 }
 // Without a place it goes back to where it was drawn, to the last digit. A
 // place is {p,q}, or a heap. False: there it does not go, and it stays a thing.
 function giveBack(t,place=null){
  t=typeof t==='string'?h.get(t):t;if(!t)return false
  if(place?.rows)return place.put(t)
  const l=lent.get(t.id);if(!l)return false
  const spot=place?[[t.root.position.x,t.root.position.z],t.size]:disc(l.like)
  l.back();if(place&&!move(l.piece,l.like.p,l.like.q,place.p,place.q||t.root.quaternion)){blank(l.piece);return false}
  t.heap?.leave(t);lent.delete(t.id);h.remove(t.id);t.root.geometry.dispose();l.like.geometry.dispose();h.physics?.refile(l.piece.mesh);h.shadow(...spot)
  return true
 }

 // ── A heap ───────────────────────────────────────────────────────────
 // One mesh and one body, and only what lies on top is a thing. Taking that
 // sets the next one free, putting one there binds the last. It is kept as a
 // list of numbers, eight for each piece: which one it is, where its middle
 // is, how it is turned. likes(n) is the shape of piece n, as `likeness` gives
 // it, and its name as a thing is `name`+n.
 function stack(id,{at,turn,rows=[],likes,name=id+' ',material='slate',sort='heap',...rest}){
  const was=store.thing(id),flat=was?.keep?.rows||rows.flat(),list=[],root=new T.Group(),mesh=new T.Mesh(new T.BufferGeometry()),m=new T.Matrix4(),p=V(),q=new T.Quaternion(),s=V()
  for(let i=0;i+EACH<=flat.length;i+=EACH)list.push(flat.slice(i,i+EACH))
  for(const [n] of list)if(!named(name+n))throw new Error('The store cannot keep a thing called '+name+n)
  root.name=id;root.add(mesh);mesh.castShadow=mesh.receiveShadow=true
  if(was){root.position.fromArray(was.at);root.quaternion.fromArray(was.turn)}else{root.position.copy(at);if(turn)root.quaternion.copy(turn)}
  root.userData.surface=material;game.scene.add(root);root.updateMatrixWorld(true)
  const shapes=new Map(),like=n=>{let l=shapes.get(n);if(!l)shapes.set(n,l=likes(n));return l}
  let top=null,ends=[]
  const pose=r=>m.compose(p.set(r[1],r[2],r[3]),q.set(r[4],r[5],r[6],r[7]).normalize(),ONE)
  const desc=(R,r)=>{const d=hull(R,like(r[0]).verts),f=materials[material]||materials.stone;return d.setTranslation(r[1],r[2],r[3]).setRotation(q.set(r[4],r[5],r[6],r[7]).normalize()).setFriction(f[1]).setRestitution(f[2]).setCollisionGroups(groups(['moving'],['loose','held']))}
  const below=()=>list.slice(0,-1)
  // All but the last, drawn as one.
  function draw(){
   const parts=below().map(r=>[like(r[0]).geometry,pose(r).clone()]),names=parts.length?Object.keys(parts[0][0].attributes).filter(k=>parts.every(([g])=>g.attributes[k])):[],g=new T.BufferGeometry(),total=parts.reduce((n,[g])=>n+g.attributes.position.count,0),turned=new T.Matrix3()
   ends=[];for(const k of names)g.setAttribute(k,new T.BufferAttribute(new Float32Array(total*parts[0][0].attributes[k].itemSize),parts[0][0].attributes[k].itemSize))
   let o=0
   for(const [from,at] of parts){
    turned.getNormalMatrix(at)
    for(const k of names){const a=from.attributes[k],b=g.attributes[k];b.array.set(a.array,o*a.itemSize);if(k==='position'||k==='normal')for(let i=o;i<o+a.count;i++){p.fromBufferAttribute(b,i);if(k==='position')p.applyMatrix4(at);else p.applyMatrix3(turned).normalize();b.setXYZ(i,p.x,p.y,p.z)}}
    ends.push(o+=from.attributes.position.count)
   }
   mesh.geometry.dispose();mesh.geometry=g;mesh.visible=total>0;if(list.length)mesh.material=rest.stuff||like(list[0][0]).stuff
  }
  const save=()=>store.put(id,{kind:sort,at:root.position.toArray(),turn:root.quaternion.toArray(),state:'lying',keep:{rows:list.flat(),name}})
  const row=t=>{t.root.updateMatrixWorld(true);m.copy(root.matrixWorld).invert().multiply(t.root.matrixWorld).decompose(p,q,s);return [t.n,...p.toArray().map(v=>round(v*1e4)/1e4),...q.toArray().map(v=>round(v*1e5)/1e5)]}
  // The topmost piece is free to be taken. It rests on the others as it lay.
  function crown(t){
   top=t||null;if(!t)return
   t.heap=heap;const {taken,settled}=t
   t.taken=()=>{if(t.heap===heap)leave(t);taken?.()}
   t.settled=()=>{
    if(t.heap===heap){
     const [,x,y,z]=list.at(-1);p.set(x,y,z).applyMatrix4(root.matrixWorld);s.set(0,1,0).applyQuaternion(t.root.quaternion)
     if(p.distanceTo(t.root.position)>.05||abs(s.y)<.8){leave(t);h.store(t)}else if(p.distanceTo(t.root.position)>.001){list[list.length-1]=row(t);save()}
    }
    settled?.()
   }
  }
  function free(){
   const r=list.at(-1);if(!r)return crown(null)
   const thing=name+r[0];if(h.get(thing))h.remove(thing,true)
   const [i,o,more]=own(thing,like(r[0]),{material,sort:rest.kind||'piece',n:r[0]});pose(r).premultiply(root.matrixWorld).decompose(o.position,o.quaternion,s)
   store.drop(thing);crown(h.loose(i,o,more))
  }
  function leave(t){
   if(t!==top)return
   t.heap=null;top=null;list.pop()
   if(list.length){mesh.geometry.setDrawRange(0,ends[list.length-2]||0);mesh.visible=list.length>1;if(ground.body)h.physics.part(ground)}
   free();save()
  }
  const heap={id,rows:list,root,mesh,get top(){return top},get mass(){return list.reduce((n,r)=>n+like(r[0]).mass,0)},
   fits:t=>t.n!==undefined&&t.id===name+t.n&&t.heap!==heap,
   put(t){
    if(!heap.fits(t))return false
    // Straight from the hand, or on its way out of it.
    if(t.held||t.travel){t.travel=null;h.release(t,{x:0,y:0,z:0},{x:0,y:0,z:0})}
    const last=top,r=row(t);store.drop(t.id)
    if(last){last.heap=null;h.remove(last.id,true);if(ground.body)h.physics.join(ground,desc(h.physics.R,list.at(-1)))}
    if(!shapes.has(t.n))shapes.set(t.n,lent.get(t.id)?.like||likes(t.n))
    list.push(r);draw();ground.darkFar=0;crown(t);save();h.shadow(ground);return true
   },
   take(){const t=top;return t&&h.take(t)?t:null},
   // The top one goes, by a hand or because it is given back or taken away.
   leave,
   // Only from the page. The numbers stay in the store.
   dispose(){if(top){top.heap=null;h.remove(top.id,true)}h.remove(id,true);heaps.delete(id);mesh.geometry.dispose()}
  }
  const ground=h.press(id,root,{material,mass:0,shape:R=>below().map(r=>desc(R,r)),tap:()=>{if(top&&!h.held)h.tap({thing:top});return true}})
  ground.pile=heap;heaps.set(id,heap);draw();free()
  // What was taken off it before and lies about somewhere is made anew.
  for(const k of Object.keys(store.things))if(k.startsWith(name)&&!h.get(k)&&/^\d+$/.test(k.slice(name.length))){const n=+k.slice(name.length);if(likes(n))h.loose(...own(k,like(n),{material,sort:rest.kind||'piece',n}))}
  return heap
 }
 // Laid on a heap by hand, flat and well over the last one, it belongs to it.
 h.on('place',(t,on)=>{
  const heap=on?.heap||on?.pile;if(!heap||!heap.fits(t)||heap.top?.held)return
  const u=heap.top||heap,a=u.root.position,b=t.root.position
  if(V(0,1,0).applyQuaternion(t.root.quaternion).y>.9&&Math.hypot(a.x-b.x,a.z-b.z)<.4*Math.min(t.size,heap.top?.size||9))heap.put(t)
 })
 return Object.assign(h,{lend,away,giveBack,likeness,stack,heaps,refile})
}
