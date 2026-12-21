// The drill jig lies on the front lip of the workshop bench. The drawbored
// tongue is offset by 9 mm, so driving the pin closes the shoulder joint.
import * as T from 'three'

export function treenail(r){
 const {group,box,rod,mesh,wood,metal}=r
 const cabin=r.scene.getObjectByName('Baita B'),site=group()
 site.position.copy(cabin.position);site.quaternion.copy(cabin.quaternion)
 const bench=group([-2.93,.989,-1.542],site)
 const oak=wood(0xb67e47),larch=wood(0xd09e66),heart=wood(0x733e24),sap=wood(0xedbd75)
 const iron=metal(0x565259),brass=metal(0xca9246),dark=wood(0x38241a)
 const {cos,sin,PI}=Math
 const x=-.135,z=.029
 const shade=(parent,x,z,w,d)=>{
   const m=new T.MeshBasicMaterial({transparent:true,opacity:.32,depthWrite:false,color:0x331805})
   r.cleanup(()=>m.dispose())
   const o=mesh(new T.PlaneGeometry(w,d),m,[x,.0013,z],parent)
   o.rotation.x=-PI/2
   return o
 }
 shade(bench,x,z,.188,.321)
 const clamp=t=>Math.min(1,Math.max(t,0))
 const at=(y)=>[x,y,z]
 const axis=(m,a,b,w,v=w,parent=bench)=>rod(m,a,b,w,v,parent,14)
 const origin=[0,0,0]
 r.view([.056,.595,.846],[.014,.129,.04],43,bench,.26)
 r.light([-.21,.537,.365],.71,1.3,bench)
 // Extruded cheeks keep the socket visible from the side as the rail slides in.
 function bored(parent,m,center,y,w,h,d,offset){
  const shape=new T.Shape(),b=w/2,c=d/2
  shape.moveTo(-b,-c);shape.lineTo(b,-c);shape.lineTo(b,c);shape.lineTo(-b,c);shape.closePath()
  const hole=new T.Path()
  hole.absarc(offset,0,.0167,0,2*PI,true);shape.holes.push(hole)
  const g=new T.ExtrudeGeometry(shape,{depth:h-.003,bevelSize:.0014,bevelThickness:.0015,bevelSegments:1,curveSegments:12})
  g.rotateX(-PI/2)
  const {position,uv}=g.attributes
  for(let i=0;i<uv.count;i++){
   const X=position.getX(i),Y=position.getY(i),Z=position.getZ(i)
   uv.setXY(i,.48+X*3,.48+Z*(.88/d)+Y*.75)
  }
  mesh(g,m,[center,y+.0015,z],parent)
 }
 bored(bench,oak,x,0,.178,.035,.307,0)
 bored(bench,oak,x,.074,.178,.035,.307,0)
 for(const s of [-1,1]){
  box(oak,[x,.0545,z+s*.103],[.178,.039,.101],.0017,bench)
  for(const n of [-1,1])box(heart,[x+.026*n,.1093,z+.111*s],[.002,.001,.051],.0003,bench)
 }
 box(heart,[x-.079,.0545,z],[.02,.039,.105],.001,bench)
 const rail=group([.161,0,0],bench)
 shade(rail,.115,z,.24,.155)
 box(larch,[.115,.0545,z],[.23,.108,.148],.0035,rail)
 bored(rail,sap,-.075,.036,.15,.037,.098,-.014)
 for(const p of [.016,.024,.162])box(heart,[p,.108,z],[.002,.0015,.142],.0003,rail)
 // The original wood plug descends under the spiral auger, exposing the bore.
 const core=axis(oak,at(.075),at(.109),.0165)
 const auger=group(at(.11),bench)
 axis(iron,origin,[0,.131,0],.009,.009,auger)
 const helix=[]
 for(let i=0;i<=58;i++){
  const a=PI*i/7
  helix.push(new T.Vector3(.011*cos(a),.001+i*.00145,.011*sin(a)))
 }
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(helix),58,.0047,5,false),iron,origin,auger)
 axis(brass,[0,.123,0],[0,.158,0],.019,.023,auger)
 axis(heart,[-.127,.162,0],[.127,.162,0],.018,.018,auger)
 for(let s of [-1,1]){
  axis(oak,[s*.055,.162,0],[s*.134,.162,0],.025,.022,auger)
  axis(brass,[s*.05,.162,0],[s*.057,.162,0],.024,.025,auger)
 }
 // Loose chips fan out on the timber as each cutting edge passes.
 const chips=Array.from({length:19},(_,i)=>{
  const a=i*2.4,d=.035+.032*(i%5)/4
  const o=box(i%2?oak:sap,origin,[.009,.0024,.005],.0007,bench)
  o.rotation.y=a
  return p=>{
   const t=clamp((p-.031*i)*3.25)
   o.visible=t>0
   o.position.set(x+d*cos(a)*t,.111+.037*sin(t*PI),z+d*sin(a)*t)
   o.rotation.z=PI*t
  }
 })
 const start=[.153,.02,.174],peg=group(start,bench)
 const pegShade=shade(bench,start[0],start[2],.126,.033)
 peg.rotation.z=-PI/2
 axis(sap,[0,-.057,0],[0,.057,0],.013,.016,peg)
 axis(oak,[0,.057,0],[0,.058,0],.016,.015,peg)
 const facets=[]
 for(let s of [-1,1])facets.push(box(larch,[s*.013,0,0],[.009,.111,.023],.001,peg))
 const knife=group(origin,bench)
 box(iron,origin,[.019,.017,.083],.003,knife)
 for(let s of [-1,1]){
  axis(brass,[0,0,s*.04],[0,.014,s*.056],.007,.009,knife)
  axis(heart,[0,.014,s*.056],[0,.036,s*.096],.012,.015,knife)
 }
 knife.visible=false
 const curls=[]
 for(let j=0;j<3;j++){
  const points=[]
  for(let i=0;i<=30;i++){
   const a=i*.395,radius=.021-.00051*i
   points.push(new T.Vector3(-radius*sin(a),radius*cos(a),i*.00049))
  }
  const geo=new T.TubeGeometry(new T.CatmullRomCurve3(points),30,.0019,5,false)
  const curl=mesh(geo,j===1?larch:sap,origin,bench)
  curl.visible=false;curl.scale.z=1.85
  curls.push(curl)
 }
 const mallet=group(origin,bench)
 box(heart,[0,.046,0],[.082,.09,.073],.007,mallet)
 for(let y of [.008,.086])box(oak,[0,y,0],[.087,.014,.078],.003,mallet)
 axis(larch,[0,.042,0],[.209,.071,.087],.012,.016,mallet)
 axis(brass,[.101,.056,.042],[.112,.057,.047],.015,.015,mallet)
 mallet.visible=false
 const actions=[
  {hint:'Turn the auger through the oak cheek',mode:'turn',turns:1.42,from:at(.226),surface:'gutter',fx:'chisel',move(p){
   auger.rotation.y=3*PI*p
   auger.position.y=.11-.061*clamp(p/.78)+.113*clamp((p-.78)/.22)
   core.position.y=.092-.052*p;core.visible=p<.86;auger.visible=p<1
   for(const chip of chips)chip(p)
  }},
  {hint:'Slide the tenon into the open mortise',mode:'place',from:[.149,.073,z],to:at(.109),fx:'wood',move(p,d){
   rail.position.x=.161-.198*p
   const lift=clamp((.21-p)/.21)
   rail.position.z=lift*Math.max(-.03,Math.min(.03,d?.z||0))
   rail.position.y=.006*sin(PI*p)*lift
  }},
  {hint:'Draw the knife back and forth to taper the oak pin',mode:'scrub',passes:3,from:[.226,.045,.174],to:[.08,.045,.174],surface:'gutter',fx:'chisel',move(p){
   knife.visible=p<1
   const travel=Math.abs((p*3%2)-1)
   knife.position.set(.08+.146*travel,.043-.006*p,.174)
   peg.rotation.x=2*PI*p
   for(const f of facets){f.scale.x=1-p;f.visible=p<1}
   curls.forEach((curl,i)=>{
    const t=clamp(p*3-i),u=clamp((t-.59)/.41)
    curl.visible=t>0
    curl.geometry.setDrawRange(0,Math.floor(t*30)*30)
    curl.position.set(.09+.127*(i%2? t:1-t)+(i-1)*.078*u,.058-.034*u+.02*sin(u*PI),.173+.023*u)
   })
  }},
  {hint:'Lift the pin and settle its point in the hole',mode:'place',from:start,to:at(.11),fx:'pin',move(p,d){
   pegShade.material.opacity=.32*(1-p)
   peg.position.set(start[0]+(x-start[0])*p,.02+.128*p+.119*sin(PI*p),start[2]+(z-start[2])*p)
   if(d)peg.position.add(d)
   peg.rotation.z=(p-1)*PI/2
  }},
  {hint:'Tap the pin home and watch the shoulder close',from:at(.339),to:at(.156),fx:'wood',seconds:.92,move(p){
   const drive=clamp((p-.52)/.48)
   mallet.visible=p<1
   mallet.position.set(x,.206+.1*(1-clamp(p/.52))-.088*drive,z)
   mallet.rotation.z=.18*(1-p)
   rail.position.x=-.037-.009*drive
   peg.position.y=.148-.088*drive
  }}
 ]
 r.total=actions.length
 function next(){
  if(actions.length)return r.step({parent:bench,surface:'beam',resumeDrag:true,seconds:1.38,...actions.shift(),done:next})
  r.earn()
  r.hint('A snug joint, held by a single oak pin.')
  r.tween(1.15,null,()=>r.finish())
 }
 next()
}
