import * as T from 'three'
import {ground} from '../site.js'

// Working drawings in metres. Each rigid piece goes through ware once.
// Painted witness marks on the dog clutch recur on the carried half.
const {PI,sin,cos}=Math,half=PI/2,tau=2*PI,front=[half,0,0]
const patina=['brass',{c:0xa88148,m:.56}],pipe=['copper',{c:0x874f35,m:.59}]
const worn=['grey',{c:0x75634d}],rubber=['horn',{c:0x232d2c,r:.58}]
const green=['flecked',{c:0x35716a}],gold=['cream',{c:0xdd9b3e}]
const slate=['stone',{c:0x635f58,m:.01}],shadow=['stone',{c:0x3d403d,m:.02}]
const bar=(k,s,whd,at,rot)=>k.put(s,new T.BoxGeometry(...whd),{at,rot,wear:.38,along:whd[0]>whd[1]?'x':'y'})
const rod=(k,s,a,b,r)=>k.tube(s,[a,b],r,{caps:false,n:8})
const bend=(k,s,p,r,n=12)=>k.tube(s,p,r,{n:8,steps:n,caps:false})
const ring=(k,s,R,r,at,rot,n=17)=>k.ring(s,R,r,{at,rot,steps:n,n:5,wear:.62})
const pin=(k,s,r,h,at,rot,n=10)=>k.put(s,new T.CylinderGeometry(r,r,h,n),{at,rot,along:'y',wear:.42})
const bolt=(k,x,y,z)=>pin(k,patina,.009,.009,[x,y,z],front,6)
const sides=[-1,1]

function collar(k,live){
 // Opposed dogs and a rakish, cloth-wrapped ear. Rotates about the bore.
 pin(k,'brass',.054,.038,[0,0,.014],front,8)
 pin(k,live?rubber:'black',.034,.012,[0,0,.038],front)
 ring(k,pipe,.031,.004,[0,0,.045],front)
 for(const i of sides){
  k.box(i===1?gold:green,[.058,.034,.041],{at:[.066*i,0,.027],r:.006})
  bolt(k,.074*i,0,.049)
 }
 if(live){
  pin(k,'copper',.026,.02,[0,0,.053],front,6)
  bar(k,gold,[.036,.006,.005],[0,0,.064])
 }
}
function spindle(k){
 pin(k,'iron',.015,.074,[0,-.026,0])
 pin(k,'brass',.028,.025,[0,0,0],null,6)
 k.box(green,[.042,.031,.193],{r:.008,at:[0,.007,.027],along:'z'})
 for(const z of [-.047,.103])bar(k,'cream',[.043,.004,.009],[0,.022,z])
 pin(k,'steel',.011,.01,[0,.026,0],null,6)
 // Thicker wood on the end one takes hold of.
 pin(k,'walnut',.025,.076,[0,.005,.111],front)
 ring(k,'brass',.023,.004,[0,.005,.137],front,12)
}
function coil(k){
 for(let i=0;i<3;i++)ring(k,rubber,.14,.014,[0,.155,.027*i-.027],front,27)
 for(const a of [-.81,.75,PI]){
  k.within({at:[sin(a)*.14,.155+cos(a)*.14,0],rot:[0,0,-a]},()=>{
   bar(k,'leather',[.032,.038,.088],[0,0,0])
   bolt(k,0,0,.046)
  })
 }
 bend(k,rubber,[[-.11,.071,.025],[-.083,.044,.066],[.015,.056,.066],[.035,.098,.045],[.035,.161,-.027]],.014)
 k.within({at:[.035,.146,-.009],rot:[PI,0,.1]},()=>{
  pin(k,'iron',.023,.082,[0,0,.02],front)
  collar(k,true)
 })
 pin(k,'oak',.022,.131,[0,.292,0],[0,0,half])
 for(const x of [-.056,.056])ring(k,patina,.021,.003,[x,.292,0],[0,0,half],12)
}
function reel(k){
 for(const side of sides){
  const x=.239*side
  bar(k,worn,[.071,.897,.075],[x,.34,-.066],[0,0,-side*.042])
  bar(k,'cutDark',[.073,.009,.076],[x+side*.018,.788,-.066])
  bolt(k,x+.01*side,.626,-.021)
  rod(k,'iron',[x,.055,.174],[x,.422,-.046],.014)
 }
 k.box('oak',[.65,.075,.087],{at:[0,.654,-.066]})
 bend(k,patina,[[0,.65,-.07],[0,.659,.082],[0,.682,.128],[0,.713,.129]],.014)
 for(let i=0;i<3;i++){
  const x=(i-1)*.111
  rod(k,'iron',[x,.474,-.066],[x,.26,-.066],.021)
  pin(k,patina,.035,.035,[x,.411,-.066],null,6)
  bar(k,i===1?gold:green,[.061,.023,.024],[x,.331,-.032])
 }
 rod(k,pipe,[-.18,.445,-.066],[.18,.445,-.066],.024)
 bend(k,rubber,[[-.15,.443,-.066],[-.21,.233,-.064],[-.2,.027,-.059],[-.37,-.01,-.125]],.022)
 bend(k,rubber,[[.11,.267,-.066],[.13,.045,-.025],[.155,.016,-.244],[.12,-.082,-.37]],.021)
}
function old(k,connected){
 const x=-.171
 bend(k,connected?pipe:rubber,[[x,-.1,.033],[x,.197,.033],[x,.292,.04],[x,.319,.088]],.021)
 if(connected){
  rod(k,patina,[x,.238,.033],[0,.238,0],.019)
  pin(k,patina,.035,.053,[0,.238,0],null,6)
 }else{
  pin(k,'iron',.051,.16,[0,.008,0],null,9)
  pin(k,'brass',.036,.033,[0,.103,0],null,6)
  ring(k,gold,.032,.005,[0,.119,0])
 }
 pin(k,patina,.04,.032,[x,.307,.084],front,6)
}
function pull(k){
 pin(k,'iron',.015,.057,[0,0,.015],front)
 ring(k,gold,.058,.009,[0,.055,.045],front)
 bar(k,'leather',[.062,.023,.021],[0,.112,.045])
 for(const x of [-.021,.021])bolt(k,x,.112,.056)
}

