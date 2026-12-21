// Geometry in metres. Each stem, leaf, vein, petal and fruit in a shoot
// shares the same indexed surface. Only the edible part comes away.
import * as T from 'three'
const {cos,sin,PI,pow,abs}=Math, tau=2*PI
export const radial=([x,y,z],a,d,h,b=0)=>[x+d*cos(a)-b*sin(a),y+h,z+d*sin(a)+b*cos(a)]
export const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const up=new T.Vector3(0,1,0)
const hues=new Map()
function tint(h){
 if(!hues.has(h))hues.set(h,new T.Color(h))
 return hues.get(h)
}
const shear={nettle:.26,strawberry:.17,mint:.15,hazel:.118,rose:.14,hipLeaf:.094,lemon:.14,primrose:.075,elm:.105,bramble:.13,cherry:.088,maple:.11}
export function organ(rand){
 const p=[],c=[],idx=[]
 const add=(point,h,f=1)=>{
  const i=p.length/3,col=tint(h)
  p.push(...point);c.push(col.r*f,col.g*f,col.b*f)
  return i
 }
 function rod(a,b,d,h,tip=d*.76,n=5){
   const w=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
   if(!w.lengthSq())return
   const u=new T.Vector3().crossVectors(w,abs(w.y)>.97?new T.Vector3(0,0,1):up).normalize()
   const v=new T.Vector3().crossVectors(w,u)
   const q=p.length/3
   for(let j=0;j<n;j++){
     const t=tau*j/n,x=cos(t),z=sin(t)
     for(const k of [0,1])add((k?b:a).map((m,i)=>m+(k?tip:d)*(x*u.getComponent(i)+z*v.getComponent(i))),h,(.79+.2*k)*(1+x*.1))
     const m=q+j*2,l=q+(j+1)%n*2
     idx.push(m,l,m+1,l,l+1,m+1)
   }
 }
 // Vary radius along meridians for the pome shoulders, cheeks and ribs.
 function bulb(base,r,h,paint,n=10,m=7,shape='',phase=0){
   const q=p.length/3
   for(let j=0;j<=m;j++){
     const f=j/m,y=-cos(f*PI),span=sin(f*PI)
     for(let k=0;k<n;k++){
       const a=k*tau/n,flute=cos(5*a+phase)
       let d=1,off=0
       if(shape==='pear')d=(1-.41*y-.12*sin(PI*y))*(1+.018*flute)
       if(shape==='hip')d=(1-.14*y-.22*pow(Math.max(0,y),3))*(1+.024*flute+.026*cos(2*a-phase))
       if(shape==='quince')d=(1-.198*y-.075*sin(PI*y))*(1+.068*flute+.013*cos(8*a-y*6))
       if(shape==='apple'){d=1+.11*y+.035*flute;off=-pow(abs(y),8)*y*.18}
       if(shape==='strawberry')d=1+.47*y+.018*flute
       if(shape==='stone')d=1-.112*pow(Math.max(0,cos(a+phase)),60)
       if(shape==='walnut')d=1+.072*cos(12*a+y*2)+.04*sin(a*23-y*5)
       if(shape==='mast')d=(1-.31*y)*(1+.28*cos(3*a))
       if(shape==='chestnut')d=1-.29*y
       if(shape==='medlar')d=1+.13*y+.046*flute
       const color=typeof paint==='function'?paint(y,a):paint
       add(radial(base,a,r*span*d,h*(y+off)),color,(.88+.16*y+.13*cos(a+phase))*(.95+.1*rand()))
       if(j){
         const i=q+(j-1)*n+k,l=q+(j-1)*n+(k+1)%n
         if(j>1)idx.push(i,i+n,l)
         if(j<m)idx.push(l,i+n,l+n)
       }
     }
   }
 }
 function leaf(start,a,L,w,lift,color,shape='oval',curl=.13){
   const petal=shape==='petal', narrow=w<L*.105,hip=shape==='hipLeaf'
   const rows=narrow?6:shear[shape]?18:12,cols=narrow?2:4
   const roll=rand()*.72-.36,bow=(rand()-.5)*.19
   const ink=petal?0xfff2c7:hip?0xbfc574:0xa8bd65
   const q=p.length/3
   function point(t,b,peak=0){
     const s=sin(t*PI),r=abs(b)
     let width=pow(Math.max(.00001,s),narrow?.62:.74)
     if(petal||shape==='primrose'||shape==='strawberry')width*=.5+t
     if(shape==='heart'||shape==='lemon'||shape==='hazel'||shape==='nettle')width=pow(Math.max(.001,s),.61)*(1.56-1.24*t)
     if(shape==='bay')width*=.94+.046*sin(t*8*PI)
     if(shape==='needle')width=1-.77*t
     if(shape==='dandelion')width*=.64+.6*t+.46*sin(t*8*PI)
     if(shape==='arrow')width=width*.85+Math.max(0,.23-t)*3.3
     if(shape==='maple')width*=.83+.32*cos(4*PI*t)
     if(hip)width*=1.2-.42*t+.046*b*sin(a+5*t)
     width*=1-(shear[shape]||0)*(Math.round(t*rows)%2)*r*r
     const depth=t*L-(shape==='heart'?.26:shape==='arrow'?.31:shape==='dandelion'?.06:0)*L*r*(1-t)
     const side=w*b*width
     if(hip){
       const twist=roll*(.48+1.4*t)+.12*sin(6*t+a)
       const vein=.5+.5*cos(t*12*PI-r*4.19)
       const cup=w*width*(.37*r*r+.026*cos(PI*9*t+b)*r+.049*vein)
       const y=lift*t+L*curl*(s-.7*t*t)+side*twist+cup+peak
       const tooth=(Math.round(t*rows)%2?0:.022)*L*r*r*s
       return radial(start,a,depth+tooth,y,side+L*bow*s)
     }
     const y=lift*t+L*curl*(.97*s-.36*t*t)+side*roll+w*width*(.22*r+.042*Math.sin(26*t+b))*r+peak
     return radial(start,a,depth,y,side+L*bow*s)
   }
   for(let j=0;j<=rows;j++){
     const t=j/rows
     for(let k=0;k<=cols;k++){
       const b=k*2/cols-1
       const f=(.65+.43*t+.154*abs(b)+.08*rand())*(k===cols/2?1.13:1)
       const rib=hip&&(j-Math.abs(k-2))%3===0
       const i=add(point(t,b),hip&&abs(b)===1&&t>.72&&sin(a*7)>.49?0xb3973e:color,
         hip?f*(.71+.32*t+.09*sin(a*4+b*2+t*7)+(rib?.32:0)):f)
       if(k&&j)idx.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1)
     }
   }
   if(hip){
     // A single tapered ribbon follows the central fold. The secondary
     // veins use the existing rows so the close view stays inexpensive.
     for(let j=0;j<=rows;j++){
       const t=j/rows,r=.034-.022*t
       add(point(t,-r,.00012),ink,.79+.17*t)
       const i=add(point(t,r,.00012),ink,.8+.17*t)
       if(j)idx.push(i-3,i-1,i,i-3,i,i-2)
     }
   }else if(!petal&&!narrow&&L>.045){
     for(let j=0;j<5;j++)rod(point(j/5,0,.00034),point((j+1)/5,0,.00034),L*(.0073-.0012*j),ink,L*(.006-.0011*j),3)
     if(w>.022)for(let i=1;i<5;i++)for(const k of [-1,1]){
       const t=i*.147
       rod(point(t,0,.00034),point(t+.175,k*.85,.00021),L*.0029,ink,.0001,3)
     }
   }
 }
 function flower(at,a,r,color,petals=5,heart=0xf2b632){
   for(let j=0;j<petals;j++)leaf(at,a+j*tau/petals,r,r*(petals<6?.46:.25),r*.31,color,'petal',-.12)
   bulb(at,r*.285,r*.256,heart,7,4)
 }
 function geometry(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   g.setIndex(idx);g.computeVertexNormals()
   // Keep a continuous grain on the bark and the bloom of the fruit,
   // including when a cutting is separated and rotated into the basket.
   const uv=new Float32Array(2*p.length/3)
   for(let i=0,j=0;i<p.length;i+=3){
     uv[j++]=(p[i]+.38*p[i+2])/.136
     uv[j++]=(p[i+1]-.72*p[i+2])/.162
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2))
   return g
 }
 return {leaf,bulb,rod,flower,geometry,empty:()=>!idx.length}
}
