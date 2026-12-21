// The trough and the workbench share a metre-scale soil surface. Generate
// the irregular bed once. While working only the height and tint change.
const {sin,cos,PI}=Math
function smoothstep(a,b,x){
 const v=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return v*v*(3-2*v)
}
const w=.583,d=.1005
function surface(u,v,phase){
 return 1.137+.0021*sin(21*u+11*v+phase)+.0017*cos(116*v+53*u)
   +.0012*sin(155*u+97*v)+.0009*cos(v*402-u*71)+.0011*sin(u*92-v*262)
   -.009*smoothstep(.58,1,Math.max(Math.abs(u)/w,Math.abs(v)/d))
}
export function fillWindowBox(batch,side,tint){
 let seed=59104+side*431
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const ox=side*2.38,oz=3.242
 const bed=(x,z,dy=0)=>[ox+x,surface(x,z,side)+dy,oz+z]
 const W=81,H=14,grid=[]
 for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
   const x=w*(2*(i+(i&&i<W?roll()*.62-.31:0))/W-1)
   const z=d*(2*(j+(j&&j<H?roll()*.62-.31:0))/H-1)
   grid.push(bed(x,z))
 }
 const start=batch.p.length
 const tri=(a,b,c,color)=>batch.tri(a,b,c,color,0,0,0,0,0,0)
 const soil=tint(0x63432d)
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const k=j*(W+1)+i
   const a=grid[k],b=grid[k+W+1],c=grid[k+W+2],f=grid[k+1]
   if(roll()<.5){tri(a,b,c,soil);tri(a,c,f,soil)}
   else{tri(a,b,f,soil);tri(f,b,c,soil)}
 }
 for(let i=start;i<batch.p.length;i+=3){
   const u=batch.p[i]-ox,v=batch.p[i+2]-oz
   const shade=(1+.1*cos(u*41+v*51)+.053*sin(163*u-105*v))*
     (.57+.43*smoothstep(0,.035,Math.min(w-Math.abs(u),d-Math.abs(v))))
   for(let c=0;c<3;c++)batch.c[i+c]*=shade
 }
 // Half-buried fragments of bark, grit and compost catch the raking light.
 for(let i=0;i<167;i++){
   const u=(roll()-.5)*1.122,v=(roll()-.5)*.172,r=.0021+.0102*roll()**2
   const a=roll()*PI,t=roll()*.67+.39,dy=.002+r*roll()*.68
   const color=tint([0x674128,0x9a7350,0x624632,0xa9916e,0x795238][i%5],.64+.58*roll())
   const top=bed(u+.14*r,v,dy),ring=[]
   for(let j=0;j<6;j++){
     const phase=(j+roll()*.28)*PI/3,x=r*cos(phase),z=r*sin(phase)*t
     ring.push(bed(u+x*cos(a)-z*sin(a),v+x*sin(a)+z*cos(a),-.0016))
   }
   for(let j=0;j<6;j++)tri(top,ring[(j+1)%6],ring[j],color)
 }
}

export function tampSoil(geometry,center){
 const {position,color}=geometry.attributes
 const packed=position.array.slice(),tint=color.array.slice()
 const heights=new Float32Array(position.count)
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i)
   const extra=.025+.006*cos(47*x+42*z)+.005*sin(82*z-68*x)+.004*sin(283*x+175*z)
   heights[i]=extra*(.36+.64*smoothstep(0,.032,Math.min(w-Math.abs(x-center),d-Math.abs(z-3.242))))
 }
 return (p,edge)=>{
   const outward=p<=.5
   for(let i=0;i<position.count;i++){
     const k=3*i,u=position.getX(i)
     const loose=outward?.28+.72*smoothstep(.017,.088,u-edge):.28*smoothstep(.022,.093,edge-u)
     const lift=loose*(1-smoothstep(.89,1,p))
     position.array[k+1]=packed[k+1]+lift*heights[i]
     const light=1+.46*lift
     for(let j=k;j<k+3;j++)color.array[j]=tint[j]*light
   }
   position.needsUpdate=color.needsUpdate=true
   return 1.159+.008*(1-smoothstep(.49,.56,p))
 }
}
