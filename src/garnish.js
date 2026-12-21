import * as T from 'three'

const {sin,cos,PI}=Math
const milk=0xfff2cb,gold=0xfac552,green=0x55823a,toast=0xad5823
const point=(a,d,y=.003)=>[d*cos(a),y,d*sin(a)]
const shift=([x,y,z],a,d,h=0)=>[x+d*cos(a),y+h,z+d*sin(a)]

// One serving in pot coordinates. A strip follows the surface with a
// raised spine, tapering down to a dab of cream or the tip of a leaf.
export function topping(k,parent,id){
 return k.batch(parent,({put,bar,oval})=>{
  function ribbon(c,path,width,height=.004,n=14){
   const p=[],ix=[]
   for(let i=0;i<=n;i++){
    const t=i/n,[x,y,z]=path(t),q=path(t+.001),a=Math.atan2(q[2]-z,q[0]-x)+PI/2
    for(const v of [-1,0,1]){
     const w=v*width(t),m=p.length/3
     p.push(x+w*cos(a),y+(v?0:height),z+w*sin(a))
     if(v!==-1&&i)ix.push(m-4,m-3,m,m-4,m,m-1)
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setIndex(ix);g.computeVertexNormals();put(g,c)
  }
  function cream(){
   ribbon(milk,t=>point(t*10.7+.73,.018+.164*t,.002),t=>.017*(1-.81*t),.003,58)
   for(let j=0;j<4;j++)oval(milk,point(11.58+.13*j,.184,.001),[.009-.0017*j,.003,.007-.001*j],[],6)
  }
  function herbs(x,z,angle,c=green,w=.021){
   const p=[x,.006,z]
   for(const a of [angle,angle+2.28,angle-1.79]){
    const mid=t=>shift(p,a+.21*t,.085*t,.007*sin(t*PI))
    ribbon(c,mid,t=>w*sin(PI*t)**.76*(1+.11*sin(11*PI*t)),.004,16)
    bar(0xb9cb78,shift(mid(.01),a,0,.004),shift(mid(.53),a,0,.004),.0024,.0009,5)
   }
  }
  function sprig(a,fern=false){
   const p=point(a+PI,.092,.006)
   bar(0x66923e,p,shift(p,a,.192),.003,.001,5)
   for(let i=0;i<7;i++)for(const side of [-1,1]){
    const angle=a+side*1.07,base=shift(p,a,.024*i+.018),l=(fern?.057:.036)*(1-i*.084)
    const stem=t=>shift(base,angle-side*.19*t,l*t,.003*sin(PI*t))
    ribbon(i%2?0x578837:0x7baa45,stem,t=>(fern?.002:.009)*sin(PI*t),.002,6)
    if(!fern)continue
    // The pale thread-like divisions of dill fork from a darker rachis.
    for(let j=0;j<4;j++)for(const s of [-1,1]){
     const q=stem(.14+j*.215),dir=angle+s*(.86-.094*j)
     const len=l*(.48-.063*j+.053*sin(i*3+j))
     ribbon(j%2?0x88a943:0x628b36,t=>shift(q,dir-t*.22*s,len*t,.003*t),
       t=>.00154*(1-t*t),.0011,4)
    }
   }
  }
  function bread(rye=false){
   for(let j=0;j<5;j++){
    const a=j*2.4+id,p=point(a,.066+.027*j,.002)
    put(new T.BoxGeometry(.065,.017,.048),rye?0x713918:toast,p,[.04,a,.06])
    put(new T.BoxGeometry(.055,.004,.039),rye?0xbd7539:0xffc068,[p[0],.011,p[2]],[0,a,.03])
    for(let i=0;i<5;i++){
     const q=shift(p,i*2.4,.008+.002*i,.012)
     oval(i%2?0x9b511e:0xf9dc98,q,[.004,.002,.003],[],5)
    }
   }
  }
  function toma(){
   for(let i=0;i<16;i++){
    const p=point(i*2.4,.032+.008*i,.008)
    ribbon(i%2?milk:0xffdc82,t=>shift(p,i+.64*t,.041*t,.005*sin(PI*t)),()=>.004,.002,6)
   }
  }
  function rounds(rind,flesh,n=5){
   for(let i=0;i<n;i++){
    const p=point(i*2.4+.6,.065+.022*i,.006)
    bar(rind,[p[0],-.005,p[2]],p,.036,.037,20)
    bar(flesh,p,[p[0],.008,p[2]],.031,.031,20)
    for(let j=0;j<3;j++)oval(0xffecb3,shift(p,i+2.1*j,.015,.003),[.007,.002,.003],[0,-i-2.1*j,0],6)
   }
  }
  function strips(c){
   for(let j=0;j<4;j++){
    const path=t=>point(j*1.63+.97*t,.075+.073*t+.017*sin(t*5),.003)
    ribbon(c,path,t=>.009+.013*sin(PI*t),.008)
    for(let i=0;i<3;i++)oval(0x743020,path(.3+i*.19),[.013,.0085,.004],[0,-j*1.63,0],6)
   }
  }
  function chives(){
   for(let i=0;i<25;i++){
    const p=point(i*2.4,.019+.0045*i,.011)
    bar(i%2?green:0x7cab41,p,shift(p,i,.024),.004,.004,5)
   }
  }
  switch(id){
   case 0:bread();herbs(.006,.003,.7);break
   case 1:rounds(0xc85d14,0xffa331);sprig(-.8);break
   case 2:
    strips(0x962044)
    for(let i=0;i<12;i++)oval(milk,point(i*2.4,.039+.011*i),[.021,.011,.013],[0,i,0],7)
    break
   case 3:bread(true);toma();break
   case 4:cream();sprig(.68,true);break
   case 5:cream();herbs(-.01,.01,2.4,0x628865,.016);break
   case 6:rounds(0xf42749,0xffeed9);herbs(.028,-.055,1.84);break
   case 7:strips(0x642354);toma();herbs(-.026,.035,1);break
   case 8:strips(0xe04a1c);toma();break
   case 9:rounds(0x316629,0xbdd675);toma();herbs(0,0,2,0x298045);break
   case 10:
    for(let i=0;i<7;i++){
     const p=point(i*2.4,.067+.018*i)
     oval(toast,p,[.03,.015,.024],[0,i,0],9)
     oval(gold,shift(p,i,.006,.009),[.02,.007,.016],[0,i,0],7)
    }
    chives();break
   case 11:
    for(let i=0;i<3;i++){
     const p=point(i*2.1,.123)
     const arc=t=>shift(p,i+t*PI,.051)
     ribbon(0xffc30f,arc,()=>.009,.007)
     for(let j=0;j<6;j++)bar(gold,p,arc(j/5),.008,.014,5)
    }
    sprig(1.35,true);break
   case 12:
    for(let i=0;i<5;i++)put(new T.TorusGeometry(.033,.007,5,20),i%2?0x6c9236:0xc1df66,point(i*2.4,.069+i*.023),[PI/2,0,0])
    for(let i=0;i<21;i++)oval(0xffe7b7,point(i*2.4,.045+i*.007),[.013,.005,.007],[0,i,0],6)
    chives();break
  }
 })
}
