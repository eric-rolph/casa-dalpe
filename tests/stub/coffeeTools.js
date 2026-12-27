// What the browser look at the coffee uses, as one expression like tour.js. The
// clock of the page stands still meanwhile, and a finger does the work: every
// picture is so many steps after the last one, so two runs give the same.
(({game})=>{
 const {walk,hands,camera,renderer,journey}=game,gl=renderer.getContext(),V=camera.position.constructor,step=game.tick,draw=game.render;game.tick=()=>{};game.render=()=>{}
 let clock=performance.now();const real=performance.now.bind(performance);performance.now=()=>clock
 const run=(s,each)=>{for(let i=0,n=Math.round(s*60);i<n;i++){clock+=1000/60;each?.(i/60);step(1/60)}}
 const names={crate:'coffee crate',board:'crate board',ring:'gas ring',base:'moka base',top:'moka jug',tin:'coffee tin',spoon:'coffee spoon',matches:'matches',can:'canister',cup1:'coffee cup 1',cup2:'coffee cup 2'},t={};for(const k in names)t[k]=hands.get(names[k])
 const at=(t,x=0,y=0,z=0)=>new V(x,y,z).applyQuaternion(t.root.quaternion).add(t.root.position),mid=t=>t.box.getCenter(new V()).applyMatrix4(t.root.matrixWorld)
 const go=(x,z,y)=>{walk.place(x,z,walk.data.yaw,walk.data.pitch,y);run(1/60)}
 const face=(p,s=0)=>{const d=new V().copy(p).sub(camera.position),yaw=Math.atan2(-d.x,-d.z),pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));walk.place(walk.data.x,walk.data.z,yaw,pitch,walk.data.y);run(1/60)}
 const on=p=>{const q=new V().copy(p).project(camera);return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]}
 const touch=matchMedia('(pointer:coarse)').matches,event=(x,y)=>({pointerId:1,button:0,clientX:x,clientY:y,pointerType:touch?'touch':'mouse',timeStamp:clock})
 let last=[0,0]
 const hover=p=>{last=Array.isArray(p)?p:on(p);hands.move(event(...last));run(1/60)}
 const down=p=>{last=Array.isArray(p)?p:on(p);return hands.down(event(...last))},up=()=>hands.up(event(...last)),move=(p,s=.3)=>{const a=last,b=Array.isArray(p)?p:on(p),n=Math.round(s*60);for(let i=1;i<=n;i++){last=[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n];hands.move(event(...last));run(1/60)}}
 // Looks near a point as a player does, and presses on it.
 const press=(p,s=.6,look=true)=>{if(look)face(p);const q=on(p);if(!touch)hover(q);const what=hands.hover?.thing?.id;down(q);run(.06);up();run(s);return what||'-'}
 const px=new Uint8Array(4*2600*2000),shot=(w=0,box)=>{draw();const c=renderer.domElement;if(!w&&!box)return c.toDataURL('image/jpeg',.92);const [x0,y0,x1,y1]=box||[0,0,1,1],W=(x1-x0)*c.width,H=(y1-y0)*c.height,k=document.createElement('canvas');k.width=w||W;k.height=Math.round(k.width*H/W);const g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,x0*c.width,y0*c.height,W,H,0,0,k.width,k.height);return k.toDataURL('image/jpeg',.92)}
 const read=()=>{draw();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return px.slice(0,w*h*4)}
 const flicker=(s=1/60)=>{const a=read();run(s);const b=read();let n=0,most=0;for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i+1]-b[i+1]);if(d>12)n++;most=Math.max(most,d)}return [+(400*n/a.length).toFixed(3),most]}
 const report=()=>t.crate.report()
 const hour=(h,day=1,month)=>{const n=journey.now;Object.defineProperty(journey,'now',{configurable:true,get:()=>Object.assign(n,{day,hour:h,month:month??n.month,at:h>19?4:h>17.7?3:h>17?2:0,light:h>19?'night':h>17.7?'blue':h>17?'evening':'morning'})})}
 // The eye at any place, for a look from close by that no player has.
 const eye=(p,to,fov=38)=>{const was=camera.fov,z=camera.zoom;camera.zoom=1;camera.fov=fov;camera.updateProjectionMatrix();camera.position.copy(p);camera.lookAt(to);camera.updateMatrixWorld();return ()=>{camera.fov=was;camera.zoom=z;camera.updateProjectionMatrix()}}
 // So many seconds as they pass, with what is heard in them. each(s) may press.
 const hear=async(s,each)=>{
  // The first press wakes the sound. Later ones would lay down what is held.
  if(!window.speaker){renderer.domElement.setPointerCapture=()=>{};renderer.domElement.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,clientX:640,clientY:30,pointerType:'mouse'}));renderer.domElement.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,clientX:640,clientY:30,pointerType:'mouse'}))}
  const from=window.speaker,ac=from.context;await ac.resume();const tap=ac.createScriptProcessor(4096,2,2),got=[];tap.onaudioprocess=e=>got.push([0,1].map(c=>e.inputBuffer.getChannelData(c).slice()));from.connect(tap);tap.connect(ac.destination);window.speaker=from
  const t0=real();let last=t0;while(real()-t0<s*1000){await new Promise(r=>setTimeout(r,15));const n=real(),d=Math.min(.05,(n-last)/1000);last=n;each?.((n-t0)/1000);clock+=d*1000;step(d)}
  from.disconnect(tap);tap.disconnect();const n=got.length*4096,b=new DataView(new ArrayBuffer(44+n*4)),word=(o,w)=>[...w].forEach((c,i)=>b.setUint8(o+i,c.charCodeAt(0)))
  word(0,'RIFF');b.setUint32(4,36+n*4,true);word(8,'WAVEfmt ');b.setUint32(16,16,true);b.setUint16(20,1,true);b.setUint16(22,2,true);b.setUint32(24,ac.sampleRate,true);b.setUint32(28,ac.sampleRate*4,true);b.setUint16(32,4,true);b.setUint16(34,16,true);word(36,'data');b.setUint32(40,n*4,true)
  got.forEach((g,j)=>{for(let i=0;i<4096;i++)for(let c=0;c<2;c++)b.setInt16(44+(j*4096+i)*4+c*2,Math.max(-1,Math.min(1,g[c][i]))*32767,true)})
  return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(new Blob([b],{type:'audio/wav'}))})}
 const api={V,run,hear,t,at,mid,go,face,on,hover,down,up,move,press,shot,flicker,report,hour,eye,real,draw,site:game.ground,
  close(p,to,fov,w){const back=eye(p,to,fov),s=shot(w);back();return s},
  // Mean time of a frame with its picture, in milliseconds.
  pace(n=60){const g=new Uint8Array(4),l=[];for(let i=0;i<n;i++){const a=real();clock+=1000/60;step(1/60);const b=real();draw();gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,g);l.push([b-a,real()-a])}l.sort((a,b)=>a[1]-b[1]);return {step:+(l.reduce((s,v)=>s+v[0],0)/n).toFixed(2),mid:+l[n>>1][1].toFixed(2),most:+l[n-1][1].toFixed(1)}},
  card(){const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''},
  count(){draw();const n=renderer.info;return {calls:n.render.calls,triangles:n.render.triangles,programs:n.programs.length}}
 }
 return api
})
