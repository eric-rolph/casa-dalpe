// A few things to handle at the wall below the upper field, for a look at the
// hands in the browser. An expression, so that a test can hand it to the page
// as it is, and Node can try it first. It brings no classes of its own.
(({game,wall})=>{
 // The walker knows the height of a place. He goes there and comes back.
 const ground=(x,z)=>{const {walk}=game,{x:a,z:b,yaw,pitch,y:c}=walk.data;walk.place(x,z,0,0);const {y}=walk.data;walk.place(a,b,yaw,pitch,c);return y}
 const {scene,hands,camera,store}=game,find=f=>{let r;scene.traverse(o=>{if(!r&&o.isMesh&&f(o))r=o});return r},one=find(o=>o.material.isMeshStandardMaterial),Mesh=Object.getPrototypeOf(one.constructor)===Function.prototype||!one.isInstancedMesh?one.constructor:Object.getPrototypeOf(one.constructor)
 const Group=Object.getPrototypeOf(Mesh),V=camera.position.constructor,Q=camera.quaternion.constructor,G=Object.getPrototypeOf(one.geometry.constructor)===Function.prototype||one.geometry.type==='BufferGeometry'?one.geometry.constructor:Object.getPrototypeOf(one.geometry.constructor),A=find(o=>o.geometry.attributes.position.array instanceof Float32Array).geometry.attributes.position.constructor,Stuff=one.material.constructor
 const stuff=(color,o={})=>new Stuff({color,roughness:.85,...o}),wood=stuff(0xb98d5c),slate=stuff(0x747a7c,{flatShading:true}),clay=stuff(0xd9cfbd,{roughness:.4})
 const shape=l=>{const g=new G();g.setAttribute('position',new A(new Float32Array(l.flat(2)),3));g.computeVertexNormals();return g}
 // A closed plate from an outline, lying flat. And a turned thing from its side.
 const plate=(P,t,move=p=>p)=>{const l=[],n=P.length,low=P.map(([u,v])=>move([u,0,-v])),top=P.map(([u,v])=>move([u,t,-v]));for(let i=1;i<n-1;i++)l.push(top[0],top[i],top[i+1],low[0],low[i+1],low[i]);for(let i=0,k=n-1;i<n;k=i++)l.push(low[k],low[i],top[i],low[k],top[i],top[k]);return l}
 const turned=(side,n=28)=>{const l=[],p=([r,y],i)=>[r*Math.cos(i*2*Math.PI/n),y,-r*Math.sin(i*2*Math.PI/n)];for(let i=0;i<n;i++)for(let j=1;j<side.length;j++){const a=p(side[j-1],i),b=p(side[j-1],i+1),c=p(side[j],i+1),d=p(side[j],i);l.push(a,b,c,a,c,d)}return shape(l)}
 let seed=11;const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const crooked=(w,d)=>[[0,0],[.33,-.02],[.7,.01],[1,-.01],[1.02,.5],[.99,1],[.6,1.02],[.2,.99],[-.02,.6]].map(([u,v])=>[(u+.03*(dice()-.5))*w,(v+.03*(dice()-.5))*d])
 const {x,z}=wall,thing=(id,g,m,at,o)=>{const r=new Group(),b=new Mesh(g,m);b.castShadow=b.receiveShadow=true;r.add(b);r.name=id;scene.add(r);const was=store.thing(id),t=hands.loose(id,r,o);if(!was)hands.put(t,{x:at[0],y:ground(at[0],at[1]),z:at[1]},at[2]||0);return t}
 const cup=thing('try cup',turned([[0,0],[.034,0],[.036,.008],[.043,.09],[.039,.09],[.033,.012],[0,.01]]),clay,[x+.95,z-.35],{material:'ceramic',mass:.28,shape:'can',sort:'cup'})
 const plank=thing('try plank',shape(plate([[-1.1,-.09],[1.1,-.09],[1.1,.09],[-1.1,.09]],.028)),wood,[x+1.15,z+.9,1.4],{material:'wood',mass:5,sort:'plank'})
 // And one that nobody carries alone.
 const big=thing('try big',shape(plate(crooked(1.05,.8),.06,([a,b,d])=>[a-.5,b,d+.4])),slate,[x+3.6,z+1.4],{material:'slate',mass:140,sort:'slab'})
 // Twelve slabs in one mesh, laid like the corner of a roof.
 const at=[],slabs=[],c=Math.cos(.42),s=Math.sin(.42),t0=new V(x+.6,0,z-2.1)
 t0.y=Math.max(...[[0,0],[1.6,0],[0,-1.2],[1.6,-1.2]].map(([a,b])=>ground(t0.x+a,t0.z+b)))+.1
 for(let r=0;r<3;r++)for(let k=0;k<4;k++){const t=.028+.008*dice(),p=crooked(.4,.56),l=plate(p,t,([a,b,d])=>{const v=-d+r*.36,h=b+r*.004+(3-r)*.001;return [a+k*.41+(r%2)*.06,h*c+v*s+.036*(r>0)*r,-(v*c-h*s)]}),n=slabs.length;let area=0;for(let i=0;i<9;i++){const a=p[i],b=p[(i+1)%9];area+=(a[0]*b[1]-b[0]*a[1])/2}slabs.push({n,from:at.length,count:l.length,mass:area*t*2750});at.push(...l)}
 const roof=new Mesh(shape(at),slate);roof.name='try roof';roof.position.copy(t0);roof.castShadow=roof.receiveShadow=true;Object.assign(roof.userData,{solid:true,surface:'slate'});scene.add(roof);roof.updateMatrixWorld(true)
 const piece=n=>({id:'try roof slab '+n,mesh:roof,from:slabs[n].from,count:slabs[n].count,mass:slabs[n].mass,sort:'slab'})
 for(const {n} of slabs)if(hands.away(piece(n).id))hands.lend(piece(n))
 // And a heap of twelve more.
 const kinds=[0,1,2,3].map(i=>{const m=new Mesh(shape(plate(crooked(.52-.03*i,.38),.03+.004*i,([a,b,d])=>[a-.25,b,d+.19])),slate);return m}),hx=x+2.2,hz=z+.2,rows=[];let y=0
 const likes=n=>hands.likeness({id:'kind',mesh:kinds[n%4],material:'slate'})
 for(let n=0;n<12;n++){const l=likes(n),h=Math.max(...l.verts.map(v=>v.y))-Math.min(...l.verts.map(v=>v.y)),a=.05*(dice()-.5)+(n%2)*Math.PI;rows.push([n,.015*(dice()-.5),y-Math.min(...l.verts.map(v=>v.y)),.015*(dice()-.5),0,Math.sin(a/2),0,Math.cos(a/2)]);y+=h+.001}
 const foot=Math.max(...[[-.25,-.18],[.25,-.18],[-.25,.18],[.25,.18]].map(([a,b])=>ground(hx+a,hz+b)))+.002,heap=hands.stack('try heap',{at:new V(hx,foot,hz),rows,likes,name:'try slab ',kind:'slab'})
 hands.sync()
 const mid=t=>t.box.getCenter(new V()).applyMatrix4(t.root.matrixWorld),on=p=>{const q=new V().copy(p).project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
 const look=(ex,ez,p)=>{const y=ground(ex,ez),e=new V(ex,y+1.62,ez),d=new V().copy(p).sub(e);game.walk.place(ex,ez,Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z)),y)}
 const eyes={x:x+2.2,z:z-.2},face=p=>look(eyes.x,eyes.z,p),home=hands.likeness.length?hands.likeness(piece(5)).p:null
 return {cup,plank,big,roof,heap,hands,piece,mid,on,look,face,eyes,home,wall:h=>new V(x,ground(x+.3,z)+h,z),grass:(a,b)=>new V(x+a,ground(x+a,z+b),z+b),at:id=>on(mid(hands.get(id))),
  state:id=>{const t=hands.get(id),l=store.thing(id);return {p:t?.root.position.toArray(),q:t?.root.quaternion.toArray(),held:hands.held===t,state:l?.state,still:!t?.body||t.body.isSleeping()||t.body.isFixed(),rows:l?.keep?.rows?.length}}}
})
