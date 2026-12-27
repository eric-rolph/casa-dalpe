import * as T from 'three'

// How a hand tells you what it can do, without a word on the screen. The
// cursor changes shape, the thing catches a little light along its edges,
// and E shows a small drawing when there is something more to try.
const line=(d,extra='')=>`<g fill='#f6e9cf' stroke='#1d2721' stroke-width='1.7' stroke-linejoin='round' stroke-linecap='round'><path d='${d}'/>${extra}</g>`
const hands={
 // An open palm over something loose.
 open:line('M9 27c-3-3-5-6-6.500-9.500-.8-2 1.700-3.200 2.900-1.500L8 19V7.500c0-2.200 3-2.200 3 0V14l.6-9c.1-2.200 3.100-2.100 3.100 0l.2 9 1.300-8c.4-2.100 3.200-1.700 3 .4L18.500 15l1.700-5c.7-2 3.400-1.200 2.900.9L21.500 20c-.6 3-1.700 5-2.500 7Z'),
 fist:line('M9 26c-2.500-2.500-4-5-4.300-7.500-.3-2 .8-3 2.300-3l.4-2.500c.4-1.800 2.900-1.700 3 .1.500-1.900 3-1.900 3.200 0 .6-1.700 3-1.500 3.100.4.700-1.400 2.900-1 2.800.9L21 19c-.3 3-1.200 5-2 7Z','<path d="M10.400 13.500v3M13.600 13.300v3M16.700 13.700v3" fill="none"/>'),
 // A flat hand against a door.
 push:line('M7 26 4.500 18c-.5-1.800 1.800-2.500 2.600-.9L8 19V8c0-1.900 2.600-1.900 2.600 0v6V6c0-1.900 2.700-1.900 2.700 0v8l.2-7c0-1.900 2.600-1.800 2.600 0v8l.5-4c.3-1.800 2.600-1.500 2.500.3L18.700 20l-1.500 6Z','<path d="M23 12h5m-2.200-2.500L28.500 12l-2.700 2.500" fill="none" stroke="#f6e9cf" stroke-width="2"/>'),
 turn:line('M9 24c-2-2-3.500-4-4-6.500-.3-1.800 1.600-2.500 2.600-1L9 18l.5-8c.1-1.900 2.700-1.800 2.700.1l.1 5 .6-3c.4-1.700 2.800-1.300 2.600.5l.8-.9c1.200-1 2.600.2 2 1.700L17 19l-1 5Z','<path d="M21 5a10 10 0 0 1 3 11m0 0-2.800-1.600M24 16l1.700-2.700" fill="none" stroke="#f6e9cf" stroke-width="2"/>'),
 // One fingertip for buttons, strings and noses.
 tap:line('M9 27c-2-2-4-5-5-7.500-.6-1.700 1.200-2.700 2.500-1.300L9 20.500V6c0-2.200 3.200-2.200 3.200 0v9c.5-1.600 2.800-1.500 3 .2.600-1.200 2.600-1 2.700.6.800-.9 2.400-.4 2.300 1L19.500 22c-.3 2-1 3.500-1.700 5Z')
}
const css=name=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>${hands[name]}</svg>`)}") ${name==='tap'?'11 5':'13 14'}`
const signs={
 pour:'M4 5h11l-1 9H6ZM15 6l4 2M19 11v2m1 3v2m-3 0v2',
 light:'M12 22v-9M10 13h4M12 10q-4-2-.5-8 5 5 .5 8',
 snuff:'M12 22v-9M10 13h4M9 9l6-6M9 3l6 6',
 eat:'M4 13a8 8 0 0 0 16 0ZM12 4a4 4 0 0 1 4 4M7 9l2 1',
 ring:'M6 17q2-2 2-7a4 4 0 0 1 8 0q0 5 2 7ZM10 20a2 2 0 0 0 4 0M3 6l2 2M21 6l-2 2',
 sit:'M7 3v18M7 13h10v8M7 8h2',
 turn:'M19 8a8 8 0 1 0 1 7M20 3v6h-6',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 unlock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0M12 14v3',
 open:'M4 10h16v10H4ZM4 10l3-6h13',
 sweep:'M18 3 9 14M6 13l7 5-4 4-6-4ZM5 21l1-3',
 throw:'M4 18q5-12 14-9M14 5l4.500 4L14 13M5 18a1.500 1.500 0 1 0-1 0',
 strike:'M4 8h9V4h3v9h-3V9M8 9v11',
 read:'M4 5h7v15H4ZM13 5h7v15h-7ZM6 9h3m6 0h3M6 13h3m6 0h3',
 pet:'M5 20q0-9 7-9t7 9M8 11 6 5l5 3h2l5-3-2 6',
 write:'M4 20l3-1L19 7l-2-2L5 17ZM14 8l2 2',
 blow:'M3 9h10a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7',
 shake:'M8 6h8v13H8ZM3 9l2 2-2 2 2 2M21 9l-2 2 2 2-2 2',
 look:'M2 12q10-11 20 0-10 11-20 0ZM9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 fold:'M4 6h16v5H4ZM4 11l3 8h10l3-8',
 put:'M12 3v10M8 9.500l4 4 4-4M4 19h16',
 dip:'M7 3h8l-1 9H8ZM2 17q3-3 6 0t6 0 6 0',
 sip:'M5 9h10v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4ZM15 10h2a2 2 0 0 1 0 5h-2M8 6q-1.500-1.500 0-3M12 6q-1.500-1.500 0-3',
 cut:'M3 18 17 4q4 3 1 7l-8 7ZM10 18l-3 4-3-3 2-2',
 climb:'M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8',
 push:'M2 7h4l4 8h7l3-8H7M18 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4M10 15l-2 5',
 set:'M7 4h10l-1 9H8ZM3 18h18M6 18v3M18 18v3'
}
const drawing=name=>'<svg viewBox="0 0 24 24"><path d="'+(signs[name]||signs.turn)+'"/></svg>'
// Buttons within reach of the right thumb, only while they have a use. Hold
// the arc to throw, press the arrow to put down. The walking controls' own
// button shows what the hand would do there.
function thumbs(R,hud){
 const main=hud.querySelector('#touch button')
 if(!main||!matchMedia('(pointer:coarse)').matches)return null
 const box=document.createElement('div');box.id='handkeys';box.hidden=true;box.setAttribute('aria-hidden','true')
 box.innerHTML='<button class="glass" tabindex="-1">'+drawing('throw')+'</button><button class="glass" tabindex="-1">'+drawing('put')+'</button>'
 hud.append(box)
 const [far,down]=box.children,word=main.innerHTML
 const press=(el,on,off)=>{
  el.addEventListener('pointerdown',e=>{if(on(e)===false)return;e.preventDefault();e.stopPropagation();try{el.setPointerCapture(e.pointerId)}catch{}el.classList.add('down')})
  const end=e=>{if(!el.classList.contains('down'))return;el.classList.remove('down');off(e)}
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('contextmenu',e=>e.preventDefault())
 }
 press(far,e=>R.wind(e.timeStamp),e=>R.unwind(e.type==='pointercancel'?null:false,e.timeStamp))
 press(down,()=>R.grab(),()=>{})
 let sign=null,taken=0
 press(main,()=>{if(!sign)return false;taken=performance.now();R.use()},()=>{taken=performance.now();R.unuse()})
 // The same button also starts the marked tasks. Not on this press.
 main.addEventListener('click',e=>{if(performance.now()-taken<600){e.preventDefault();e.stopImmediatePropagation();e.stopPropagation()}},true)
 return next=>{
  const show=!!R.held&&R.active
  if(box.hidden===show)box.hidden=!show
  if(next!==sign){sign=next;main.innerHTML=sign?drawing(sign):word}
 }
}
export function feel(R,{view,hud}){
 const chip=document.createElement('div');chip.id='touchsign';chip.setAttribute('aria-hidden','true');chip.hidden=true;hud.append(chip)
 const edge={
  vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'uniform float strength;varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(vec3(1.,.8,.5)*(.012+.2*f*f*f)*strength,1.);}'
 }
 // A light that sits on the edge of whatever is under the hand.
 const rim=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  uniforms:{strength:{value:0}},...edge
 })
 // Where the thing in the hand would stand: its outline, and the soft shadow
 // its base would cast. Seen only while the player stands and looks.
 const ghost=new T.Group(),pale=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{strength:{value:0}},...edge}),ONE=new T.Vector3(1,1,1)
 ghost.name='resting place glow';ghost.visible=false;ghost.matrixAutoUpdate=false;R.scene.add(ghost)
 const pool=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{strength:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float strength;varying vec2 p;void main(){float r=length(p);gl_FragColor=vec4(.03,.025,.02,smoothstep(1.,.35,r)*strength);}'}))
 pool.name='resting place shade glow';pool.visible=false;R.scene.add(pool)
 let model=null,seen=0,still=0
 const inv=new T.Matrix4(),tilt=new T.Quaternion(),spin=new T.Quaternion(),UP=new T.Vector3(0,1,0)
 function place(dt){
  const t=R.held,spot=t?R.preview:null
  still=R.time-R.pointer.fresh
  const want=spot&&!spot.peg&&still<4?1:0
  // Out at once, in slowly, so a sweep across a table does not flicker.
  seen+=(want-seen)*Math.min(1,dt*(want?7:16));if(!want&&seen<.02)seen=0
  if(t&&t!==model&&spot){
   model=t;ghost.clear();t.root.updateMatrixWorld(true);inv.copy(t.root.matrixWorld).invert()
   t.root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.trim&&o.visible&&o.geometry.attributes.normal&&!o.material.transparent){const m=new T.Mesh(o.geometry,pale);m.userData.trim=true;m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(inv,o.matrixWorld);m.renderOrder=4;ghost.add(m)}})
  }
  ghost.visible=pool.visible=seen>0
  if(!seen){if(!t)model=null;return}
  if(spot?.normal){
   ghost.matrix.compose(spot.p,spot.r,ONE);ghost.updateMatrixWorld(true)
   pool.position.copy(spot.point).addScaledVector(spot.normal,.002)
   pool.quaternion.copy(tilt.setFromUnitVectors(UP,spot.normal)).multiply(spin.setFromAxisAngle(UP,spot.yaw));pool.scale.set(spot.wide*1.22+.006,1,spot.deep*1.22+.006)
  }
  pale.uniforms.strength.value=seen*1.5;pool.material.uniforms.strength.value=seen*.3
 }
 const keys=thumbs(R,hud)
 // Shown once, over the nearest thing worth touching, until a hand closes on it.
 const nudge=document.createElement('div');nudge.id='firsttouch';nudge.setAttribute('aria-hidden','true');nudge.hidden=true
 nudge.innerHTML='<svg viewBox="0 0 32 32">'+hands.open+'</svg><svg viewBox="0 0 32 32">'+hands.fist+'</svg>';hud.append(nudge)
 let waiting=0,look=0,best=null
 const line=new T.Vector3()
 // Not over something behind a visitor's back or on the far side of a wall.
 const open=(t,d)=>{const h=R.cast(R.camera.position,line.copy(t.root.position).sub(R.camera.position).divideScalar(d),d);return !h||h.thing===t||h.distance>d-.12}
 function invite(dt){
  if(R.state.handy||!R.active||R.held||R.grip){if(R.held||R.grip?.dragging)R.state.handy=1;nudge.hidden=true;waiting=0;best=null;return}
  if((look-=dt)<0){look=.2;best=null;let far=2.1
  for(const t of R.things)if(t.shown&&t.kind==='loose'){const d=t.root.position.distanceTo(R.camera.position);if(d<far){const p=t.root.position.clone().project(R.camera);if(p.z<1&&Math.abs(p.x)<.7&&Math.abs(p.y)<.7&&open(t,d)){far=d;best=t}}}}
  waiting=best?waiting+dt:0
  nudge.hidden=waiting<1.2
  if(best){line.copy(best.root.position).project(R.camera);nudge.style.transform=`translate(${(line.x+1)*innerWidth/2}px,${(1-line.y)*innerHeight/2}px)`}
 }
 let lit=null,marks=[],glow=0,shape='',signal='',dwell=0,quiet=null
 const strip=()=>{for(const m of marks)m.removeFromParent();marks=[];lit=null;glow=0}
 // The edge lights after a moment's rest on a thing, softens once it has
 // been seen, and goes out before the next one is lit. Whatever the hand has
 // just put down or touched stays dark until the pointer has left it.
 function mark(thing,dt,held){
  if(held)quiet=held
  if(thing!==quiet&&thing)quiet=null
  const want=thing&&thing!==quiet?thing:null
  if(lit&&lit!==want){glow-=dt*9;if(glow<=0)strip()}
  if(want!==lit){dwell=0;if(lit)return}
  if(!want)return
  dwell+=dt
  if(dwell<.07)return
  if(!lit){
   lit=want;const list=[]
   ;(want.glowRoot||want.root).traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.userData.trim&&o.visible&&o.geometry.attributes.normal)list.push(o)})
   for(const o of list){const m=new T.Mesh(o.geometry,rim);m.userData.trim=true;m.name='glow rim';m.renderOrder=5;o.add(m);marks.push(m)}
  }
  const goal=R.grip?.dragging?0:dwell<1.1?1:.38
  glow+=(goal-glow)*Math.min(1,dt*(goal>glow?11:3))
 }
 function cursor(){
  const g=R.grip,t=g?.thing||R.hover?.thing
  if(g?.dragging||R.held)return 'fist'
  if(!t||!R.active)return ''
  return t.cursor||(t.kind==='loose'?'open':t.spins?'turn':t.kind==='press'||t.kind==='swing'?'tap':'push')
 }
 function tick(dt,near){
  invite(dt)
  const g=R.grip,t=R.active?(g?.thing||R.hover?.thing):null
  mark(R.held===t?null:t,dt,R.held);place(dt)
  rim.uniforms.strength.value=Math.max(0,glow)
  const now=cursor()
  if(now!==shape){shape=now;view.style.cursor=now?css(now)+','+(now==='fist'?'grabbing':'pointer'):''}
  const sign=R.active?R.claims(near):null
  keys?.(sign)
  if(sign!==signal){signal=sign;chip.hidden=!sign||!!keys;if(sign)chip.innerHTML='<kbd>E</kbd><svg viewBox="0 0 24 24"><path d="'+(signs[sign]||signs.turn)+'"/></svg>'}
  if(sign){
   const p=R.pointer,x=p.centre?innerWidth/2:p.x,y=p.centre?innerHeight/2:p.y
   chip.style.transform=`translate(${Math.min(innerWidth-96,x+22)}px,${Math.min(innerHeight-60,y+18)}px)`
  }
 }
 return {tick,get shape(){return shape},get sign(){return signal}}
}
