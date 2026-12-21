import * as T from 'three'

// A single deterministic atlas. Four strips from the bottom upwards:
// weathered strap faces, a sharpened saw, oiled steel and a plain return.
// Gaps above and below each strip keep adjacent colours out of small mips.
let atlas
function forged(){
 if(atlas)return atlas
 const width=512,height=256,bytes=new Uint8Array(width*height*4)
 let seed=7298
 const pick=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const clamp=x=>Math.max(0,Math.min(1,x))
 const {sin,cos,abs,max,min}=Math
 for(let y=0;y<height;y++){
  const band=y>>6,t=clamp(((y%64)-4)/55),v=abs(2*t-1),row=pick()-.5
  for(let i=0;i<width;i++){
   const x=i/width,wave=sin(17*x+4*t)+.45*cos(49*x-7*t)
   const fleck=pick()-.5,noise=sin(162*x+3*wave+14*t)*sin(93*t+8*x)
   const grain=12*fleck+6*noise+8*row
   let light,oxide=0
   if(band===0){
    const crust=clamp(.41+.21*wave+.4*fleck+.31*noise)
    const burnish=clamp((v-.82-.057*noise+.043*fleck)*7.8)
    light=113+grain*1.58+wave*11+burnish*(118+19*noise)
    oxide=crust*(1-burnish)*34
   }else if(band===1){
    const scuff=sin(y*.69+x*.9)*6+13*row+9*sin(x*13+t)
    const sharpen=clamp((.205-t+.014*noise)*27)
    const polish=clamp((t-.925)*24)
    light=164+scuff+grain+sharpen*65+polish*33+23*cos(7*x-2*t)
    oxide=clamp(.36+.33*wave+.25*noise+.33*fleck)*(1-sharpen)*15
   }else if(band===2){
    const edge=clamp((.43-v)*4.5)
    light=73+173*edge+grain+10*wave
    oxide=(1-edge)*(13+wave*4)
   }else light=235+grain+wave*6
   const j=(y*width+i)*4
   bytes[j]=min(255,light+oxide)
   bytes[j+1]=min(255,light-.17*oxide)
   bytes[j+2]=min(255,light+3-.63*oxide)
   bytes[j+3]=255
  }
 }
 // Interrupt the long polishing marks with small transverse nicks.
 for(let n=0;n<260;n++){
   const x=Math.floor(pick()*430),y=69+Math.floor(pick()*51)
   const l=3+Math.floor(pick()*78),fade=(pick()-.43)*74,slope=(pick()-.5)*.04
   for(let k=0;k<l;k++){
     const i=((y+Math.round(k*slope))*width+x+k)*4
     for(let c=0;c<3;c++)bytes[i+c]=Math.min(255,bytes[i+c]+fade*Math.sin(k/l*Math.PI))
   }
 }
 atlas=new T.DataTexture(bytes,width,height)
 atlas.name='Tempered iron · face, edge, thread, return'
 atlas.wrapS=T.RepeatWrapping
 atlas.anisotropy=4;atlas.generateMipmaps=true
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter
 atlas.colorSpace=T.SRGBColorSpace;atlas.needsUpdate=true
 return atlas
}

export function ironFinish(){
 return {map:forged(),roughness:.49,metalness:.36}
}

// A bar consists of a side quad followed by zero or two end triangles
// at each corner. Re-chart its existing triangles in place so the draw
// ranges remain identical for fitted and loose pieces.
export function dressBar(buf,a,b,n,sides){
 const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 const phase=.73*a[0]+.47*a[1]+.91*a[2]
 const start=buf.p.length/3-(12*n-12)
 const dark=buf.c[start*3]<.19
 const bar=dark&&sides===0&&length>.055
 const spike=dark&&sides>0&&length>.012
 let k=start
 for(let i=0;i<n;i++){
   const end=k+6+(i>0&&i<n-1?6:0)
   for(let j=k;j<end;j++){
     const off=j-k,cap=off>=6
     const upper=cap?off>=9:off===1||off===2||off===4
     const outer=off===2||off>=4
     const u=phase+i*.137+(upper?length*2.7:0)
     let v=.85+.059*Number(outer),tone=1.14
     if(bar){
       v=cap||n===8&&i%2?.017:outer?.231:.019
       tone=cap?1.49:upper?2.76:2.19
     }else if(spike){
       v=cap?.626:upper?.584:.52
       tone=cap?2.37:upper?1.84:1.28
     }
     buf.uv[j*2]=u;buf.uv[j*2+1]=v
     for(let c=0;c<3;c++)buf.c[3*j+c]*=tone
   }
   k=end
 }
}

