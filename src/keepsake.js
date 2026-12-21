import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export const artKey='casa-dalpe.together.v1'
export const colors=['#255963','#628554','#357ca9','#9b4633','#cc832c','#5b3240','#f9e7bc','#363738']
export function loadArt(){
 try{
  const a=JSON.parse(localStorage.getItem(artKey))
  if(Array.isArray(a?.strokes)&&Array.isArray(a?.locks))return a
 }catch{}
 return {strokes:[],locks:[0,0],place:'',blank:false}
}
export function board(){
 const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=800
 const c=sheet.getContext('2d')
 const texture=new T.CanvasTexture(sheet)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 // An unfinished mountain wash. The foreground is deliberately left open.
 function wash(blank){
  let seed=51
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.globalAlpha=1;c.fillStyle='#f5e6c5';c.fillRect(0,0,1280,800)
  if(!blank){
   const fade=c.createLinearGradient(0,0,0,480)
   fade.addColorStop(0,'#97bcc2');fade.addColorStop(.7,'#f6d5a0');fade.addColorStop(1,'#f6deb3')
   c.fillStyle=fade;c.fillRect(0,0,1280,520)
   c.fillStyle='#ffefa6';c.beginPath();c.arc(864,184,68,0,Math.PI*2);c.fill()
   for(let i=0;i<360;i++){
    c.fillStyle='rgba(255,243,212,.12)'
    c.fillRect(rnd()*1280,rnd()*412,25+170*rnd(),1+rnd()*3)
   }
   function hill(points,col,bottom=800){
    c.beginPath();c.moveTo(0,bottom)
    for(let i=0;i<points.length-1;i++){
     const [x,y]=points[i],[X,Y]=points[i+1]
     for(let j=0;j<25;j++)c.lineTo(x+(X-x)*j/25,y+(Y-y)*j/25+(rnd()-.5)*9)
    }
    c.lineTo(...points.at(-1));c.lineTo(points.at(-1)[0],bottom);c.closePath()
    c.fillStyle=col;c.fill()
   }
   hill([[0,262],[140,341],[244,270],[318,305],[507,133],[584,214],[619,202],[840,360],[982,245],[1038,267],[1180,162],[1280,249]],'#a59991')
   hill([[0,217],[138,269],[241,186],[309,251],[401,339],[514,250],[621,351],[780,412],[970,318],[1070,337],[1280,236]],'#7c8582')
   const facet=(p,a,b,color)=>{c.beginPath();c.moveTo(...p);c.lineTo(...a);c.lineTo(...b);c.fillStyle=color;c.fill()}
   for(const [x,y,w] of [[507,133,79],[241,186,117],[1180,162,90],[514,250,92]]){
    facet([x,y],[x+w*.43,y+w*.5],[x+w*.94,y+w*1.26],'#f9d7a0')
    facet([x,y],[x-39,y+42],[x-8,y+21],'#ead8bb')
    facet([x,y],[x-8,y+43],[x+14,y+21],'#fff0cd')
   }
   hill([[0,286],[117,329],[314,389],[473,488],[598,527],[780,479],[942,418],[1127,401],[1280,339]],'#506e6b')
   hill([[0,454],[205,480],[491,566],[790,554],[993,482],[1280,450]],'#bf9e6d')
   hill([[0,520],[270,558],[473,594],[732,603],[964,554],[1280,515]],'#e3c88c')
   for(let i=0;i<70;i++){
    const x=rnd()*1280,k=Math.abs(x-655)/635
    if(k<.59)continue
    const y=720-170*k+rnd()*55,h=(40+120*rnd())*k
    c.fillStyle='#725844';c.fillRect(x-1,y-h,3,h)
    for(let j=0;j<18;j++){
     const a=(.13+j/24)*h
     facet([x,y-h+a*.71],[x+a*(rnd()*.09+.13),y-h+a],[x-a*(rnd()*.1+.12),y-h+.945*a],['#405e54','#be792c','#8f5637'][i%3])
    }
   }
  }
  for(let n=0;n<39000;n++){
   c.fillStyle=n%2?'rgba(255,249,232,.12)':'rgba(91,65,42,.07)'
   c.fillRect(rnd()*1280,rnd()*800,rnd()*5+1,rnd()*1.2+.6)
  }
  for(let j=0;j<800;j+=4){c.fillStyle='#fdf4e811';c.fillRect(0,j,1280,1)}
  texture.needsUpdate=true
 }
 function legacyMark(stroke,i){
  const [x,y]=stroke.p[i],[u,v]=stroke.p[Math.max(0,i-1)],w=stroke.width
  const push=j=>Math.max(.27,Math.min(1,.49+(stroke.p[j][2]??.5)*.94))*(.63+.37*Math.min(1,j*.45))*(.91+.09*Math.cos(j*.56))
  const pressure=push(i),last=push(Math.max(0,i-1))
  c.globalAlpha=.51;c.fillStyle=c.strokeStyle=colors[stroke.ink]
  c.lineWidth=w*pressure*.83;c.lineCap='round';c.lineJoin='round'
  if(i===0){c.beginPath();c.arc(x,y,w*.27,0,2*Math.PI);c.fill()}
  else{
   c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke()
   // The brush is a bundle of independently offset hairs. Retain offsets
   // across segments so pressure changes don't leave scalloped edges.
   for(let j=0;j<24;j++){
    const a=Math.sin(17*j)*w*.54,b=Math.cos(23*j)*w*.48
    c.globalAlpha=.15+.12*Math.sin(j*8+i*.4)
    c.lineWidth=.6+w*(.046+.024*Math.cos(j))
    c.beginPath();c.moveTo(u+a*last,v+b*last);c.lineTo(x+a*pressure,y+b*pressure);c.stroke()
   }
  }
  c.globalAlpha=1;texture.needsUpdate=true
 }
 // One continuous ribbon per pigment layer keeps opacity independent of
 // pointer-event frequency. Sample the quadratic through successive midpoints.
 function brush(s){
  const p=s.p,w=s.width,color=colors[s.ink]
  if(!p.length)return
  c.save();c.fillStyle=color
  if(p.length===1){
   const [x,y,force]=p[0],r=w*(.18+.31*force)
   c.globalAlpha=.71;c.beginPath();c.ellipse(x,y,r,r*.79,-.45,0,Math.PI*2);c.fill()
   c.restore();return
  }
  const path=[]
  let length=0
  function add(x,y,pressure){
   const prev=path.at(-1)
   if(prev){
    const d=Math.hypot(x-prev.x,y-prev.y)
    if(d<.1)return
    length+=d
   }
   path.push({x,y,pressure,d:length})
  }
  add(...p[0])
  for(let j=0;j<p.length;j++){
   const a=p[j-1]||p[j],b=p[j],e=p[j+1]||p[j]
   const steps=Math.max(2,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])/11))
   for(let i=1;i<=steps;i++){
    const t=i/steps,u=(1-t)**2*.5,v=t*t*.5,m=1-u-v
    add(u*a[0]+m*b[0]+v*e[0],u*a[1]+m*b[1]+v*e[1],u*a[2]+m*b[2]+v*e[2])
   }
  }
  const phase=p[0][0]*.31+p[0][1]*.17
  for(let i=0;i<path.length;i++){
   const q=path[i],a=path[i-1]||q,b=path[i+1]||q
   const x=b.x-a.x,y=b.y-a.y,k=Math.hypot(x,y)||1
   const start=Math.min(1,q.d/(w*.72)),end=Math.min(1,(length-q.d)/(w*1.12))
   const spread=.31+.69*Math.sqrt(start*(2-start))
   const lift=.08+.92*Math.sqrt(end)
   q.r=w*(.135+.55*q.pressure)*spread*lift
   q.nx=-y/k*q.r;q.ny=x/k*q.r
   q.flex=Math.sin(phase+q.d*.12)*.025+Math.sin(phase+q.d*.31)*.015
  }
  function ribbon(lo,hi,opacity){
   c.globalAlpha=opacity;c.beginPath()
   for(const q of path){
    const a=lo+q.flex
    c.lineTo(q.x+a*q.nx,q.y+a*q.ny)
   }
   for(let i=path.length-1;i>=0;i--){
    const q=path[i],a=hi-q.flex
    c.lineTo(q.x+a*q.nx,q.y+a*q.ny)
   }
   c.closePath();c.fill()
  }
  ribbon(-.91,.86,.62)
  ribbon(-.76,.31,.18)
  ribbon(.43,.96,.31)
  ribbon(-1.01,-.88,.37)
  ribbon(-1.12,-1.06,.25)
  ribbon(.99,1.08,.32)
  ribbon(-.52,-.43,.23)
  ribbon(.12,.23,.27)
  c.restore()
 }
 // Keep prior local paintings pixel-compatible. Only new strokes carry nib=2.
 function render(s){
  if(s.nib===2)brush(s)
  else for(let i=0;i<s.p.length;i++)legacyMark(s,i)
 }
 // Cache the dry painting only on the editable board. Redraw wet strokes
 // in creation order once per frame, even when fingers cross or lift apart.
 let dry,artwork,dirty=false
 const wet=new Set()
 function settle(){
  dry.drawImage(sheet,0,0)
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
  wash(art.blank)
  for(const s of art.strokes)render(s)
  if(editable&&!dry){
   const base=document.createElement('canvas')
   base.width=sheet.width;base.height=sheet.height;dry=base.getContext('2d')
  }
  if(dry)settle()
  artwork=art;dirty=false;stamp(art)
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
 return {sheet,texture,draw,mark,flush}
}
export function block(parent,mat,x,y,z,w,h,d,r=.004){
 const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),mat)
 parent.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true
 return o
}
export function mounting(game,place,texture){
 const root=new T.Group(),tent=place==='tent'
 if(tent){game.scene.add(root);root.position.set(6,1.55,1.101);root.scale.setScalar(.83)}
 else{
  game.scene.getObjectByName('Baita '+place).add(root)
  root.position.set(3.48,1.74,-1.49);root.rotation.y=-Math.PI/2
 }
 root.name='A painting for two'
 const dark=new T.MeshStandardMaterial({color:0x58331e}),oak=new T.MeshStandardMaterial({color:0x986242})
 const trim=new T.MeshStandardMaterial({color:0xdba659,metalness:.27,roughness:.43})
 const image=new T.MeshBasicMaterial({map:texture,color:0xfaf1df})
 const face=new T.Mesh(new T.PlaneGeometry(.80,.50),image);face.position.z=.019;root.add(face)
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
 root.updateWorldMatrix(true,true)
 return root
}
export function installArt(game){
 const a=loadArt().hung
 if(!['A','B','tent'].includes(a?.place))return ()=>{}
 const work=board();work.draw(a)
 const mount=mounting(game,a.place,work.texture)
 return ()=>{
  const farm=game.state.farm
  mount.visible=!farm||(a.place==='tent'?farm.camp>=2:farm.base[a.place]>=8)
 }
}
