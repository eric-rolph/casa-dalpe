import * as T from 'three'

// One continuous UV sheet for drawing. The two field-note pages use the
// same section, with a finer curl along the thumbed lower outside corners.
export function leafGeometry(width,height,side=0){
 const {sin,cos,exp,abs,PI}=Math
 const g=new T.PlaneGeometry(width,height,side?40:80,18),{uv,position:p}=g.attributes
 const color=new T.BufferAttribute(new Float32Array(p.count*3),3)
 for(let i=0;i<p.count;i++){
   const v=uv.getY(i),u=side?uv.getX(i):2*uv.getX(i)-1
   const direction=side||Math.sign(u)
   const x=side<0?1-u:abs(u)
   const corner=x**9*((1-v)**7+.44*v**9)
   const rise=.014*sin(PI*x**.56)+.002*sin(PI*x)*cos(PI*v)
   const fold=.004*(1-exp(-x*31))
   p.setZ(i,rise+fold+corner*(direction===1?.009:.004))
   const l=.98-.33*exp(-x*17)+.033*sin(x*6)+.007*cos(51*u+14*v)
   color.setXYZ(i,l,l*(1-.022*x),l*(1-.053*x))
 }
 g.setAttribute('color',color);g.computeVertexNormals()
 return g
}
export function notebook(r){
 const layer=r.layer,ink=document.createElement('canvas'),c=ink.getContext('2d',{willReadFrequently:true})
 ink.width=1280;ink.height=800
 const page=new T.CanvasTexture(ink);page.colorSpace=T.SRGBColorSpace;page.anisotropy=8
 const backing=r.group([5,.933,6.13]);backing.rotation.x=-Math.PI/2
 const notes=r.scene.getObjectByName('Old notebook')
 r.hide(notes)
 r.box(r.mat(0x6d3623),[0,0,-.028],[.802,.51,.043],.012,backing)
 const paper=r.mat(0xf4e9cd)
 r.box(paper,[0,0,-.01],[.772,.484,.02],.006,backing)
 const folds=r.mat(0xc6ae89),foreEdge=r.mat(0xfff0d1)
 for(let i=0;i<5;i++){
   r.box(i%2?folds:foreEdge,[.0004*Math.sin(i),0,-.0035*i],[.774+.002*Math.cos(i*2),.485+.001*Math.sin(i),.0024],.001,backing)
 }
 // A narrow woven ribbon marks the page. Its tail just catches the cover.
 const silk=r.mat(0x9f3521)
 r.box(silk,[.268,-.241,-.0045],[.016,.081,.0011],.0004,backing).rotation.z=.17
 const sheet=r.mesh(leafGeometry(.769,.48),r.mat(0xffffff,{map:page,vertexColors:true,roughness:.99,side:T.DoubleSide}),[0,0,.0022],backing)
 // Stacked top leaves follow the same arch. A little offset and a shadow
 // line here separate the page edges in the low-angle view.
 for(let j=1;j<=3;j++){
  const g=leafGeometry(.769+j*.001,.48+j*.002)
  const a=g.attributes.position
  for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)*(1-.21*j))
  g.computeVertexNormals()
  r.mesh(g,j===2?folds:foreEdge,[0,0,.0022-.00078*j],backing)
 }
 const pencil=r.group([0,0,.003],backing)
 const gum=r.group([0,0,0],backing)
 gum.visible=false
 gum.rotation.z=-.58
 r.box(r.mat(0xe7cfad),[0,.014,.0075],[.024,.05,.014],.004,gum)
 r.box(r.mat(0x315959),[0,.022,.0075],[.0245,.026,.015],.003,gum)
 for(const y of [.012,.032])r.box(r.mat(0xedc67e),[0,y,.015],[.022,.0015,.0005],.0001,gum)
 r.rod(0x303233,[0,0,0],[.007,.005,.007],.0008,.0023,pencil)
 r.rod(0xe5ba89,[.007,.005,.007],[.019,.014,.019],.0022,.005,pencil,6)
 r.rod(0xad4024,[.019,.014,.019],[.142,.104,.142],.005,.005,pencil,6)
 r.rod(0xefba6a,[.141,.103,.141],[.147,.108,.147],.0055,.0055,pencil,8)
 pencil.visible=false
 r.view([5,1.85,6.264],[5,.946,6.128],42)
 r.light([4.85,1.74,6.62],.41,1.5)
 layer.style.cursor='crosshair';layer.querySelector('footer').hidden=true
 layer.querySelector('small').textContent='SKETCHBOOK   /   '+String(r.level+1).padStart(2,'0')
 layer.insertAdjacentHTML('beforeend','<div class="pencils"><button aria-pressed="true">Pencil</button><button>Eraser</button><button>Undo</button><button>Closer</button><button>Notes</button><button>Save</button></div>')
 const bar=layer.querySelector('.pencils')
 bar.style.cssText='max-width:96vw;flex-wrap:wrap;justify-content:center;width:max-content;row-gap:4px'
 const [pen,rubber,undo,zoom,read,save]=layer.querySelectorAll('.pencils button')
 if(!notes)read.hidden=true
 if(innerWidth<650)for(const b of bar.children)b.style.cssText='font-size:12px;padding:9px 10px'
 const ray=new T.Raycaster(),mouse=new T.Vector2(),previous=[]
 let dragging=false,erasing=false,dirty=false,last,active=true
 const fill=()=>{c.fillStyle='#f7edda';c.fillRect(0,0,1280,800);page.needsUpdate=true}
 fill()
 if(r.sketch){
   const source=new Image()
   source.onload=()=>{if(!dirty&&active){c.drawImage(source,0,0,1280,800);page.needsUpdate=true}}
   source.src=r.sketch
 }
 function mode(erase){gum.visible=pencil.visible=false;erasing=erase;pen.setAttribute('aria-pressed',String(!erase));rubber.setAttribute('aria-pressed',String(erase))}
 pen.onclick=()=>mode(false);rubber.onclick=()=>mode(true)
 undo.onclick=()=>{if(previous.length){c.putImageData(previous.pop(),0,0);page.needsUpdate=true;r.sound('paper',.5)}}
 save.onclick=()=>{r.sound('paper',.76);r.finish(ink.toDataURL('image/png'))}
 let reading=false,focus=0
 const title=layer.querySelector('h2'),original=title.textContent
 function inspect(){
   const x=5+focus*(reading?.142:.192)
   const y=reading?.944:.946
   const height=focus?(reading?.743:.88):reading?.746:.904
   r.view([x,y+height,6.22],[x,y,6.13],focus?33:42,r.root,.29)
   zoom.textContent=focus===0?'Closer':focus<0?'Right page':'Both pages'
   zoom.setAttribute('aria-pressed',String(focus!==0))
   gum.visible=pencil.visible=false
   r.sound('paper',.36)
 }
 zoom.onclick=()=>{focus=focus===0?-1:focus<0?1:0;inspect()}
 layer.addEventListener('wheel',e=>{
   if(dragging||e.ctrlKey||!e.deltaY)return
   const next=e.deltaY>0?0:focus||(e.clientX<innerWidth/2?-1:1)
   if(next!==focus){focus=next;inspect()}
 },{passive:true})
 read.onclick=()=>{
   reading=!reading
   notes.visible=reading;backing.visible=!reading
   layer.style.cursor=reading?'default':'crosshair'
   for(const button of [pen,rubber,undo,save])button.hidden=reading
   read.textContent=reading?'Back to drawing':'Notes'
   title.textContent=reading?'Valle Maira':original
   r.game.renderer.shadowMap.needsUpdate=true
   inspect()
 }
 r.detailStatus=()=>({reading,focus})
 function trace(e){
   if(reading)return
   mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
   ray.setFromCamera(mouse,r.camera)
   const hit=ray.intersectObject(sheet)[0]
   pencil.visible=!!hit&&!erasing
   gum.visible=!!hit&&erasing
   if(!hit){last=null;return}
   const {x,y}=hit.uv
   const tool=erasing?gum:pencil
   tool.position.copy(backing.worldToLocal(hit.point))
   if(!dragging)return
   dirty=true
   const point=[x*1280,(1-y)*800];last??=point
   c.lineWidth=erasing?34:3.4+(e.pressure||.5)*2.6;c.strokeStyle=erasing?'#f7edda':'#34332ced'
   c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...last);c.lineTo(point[0]+.02,point[1]);c.stroke()
   if(Math.hypot(last[0]-point[0],last[1]-point[1])>1.5)r.sound('pencil',.38)
   last=point;page.needsUpdate=true
 }
 layer.onpointerdown=e=>{
   if(reading||e.target.closest('button'))return
   layer.setPointerCapture(e.pointerId);previous.push(c.getImageData(0,0,1280,800));if(previous.length>9)previous.shift()
   dragging=true;last=null;trace(e)
 }
 layer.onpointermove=trace
 layer.onpointercancel=layer.onpointerup=()=>{dragging=false}
 r.cleanup(()=>{active=false;page.dispose()})
}