export function honedBlade(r){
 const map=forged()
 return r.mat(0xf1f4ed,{map,bumpMap:map,bumpScale:.0013,roughness:.36,metalness:.46})
}

// The long axis of the blank follows U. Keep the grind and its narrow
// polished lip legible in diffuse light under the rafters.
const blanks=[]
export function groundSteel(metal,bent=false){
 const slot=Number(bent)
 if(!blanks[slot]){
  const w=384,h=160,pixels=new Uint8Array(w*h*4)
  let seed=2761
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  const {sin,cos,abs,max}=Math
  const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
  for(let j=0;j<h;j++){
   const v=(j+.5)/h,file=18*rand()+5*sin(j*.81)
   for(let i=0;i<w;i++){
    const u=(i+.5)/w,grain=rand()
    const d=(bent?v:u)+.005*grain
    const bevel=1-ramp(.128,.15,d)
    const lip=1-ramp(.024,.049,d)
    const rail=bent?ramp(.92,.96,v):ramp(.815,.878,abs(v*2-1))
    const dark=ramp(.138,.158,d)*(1-ramp(.162,.19,d))
    const wash=sin(9*u+v*1.8)+.42*cos(24*u-v*4)
    const oxide=ramp(.47,1,d+.11*wash+.035*grain)*(1-rail)
    const l=157+15*wash+file+15*grain-37*oxide-39*dark+54*max(bevel,rail)+36*lip
    const k=4*(j*w+i)
    pixels[k]=Math.min(255,l+10*oxide)
    pixels[k+1]=Math.min(255,l+6)
    pixels[k+2]=Math.min(255,l+12-16*oxide)
    pixels[k+3]=255
   }
  }
  // Short broken grind lines, with an irregular start and taper.
  for(let k=0;k<300;k++){
   const n=8+Math.floor((rand()+.5)*88)
   const x=Math.floor((rand()+.5)*(w-n)),y=3+Math.floor((rand()+.5)*(h-6))
   const slope=rand()*.045,shine=rand()*104
   for(let i=0;i<n;i++){
    const o=4*((y+Math.round(i*slope))*w+x+i)
    for(let c=0;c<3;c++)pixels[o+c]=T.MathUtils.clamp(pixels[o+c]+shine*sin(Math.PI*i/n),0,255)
   }
  }
  const map=new T.DataTexture(pixels,w,h)
  map.name=bent?'Hollow drawknife · burnished lip':'Paring chisel · ground bevel'
  map.colorSpace=T.SRGBColorSpace
  map.generateMipmaps=true;map.anisotropy=4
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.needsUpdate=true
  blanks[slot]=map
 }
 metal.map=metal.bumpMap=blanks[slot]
 metal.metalness=.3;metal.roughness=.35;metal.bumpScale=.00022
 return metal
}

// Unroll the bent steel by arc length. Opposite passes swap the
// cutting lip, while every vertex on the seven staves stays in place.
export function drawknifeIron(r,geo,side){
 const {position:p,normal,uv}=geo.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),a=Math.abs(z)
  const y=p.getY(i)+.012*x-(.0255-x*side)*.041
  const s=y<.0685?.0685*Math.atan2(a,.0685-y):.1076+a-.063
  let v=.5-x*side/.051
  if(Math.abs(normal.getX(i))>.99){
   const t=y<.0685?(.0685-Math.hypot(z,.0685-y))/.0115:(y-.081-.20*(a-.094))/.014
   v=x*side>0?.26*T.MathUtils.clamp(t,0,1):.73+.26*T.MathUtils.clamp(t,0,1)
  }
  uv.setXY(i,.5+Math.sign(z)*s/.394,v)
 }
 return groundSteel(honedBlade(r),true)
}

