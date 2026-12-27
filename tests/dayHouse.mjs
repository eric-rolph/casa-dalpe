// The stone and the wood of the two houses, without a browser: every stone is
// written down, stays where it is when something else is changed, has the
// colour it should have, and all of it together is not too much for the card.
import {T,world,found,site,check,done} from './stub/day.mjs'
import {rays} from './stub/rays.mjs'
const {masonry,again,hew,Heap}=await import('../src/day/mason.js'),{finish}=await import('../src/day/houses.js'),{apply}=await import('../src/plans.js')
const {abs,max,min,hypot,PI,round}=Math,homes=['faggio','sole'],all=[]
const books=(plan,home)=>{const g=masonry(plan,home);let s,most=0,n=0;const took=[];do{const t=performance.now();s=g.next();took.push(performance.now()-t);n++}while(!s.done);all.push(...took);return s.value}
const word=e=>[e.kind,e.of.id,e.box?.map(v=>v.toFixed(4)).join(),e.size?.map(v=>v.toFixed(4)).join(),e.y?.toFixed(4),e.n].join(' '),words=b=>b.list.map(word).sort()
const HAY={by:1,do:'open',slot:'S.valley.hay',size:[1,1.75],sill:.02,posts:true},SHUT={by:1,do:'close',slot:'S.valley.eye'},GABLE={by:1,do:'open',slot:'F.pass.gable',size:[.45,.38],posts:true},HILL={by:1,do:'open',slot:'S.hill.hay',size:[1.1,1.35],sill:.75}
{
 // What is not touched stays the same stone in the same place.
 const wrong=[],more=[],was=Object.fromEntries(homes.map(h=>[h,books(found,h)]))
 for(const h of homes){const b=books(found,h);for(const [id,x] of b)if(words(x).join()!==words(was[h].get(id)).join())wrong.push(id+' is laid in another way the second time')}
 let n=0;for(const h of homes)for(const b of was[h].values())n+=b.list.length;more.push(n+' stones')
 for(const [deed,home,wall] of [[SHUT,'sole','S.valley'],[HAY,'sole','S.valley'],[HILL,'sole','S.hill'],[GABLE,'faggio','F.pass']]){
  const plan=apply(found,[deed]),now=books(plan,home)
  for(const [id,b] of now){
   const a=new Set(words(was[home].get(id))),z=words(b),stay=z.filter(w=>a.has(w)).length
   if(id!==wall){if(stay!==z.length||z.length!==a.size)wrong.push(`${deed.do} ${deed.slot} changes ${id}`)}
   else{if(stay===z.length&&a.size===z.length)wrong.push(`${deed.do} ${deed.slot} changes nothing`);if(stay<.55*a.size)wrong.push(`${deed.do} ${deed.slot}: only ${stay} of ${a.size} stones of ${id} are left`);more.push(`${deed.slot} ${a.size-stay} of ${a.size}`)}
  }
 }
 check('a stone stays the same stone, whatever is done elsewhere',wrong,more.join(', '))
}
{
 // It does not matter in which order it was done, nor whether the wall was
 // changed by and by or is laid like that at once.
 const wrong=[],a=apply(found,[SHUT,HAY,HILL]),b=apply(found,[HILL,HAY,SHUT].filter((d,i,l)=>l.indexOf(d)===i)),x=books(a,'sole'),y=books(b,'sole')
 for(const [id,w] of x)if(words(w).join()!==words(y.get(id)).join())wrong.push(id+' depends on the order of the deeds')
 const z=books(found,'sole');for(const deeds of [[SHUT],[SHUT,HAY],[SHUT,HAY,HILL]]){const p=apply(found,deeds).sole;for(const w of z.values())again(w,p)}
 for(const [id,w] of x)if(words(w).join()!==words(z.get(id)).join())wrong.push(id+' is another one when it was changed step by step')
 for(const w of z.values())again(w,found.sole);const o=books(found,'sole');for(const [id,w] of o)if(words(w).join()!==words(z.get(id)).join())wrong.push(id+' does not come back')
 check('the order of the deeds leaves no trace',wrong)
}
const w=world(null,{box:null});w.camera.position.set(1,1.7,5);w.camera.updateMatrixWorld(true);w.tick(0);const ticks=[];for(let i=0;i<4;i++)w.tick(1/60);finish(w)
const mine=[];w.scene.traverse(o=>{if(!o.isMesh)return;for(let p=o;p;p=p.parent)if(/^Grey (faggio|sole)$|^Stones about/.test(p.name)){mine.push(o);return}})
const drawn=o=>min(o.geometry.drawRange.count,o.geometry.index?.count??o.geometry.attributes.position.count)/3
const see=rays(w.scene,o=>/^Stones|^Rubble|^Old lime/.test(o.name)&&!/about/.test(o.name)),stone=[[0,0],[0,0]]
{
 // What one sees is where the wall is that one runs into and that casts the
 // shadow: no stone stands out by more than a hand, no joint is deeper. Where a
 // hole was filled the wall is thinner than that, and is looked at elsewhere.
 const wrong=[],body=rays(w.scene,o=>/^Wall/.test(o.name));let n=0,front=0,deep=0,hole=0,sum=0
 for(const h of homes)for(const [id,faces] of [...books(found,h)].map(([k,b])=>[k,b.faces]))for(const f of faces)for(let i=0;i<700;i++){
  const s=f.s0+.05+(f.s1-f.s0-.1)*((i*.618034)%1),lo=f.inside?f.base(s)+.05:f.base(s)+.3,hi=f.top(s)-.12,y=lo+(hi-lo)*((i*.754878)%1),o=[f.x+f.rx*s+f.nx*.3,y,f.z+f.rz*s+f.nz*.3],a=body.cast(...o,-f.nx,0,-f.nz,.42);if(!a||a.t<.28)continue
  if(Object.entries({...found[h].open,...found[h].cross?.open}).some(([k,e])=>(id.endsWith('.cross')?k in found[h].cross.open:k.startsWith(id+'.'))&&!Array.isArray(e.at)&&abs(f.dir*s-e.at)<e.size[0]/2+.09&&y>e.sill-.09&&y<e.sill+e.size[1]+.09))continue
  const b=see.cast(...o,-f.nx,0,-f.nz,2);n++;if(!b||b.t>.6){hole++;continue}const d=.3-b.t,k=stone[f.inside?1:0];sum+=d;k[0]++;k[1]+=b.tone;front=max(front,d);deep=max(deep,-d)
 }
 if(hole>n*.002)wrong.push(hole+' looks go through a wall');if(front>.075)wrong.push(`a stone stands out ${(front*100).toFixed(1)} cm`);if(deep>.1)wrong.push(`a joint is ${(deep*100).toFixed(1)} cm deep`)
 check('the stones stand where the wall is',wrong,`${n} looks, out ${(front*100).toFixed(1)} cm, in ${(deep*100).toFixed(1)} cm, on the average ${(sum/n*1000).toFixed(0)} mm`)
}
{
 // Colours are what the light reckons with: albedo, averaged over what one
 // sees. The pictures have a mean of one and do not change it.
 const wrong=[],more=[],sum={},A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3()
 for(const o of mine){const kind=/^Poles/.test(o.name)?'poles':/^Door .*door$/.test(o.name)?'doors':/^Floor (F.up|S.hill|S.view)/.test(o.name)?'boards':/^Slabs/.test(o.name)?'slabs':/^Floor/.test(o.name)?'earth':null;if(!kind)continue
  const P=o.geometry.attributes.position,K=o.geometry.attributes.color,s=sum[kind]??=[0,0],up=/boards|slabs|earth/.test(kind)
  for(let i=0;i<P.count;i+=3){A.fromBufferAttribute(P,i);B.fromBufferAttribute(P,i+1).sub(A);C.fromBufferAttribute(P,i+2).sub(A);B.cross(C);const S=B.length()/2;if(up&&B.y<S*1.2)continue;s[0]+=S;for(let k=i;k<i+3;k++)s[1]+=S/3*(.2126*K.getX(k)+.7152*K.getY(k)+.0722*K.getZ(k))}}
 sum['stone outside']=stone[0];sum['stone inside']=stone[1]
 const tone=k=>sum[k][1]/sum[k][0];for(const [k,want] of Object.entries({'stone outside':[.135,.2],'stone inside':[.1,.17],slabs:[.12,.2],doors:[.1,.17],boards:[.125,.25],poles:[.02,.06],earth:[.05,.12]})){const v=tone(k);more.push(`${k} ${v.toFixed(3)}`);if(!(v>=want[0]&&v<=want[1]))wrong.push(`${k} gives back ${v.toFixed(3)}, not ${want.join(' to ')}`)}
 if(tone('stone inside')<1.4*tone('earth'))wrong.push('stone is hardly lighter than the floor');if(tone('poles')>.5*tone('boards'))wrong.push('poles are hardly darker than boards')
 check('stone, wood and smoke lie well apart',wrong,more.join(', '))
}
{
 // From wherever one can stand, turned to twelve sides.
 const wrong=[],box=new T.Frustum(),M=new T.Matrix4(),S=new T.Sphere(),eyes=[],near=[]
 for(const h of homes)for(const [n,r] of Object.entries(found[h].rooms)){const [a,b,p,q]=r.box,y=found[h].floors[r.level]+1.6;for(const [x,z] of [[a+.35,b+.35],[p-.35,q-.35],[p-.35,b+.35],[a+.35,q-.35],[(a+p)/2,(b+q)/2]])eyes.push([h+' '+n,x,y,z])}
 for(const [x,z] of [[-1.3,1.2],[-1.2,-9.4],[-.9,-4],[2.2,2.4],[8,-6],[-9.2,-5],[-5,1.4],[2,-11],[-1.2,-1],[6,3],[-2.2,2.4],[5.5,-3.6],[22,41]])eyes.push([`${x} ${z}`,x,site.ground(x,z)+1.63,z])
 const c=w.camera;c.aspect=1.6;c.updateProjectionMatrix();for(const o of mine)o.geometry.boundingSphere||o.geometry.computeBoundingSphere()
 const put=(x,y,z,t)=>{c.position.set(x,y,z);c.rotation.set(-.15,t,0,'YXZ');c.updateMatrixWorld(true)}
 for(const [n,x,y,z] of eyes)for(let i=0;i<12;i++){put(x,y,z,i*PI/6);w.tick(0);put(x,y,z,i*PI/6);M.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);box.setFromProjectionMatrix(M);let t=0,k=0;for(const o of mine){let up=true;for(let p=o;p;p=p.parent)if(!p.visible)up=false;if(up&&box.intersectsSphere(S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld))){t+=drawn(o);k++}}near.push([t,k,n])}
 near.sort((a,b)=>b[0]-a[0]);const [t,k,n]=near[0];if(t>9e5)wrong.push(`${round(t)} triangles at ${n}`)
 const far=near.find(e=>e[2]==='22 41');check('both houses together are light enough to draw',wrong,`at most ${round(t/1e3)} thousand triangles in ${k} meshes, at ${n}; half of the looks under ${round(near[near.length>>1][0]/1e3)}; from afar ${round(far[0]/1e3)}`)
}
{
 // A phone gets the flat ones, and only their corners.
 const wrong=[];let corners=0,faces=0;for(const h of homes)for(const b of books(found,h).values()){const heap=new Heap(1024);for(const e of b.list)faces+=hew(heap,e,true).plain.length/3;corners+=heap.n}
 if(corners>128e3)wrong.push(corners+' corners')
 check('the walls for a phone',wrong,`${round(corners/1e3)} thousand corners, ${round(faces/1e3)} thousand triangles`)
}
{
 // Laid by and by. This PC is busy with other things, so the middle counts.
 const wrong=[],sort=all.sort((a,b)=>a-b),q=k=>sort[Math.floor((sort.length-1)*k)];if(q(.99)>8)wrong.push(`one step of the masons in a hundred takes ${q(.99).toFixed(1)} ms`)
 const g=world(null,{box:null}),t=[];g.tick(0);finish(g);for(let i=0;i<8;i++){g.store.deed(i%2?{by:1,do:'close',slot:'S.valley.hay'}:HAY);for(let k=0;k<14;k++){const a=performance.now();g.tick(1/60);t.push(performance.now()-a)}}g.dispose()
 t.sort((a,b)=>a-b);if(t[t.length*.9|0]>14)wrong.push(`one picture in ten takes ${t[t.length*.9|0].toFixed(1)} ms while a wall is changed`)
 check('the masons never hold up the picture',wrong,`steps ${q(.5).toFixed(2)} ms, one in a hundred over ${q(.99).toFixed(1)}, the longest ${q(1).toFixed(0)}; pictures while a wall changes ${t[t.length>>1].toFixed(1)} ms, one in ten over ${t[t.length*.9|0].toFixed(1)}`)
}
{
 // Lime ends under the roof, and a hole that lets light through is no square:
 // the outline that the light gets lies in its place and leaves corners out.
 const wrong=[],{wallHead}=await import('../src/site.js'),w=world(null,{box:null});w.tick(1/60);finish(w)
 const P=w.find('Old lime S.hill').geometry.attributes.position;let over=-9;for(let i=0;i<P.count;i++)if(P.getZ(i)>.004)over=max(over,P.getY(i)-wallHead(found.sole,P.getX(i),0))
 if(over>0)wrong.push(`lime sticks ${(over*100).toFixed(1)} cm out of the roof`)
 const full=[];w.scene.traverse(o=>{for(const q of o.userData.gaps||[]){let a=0;q.pts.forEach(([x,y],i)=>{const [u,v]=q.pts[(i+1)%q.pts.length];a+=(x*v-u*y)/2;if(abs(x-q.u)>q.w/2+.004||abs(y-q.v)>q.h/2+.02)wrong.push(q.id+': an outline outside of its hole')});full.push(abs(a)/q.w/q.h)}})
 if(full.length!==14||max(...full)>.97||min(...full)<.35)wrong.push(`${full.length} holes, ${full.map(v=>v.toFixed(2)).join(' ')} of their squares`)
 check('lime under the roof, and holes that nobody bored',wrong,`lime ends ${(-over*100).toFixed(0)} cm below the slabs, ${full.length} holes fill ${round(min(...full)*100)} to ${round(max(...full)*100)} % of their squares`);w.dispose()
}
done('The houses hold')
