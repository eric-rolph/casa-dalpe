// node tests/dark/slow.mjs <folder> [moment ...]     the trial page without a graphics card
// Follows a ray for every point of a small picture through the same stones,
// with the light worked out by daylight.js, the same eye and the same curve.
// Instead of the textures there is a grain that gives back as much on the
// average. A picture takes three seconds, and nobody has to wait for a browser.
import fs from 'node:fs'
import zlib from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {make,out} from './build.mjs'
import {sun} from '../../src/site.js'
import {glass,ease,end,FALL} from '../../src/daylight.js'
import {YARD,yard} from '../../src/day/sky.js'
import {found} from '../../src/foundState.js'
const {abs,min,max,floor,hypot,log2,sqrt,PI}=Math

// ── The page, with a card that does nothing ──
export async function open(search=''){
 await make()
 const paper=new Proxy({},{get:(t,k)=>k==='createImageData'||k==='getImageData'?(w,h,a,b)=>({data:new Uint8ClampedArray((a&&b?a*b:w*h)*4)}):k==='measureText'?()=>({width:1}):k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>(t[k]=v,true)})
 const canvas=()=>({width:1,height:1,style:{},getContext:()=>paper,addEventListener(){},toDataURL:()=>''}),G=globalThis;let drawn=null
 G.document={querySelector:canvas,createElement:canvas,createElementNS:()=>{const on={};return {addEventListener(k,f){on[k]=f},removeEventListener(){},style:{},set src(v){setTimeout(()=>on.load?.call(this))}}},addEventListener(){}}
 G.window=G;G.location={search};G.addEventListener=()=>{};G.innerWidth=1280;G.innerHeight=720
 G.NoCard=class{shadowMap={};info={programs:[]};capabilities={};getContext(){return new Proxy({},{get:(t,k)=>k==='getParameter'?()=>'none':k==='getExtension'?()=>null:()=>{}})}setPixelRatio(){}setSize(){}setRenderTarget(){}render(s){drawn?.(s)}}
 ;(0,eval)(fs.readFileSync(out+'main.js','utf8').replace(/new WebGLRenderer\(/,'new globalThis.NoCard('))
 while(!G.dark)await new Promise(f=>setTimeout(f,5))
 return tracer(G.dark,f=>{drawn=f})
}

// ── Everything one can see, as triangles ──
// What a texture does to a colour on the average. The stones give back 18
// percent, measured with a grey card in the browser. They do it in light and
// dark grains, and those look darker than one even grey: as strong as here, the
// small pictures and the browser agree.
const skin={walls:1.02,slabs:1.02,slope:.25,'dark wood':.69,'Held sleeve':.12},GRAIN=1.1
const grain=(x,y,z)=>{const h=(a,b,c,k)=>{let t=Math.imul(floor(a)*73856093^floor(b)*19349663^floor(c)*83492791^k,0x5bd1e995);t=Math.imul(t^t>>>15,0x2545f491);return ((t^t>>>13)>>>0)/4294967296};x*=125;y*=125;z*=125;return Math.exp(GRAIN*sqrt(-2*Math.log(1-h(x,y,z,1)*.999))*Math.cos(2*PI*h(x,y,z,7))-GRAIN*GRAIN/2)}
function gather({T,V,scene,dome}){
 const P=[],N=[],C=[],K=[],M=new T.Matrix4(),A=new T.Matrix4(),Q=new T.Matrix3(),v=V(),tone=new T.Color();scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  if(!o.isMesh||o===dome)return;for(let p=o;p;p=p.parent)if(!p.visible)return
  const m=[o.material].flat()[0];if(m.colorWrite===false||m.isShaderMaterial||m.transparent&&m.opacity<.9)return
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,c=g.attributes.color,x=g.index,count=x?x.count:p.count,h=m.color||{r:1,g:1,b:1},k=skin[o.name]??skin[m.customProgramCacheKey?.()]??1,kind=/^(Lantern|(lantern )?(lamp glass|candle))/i.test(o.name)?1:o.name==='walls'||o.name==='slabs'?2:0
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
   M.copy(o.matrixWorld);tone.setRGB(1,1,1);if(o.isInstancedMesh){o.getMatrixAt(i,A);if(!A.elements[0]&&!A.elements[1]&&!A.elements[2])continue;M.multiply(A);if(o.instanceColor)o.getColorAt(i,tone)}
   Q.getNormalMatrix(M)
   for(let j=0;j<count;j++){const q=x?x.getX(j):j;v.fromBufferAttribute(p,q).applyMatrix4(M);P.push(v.x,v.y,v.z);n?v.fromBufferAttribute(n,q).applyMatrix3(Q).normalize():v.set(0,1,0);N.push(v.x,v.y,v.z);C.push(h.r*tone.r*k*(c?c.getX(q):1),h.g*tone.g*k*(c?c.getY(q):1),h.b*tone.b*k*(c?c.getZ(q):1))}
   for(let j=0;j<count/3;j++)K.push(kind)
  }
 })
 return tree({p:new Float32Array(P),n:new Float32Array(N),c:new Float32Array(C),k:new Uint8Array(K)})
}
function tree(t){
 const {p}=t,n=p.length/9,id=new Uint32Array(n).map((_,i)=>i),mid=new Float32Array(n*3),B=[],L=[];for(let i=0;i<n;i++)for(let j=0;j<3;j++)mid[3*i+j]=(p[9*i+j]+p[9*i+3+j]+p[9*i+6+j])/3
 const part=(a,b)=>{
  const at=L.length/2,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];L.push(0,0)
  for(let i=a;i<b;i++)for(let j=0,t=id[i];j<3;j++){for(let k=0;k<3;k++){const v=p[9*t+3*k+j];if(v<lo[j])lo[j]=v;if(v>hi[j])hi[j]=v}const m=mid[3*t+j];if(m<l[j])l[j]=m;if(m>h[j])h[j]=m}
  B.push(...lo,...hi);if(b-a<5){L[2*at]=-1-a;L[2*at+1]=b;return at}
  const e=h.map((v,j)=>v-l[j]),x=e.indexOf(max(...e)),s=(l[x]+h[x])/2;let i=a,j=b-1;while(i<=j){if(mid[3*id[i]+x]<s)i++;else{const t=id[i];id[i]=id[j];id[j--]=t}}
  if(i===a||i===b)i=a+b>>1;part(a,i);L[2*at]=part(i,b);return at
 }
 part(0,n);return Object.assign(t,{id,B:new Float32Array(B),L:new Int32Array(L)})
}
const stack=new Int32Array(128),hit={t:0,u:0,v:0,i:-1,stone:-1}
function ray({p,k,id,B,L},ox,oy,oz,dx,dy,dz,far,any,skip){
 const ix=1/dx,iy=1/dy,iz=1/dz;let sp=1;hit.t=far;hit.i=-1;stack[0]=0
 while(sp){
  const a=stack[--sp],b=6*a,x0=(B[b]-ox)*ix,x1=(B[b+3]-ox)*ix,y0=(B[b+1]-oy)*iy,y1=(B[b+4]-oy)*iy,z0=(B[b+2]-oz)*iz,z1=(B[b+5]-oz)*iz
  if(max(min(x0,x1),min(y0,y1),min(z0,z1),0)>min(max(x0,x1),max(y0,y1),max(z0,z1),hit.t))continue
  if(L[2*a]>=0){stack[sp++]=a+1;stack[sp++]=L[2*a];continue}
  for(let i=-1-L[2*a];i<L[2*a+1];i++){
   const q=id[i],c=9*q;if(skip&&k[q]===skip)continue
   const ax=p[c],ay=p[c+1],az=p[c+2],ex=p[c+3]-ax,ey=p[c+4]-ay,ez=p[c+5]-az,fx=p[c+6]-ax,fy=p[c+7]-ay,fz=p[c+8]-az,hx=dy*fz-dz*fy,hy=dz*fx-dx*fz,hz=dx*fy-dy*fx,D=ex*hx+ey*hy+ez*hz;if(abs(D)<1e-12)continue
   const sx=ox-ax,sy=oy-ay,sz=oz-az,u=(sx*hx+sy*hy+sz*hz)/D;if(u<0||u>1)continue
   const qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,v=(dx*qx+dy*qy+dz*qz)/D;if(v<0||u+v>1)continue
   const t=(fx*qx+fy*qy+fz*qz)/D;if(t>1e-4&&t<hit.t){hit.t=t;hit.i=q;hit.u=u;hit.v=v;if(any)return true}
  }
 }
 return hit.i>=0
}

