// A small renderer without a graphics card: triangles, a depth buffer, one
// sun with a shadow map, a sky. Enough to look at motion frame by frame.
import * as T from 'three'
import {deflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const fake=new Proxy({},{get:(t,k)=>k==='createImageData'||k==='getImageData'?(w,h)=>({data:new Uint8ClampedArray(4*(w||1)*(h||1))}):k in t?t[k]:()=>({addColorStop(){}}),set:(t,k,v)=>{t[k]=v;return true}})
globalThis.document??={createElement:()=>({width:0,height:0,getContext:()=>fake})}
const v=new T.Vector3(),m=new T.Matrix4(),n3=new T.Matrix3(),inst=new T.Matrix4()
// All drawn triangles in world metres, with a grey for each corner.
function gather(scene){
 const out=[];scene.updateMatrixWorld(true)
 const walk=o=>{
  if(!o.visible)return
  if((o.isMesh)&&o.geometry?.attributes.position&&!o.userData.noDraw){
   const g=o.geometry,p=g.attributes.position,N=g.attributes.normal,C=g.attributes.color,ix=g.index,mats=Array.isArray(o.material)?o.material:[o.material],mat=mats[0]
   const many=o.isInstancedMesh?o.count:1,start=g.drawRange.start,count=min(g.drawRange.count,ix?ix.count:p.count)
   const base=mat.color?(mat.color.r+mat.color.g+mat.color.b)/3*(mat.map?.45:1):.5,glow=mat.isMeshBasicMaterial?1:0
   for(let w=0;w<many;w++){
    m.copy(o.matrixWorld);let tone=1
    if(o.isInstancedMesh){o.getMatrixAt(w,inst);m.multiply(inst);if(o.instanceColor)tone=o.instanceColor.array[3*w]}
    n3.getNormalMatrix(m);const P=new Float32Array(p.count*3),Q=new Float32Array(p.count*3),K=new Float32Array(p.count)
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);P[3*i]=v.x;P[3*i+1]=v.y;P[3*i+2]=v.z
     if(N){v.fromBufferAttribute(N,i).applyMatrix3(n3).normalize();Q[3*i]=v.x;Q[3*i+1]=v.y;Q[3*i+2]=v.z}
     K[i]=base*tone*(C&&mat.vertexColors?C.getX(i):1)}
    const tone2=o.userData.toneAt;out.push({P,Q,K,ix:ix?ix.array:null,start,count,glow,two:mat.side===T.DoubleSide,cast:o.castShadow,flat:mat.flatShading||!N,tone2,alpha:mat.transparent?mat.opacity:1})
   }
  }
  for(const c of o.children)walk(c)
 }
 walk(scene);return out
}
const {min,max,floor,ceil,abs,pow}=Math
function raster(parts,VP,W,H,shade,depth,eye){
 const X=new Float32Array(3),Y=new Float32Array(3),Z=new Float32Array(3),e=VP.elements,I=[0,0,0]
 for(const q of parts){
  if(q.alpha<.5)continue
  const {P,ix}=q
  for(let t=q.start;t+2<q.start+q.count;t+=3){
   let bad=false,iw=[0,0,0]
   for(let k=0;k<3;k++){const i=I[k]=ix?ix[t+k]:t+k,x=P[3*i],y=P[3*i+1],z=P[3*i+2],w=e[3]*x+e[7]*y+e[11]*z+e[15];if(w<.02){bad=true;break}iw[k]=1/w;X[k]=((e[0]*x+e[4]*y+e[8]*z+e[12])/w*.5+.5)*W;Y[k]=(.5-(e[1]*x+e[5]*y+e[9]*z+e[13])/w*.5)*H;Z[k]=(e[2]*x+e[6]*y+e[10]*z+e[14])/w}
   if(bad)continue
   const area=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]);if(abs(area)<1e-9)continue
   if(!q.two&&shade&&area>0)continue
   const x0=max(0,ceil(min(X[0],X[1],X[2])-.5)),x1=min(W-1,floor(max(X[0],X[1],X[2])-.5)),y0=max(0,ceil(min(Y[0],Y[1],Y[2])-.5)),y1=min(H-1,floor(max(Y[0],Y[1],Y[2])-.5))
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5,py=y+.5,a=((X[1]-px)*(Y[2]-py)-(X[2]-px)*(Y[1]-py))/area,b=((X[2]-px)*(Y[0]-py)-(X[0]-px)*(Y[2]-py))/area,c=1-a-b
    if(a<0||b<0||c<0)continue
    const z=a*Z[0]+b*Z[1]+c*Z[2],o=y*W+x;if(z>=depth[o]||z<-1)continue
    depth[o]=z;shade?.(o,q,I,a,b,c,iw)
   }
  }
 }
}
export function picture(scene,camera,W,H,{sun=new T.Vector3(-.5,1,.35),span=2.2,at=new T.Vector3(0,.3,.3),sky=.62,light=1.35,res=1024}={}){
 const parts=gather(scene);camera.updateMatrixWorld(true)
 const cam=new T.OrthographicCamera(-span,span,span,-span,.1,12);cam.position.copy(at).addScaledVector(sun.clone().normalize(),6);cam.lookAt(at);cam.updateMatrixWorld(true)
 const SVP=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorld.clone().invert()),sd=new Float32Array(res*res).fill(9)
 raster(parts.filter(q=>q.cast),SVP,res,res,null,sd)
 const VP=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorld.clone().invert()),z=new Float32Array(W*H).fill(9),img=new Float32Array(W*H).fill(.72),s=sun.clone().normalize(),E=SVP.elements,ce=camera.position
 raster(parts,VP,W,H,(o,q,I,a,b,c,iw)=>{
  const {P,Q,K}=q,[i,j,k]=I;let u=a*iw[0],w=b*iw[1],r=c*iw[2];const d=u+w+r;u/=d;w/=d;r/=d
  let g=u*K[i]+w*K[j]+r*K[k];const x=u*P[3*i]+w*P[3*j]+r*P[3*k],y=u*P[3*i+1]+w*P[3*j+1]+r*P[3*k+1],h=u*P[3*i+2]+w*P[3*j+2]+r*P[3*k+2]
  if(q.tone2)g*=q.tone2(x,y,h)
  if(q.glow){img[o]=pow(g,1/2.2);return}
  let nx,ny,nz
  if(q.flat){const ax=P[3*j]-P[3*i],ay=P[3*j+1]-P[3*i+1],az=P[3*j+2]-P[3*i+2],bx=P[3*k]-P[3*i],by=P[3*k+1]-P[3*i+1],bz=P[3*k+2]-P[3*i+2];nx=ay*bz-az*by;ny=az*bx-ax*bz;nz=ax*by-ay*bx}
  else{nx=u*Q[3*i]+w*Q[3*j]+r*Q[3*k];ny=u*Q[3*i+1]+w*Q[3*j+1]+r*Q[3*k+1];nz=u*Q[3*i+2]+w*Q[3*j+2]+r*Q[3*k+2]}
  const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
  if(nx*(ce.x-x)+ny*(ce.y-y)+nz*(ce.z-h)<0){nx=-nx;ny=-ny;nz=-nz}
  const f=max(0,nx*s.x+ny*s.y+nz*s.z);let lit=0
  if(f>0){const sx=((E[0]*x+E[4]*y+E[8]*h+E[12])*.5+.5)*res,sy=(.5-(E[1]*x+E[5]*y+E[9]*h+E[13])*.5)*res,sz=E[2]*x+E[6]*y+E[10]*h+E[14]-.0009/(f+.12)
   for(const [dx,dy] of [[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]]){const p=floor(sx+dx),t=floor(sy+dy);lit+=p<0||t<0||p>=res||t>=res||sd[t*res+p]>=sz?.25:0}}
  img[o]=pow(min(1,g*(sky*(.62+.38*ny)+light*f*lit)*1.25),1/2.2)
 },z)
 return {W,H,img}
}
const crc=(()=>{const t=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0});return b=>{let c=~0;for(const x of b)c=t[(c^x)&255]^c>>>8;return ~c>>>0}})()
export function png(file,{W,H,img}){
 const raw=Buffer.alloc((W+1)*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)raw[y*(W+1)+1+x]=max(0,min(255,img[y*W+x]*255))
 const part=(type,data)=>{const b=Buffer.concat([Buffer.from(type),data]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(data.length);c.writeUInt32BE(crc(b));return Buffer.concat([l,b,c])}
 const head=Buffer.alloc(13);head.writeUInt32BE(W);head.writeUInt32BE(H,4);head[8]=8
 writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),part('IHDR',head),part('IDAT',deflateSync(raw)),part('IEND',Buffer.alloc(0))]))
}
// Several pictures on one sheet, read from left to right and down.
export function sheet(list,cols=4,gap=4){
 const {W,H}=list[0],rows=ceil(list.length/cols),w=cols*(W+gap)-gap,h=rows*(H+gap)-gap,img=new Float32Array(w*h).fill(1)
 list.forEach((q,n)=>{const X=n%cols*(W+gap),Y=floor(n/cols)*(H+gap);for(let y=0;y<H;y++)img.set(q.img.subarray(y*W,(y+1)*W),(Y+y)*w+X)})
 return {W:w,H:h,img}
}