function riser(k,t){
 const [x,z]=t.post,[u,h,v]=t.joint,[,lip,out]=t.lip
 // The backing fixes the saddle to the wall or to a short driven post.
 const m=t.style==='inside'?'oak':worn
 bar(k,m,[.072,h+.14,.055],[u,h/2-.032,v-.076])
 bar(k,'cutDark',[.073,.007,.055],[u,h+.039,v-.076])
 rod(k,pipe,[u,h,v-.063],[u,h,v+.016],.027)
 ring(k,'iron',.076,.008,[u,h,v-.015],front,18)
 bar(k,gold,[.023,.012,.02],[u,h+.078,v-.014])
 if(!t.installed){
  // The sawn ends distinguish the hollow log from the metal washstand,
  // a pair of loose hoops from the wide wooden bath.
  if(t.style==='barrel'||t.style==='vat'){
   const vat=t.style==='vat'
   for(const y of [.066,.121])k.ring('iron',vat?.297:.219,.01,{at:[0,y,0],scale:[vat?1.63:1,1,1],n:5,steps:24})
   for(let i=-1;i<2;i++)bar(k,i?'larch':worn,[.069,.38,.023],[i*.075,.18,-.11],[.23,0,-.066*i])
  }else if(t.style==='trunk'){
   for(const side of sides)pin(k,'bark',.112,.17,[side*.214,.106,-.064],[0,0,half],10)
   bar(k,worn,[.55,.055,.17],[0,.232,-.064])
  }else if(t.style==='inside'){
   k.box('zinc',[.347,.05,.159],{at:[0,.671,-.161]})
   bar(k,green,[.346,.014,.011],[0,.689,-.082])
  }else if(t.style==='tap')pin(k,slate,.172,.065,[0,.016,out],null,9)
  return
 }
 const high=lip+.116
 rod(k,pipe,[x,-.067,z],[x,high,z],.021)
 pin(k,patina,.032,.054,[x,.093,z],null,6)
 bend(k,pipe,[[u,h,v-.047],[u,h,z],[x,h,z]],.017,7)
 pin(k,patina,.031,.059,[x,h,z],null,7)
 pin(k,'brass',.043,.069,[x,high,z],null,8)
 // S-neck, gland and aerator with a dark recess inside the mouth.
 bend(k,patina,[[x,high,z],[x,high,z+.054],[x,high,out-.053],[x,high-.032,out],[x,lip,out]],.019)
 pin(k,'brass',.027,.035,[x,lip+.014,out],null,8)
 pin(k,'black',.017,.006,[x,lip-.004,out])
 ring(k,'tin',.022,.004,[x,lip+.001,out],null,13)
 for(const y of [high-.036,high+.034])ring(k,'copper',.035,.004,[x,y,z])
 // A narrow deck in front of the tap leaves the pour clear for a pail.
 if(t.style==='tap'){
  pin(k,slate,.181,.081,[0,.003,out],null,9)
  for(const side of sides)bar(k,shadow,[.009,.007,.224],[.063*side,.042,out])
 }
}