// ── The picture of the gaps, looked up as the shader does ──
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=hypot(...a);return a.map(v=>v/l)}
function gaps({light}){
 const P=light.dayPane.value,B=light.dayBox.value,{width,height,data}=light.dayGaps.value[0].image,mips=[{w:width,h:height,d:data}],D=100
 for(let l=0;l<6;l++){const a=mips[l],w=a.w>>1,h=a.h>>1,d=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=2*y*a.w+2*x;d[y*w+x]=(a.d[i]+a.d[i+1]+a.d[i+a.w]+a.d[i+a.w+1])/4}mips.push({w,h,d})}
 const one=(m,x,y)=>{x=x*m.w/width-.5;y=y*m.h/height-.5;const i=floor(x),j=floor(y),f=x-i,g=y-j,at=(a,b)=>m.d[min(m.h-1,max(0,b))*m.w+min(m.w-1,max(0,a))];return (at(i,j)*(1-f)+at(i+1,j)*f)*(1-g)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*g}
 const look=(x,y,l)=>{l=min(5.99,max(0,l));const i=floor(l);return (one(mips[i],x,y)*(1-l+i)+one(mips[i+1],x,y)*(l-i))/255}
 const hole=(room,p)=>{
  const h=room*28+12;let sum=0
  for(let i=B[h+2];i<B[h+2]+B[h+3];i++){const q=P.subarray(i*12,i*12+12),b=abs(q[10])>2.5?[0,0,1]:[1,0,0],c=q.subarray(4,7),w=[0,1,2].map(j=>p[j]-q[j]);if(q[11]>0||abs(dot(w,cross(b,c)))>.25)continue;const x=dot(w,b),y=dot(w,c);if(min(x,y)<0||x>q[3]||y>q[7])continue;const k=min(1,max(0,(look(q[8]+x*D,q[9]+y*D,1.5)-.1)/.35));sum=max(sum,k*k*(3-2*k))}
  return sum
 }
 return {hole,lid:(room,p)=>{const b=room*28;return p[1]>min(B[b+13],B[b+16]+B[b+17]*(abs(B[b+19])-abs((B[b+19]>0?p[0]:p[2])-B[b+18])))-B[b+27]},sun(room,p,s,far){
  const h=room*28+12;let sum=0
  for(let i=B[h+2];i<B[h+2]+B[h+3];i++){
   const q=P.subarray(i*12,i*12+12),b=abs(q[10])>2.5?[0,0,1]:[1,0,0],c=q.subarray(4,7),n=cross(b,c),f=dot(s,n);if(q[10]<0||abs(f)<.03)continue
   const t=dot([q[0]-p[0],q[1]-p[1],q[2]-p[2]],n)/f;if(t<0)continue;const w=[0,1,2].map(j=>p[j]+s[j]*t-q[j]),x=dot(w,b),y=dot(w,c);if(min(x,y)<0||x>q[3]||y>q[7])continue
   if(q[11]>0){const w=B.subarray(room*28+8,room*28+12),D=b[0]?min(abs(q[2]-w[1]),abs(w[3]-q[2])):min(abs(q[0]-w[0]),abs(w[2]-q[0])),X=x+dot(s,b)*D/abs(f),Y=y+dot(s,c)*D/abs(f);if(min(X,Y)<-.1||X>q[3]+.1||Y>q[7]+.1)continue}
   const wide=max(.0046*t,.004),lod=log2(max(1,wide*95,far*.16)),e=unit(cross(s,abs(s[1])<.9?[0,1,0]:[1,0,0])),thick=[dot(s,b)/f*q[11]*50,dot(s,c)/f*q[11]*50],ox=q[8]+x*D-thick[0],oy=q[9]+y*D-thick[1];let g=look(ox,oy,lod)
   for(const v of [e,cross(s,e)]){const k=dot(v,n)/f,a=v.map((v,j)=>v-s[j]*k),u=[dot(a,b)*wide*68,dot(a,c)*wide*68];g+=look(ox+u[0],oy+u[1],lod)+look(ox-u[0],oy-u[1],lod)}
   g/=5;if(q[11])g*=look(ox+2*thick[0],oy+2*thick[1],lod);sum=max(sum,g)
  }
  return sum
 }}
}

