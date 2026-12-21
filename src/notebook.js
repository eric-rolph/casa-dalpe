import * as T from 'three'
export function notebook(r){
 const layer=r.layer,ink=document.createElement('canvas'),c=ink.getContext('2d',{willReadFrequently:true})
 ink.width=1280;ink.height=800
 const page=new T.CanvasTexture(ink);page.colorSpace=T.SRGBColorSpace;page.anisotropy=8
 const backing=r.group([5,.961,6.13]);backing.rotation.x=-Math.PI/2
 r.hide(r.scene.getObjectByName('Old notebook'))
 r.box(r.mat(0x6d3623),[0,0,-.028],[.802,.51,.043],.012,backing)
 const paper=r.mat(0xf4e9cd)
 r.box(paper,[0,0,-.01],[.772,.484,.02],.006,backing)
 const sheet=r.mesh(new T.PlaneGeometry(.768,.48),r.mat(0xffffff,{map:page,roughness:.99}),[0,0,.001],backing)
 const pencil=r.group([0,0,.003],backing)
 r.rod(0x303233,[0,0,0],[.007,.005,.007],.0008,.0023,pencil)
 r.rod(0xe5ba89,[.007,.005,.007],[.019,.014,.019],.0022,.005,pencil,6)
 r.rod(0xad4024,[.019,.014,.019],[.142,.104,.142],.005,.005,pencil,6)
 r.rod(0xefba6a,[.141,.103,.141],[.147,.108,.147],.0055,.0055,pencil,8)
 r.view([5,1.85,6.264],[5,.96,6.128],42)
 r.light([4.85,1.74,6.62],.41,1.5)
 layer.style.cursor='crosshair';layer.querySelector('footer').hidden=true
 layer.querySelector('small').textContent='SKETCHBOOK   /   '+String(r.level+1).padStart(2,'0')
 layer.insertAdjacentHTML('beforeend','<div class="pencils"><button aria-pressed="true">Pencil</button><button>Eraser</button><button>Undo</button><button>Save</button></div>')
 const [pen,rubber,undo,save]=layer.querySelectorAll('.pencils button')
 const ray=new T.Raycaster(),mouse=new T.Vector2(),previous=[]
 let dragging=false,erasing=false,dirty=false,last,active=true
 const fill=()=>{c.fillStyle='#f7edda';c.fillRect(0,0,1280,800);page.needsUpdate=true}
 fill()
 if(r.sketch){
   const source=new Image()
   source.onload=()=>{if(!dirty&&active){c.drawImage(source,0,0,1280,800);page.needsUpdate=true}}
   source.src=r.sketch
 }
 function mode(erase){erasing=erase;pen.setAttribute('aria-pressed',String(!erase));rubber.setAttribute('aria-pressed',String(erase))}
 pen.onclick=()=>mode(false);rubber.onclick=()=>mode(true)
 undo.onclick=()=>{if(previous.length){c.putImageData(previous.pop(),0,0);page.needsUpdate=true;r.sound('paper',.5)}}
 save.onclick=()=>{r.sound('paper',.76);r.finish(ink.toDataURL('image/png'))}
 function trace(e){
   mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
   ray.setFromCamera(mouse,r.camera)
   const hit=ray.intersectObject(sheet)[0]
   pencil.visible=!!hit
   if(!hit){last=null;return}
   const {x,y}=hit.uv;pencil.position.set(.768*(x-.5),.48*(y-.5),.002)
   if(!dragging)return
   dirty=true
   const point=[x*1280,(1-y)*800];last??=point
   c.lineWidth=erasing?34:3.4+(e.pressure||.5)*2.6;c.strokeStyle=erasing?'#f7edda':'#34332ced'
   c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(...last);c.lineTo(point[0]+.02,point[1]);c.stroke()
   if(Math.hypot(last[0]-point[0],last[1]-point[1])>1.5)r.sound('pencil',.38)
   last=point;page.needsUpdate=true
 }
 layer.onpointerdown=e=>{
   if(e.target.closest('button'))return
   layer.setPointerCapture(e.pointerId);previous.push(c.getImageData(0,0,1280,800));if(previous.length>9)previous.shift()
   dragging=true;last=null;trace(e)
 }
 layer.onpointermove=trace
 layer.onpointercancel=layer.onpointerup=()=>{dragging=false}
 r.cleanup(()=>{active=false;page.dispose()})
}
