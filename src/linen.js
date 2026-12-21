import * as T from 'three'

const {sin,cos,min,PI}=Math,N=192
const fabrics=[],swatches=[]
const style=i=>Number.isInteger(i)&&i>=0&&i<6?i:0

// The camp's original washed red check.
function camp(){
 const data=new Uint8Array(N*N*4)
 const stripe=x=>x<4||x>187?.82:x>=10&&x<13?.37:x>178&&x<181?.37:0
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const red=.58*(stripe(x)+stripe(y))+.21*((x%96<46?1:0)+(y%96<46?1:0))
   const weave=1+.075*sin(x*1.57)*cos(y*1.57)+.029*sin(x*.82)+.033*cos(y*1.5)
   const i=4*(y*N+x)
   for(let k=0;k<3;k++)data[i+k]=min(255,([244,218,175][k]-min(1,red)*[90,184,148][k])*weave)
   data[i+3]=255
 }
 return data
}

function canvas(size){
 const el=document.createElement('canvas')
 el.width=el.height=size
 return el.getContext('2d')
}

function embroidery(index){
 const c=canvas(N),cream='#fff2cf',gold='#e8b953',pine='#294e42'
 c.translate(0,N);c.scale(1,-1)
 c.fillStyle=['','#244c72','#a5b999','#f4dfb4','#ffe7c9','#162e4b'][index]
 c.fillRect(0,0,N,N)
 c.lineJoin=c.lineCap='round'
 function place(x,y,angle,scale,paint){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);paint();c.restore()
 }
 function stitch(path,ink,w=2,fill){
  const p=new Path2D(path)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(ink){c.strokeStyle=ink;c.lineWidth=w;c.stroke(p)}
 }
 function bead(x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
 }
 function leaf(x,y,angle,scale,light,dark){
  place(x,y,angle,scale,()=>{
   stitch('M0 0 Q-24 -16 0 -49 Q22 -25 0 0Z',dark,2,light)
   stitch('M0 0 Q6 -25 0 -49 Q22 -25 0 0Z',null,0,dark)
   stitch('M0 0L0 -41 M0 -12L-7 -22 M0 -23L-6 -31 M0 -18L7 -28',cream,1.8)
  })
 }
 function blossom(rays,thread,shadow){
  for(let i=0;i<rays;i++)place(0,0,i*2*PI/rays,i%2?.78:1,()=>{
   stitch('M0 -6 Q-20 -22 0 -58 Q19 -30 0 -6Z',shadow,2,thread)
   stitch('M0 -13L0 -43 M0 -21L-5 -31 M0 -27L5 -36',shadow,1.8)
  })
  bead(0,0,15,'#87522e')
  for(let i=0;i<6;i++)bead(10*cos(i*PI/3),10*sin(i*PI/3),4,gold)
  bead(0,0,5,cream)
 }
 function diamond(){
  for(let i=0;i<4;i++)place(0,0,i*PI/2,1,()=>{
   stitch('M-48 -44h12v-12h12v-12h12v-12h12v-12',cream,4)
   stitch('M0 -92v12h12v12h12v12h12v12h12 M0 -72v14', '#89c8d9',4)
   stitch('M0 -5L-15 -29L0 -52L15 -29Z','#b7e4ea',3,'#6ba3bd')
   stitch('M0 -18L-5 -29L0 -40L5 -29Z',null,0,cream)
   stitch('M20 -20h14 M27 -27v14',cream,4)
  })
  bead(0,0,6,cream)
 }
 function herbs(){
  stitch('M-31 58 Q-8 3 15 -31',pine,4)
  leaf(-21,35,-1.25,.93,'#567a50',pine)
  leaf(-20,34,1.4,1.15,'#74925c',pine)
  leaf(-5,5,-.93,1.14,'#468066',pine)
  leaf(-5,5,1.12,1.18,'#537952',pine)
  leaf(10,-22,.27,.96,'#608554',pine)
  place(-28,-45,0,.24,()=>blossom(6,cream,'#efce92'))
  place(40,34,0,.2,()=>blossom(6,cream,'#efce92'))
 }
 function quince(){
  stitch('M-1 -15Q3 -40 -15 -55','#6b4626',5)
  leaf(-6,-43,1.74,1.08,'#628248',pine)
  leaf(-7,-40,-1.02,.72,'#8e9a50',pine)
  stitch('M0 -22 C-25 -31 -19 -4 -33 5 C-51 27 -24 58 0 51 C32 60 48 24 34 6 C21 -7 27 -31 0 -22Z','#874d25',3,'#e99521')
  stitch('M-1 -18 C-22 -24 -15 -4 -30 9 Q-44 40 -7 45 Q23 35 9 3Z',null,0,'#ffc84a')
  stitch('M-12 -8Q-10 -15 -4 -14 M-24 11Q-31 19 -26 27',cream,5)
  stitch('M10 42Q30 39 30 20 M-4 48L0 45L5 48','#a35426',3)
 }
 function berries(){
  stitch('M-26 9Q-10 -12 -9 -46Q0 -20 21 6 M0 27L-3 -18',pine,4)
  leaf(-9,-42,1.81,1.06,'#537244',pine)
  leaf(-9,-42,-2,.81,'#708449',pine)
  for(const [x,y] of [[-25,9],[21,5],[1,32]]){
   bead(x,y,21,'#712138');bead(x-1,y-3,17,'#bf2640')
   bead(x-5,y-7,10,'#dc4044');bead(x-8,y-10,4,cream)
   place(x+4,y+10,.4,1,()=>stitch('M-4 0h8M0 -4v8','#551d30',3))
  }
 }
 if(index===4){
  c.fillStyle='rgba(179,20,32,.45)'
  for(const n of [0,48,96,144]){
   c.fillRect(n,0,24,N);c.fillRect(0,n,N,24)
   c.fillRect(n+27,0,2,N);c.fillRect(0,n+27,N,2)
  }
 }
 const pattern=[null,diamond,herbs,quince,berries,()=>blossom(10,'#fbf4e1','#9dbbc6')][index]
 // Half-drop repeats give the plate a different embroidered detail at each edge.
 for(const x of [0,N])for(const y of [0,N]){
  if(index===5)place(x,y,.28,.62,()=>blossom(8,gold,'#aa672e'))
  else place(x,y,index===1?0:-.46,index===1?1:.77,pattern)
 }
 if(index===5||index===3){
  c.setLineDash([4,5])
  stitch('M0 96L96 0L192 96L96 192Z',index===5?gold:'#b87831',2)
  c.setLineDash([])
  for(const [x,y] of [[0,96],[96,0],[192,96],[96,192]]){
   place(x,y,0,.28,()=>blossom(6,cream,index===5?'#94bac6':'#d38a39'))
  }
 }
 place(96,96,index===1?0:.17,index===5?1.2:1,pattern)

 // A plain weave with a faint, diagonal twist to the yarn.
 const pixels=c.getImageData(0,0,N,N).data
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=4*(y*N+x),t=PI/2
  const yarn=1+.094*sin(t*x)*cos(t*y)+.032*sin(t*x*.5)+.038*cos(t*y)+.032*cos(t*(x+y))
  for(let k=0;k<3;k++)pixels[i+k]*=yarn
 }
 return new Uint8Array(pixels.buffer)
}

export function linen(index=0){
 const i=style(index)
 if(fabrics[i])return fabrics[i]
 const fabric=new T.DataTexture(i?embroidery(i):camp(),N,N)
 fabric.needsUpdate=true;fabric.wrapS=fabric.wrapT=T.RepeatWrapping
 fabric.colorSpace=T.SRGBColorSpace;fabric.repeat.set(5,4)
 fabric.generateMipmaps=true;fabric.minFilter=T.LinearMipmapLinearFilter;fabric.anisotropy=4
 return fabrics[i]=fabric
}

export function swatch(index=0){
 const i=style(index)
 if(swatches[i])return swatches[i]
 const source=canvas(N),thumb=canvas(48)
 source.putImageData(new ImageData(new Uint8ClampedArray(linen(i).image.data.buffer),N,N),0,0)
 thumb.imageSmoothingQuality='high'
 thumb.translate(0,48);thumb.scale(1,-1)
 thumb.drawImage(source.canvas,0,0,48,48)
 return swatches[i]="url('"+thumb.canvas.toDataURL()+"')"
}