export function bladeUV(geo,bow=false,dz=0){
 const {position:p,uv}=geo.attributes
 for(let i=0;i<p.count;i++){
  const x=bow?p.getZ(i)+dz:p.getX(i)
  const y=p.getY(i)
  // Blade teeth and adjacent faces share the same longitudinal strokes.
  const height=bow?(y+.0205)/.038:(y+.048)/(.066+.033*(x+.422)/.546)
  uv.setXY(i,bow?.5+x*1.29:.768+x*1.72,.269+.21*T.MathUtils.clamp(height,0,1))
 }
 return geo
}

// A single helical ridge with machined flats and recessed, greased roots.
// The shoe stays square to the beam while the shaft turns with the lever.
export function screwProp(r,screw,post,lever){
 const thread=r.group([0,0,0],screw)
 const iron=r.mat(0x675b4f,{metalness:.32,roughness:.59})
 const steel=r.mat(0xcac9c1,{...ironFinish(),vertexColors:true})
 const worn=r.mat(0x9e9a90,{metalness:.48,roughness:.34})
 const pitch=.023,turns=12,N=turns*36
 const section=[[.038,-.0087],[.049,-.0041],[.05,-.0032],[.05,.0032],[.049,.0041],[.038,.0087]]
 const pos=[],uv=[],index=[]
 for(let i=0;i<=N;i++){
   const a=i*Math.PI/18,y=-.166-pitch*i/36
   const run=T.MathUtils.smoothstep(Math.min(i,N-i),0,9)
   for(let j=0;j<section.length;j++){
     const [rad,d]=section[j],radius=.038+(rad-.038)*run
     pos.push(Math.cos(a)*radius,y+d,Math.sin(a)*radius)
     uv.push(i/36,.625+d*12)
     if(!i||!j)continue
     const k=i*section.length+j
     index.push(k-7,k,k-1,k-7,k-6,k)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const colors=new T.BufferAttribute(new Float32Array(pos.length),3)
 for(let i=0;i<colors.count;i++){
  const ring=Math.floor(i/section.length),edge=i%section.length
  const crest=edge===2||edge===3
  const oil=.065*Math.sin(ring*.827)+.072*Math.cos(ring*.043)
  const tone=(crest?1.39:edge===1||edge===4?.68:.35)+oil
  colors.setXYZ(i,tone,crest?tone:.87*tone,crest?tone*1.03:.66*tone)
 }
 g.setAttribute('color',colors)
 g.setIndex(index);g.computeVertexNormals()
 r.mesh(g,steel,[0,0,0],thread)
 const collar=(m,a,b,rad,parent,r2=rad,n=32)=>r.rod(m,[0,a,0],[0,b,0],rad,r2,parent,n)
 collar(iron,-.62,-.023,.039,thread)
 collar(worn,-.056,-.026,.045,thread,.064)
 collar(iron,-.044,-.028,.067,thread)
 collar(worn,-.038,-.031,.069,thread)
 collar(iron,-.569,-.526,.087,post,.087,8)
 collar(worn,-.53,-.523,.082,post,.077,8)
 collar(iron,-.53,-.524,.064,post)
 collar(iron,-.408,-.354,.064,thread,.064,8)
 for(const h of [-.41,-.356])collar(worn,h,h+.005,.0645,thread,.0645,8)
 for(const s of [-1,1]){
   r.rod(iron,[s*.048,-.381,0],[s*.071,-.381,0],.029,.024,thread,20)
   r.rod(worn,[s*.069,-.381,0],[s*.074,-.381,0],.025,.024,thread,20)
   r.rod(worn,[s*.084,0,0],[s*.214,0,0],.0163,.0163,lever,20)
   r.rod(iron,[s*.199,0,0],[s*.214,0,0],.022,.029,lever,20)
 }
 return thread
}
