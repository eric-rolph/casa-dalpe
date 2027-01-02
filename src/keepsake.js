import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {PALETTES,FRAME_MAP,washPaper,renderStroke,rgbToHex} from './paintMedia.js'
export const artKey='casa-dalpe.together.v1'
export const colors=PALETTES[0].colors
export function loadArt(){
 try{
  const a=JSON.parse(localStorage.getItem(artKey))
  if(Array.isArray(a?.strokes)&&Array.isArray(a?.locks)){
   return {
    ...a,
    paper:a.paper||(a.blank?'plain':'hills'),
    palette:a.palette||'autumn',
    frameStyle:a.frameStyle||'larch',
    prompt:a.prompt||'',
    gallery:Array.isArray(a.gallery)?a.gallery:[]
   }
  }
 }catch{}
 return {strokes:[],locks:[0,0],place:'',blank:false,paper:'hills',palette:'autumn',frameStyle:'larch',prompt:'',gallery:[]}
}

let weaveBump=null
function getWeaveBump(){
 if(weaveBump)return weaveBump
 const n=64,data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const warp=((x+y)%4<2?14:0)+((x%2)?18:-10)
  const weft=((y%2)?16:-8)+Math.sin(x*1.3+y*.7)*6
  const v=Math.max(0,Math.min(255,Math.round(128+warp+weft)))
  const i=(y*n+x)*4;data[i]=data[i+1]=data[i+2]=v;data[i+3]=255
 }
 weaveBump=new T.DataTexture(data,n,n)
 weaveBump.wrapS=weaveBump.wrapT=T.RepeatWrapping
 weaveBump.repeat.set(6,4)
 weaveBump.needsUpdate=true
 return weaveBump
}

