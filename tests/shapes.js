// A tray of plain shapes for trying grips, built without the game's help.
(()=>{
 const mug=app.hands.get('green mug').root,mesh=mug.isMesh?mug:mug.getObjectByProperty('isMesh',true)
 let Geo=mesh.geometry.constructor;const Attr=mesh.geometry.attributes.position.constructor,Mesh=mesh.constructor
 while(new Geo().type!=='BufferGeometry')Geo=Object.getPrototypeOf(Geo)
 const Group=app.game.scene.constructor===Object?null:Object.getPrototypeOf(app.game.scene.constructor)
 const base=mesh.material.isMaterial?mesh.material:mesh.material[0],paint=c=>{const m=base.clone();m.map=null;m.vertexColors=false;m.side=2;m.color.set(c);return m}
 const make=(pos,idx,c,at=[0,0,0],turn=[0,0,0])=>{const g=new Geo();g.setAttribute('position',new Attr(new Float32Array(pos),3));g.setIndex(idx);g.computeVertexNormals();const m=new Mesh(g,paint(c));m.position.set(...at);m.rotation.set(...turn);m.castShadow=true;return m}
 const turned=(profile,c,at,turn,n=28)=>{const p=[],i=[];profile.forEach(([r,y])=>{for(let k=0;k<=n;k++)p.push(r*Math.cos(k/n*6.28319),y,r*Math.sin(k/n*6.28319))});for(let a=0;a<profile.length-1;a++)for(let k=0;k<n;k++){const q=a*(n+1)+k,w=q+n+1;i.push(q,w,q+1,w,w+1,q+1)}return make(p,i,c,at,turn)}
 const box=(w,h,d,c,at,turn)=>{const p=[],i=[],s=[[0,1,2],[1,2,0],[2,0,1]],e=[w/2,h/2,d/2];for(const [a,b,g] of s)for(const f of [-1,1]){const o=p.length/3;for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,0,0];v[a]=f*e[a];v[b]=x*e[b];v[g]=y*e[g];p.push(...v)}f>0?i.push(o,o+1,o+2,o,o+2,o+3):i.push(o,o+2,o+1,o,o+3,o+2)}return make(p,i,c,at,turn)}
 const ball=(r,c,at,sy=1,sx=1)=>{const m=turned(Array.from({length:15},(_,k)=>[r*Math.sin(k/14*Math.PI)+1e-5,-r*sy*Math.cos(k/14*Math.PI)]),c,at);m.scale.x=sx;return m}
 const Q=Math.PI/2,rod=(r,l,c,at,turn=[0,0,Q])=>turned([[1e-5,-l/2],[r,-l/2],[r,l/2],[1e-5,l/2]],c,at,turn,14)
 const S={
  apple:[[ball(.037,0xb23a28,[0,.036,0])],{material:'fruit',shape:'ball'}],
  coin:[[rod(.014,.0022,0xc99a3e,[0,.0011,0],[0,0,0])],{material:'brass'}],
  pencil:[[rod(.0038,.175,0xb23a28,[0,.004,0])],{material:'wood'}],
  spoon:[[rod(.006,.2,0xb07a45,[-.05,.008,0]),ball(.026,0xb07a45,[.075,.009,0],.35,1.3)],{material:'wood'}],
  stick:[[rod(.014,.7,0x6d4526,[0,.016,0])],{material:'bark'}],
  axe:[[rod(.015,.62,0xb07a45,[0,.31,0],[0,0,0]),box(.17,.075,.028,0x4a4d50,[.04,.6,0])],{material:'wood',mass:1.6}],
  plate:[[turned([[1e-5,.002],[.07,.002],[.085,.008],[.122,.017],[.123,.02],[.084,.013],[.07,.007],[1e-5,.007]],0xe7dcc4)],{material:'ceramic',shape:'can',mass:.5}],
  book:[[box(.15,.028,.21,0xb23a28,[0,.014,0])],{material:'paper',mass:.45}],
  loaf:[[ball(.075,0xb97a3a,[0,.06,0],.8,1.9)],{material:'bread',mass:.7}],
  bowl:[[turned([[1e-5,0],[.045,0],[.09,.04],[.115,.085],[.111,.086],[.085,.045],[.045,.013],[1e-5,.012]],0x4f7f79)],{material:'ceramic',mass:.6}],
  bottle:[[turned([[1e-5,0],[.036,0],[.038,.006],[.038,.17],[.03,.2],[.0145,.225],[.0135,.27],[.0165,.285],[1e-5,.286]],0x3a5a38)],{material:'glass',shape:'can',mass:.7}],
  crate:[[box(.42,.22,.3,0xb07a45,[0,.11,0])],{material:'wood',mass:3}],
  log:[[rod(.058,.45,0x6d4526,[0,.058,0])],{material:'bark',mass:2.4}]
 }
 window.tray=Object.keys(S)
 window.serve=(name,o={})=>{const g=new Group();g.name=name;g.add(...S[name][0].map(m=>m.clone()));g.position.set(4.6,.89,6.2);app.game.scene.add(g);const t=app.hands.spawn(g,{...S[name][1],...o});t.name=name;return t}
 return tray.length
})()