// ── The finish of the picture ──
export const curve=c=>{
 c=c.map(v=>{v=min(v,1.35);return (min(v,.66)+max(v-.66,0)/(1+max(v-.66,0)*2.87))**.455});const l=.22*c[0]+.68*c[1]+.1*c[2],t=min(1,max(0,(l-.04)/.43)),k=1-t*t*(3-2*t)
 return c.map((v,i)=>min(1,max(0,(l+(v-l)*1.025-.4)*1.1+.4+[.011,.024,.037][i]*k)))
}
function png(file,w,h,rgb){
 const crc=b=>{let c=~0;for(const v of b){c^=v;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b},piece=(t,b)=>{const q=Buffer.concat([Buffer.from(t),b]);return Buffer.concat([word(b.length),q,word(crc(q))])}
 const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)Buffer.from(rgb.buffer,y*w*3,w*3).copy(raw,y*(w*3+1)+1)
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),piece('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,2,0,0,0])])),piece('IDAT',zlib.deflateSync(raw)),piece('IEND',Buffer.alloc(0))]))
}
// The sky that is left between the houses, as in the shader.
let open4=null
export function yardAt(p,n){
 if(!open4){const all=yard(found);let e;do e=all.next();while(!e.done);open4=e.value}
 const {at,step,n:N}=YARD,g=[0,1,2].map(j=>(p[j]-at[j])/step[j]),k=min(1,max(0,min(...g.map((v,j)=>min(v,N[j]-1-v)))));let a=[0,.5,0,.5]
 if(k>0){const c=g.map((v,j)=>min(N[j]-2,floor(v))),o=[0,0,0,0];for(let q=0;q<8;q++){let w=1,i=0;for(let j=2;j>=0;j--){const b=q>>j&1;w*=b?g[j]-c[j]:1-g[j]+c[j];i=i*N[j]+c[j]+b}for(let j=0;j<4;j++)o[j]+=w*open4[4*i+j]}a=a.map((v,j)=>v*(1-k)+o[j]*k)}
 return [min(1,max(0,a[3]+dot(a,n))),.34+.66*min(1,2*a[3])]
}
export function tracer(d,onDraw){
 const {T,V,game,scene,camera,claim}=d
 function trace(w=480,file){
  const h=w*9/16|0,t=gather(d),gap=gaps(d),day=game.daylight,now=day.hour(),eye=day.eye[0],inside=day.eye[1],out=day.eye[2],fog=scene.fog?.density||0,rooms=day.rooms(),s=sun(d.now.month,d.now.hour).dir,lamp=claim.power>.01?claim.at:null,home=day.find(camera.position),lerp=(a,b,t)=>a+(b-a)*t,rgb=new Uint8Array(w*h*3),lum=new Float32Array(w*h),q=V(),n=V(),p=V(),pt=V(),o=camera.position
  for(let i=0;i<w*h;i++){
   const x=i%w,y=i/w|0;q.set((x+.5)/w*2-1,1-(y+.5)/h*2,.5).unproject(camera).sub(o).normalize();let c
   let wide=out,far=0;if(!ray(t,o.x,o.y,o.z,q.x,q.y,q.z,400)){const u=max(q.y,0),h=1-Math.exp(-u*3.6);c=now.low.map((v,j)=>v+(now.top[j]-v)*h);if(fog>.03)c=now.skyHue.map(v=>v/.8*.34)}
   else{
    const {u,v}=hit,D=hit.t,a=9*(hit.stone=hit.i),m=(l,j)=>l[a+j]*(1-u-v)+l[a+3+j]*u+l[a+6+j]*v;p.copy(o).addScaledVector(q,D);n.set(m(t.n,0),m(t.n,1),m(t.n,2)).normalize();if(n.dot(q)>0)n.negate();pt.copy(p).addScaledVector(n,.08)
    const k=day.find(pt),inn=(k>=0&&rooms[k].last?day.find.share:0)*(k>=0&&gap.lid(k,[pt.x,pt.y,pt.z])?1-gap.hole(k,[p.x,p.y,p.z]):1),[up,more]=yardAt([p.x+n.x*.3,p.y+n.y*.3,p.z+n.z*.3],[n.x,n.y,n.z]),E=[0,1,2].map(j=>now.sky*(now.earth[j]*(1-up)*more+now.skyHue[j]*up)*(1-inn));if(inn){const e=rooms[k].at(pt,n);e.forEach((v,j)=>E[j]+=v*inn);wide=out+(ease(.2126*e[0]+.7152*e[1]+.0722*e[2],eye,inside)-out)*inn}
    far=fog*D*(1-(inn?1:0))
    const f=n.x*s[0]+n.y*s[1]+n.z*s[2];if(now.sun>.01&&f>0){const g=inn>.5?gap.sun(k,[pt.x,pt.y,pt.z],s,D):+!ray(t,pt.x,pt.y,pt.z,...s,60,true);for(let j=0;j<3;j++)E[j]+=now.sun*now.sunHue[j]*f*g}
    if(lamp){const l=lamp.clone().sub(p),r=l.length(),g=l.dot(n)/r;const lit=(g>0&&!ray(t,p.x+n.x*.01,p.y+n.y*.01,p.z+n.z*.01,l.x/r,l.y/r,l.z/r,r-.055,true,1)?g*FALL[0]/(r*r+FALL[1]):0)+glass(r)*(.55+.45*g)/max(r*r,.01);if(lit){const much=lit*d.candela*claim.power/now.lux,w=lerp(out,eye,inn),q=min(1,max(0,(lamp.distanceTo(camera.position)-1.2)/1.8)),dim=ease(much,w,1.33*inside*q*q*(3-2*q)*(home>=0&&k!==home?1:1-inn))/w;for(let j=0;j<3;j++)E[j]+=much*dim*[claim.hue.r,claim.hue.g,claim.hue.b][j]}}
    const g=t.k[hit.stone]===2?grain(p.x,p.y,p.z):1;c=E.map((v,j)=>v*m(t.c,j)*g/PI)
   }
   c=c.map(v=>v*wide);if(far){const k=Math.exp(-far*far),b=scene.background;c=[b.r,b.g,b.b].map((v,j)=>c[j]*k+v*(1-k))}c=end(...c);c=curve(c);lum[i]=100*(.2126*c[0]+.7152*c[1]+.0722*c[2]);for(let j=0;j<3;j++)rgb[3*i+j]=c[j]*255
  }
  if(file)png(file,w,h,rgb)
  const sort=[...lum].sort((a,b)=>a-b),at=k=>+sort[floor(k*(w*h-1))].toFixed(1),mean=(b=[0,0,1280,720],leave=[])=>{let m=0,n=0;const k=1280/w;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const X=(x+.5)*k,Y=(y+.5)*k;if(X>=b[0]&&X<b[2]&&Y>=b[1]&&Y<b[3]&&!leave.some(b=>X>=b[0]&&X<b[2]&&Y>=b[1]&&Y<b[3])){m+=lum[y*w+x];n++}}return n?+(m/n).toFixed(1):null}
  return {eye:+eye.toFixed(2),mean:mean(),low:at(.02),mid:at(.5),high:at(.98),top:at(1),part:mean}
 }
 // The light at a place, followed honestly instead of worked out: off the walls
 // and out through whatever is open, `holes` as places with an area, and to a
 // lamp, of which only the light counts that has been on a wall before. It is
 // asked beside the light of the room, to see how far that is off.
 let world=null,seed=1
 const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
 const about=n=>{const a=2*PI*R(),z=2*R()-1,s=sqrt(1-z*z)*.9999;return unit([n[0]+s*Math.cos(a),n[1]+z*.9999,n[2]+s*Math.sin(a)])}
 const face=q=>{const {u,v}=hit,i=9*hit.i,m=l=>[0,1,2].map(j=>l[i+j]*(1-u-v)+l[i+3+j]*u+l[i+6+j]*v),c=m(world.c);let n=unit(m(world.n));if(dot(n,q)>0)n=n.map(v=>-v);return {c,n}}
 function follow(at,n,room,holes,N=3000,lamp=null){
  const now=game.daylight.hour(),s=sun(d.now.month,d.now.hour).dir,[x0,z0,x1,z1]=room.box,out=[0,0,0],inside=p=>p[0]>x0-.06&&p[0]<x1+.06&&p[2]>z0-.06&&p[2]<z1+.06,all=holes.reduce((a,h)=>a+h.A,0)
  const sunny=(p,m)=>{const f=dot(m,s);return f>0&&now.sun>.01&&!ray(world,...p,...s,80,true)?f*now.sun:0}
  // What comes from the open air along q: the sky, or the light on the first
  // thing one meets there.
  const beyond=(p,q)=>{const sky=q[1]>0?now.skyHue:now.earth;if(!ray(world,...p,...q,200))return sky.map(v=>v*now.sky);const {c,n:m}=face(q),o=p.map((v,j)=>v+q[j]*hit.t+m[j]*.004),f=sunny(o,m),w=about(m),open=!ray(world,...o,...w,200,true);return c.map((v,j)=>v*(f*now.sunHue[j]+(open?now.sky*(w[1]>0?now.skyHue[j]:now.earth[j]):0)))}
  for(let k=0;k<N;k++){
   let o=at.map((v,j)=>v+n[j]*.01),m=n,w=[1,1,1]
   for(let b=0;b<7;b++){
    if(all){let a=R()*all,h;for(h of holes)if((a-=h.A)<=0)break;const u=h.u.map((v,j)=>v*(R()-.5)+h.v[j]*(R()-.5)+h.at[j]-o[j]),l=hypot(...u),q=u.map(v=>v/l),f=dot(q,m)*abs(dot(q,h.n))*all/(PI*l*l);if(f>0&&!ray(world,...o,...q,l-.002,true)){const e=beyond(o,q);for(let j=0;j<3;j++)out[j]+=w[j]*min(f,40)*e[j]}}
    const q=about(m);if(!ray(world,...o,...q,200))break
    const {c,n:e}=face(q);o=o.map((v,j)=>v+q[j]*hit.t+e[j]*.004);if(!inside(o))break;m=e;w=w.map((v,j)=>v*min(.9,c[j]));const f=sunny(o,m);for(let j=0;j<3;j++)out[j]+=w[j]*f*now.sunHue[j]
    if(lamp){const l=[lamp.at.x-o[0],lamp.at.y-o[1],lamp.at.z-o[2]],r=hypot(...l),g=dot(l,m)/r;if(g>0&&!ray(world,...o,...l.map(v=>v/r),r-.055,true,1))for(let j=0;j<3;j++)out[j]+=w[j]*d.candela*lamp.power/now.lux*g*FALL[0]/(r*r+FALL[1])*[lamp.hue.r,lamp.hue.g,lamp.hue.b][j]}
    if(max(...w)<.002)break
   }
  }
  return out.map(v=>v/N)
 }
 return {d,trace,follow,world:()=>world,stones:()=>world=gather(d),ray:(...a)=>ray(world,...a)?hit:null,
  moment(name,w,file){const said=d.moment(name).numbers,got=trace(w,file);if(said.leave?.length)got.mean=got.part(undefined,said.leave);for(const k in said)if(said[k]?.box&&k!=='all')got[k]=got.part(said[k].box);if(said.metre)got.metre=said.metre;return got},
  walk(name,w,file,marks=d.marks){const got={};let i=0;onDraw(s=>{if(s===scene){const at=marks[i++];got[at]=trace(w,file&&file.replace('.png','-'+at+'.png'))}});d.walk(name,marks);onDraw(null);return got}}
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const [folder,...want]=process.argv.slice(2),page=await open();fs.mkdirSync(folder,{recursive:true});const say=(n,{part,...r})=>console.log(n.padEnd(16),JSON.stringify(r).replace(/["{}]/g,'').replace(/,/g,'  '))
 for(const n of page.d.names)if(!want.length||want.includes(n))say(n,page.moment(n,800,`${folder}/${n}.png`))
 for(const n of page.d.walks)if(!want.length||want.includes(n))for(const [t,r] of Object.entries(page.walk(n,480,`${folder}/${n}.png`)))say(n+' '+t,r)
}