function trough(k){
 const centre=[0,.462,-.082],rot=[0,0,-half]
 // A real hollow half trunk. Split the bark, the adzed channel and end
 // grain at their arrises. Two straps continue under the belly.
 k.turn('bark',[[.128,-.46],[.138,-.23],[.135,.273],[.13,.46]],
  {at:centre,rot,n:16,arc:PI,wob:.022})
 k.turn('oak',[[.105,.427],[.109,.16],[.107,-.31],[.105,-.427]],
  {at:centre,rot,n:16,arc:PI,wob:.016})
 for(const s of sides){
  k.turn('cutDark',[[.001,-.016],[.128,-.016],[.129,.016],[.001,.016]],
   {at:[s*.444,.462,-.082],rot,n:14,arc:PI})
  bar(k,'cut',[.92,.016,.027],[0,.46,-.082+.118*s],[0,s*.004,.001])
  bar(k,'oak',[.064,.355,.174],[s*.317,.161,-.082])
  bar(k,shadow,[.162,.121,.23],[s*.319,.009,-.082],[0,.11*s,.02*s])
  const p=[]
  for(let i=0;i<=10;i++)p.push([s*.318,.463-.139*sin(i*PI/10),-.082+.139*cos(i*PI/10)])
  bend(k,'iron',p,.01,12)
  for(const z of [-.215,.052])pin(k,'iron',.014,.008,[s*.318,.469,z])
 }
 bar(k,worn,[.68,.058,.051],[0,.165,-.083])
 pin(k,patina,.021,.067,[-.461,.411,-.081],[0,0,half])
}
function basin(k){
 const at=[0,0,-.151],scale=[1.78,1,1]
 k.turn('zinc',[[.002,.623],[.082,.623],[.11,.657],[.127,.752],[.135,.766],[.126,.772],[.119,.758],[.102,.667],[.074,.635],[.002,.635]],
  {at,scale,n:24,wob:.008})
 k.ring(green,.13,.006,{at:[0,.769,-.151],scale,n:6,steps:27})
 for(const s of sides){
  const x=s*.167
  bar(k,'iron',[.026,.018,.219],[x,.65,-.185])
  rod(k,'iron',[x,.391,-.267],[x,.642,-.107],.012)
  bar(k,worn,[.054,.711,.055],[x,.323,-.274])
 }
 bend(k,'lead',[[0,.63,-.151],[0,.508,-.151],[0,.489,-.191],[0,.499,-.233],[0,.05,-.249],[0,-.046,-.249]],.019)
 pin(k,patina,.03,.012,[0,.636,-.151])
 for(let i=0;i<6;i++)pin(k,'black',.004,.003,[sin(i*tau/6)*.017,.644,-.151+cos(i*tau/6)*.017],null,6)
}
function staves(k,vat){
 const height=vat?.561:.722,r=vat?.303:.219,scale=[vat?1.61:1,1,1],n=vat?23:18
 const path=[[r-.012,.028],[r+.007,height*.51],[r,height],[r-.011,height+.004],[r-.022,height-.002],[r-.018,height*.45],[r-.032,.073]]
 for(let i=0;i<n;i++){
  const a=i*tau/n
  k.turn(i%4===1?'oak':i%4===3?worn:'larch',path,{n:2,from:a,arc:tau/n-.003,scale})
 }
 pin(k,'walnut',r-.028,.035,[0,.063,0],null,n)
 if(vat)bar(k,'walnut',[.629,.039,.37],[0,.064,0])
 for(const s of sides)bar(k,worn,[vat?.68:.288,.086,.067],[0,.019,s*r*.47])
 for(const y of [.128,height*.5,height-.062]){
  const radius=r+(y===height*.5?.009:y===.128?-.003:.004)
  k.turn('iron',[[radius-.004,y-.017],[radius+.003,y-.017],[radius+.003,y+.017],[radius-.004,y+.017]],{n,scale})
  for(const a of [0,.13])bolt(k,sin(a)*radius*scale[0],y,cos(a)*radius+.005)
 }
 if(!vat){
  pin(k,patina,.033,.091,[0,.217,r+.024],front,6)
  bend(k,pipe,[[0,.217,r+.043],[0,.217,r+.121],[0,.17,r+.127]],.012)
  rod(k,'brass',[0,.23,r+.064],[0,.254,r+.064],.009)
 }
}
function bung(k){
 k.box(green,[.108,.022,.025],{at:[0,0,0],r:.005})
 pin(k,patina,.012,.014,[0,.013,0],null,6)
 bar(k,gold,[.014,.004,.021],[.039,.012,0])
}
function vessel(k,t){
 if(t.raised){
  for(let i=-3;i<=3;i++){
   bar(k,i%2?worn:'oak',[1.648,.062,.113],[0,.027,.114*i])
   for(const x of [-.763,.763])pin(k,'iron',.007,.005,[x,.059,.114*i],null,6)
  }
 }
 riser(k,t)
 if(!t.installed)return
 if(t.style==='trunk')trough(k)
 if(t.style==='inside')basin(k)
 if(t.style==='barrel'||t.style==='vat')staves(k,t.style==='vat')
}

