import * as T from 'three'
import {ware} from './ware.js'

// Cups, boards and knives at their real thickness.
const {sin,cos,PI}=Math,TAU3=PI*2/3
export const mugScale=.715
// Pressed steel under two coats of enamel. The lip is rolled over and dark,
// the handle is a folded strap, and every edge that meets a stone is chipped.
export function enamelMug({seed=21,out='green',inner='cream',lip=0x18201f}={}){
 const k=ware(seed)
 k.turn(out,[[0,.0035],[.04,.0035],[.0425,.001,.8],[.0465,.0002,1],[.0495,.0025,.9],[.0512,.0085,.45],[.0528,.022,.1],[.0556,.056],[.0584,.092],[.0601,.1105,.15],[.0606,.1145,.4]],{shade:p=>.86+.16*Math.min(1,p.y*14)})
 k.turn(inner,[[.0592,.1145],[.058,.1],[.0545,.056],[.0515,.022],[.0497,.0125],[.0455,.0075],[0,.0062]],{shade:(p,n,c)=>{const r=Math.hypot(p.x,p.z);
  // Old coffee keeps a ring at each height where it once stood.
  const tide=.5*Math.exp(-(((p.y-.0125)/.004)**2))+.22*Math.exp(-(((p.y-.056)/.006)**2))+(p.y<.009?.34*r/.046:0);c.lerp(new T.Color(0x6e3f1b),Math.min(.6,tide))}})
 k.ring([out,{c:lip}],.0602,.0029,{at:[0,.1148,0],wear:.62,n:10,steps:56})
 const strap=[[.0545,.0965,0],[.0635,.1035,0],[.0835,.0995,0],[.0945,.0835,0],[.0945,.064,0],[.0865,.0455,0],[.0715,.0355,0],[.0532,.0315,0]]
 k.tube([out,{}],strap,t=>.0036-.0003*Math.sin(PI*t),{flat:2.45,n:14,steps:34,wear:t=>.35+.42*Math.sin(PI*t)})
 for(const [x,y] of [[.0585,.0985],[.0545,.0325]])k.ball(out,.0062,{at:[x,y,0],scale:[.7,1,1.25],wear:.7})
 // Turned large and set down at its true size, 90 mm across the lip.
 const mug=k.mesh('Enamel mug');mug.geometry.scale(mugScale,mugScale,mugScale);return mug
}
// A heavy enamel stockpot. The base is baked black, the lip and the two loop
// handles are bound in dark enamel.
export function stockpot(){
 const k=ware(23),dark=['red',{c:0x1a1c1d}]
 k.turn('red',[[0,.0045],[.148,.0045],[.153,.001,.8],[.1615,.0035,1],[.1675,.0145,.7],[.1715,.038,.15],[.1805,.12],[.1878,.2],[.1895,.2225,.35]],{shade:(p,n,c)=>{const h=p.y+.012*sin(5*Math.atan2(p.x,p.z)+1)+.006*sin(13*Math.atan2(p.x,p.z));return .1+.9*T.MathUtils.smoothstep(h,.004,.062)}})
 k.turn('cream',[[.1868,.2225],[.1845,.196],[.1775,.12],[.1685,.04],[.1605,.0135],[.148,.0088],[0,.0078]],{shade:(p,n,c)=>{const r=Math.hypot(p.x,p.z),scale=.34*Math.exp(-(((p.y-.126)/.005)**2))+(p.y<.012?.18+.2*sin(r*70)**2:0);c.lerp(new T.Color(0x5d4a34),scale)}})
 k.ring(dark,.1882,.0046,{at:[0,.2232,0],wear:.55,steps:72})
 for(const s of [-1,1]){
  k.tube(dark,[[s*.176,.166,-.052],[s*.2,.1745,-.0515],[s*.2265,.181,-.041],[s*.2385,.1835,-.016],[s*.2385,.1835,.016],[s*.2265,.181,.041],[s*.2,.1745,.0515],[s*.176,.166,.052]],.0068,{flat:1.35,n:11,steps:40,wear:t=>.2+.55*sin(PI*t)})
  for(const z of [-.052,.052])k.ball(dark,.0165,{at:[s*.1845,.168,z],scale:[.34,1.15,1],wear:.45})
 }
 return k.mesh('Enamel stockpot')
}
export function potLid(){
 const k=ware(24),dark=['red',{c:0x1a1c1d}]
 k.turn('red',[[.195,-.001,1],[.1985,.0032,1],[.196,.0068,.9],[.182,.0102,.2],[.1735,.0155,.35],[.168,.0195,.2],[.128,.0295],[.07,.0385],[.022,.0425],[0,.043]])
 k.turn('cream',[[0,.038],[.07,.034],[.128,.025],[.166,.0145],[.1735,.0085],[.174,-.0055,.6],[.1775,-.0065,.8],[.1795,-.003,.6],[.183,.0005],[.195,-.001,1]])
 k.ring(dark,.1968,.0027,{at:[0,.0033,0],wear:.6,steps:72})
 // The vent and the riveted knob, scorched on one side.
 k.ring('brass',.0052,.0018,{at:[.088,.0366,0],rot:[0,0,-.13],n:7,steps:14,wear:.7});k.ball('soot',.0042,{at:[.088,.0363,0],flatten:.4})
 k.turn('brass',[[.0185,.0405,.3],[.0192,.0445,.9],[.0135,.0475,.6],[.0125,.053]]);k.turn('beech',[[.0125,.052],[.0205,.0575,.4],[.0268,.068,.9],[.0262,.0775,1],[.0185,.0865,.7],[.0075,.0895,.4],[0,.09]],{shade:p=>.72+.5*Math.max(0,p.x)/.027})
 k.ball('brass',.0052,{at:[0,.0895,0],flatten:.5,wear:.9})
 return k.mesh('Stockpot lid')
}
export function trivetIron(){
 const k=ware(25)
 k.ring('black',.128,.0062,{at:[0,.0125,0],flat:.8,wear:.2});k.ring('black',.088,.0045,{at:[0,.0135,0],wear:.25})
 for(let i=0;i<6;i++){const a=i*PI/3+.2,x=sin(a),z=cos(a);k.tube('black',[[.052*x,.0145,.052*z],[.09*x,.0152,.09*z],[.13*x,.014,.13*z]],t=>.0052-.0012*t,{n:8,steps:8,flat:1.5,wear:.35})}
 for(let i=0;i<3;i++){const a=i*TAU3+.2;k.tube('black',[[.128*sin(a),.013,.128*cos(a)],[.137*sin(a),.007,.137*cos(a)],[.139*sin(a),.0022,.139*cos(a)]],.0058,{n:8,steps:7,wear:.5})}
 // One long tail with a hole to lift it by.
 k.tube('black',[[.13,.013,.0],[.165,.0155,0],[.198,.0135,0]],t=>.006-.0012*t,{n:8,steps:9,flat:1.6,wear:.25});k.ring('black',.0125,.0042,{at:[.2105,.0125,0],n:8,steps:22,wear:.5})
 return k.mesh('Forged trivet')
}

