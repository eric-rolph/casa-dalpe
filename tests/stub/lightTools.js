// What the browser look at the light uses, as one expression like tour.js. The
// clock of the page stands still meanwhile: every picture is so many steps
// after the last one, so two runs give the same.
(({game,tour})=>{
 const {walk,journey,camera,renderer,scene,render}=game,gl=renderer.getContext(),V=camera.position.constructor,step=game.tick;game.tick=()=>{};game.render=()=>{}
 const run=(s,each)=>{let most=0,sum=0;const n=Math.max(1,Math.round(s*60));for(let i=0;i<n;i++){each?.(i/60);const a=performance.now();step(1/60);const t=performance.now()-a;sum+=t;most=Math.max(most,t)}return {most:+most.toFixed(1),mean:+(sum/n).toFixed(2)}}
 const door=(id,deg)=>{const t=tour.hinge(id);t.value=(t.max>-t.min?1:-1)*deg/57.29578;t.v=0;t.pose(t.value)}
 // The day set to an hour, without walking through it.
 const hour=(h,day=1,month)=>{const n=journey.now;Object.defineProperty(journey,'now',{configurable:true,get:()=>Object.assign(n,{day,hour:h,month:month??n.month,at:h>19?4:h>17.7?3:h>17?2:0,light:h>19?'night':h>17.7?'blue':h>17?'evening':'morning'})})}
 const p=new Uint8Array(4*2600*2000)
 function read(boxes={}){
  render();const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p)
  const lum=(x0,y0,x1,y1)=>{const l=[],c=[0,0,0];for(let y=y0*h|0;y<y1*h;y+=2)for(let x=x0*w|0;x<x1*w;x+=2){const i=4*((h-1-y)*w+x);l.push((.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/2.55);for(let k=0;k<3;k++)c[k]+=p[i+k]}l.sort((a,b)=>a-b);const n=l.length,q=k=>+l[Math.min(n-1,k*n|0)].toFixed(1);return {mean:+(l.reduce((a,b)=>a+b,0)/n).toFixed(1),low:q(.02),mid:q(.5),high:q(.98),top:q(.9999),rgb:c.map(v=>Math.round(v/n))}}
  const out={all:lum(0,0,1,1)};for(const k in boxes)out[k]=lum(...boxes[k]);return out
 }
 const shot=(w=0)=>{render();const c=renderer.domElement;if(!w)return c.toDataURL('image/jpeg',.9);const k=document.createElement('canvas');k.width=w;k.height=Math.round(w*c.height/c.width);k.getContext('2d').drawImage(c,0,0,k.width,k.height);return k.toDataURL('image/jpeg',.88)}
 const said={}
 const api={run,door,hour,read,shot,step,V,
  card(){const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):''},
  // how: {hour, day, month, go: a place of the tour or [[x,z,y],[a,b,c]],
  // doors: {id: degrees}, js: anything else, wait: seconds, boxes, walk: seconds
  // of walking with a picture every so many, strip: more pictures}
  async take(name,how){
   const pictures={},out={};if(how.hour!==undefined)hour(how.hour,how.day,how.month)
   for(const k in how.doors||{})door(k,how.doors[k])
   if(how.lamp===false&&tour.lamp.claim)tour.lamp.claim.power=0
   if(how.go)typeof how.go==='string'?tour.go(how.go):tour.stand(...how.go)
   if(how.lamp){tour.lamp.place();tour.lamp.claim.power=1;if(how.lamp!==true)tour.lamp.claim.at.set(...how.lamp)}
   let said;if(how.js)said=await (0,eval)('(async(game,look,tour)=>{'+how.js+'})')(game,api,tour)
   out.step=run(how.wait??3)
   if(how.strip)for(let i=0;i<how.strip.n;i++){run(how.strip.every,how.strip.walk&&(()=>{const d=walk.data,s=how.strip.walk/60;walk.place(d.x-Math.sin(d.yaw)*s,d.z-Math.cos(d.yaw)*s,d.yaw,d.pitch,d.y)}));pictures['-'+String(i).padStart(2,'0')]=shot(how.strip.w??480);(out.strip||=[]).push([+game.daylight.eye[0].toFixed(2),read().all.mean])}
   else pictures['']=shot(how.w)
   if(how.flicker){// The same place a few frames later: nothing may blink.
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,a=new Uint8Array(w*h*4);read();a.set(p.subarray(0,a.length));let n=0;run(1/60);read();for(let i=0;i<a.length;i+=4)if(Math.abs(a[i+1]-p[i+1])>10)n++;out.flicker=+(400*n/a.length).toFixed(3)}
   if(said!==undefined)out.said=said
   if(how.after)await (0,eval)('(async(game,look,tour)=>{'+how.after+'})')(game,api,tour)
   const n=renderer.info;return {pictures,eye:+game.daylight.eye[0].toFixed(2),...read(how.boxes),...out,calls:n.render.calls,triangles:n.render.triangles,programs:n.programs.length}
  }}
 return api
})