function ditch(k,layout){
 const [x,z]=layout.ditch,[cx,cz]=layout.corner,[,tz]=layout.toe,y=ground(x,z)
 // Low courses of schist flank a dark cut. Keep the fall below ankle
 // height behind the house, then follow the slope down its west side.
 function course(a,b,c,d){
  const n=Math.ceil(Math.hypot(c-a,d-b)/.254),dx=(c-a)/n,dz=(d-b)/n
  const len=Math.hypot(dx,dz),rx=dz/len,rz=-dx/len
  for(let i=0;i<n;i++){
   const u=a+(i+.5)*dx,v=b+(i+.5)*dz,h=ground(u,v)-y
   const rise=ground(u+dx*.5,v+dz*.5)-ground(u-dx*.5,v-dz*.5)
   const rot=[-Math.atan2(rise,len),Math.atan2(dx,dz),0,'YXZ']
   bar(k,shadow,[.148,.065,Math.hypot(len,rise)+.011],[u-x,h-.013,v-z],rot)
   for(const s of sides){
    const m=k.rnd(.095,.13),gap=k.rnd(.103,.128)
    const at=[u-x+rx*gap*s,h+.017+k.rnd(-.01,.01),v-z+rz*gap*s]
    bar(k,i%3?slate:wornStone,[m,.108,Math.hypot(len,rise)-.007],at,[rot[0],rot[1]+k.rnd(-.083,.083),k.rnd(-.12,.12),'YXZ'])
    if(i%4===1)bar(k,slate,[m*.75,.028,len*.83],[at[0],at[1]+.053,at[2]],rot)
   }
  }
 }
 const wornStone=['stone',{c:0x8a806d,m:0}]
 course(x+1.39,z,cx,cz);course(cx,cz,cx,tz)
 for(const s of sides){
  bar(k,'iron',[.049,.493,.047],[0,.21,s*.148])
  bar(k,patina,[.072,.057,.067],[0,.433,s*.148])
  for(let i=1;i<4;i++)bar(k,'iron',[.027,.029,.29],[s*.084*i,.092,0])
 }
 pin(k,'iron',.024,.35,[0,.401,0],front)
 bar(k,worn,[.31,.202,.123],[.33,.064,.179],[.04,.082,.01])
}
function slide(k){
 bar(k,'oak',[.036,.209,.239],[0,0,0])
 for(const h of [-.083,.083])bar(k,'iron',[.051,.026,.253],[0,h,0])
 rod(k,'iron',[0,.073,0],[0,.319,0],.014)
 pin(k,'brass',.024,.051,[0,.321,0],null,6)
 k.box(gold,[.214,.04,.042],{at:[0,.347,0],r:.009})
 for(const x of [-.078,.078])ring(k,'leather',.026,.005,[x,.347,0],[0,0,half],10)
}
function pipeRun(k,paths){
 for(const path of paths){
  bend(k,rubber,path,.017,Math.max(8,path.length*2))
  // Wrap and staple the line to the slope where it changes direction.
  for(let i=2;i<path.length-1;i+=12){
   const [x,y,z]=path[i],[a,,b]=path[i-1]
   k.within({at:[x,y,z],rot:[0,Math.atan2(x-a,z-b),0]},()=>{
    bend(k,'iron',[[-.033,-.033,0],[-.027,.015,0],[0,.022,0],[.027,.015,0],[.033,-.033,0]],.005,6)
    ring(k,patina,.017,.003,[0,0,.037],front,9)
   })
  }
 }
}

export const cast={vessel,bung,collar,spindle,coil,reel,old,pull,ditch,slide,pipeRun}