export function hobRing(){
 const k=ware(26)
 k.turn('iron',[[0,.0005],[.062,.0005],[.0715,.0015],[.0725,.0035,.4],[.084,.0045,.5],[.0855,.0075,.8],[.0848,.0138,1],[.081,.0152,.8],[.062,.0148,.2],[.0595,.0132,.6],[.057,.0148,.4],[.03,.0146,.15],[.0265,.0122],[.0175,.0118],[.0145,.0062],[0,.0055]],{n:56})
 k.rod('iron',[-.0185,.0118,0],[.0185,.0118,0],.0042,.0042,{wear:1})
 return k.mesh('Hob ring')
}
export function poker(){
 const k=ware(27),turns=[]
 k.tube('iron',[[0,.395,0],[0,.2,0],[.001,.05,0],[.004,.022,0],[.0145,.004,0],[.028,.0035,0]],t=>.0064-.0018*t,{n:9,steps:30,wear:t=>t>.8?.8:.12,shade:p=>p.y<.09?.55:1})
 k.tube('iron',[[0,.05,0],[-.008,.028,0],[-.0125,.012,0]],t=>.005-.0025*t,{n:8,steps:7,shade:()=>.55})
 for(let j=0;j<4;j++){const pts=[];for(let i=0;i<=26;i++){const u=i/26,a=j*PI/2+u*PI*2.6,r=.0045+.0082*sin(PI*u);pts.push([r*cos(a),.392+.094*u,r*sin(a)])}k.tube('iron',pts,.0027,{n:7,steps:44,wear:.75})}
 k.ball('iron',.0088,{at:[0,.391,0],wear:.6});k.ball('iron',.0088,{at:[0,.488,0],wear:.7})
 const hook=[];for(let i=0;i<=16;i++){const a=-PI/2+i*PI*1.78/16;hook.push([.0145*cos(a),.5075+.0145*sin(a),0])}
 k.tube('iron',hook,.0034,{n:8,steps:28,wear:.6})
 return k.mesh('Poker')
}
export function ashDrawer(){
 const k=ware(28)
 k.box('iron',[.424,.088,.014],{at:[2.72,.325,3.358],r:.004,rub:.01});k.box('iron',[.36,.05,.006],{at:[2.72,.325,3.366],r:.003})
 for(const [w,x,z,d] of [[.004,2.522,3.2,.3],[.004,2.918,3.2,.3]])k.box('iron',[w,.052,d],{at:[x,.322,z],r:.0015})
 k.box('iron',[.4,.004,.3],{at:[2.72,.298,3.2],r:.001});k.box('iron',[.4,.052,.004],{at:[2.72,.322,3.052],r:.0015})
 // Fine grey ash with a few dead coals.
 k.sheet(['brick',{c:0x9a948c}],(u,v)=>[2.526+.388*u,.316+.012*sin(u*7+1)*sin(v*5+2)+.006*sin(u*23)*cos(v*17)-.012*(2*v-1)**4,3.35-.29*v],22,16,{shade:p=>.86+.24*sin(p.x*61)*cos(p.z*47)})
 for(let i=0;i<14;i++)k.put('char',new T.IcosahedronGeometry(k.rnd(.005,.011),0),{at:[2.72+k.rnd(-.17,.17),.322,3.2+k.rnd(-.12,.12)],rot:[k.rnd(0,3),0,0]})
 k.rod('iron',[2.72,.325,3.366],[2.72,.325,3.386],.006);k.ball('brass',.0135,{at:[2.72,.325,3.393],wear:.7})
 return k.mesh('Ash drawer')
}
export function flueIron(){
 const k=ware(29),at=[2.322,0,2.74],R=.079
 const seam=h=>[[R,h-.02],[R+.0045,h-.014,.8],[R+.0045,h+.012,.8],[R,h+.018]]
 k.turn('black',[[.112,.8925,.5],[.111,.8985,.8],[.093,.905,.3],[.083,.92],[R,.945],...seam(1.27),...seam(1.86),[R,2.42],[R+.004,2.425,.7],[R+.004,2.46,.7],[R-.002,2.465],[R-.012,2.46]],{at,n:40,shade:p=>p.y>2.3?1-.55*(p.y-2.3)/.2:p.y<1.05?.78:1})
 // The long lock seam, its rivets, and a rain cowl on three straps.
 k.tube('black',[[2.322+R*sin(-2.4),.95,2.74+R*cos(-2.4)],[2.322+R*sin(-2.4),2.42,2.74+R*cos(-2.4)]],.0055,{flat:.5,n:8})
 for(const h of [1.27,1.86])for(let i=0;i<7;i++){const a=i*TAU3/2.333+.2;k.ball('iron',.0048,{at:[2.322+(R+.0045)*sin(a),h,2.74+(R+.0045)*cos(a)],wear:.8})}
 for(let i=0;i<3;i++){const a=i*TAU3+.5;k.tube('iron',[[2.322+.083*sin(a),2.43,2.74+.083*cos(a)],[2.322+.092*sin(a),2.5,2.74+.092*cos(a)],[2.322+.1*sin(a),2.568,2.74+.1*cos(a)]],.0034,{flat:2.6,n:8,steps:9})}
 k.turn('black',[[.02,2.569],[.13,2.558],[.138,2.5555,.8],[.139,2.559,.8],[.075,2.592],[.02,2.612],[.012,2.625,.6],[0,2.628]],{at,n:40,shade:(p,n)=>n.y<0?.35:1})
 return k.mesh('Range flue')
}
export function damperKey(){
 const k=ware(30)
 k.rod('iron',[0,0,-.098],[0,0,.104],.0052);k.turn('iron',[[.0145,.079,.4],[.0145,.0845,.8],[.007,.087]],{rot:[PI/2,0,0],n:18})
 k.ring('iron',.024,.0042,{at:[0,.028,.106],rot:[PI/2,0,0],n:9,steps:30,wear:.8});k.ball('iron',.0078,{at:[0,0,.105],wear:.7});k.ball('iron',.0062,{at:[0,-.017,.105],wear:.7})
 k.rod('iron',[0,-.017,.105],[0,.005,.105],.0042)
 return k.mesh('Damper key')
}