export function board(){
 const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=800
 const c=sheet.getContext('2d')
 const texture=new T.CanvasTexture(sheet)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4

 // Fast 320x200 cached pixel buffer for Palette Knife, Blending Sponge & Eyedropper
 const SW=320,SH=200
 const sCanvas=document.createElement('canvas');sCanvas.width=SW;sCanvas.height=SH
 const sCtx=sCanvas.getContext('2d',{willReadFrequently:true})
 let snap=null
 function refreshSnap(){
  try{
   sCtx.drawImage(sheet,0,0,SW,SH)
   snap=sCtx.getImageData(0,0,SW,SH).data
  }catch{}
 }
 function sample(x,y){
  if(!snap)refreshSnap()
  if(!snap)return null
  const sx=Math.max(0,Math.min(SW-1,Math.floor(x*.25)))
  const sy=Math.max(0,Math.min(SH-1,Math.floor(y*.25)))
  const i=(sy*SW+sx)*4
  const r=snap[i],g=snap[i+1],b=snap[i+2]
  return {rgb:[r,g,b],hex:rgbToHex(r,g,b)}
 }

 function paperOf(art){
  return art?.paper||(art?.blank?'plain':'hills')
 }
 // Keep prior local paintings pixel-compatible. Only new strokes carry nib=2 or nib=3.
 function render(s){
  renderStroke(c,s,colors,sample)
 }
 // Cache the dry painting only on the editable board. Redraw wet strokes
 // in creation order once per frame, even when fingers cross or lift apart.
 let dry,artwork,dirty=false
 const wet=new Set()
 function settle(){
  if(dry)dry.drawImage(sheet,0,0)
  refreshSnap()
  wet.clear()
 }
 function mark(s){wet.add(s);dirty=true}
 function flush(commit=false){
  if(!wet.size||(!dirty&&!commit))return
  c.drawImage(dry.canvas,0,0)
  for(const s of wet)render(s)
  if(commit)settle()
  stamp(artwork)
  dirty=false;texture.needsUpdate=true
 }
 function draw(art,editable=false){
  washPaper(c,paperOf(art))
  refreshSnap()
  for(const s of art.strokes)render(s)
  if(editable&&!dry){
   const base=document.createElement('canvas')
   base.width=sheet.width;base.height=sheet.height;dry=base.getContext('2d')
  }
  if(dry)settle()
  else refreshSnap()
  artwork=art;dirty=false;stamp(art);texture.needsUpdate=true
 }
 function stamp(art){
  if(art.trail?.length){
   // Print the path the players actually made, including shortcuts.
   c.save();c.translate(1131,692);c.rotate(-.052)
   c.fillStyle='#8f3427';c.strokeStyle='#fce4af';c.lineWidth=4
   c.beginPath();c.roundRect(0,0,120,82,9);c.fill()
   c.strokeRect(6,6,108,70)
   c.lineJoin='round';c.lineWidth=5;c.beginPath();c.moveTo(6,61)
   for(const cell of art.trail)c.lineTo(20+20*(cell%5),21+20*Math.floor(cell/5))
   c.lineTo(114,21);c.stroke();c.restore();texture.needsUpdate=true
  }
 }
 return {sheet,texture,draw,mark,flush,sample}
}
export function block(parent,mat,x,y,z,w,h,d,r=.004){
 const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat)
 parent.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true
 return o
}
export function mounting(game,place,texture,frameStyle='larch'){
 const root=new T.Group(),tent=place==='tent'
 if(tent){game.scene.add(root);root.position.set(6,1.55,1.101);root.scale.setScalar(.83)}
 else{
  game.scene.getObjectByName('Baita '+place).add(root)
  root.position.set(3.48,1.74,-1.49);root.rotation.y=-Math.PI/2
 }
 root.name='A painting for two'
 const st=FRAME_MAP[frameStyle]||FRAME_MAP.larch
 const dark=new T.MeshStandardMaterial({color:st.dark,roughness:.72})
 const oak=new T.MeshStandardMaterial({color:st.wood,roughness:.62})
 const trim=new T.MeshStandardMaterial({color:st.trim,metalness:.36,roughness:.38})
 const matBoard=new T.MeshStandardMaterial({color:0xf6ecd6,roughness:.96})
 // Lit woven canvas material so hung paintings catch sunlight and cabin lanterns
 const image=new T.MeshStandardMaterial({
  map:texture,
  color:0xffffff,
  emissive:0xfff6e5,
  emissiveMap:texture,
  emissiveIntensity:.24,
  roughness:.88,
  metalness:0,
  bumpMap:getWeaveBump(),
  bumpScale:.0018
 })
 const backing=new T.Mesh(new T.PlaneGeometry(.804,.504),matBoard)
 backing.position.z=.018;root.add(backing)
 const face=new T.Mesh(new T.PlaneGeometry(.80,.50),image)
 face.position.z=.02;root.add(face)
 block(root,dark,0,0,0,.887,.586,.032)
 for(let s of [-1,1]){
  block(root,oak,0,s*.273,.018,.887,.04,.024)
  block(root,oak,s*.422,0,.018,.04,.506,.024)
  block(root,trim,0,s*.252,.023,.811,.007,.009)
  block(root,trim,s*.402,0,.023,.007,.511,.009)
  for(let j of [-1,1])block(root,trim,j*.424,s*.273,.031,.013,.013,.007).rotation.z=.785
  if(!tent)block(root,dark,s*.281,.21,-.074,.04,.04,.12)
 }
 if(tent)block(root,dark,0,.21,-.058,.05,.055,.091)
 function setStyle(next='larch'){
  const cfg=FRAME_MAP[next]||FRAME_MAP.larch
  dark.color.setHex(cfg.dark)
  oak.color.setHex(cfg.wood)
  trim.color.setHex(cfg.trim)
  trim.metalness=next==='gilded'?.65:next==='chestnut'?.48:.34
  backing.visible=!!cfg.mat
  if(cfg.mat){face.scale.set(.86,.82,1);face.position.z=.021}
  else{face.scale.set(1,1,1);face.position.z=.02}
 }
 setStyle(frameStyle)
 root.userData.setStyle=setStyle
 root.updateWorldMatrix(true,true)
 return root
}
export function installArt(game){
 const a=loadArt().hung
 if(!['A','B','tent'].includes(a?.place))return ()=>{}
 const work=board();work.draw(a)
 const mount=mounting(game,a.place,work.texture,a.frameStyle||'larch')
 return ()=>{
  const farm=game.state.farm
  mount.visible=!farm||(a.place==='tent'?farm.camp>=2:farm.base[a.place]>=8)
 }
}
