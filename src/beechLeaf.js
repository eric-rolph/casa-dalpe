import * as T from 'three'

// One continuous surface from the cut end of the stalk to the pointed tip.
// Measured in metres, upper face towards +Z. Instance tint supplies the hue.
export function beechLeaf(variant=0){
 const {sin,cos,PI,abs,pow}=Math
 const birch=variant%2===1,phase=variant*2.719
 const width=[.038,.042,.041,.041,.0375,.043][variant]
 const xyz=[],rgb=[],idx=[],margin=[]
 const mid=t=>.004*sin(phase)*t+.0025*(sin(5*t+phase)-sin(phase))
 const keel=t=>.0032*cos(phase)*sin(PI*t)+.004*(1+sin(phase))*.5*t**5
 function point(x,y,z,c,g=.937,b=.821,rim=0){
   xyz.push(x,y,z)
   rgb.push(c,c*g,c*b)
   margin.push(rim)
   return xyz.length/3-1
 }
 // Join each transverse strip to the last. The flared base has a fan
 // on each side of the midrib where the lamina opens out of the stalk.
 let prev
 function strip(row){
   if(prev){
     const d=(row.length-prev.length)/2
     for(let j=0;j<d;j++){
       idx.push(prev[0],row[j+1],row[j])
       idx.push(prev.at(-1),row.at(-1-j),row.at(-2-j))
     }
     for(let j=0;j<prev.length-1;j++)
       idx.push(prev[j],prev[j+1],row[j+d],prev[j+1],row[j+d+1],row[j+d])
   }
   prev=row
 }
 for(const t of [1,.67,.33,0]){
   const x=(.005*sin(phase)-.004)*t+.002*sin(t*PI+phase)*t
   strip([-1,0,1].map(s=>point(x+s*(.0013-.00044*t),-.065-.025*t,
     .002*t*t+(s===0?.00072:0),s===0?.77:.26,.735,.45)))
 }
 const ribs=birch?7:8
 for(let i=1;i<2*ribs;i++){
   // Run paired, raised lateral veins out to the teeth. The bend goes
   // to zero at the tip so the last branches never cross one another.
   const branch=i%2===0
   for(const band of branch?[-1,0,1]:[0]){
     const ridge=branch&&band===0
     const row=[]
     for(const u of [-1,-.84,-.42,-.037,0,.037,.42,.84,1]){
       const a=abs(u),edge=a===1
       const t=i/(2*ribs)+band*.012
       const f=t+t*(1-t)*(.51+.053*sin(phase+i))*a
       const profile=pow(sin(PI*f),birch?.69:.65)*(1+(.45-f)*(birch?.73:.34))
       const tooth=edge?(ridge?1.044:band===1?.925:branch?.994:.968):1
       const x=u*width*profile*tooth*(1+.047*sin(3*i+u+phase)*a)
       const y=-.065+.132*f
       const roll=.0046+.0025*sin(phase+8*f+u)+.0019*cos(phase+2*u)
       const z=keel(f)+profile*(a*roll+.0014*u*cos(phase+13*f)
         +(u===0?.00065:0)+(ridge?.00052*a:0))
       const mottled=.77+.112*cos(phase+9*f+u*4)+.074*sin(i*32.13+phase+u*42)
       const shade=(u===0?1.26:ridge?1.05:mottled)*(edge?.56:1)
       row.push(point(mid(f)+x,y,z,shade,edge?.69:.95,edge?.45:.87,edge?1:0))
     }
     strip(row)
   }
 }
 const tip=point(mid(1),.067,keel(1),.45,.71,.54)
 for(let j=1;j<prev.length;j++)idx.push(prev[j-1],prev[j],tip)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('margin',new T.Float32BufferAttribute(margin,1))
 geo.setIndex(idx)
 geo.computeBoundingBox()
 geo.translate(0,0,-geo.boundingBox.min.z)
 geo.computeVertexNormals()
 return geo
}
