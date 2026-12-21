// Fixed fittings. All coordinates are in the cabin frame and all parts append
// to existing material batches. The workbench and the chair keep the original
// footprints, with the drawing book and lamp in reach in either cabin.
const {sin,cos,PI}=Math, tau=2*PI
const oak=0xa35e32,ash=0xe9ad6a,dark=0x593526,teal=0x386260,brass=0xd69850,steel=0x99a9a8,iron=0x393336
export function windowDress({A,F,batch,clothGrid,tint,pole,cx,sill,top,inner}){
 const linen=batch('ticking')
 const accent=A?0x973427:0x346963
 // In the workshop a short striped blind rolls up against the lintel.
 if(!A){
  const y=top-.289
  pole([cx-inner*.505,y,-.36],[cx+inner*.505,y,-.36],.084,0xcead7b,'plain',12)
  clothGrid(linen,22,12,(u,t)=>F(cx+inner*(u-.5),top-.127-.162*t-.017*sin(PI*u),
    -.35-.012*sin(u*24)-.012*sin(t*PI)),(u,v)=>tint(v>.69&&v<.9||v>.49&&v<.58?accent:0xf7d99d))
  for(const s of [-1,1]){
   const x=cx+s*inner*.39
   pole([x,top-.127,-.39],[x,y-.034,-.404],.023,dark)
   pole([x,y-.034,-.404],[x,y-.036,-.321],.023,dark)
   pole([x-.019,y,-.405],[x+.019,y,-.405],.014,brass,'iron')
  }
  const x=cx+inner*.443
  pole([x,y,-.364],[x,y-.346,-.364],.008,0xd0b37c,'plain',5)
  pole([x,y-.346,-.364],[x,y-.398,-.364],.025,ash)
  return
 }
 // Full-length linen, bunched against two cords. Side panels leave the candle free.
 for(const s of [-1,1]){
  const point=(u,t)=>{
   const pinch=Math.exp(-(((t-.66)/.101)**2))
   const pleat=sin(21*u+t+s)+.31*sin(42*u+t)
   const width=inner*(.395-.167*t-.124*pinch)
   return F(cx+s*(inner*.493-u*width),top-.139-(top-sill-.282)*t+.018*t*sin(19*u+s),
      -.394-.024*pleat*(1-.49*pinch)-.018*sin(t*PI*2))
  }
  clothGrid(linen,22,24,point,(u,t)=>tint(t>.625&&t<.68||t>.89&&t<.93||t>.956?accent:
    t>.94?0xe5b463:0xffeac4,.96+.1*sin(21*u+t+s)))
 }
}

export function furnish({A,phase,box,pole,bar,blade,batch,tint,clothGrid}){
 const rod=(a,b,w,c)=>pole(a,b,w,c,'iron',8)
 const plain=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,'plain',-1)
 const knob=(x,y,z)=>{
  rod([x,y,z],[x,y,z+.024],.053,iron)
  rod([x,y,z+.024],[x,y,z+.045],.038,brass)
  rod([x,y,z+.045],[x,y,z+.065],.062,brass)
 }
 const arch=(x,y,z,r,h,d,c,n=12)=>{
  const p=i=>[x+r*cos(PI*i/n),y+h*sin(PI*i/n),z]
  for(let i=0;i<n;i++)pole(p(i),p(i+1),d,c,'plain',6)
 }
 if(A){
  // A writing chair with splayed stiles, an arched crest and spindle back.
  for(const s of [-1,1]){
   const x=1.314+s*.274
   pole([x,.339,-1.044],[x,1.248,-.969],.058,oak)
   for(const y of [.573,.661,1.083,1.222,1.254])
    pole([x,y,-1.044+(y-.339)*.082],[x,y+.024,-1.042+(y-.339)*.082],.079,y===1.254?ash:dark)
   box(1.314,.308,-1.19+s*.132,.514,.037,.037,dark)
  }
  for(let j=-2;j<=2;j++){
   const x=1.314+.091*j
   pole([x,.64,-1.019],[x,1.17,-.974],.027,ash)
   pole([x,.822,-1.004],[x,.978,-.994],.042,oak)
  }
  box(1.314,.651,-1.019,.556,.061,.046,oak)
  box(1.314,1.145,-.973,.568,.106,.057,oak)
  arch(1.314,1.18,-.967,.267,.083,.043,oak)
  for(let j=0;j<10;j++){
   const a=j*tau/10
   pole([1.314+.022*cos(a),1.145+.022*sin(a),-.94],[1.314+.046*cos(a),1.145+.043*sin(a),-.94],.008,0xedb661,'plain',5)
  }
  rod([1.314,1.145,-.946],[1.314,1.145,-.933],.033,brass)
  // A red seat pad and piping, and a small stack of cloth-bound journals.
  box(1.314,.552,-1.213,.569,.055,.336,0xa43c2a,'plain')
  plain(1.314,.55,-1.211,.573,.006,.338,0xeabd7a)
  for(let i=0;i<3;i++){
   const x=.808+.018*cos(i*4),y=.976+i*.061,z=-1.702+.021*sin(i*5),color=[0x643529,0x436362,0x983625][i]
   for(const s of [-1,1])plain(x,y+s*.026,z,.304,.007,.209,color)
   plain(x,y,z,.291,.046,.198,0xe9cf9f)
   plain(x,y,z+.099,.303,.052,.014,color)
   for(let s of [-1,1])plain(x+s*.114,y,z+.107,.008,.046,.003,0xeac47c)
  }
  return
 }

 // A pair of ash snowshoes hung above the bed. The rails taper into
 // tails, with rawhide diamonds braced between the two curved bows.
 box(3.511,2.276,1.409,.138,.111,1.166,oak)
 for(const side of [-1,1]){
  const z=1.409+side*.248
  const width=t=>.192*Math.pow(Math.max(0,sin(PI*t)),.61)*(1.16-.514*t)
  const at=(u,t,depth=0)=>[3.406-.058*Math.exp(-((t/.14)**2))+depth,
     2.324-1.181*t,z+side*(.103*t-.043)+u*width(t)]
  pole([3.535,2.287,z-.04*side],[3.298,2.287,z-.04*side],.048,oak)
  for(const s of [-1,1]){
   for(let i=0;i<18;i++)
    pole(at(s,i/18),at(s,(i+1)/18),.026,ash,'larch',6)
   pole(at(s,.929),[3.406,1.022,z+.068*side+.015*s],.023,oak)
   for(const [lo,hi] of [[.03,.32],[.598,.966]]){
    for(let i=0;i<7;i++){
     const a=lo+(hi-lo)*i/8,b=lo+(hi-lo)*(i+2)/9
     pole(at(s,a),at(-s,b),.008,0xd8b079,'plain',4)
    }
   }
   pole(at(s*.43,.339),at(s*.52,.589),.012,0xc17c49,'plain',6)
  }
  for(let t of [.322,.596])pole(at(-1,t),at(1,t),.031,oak)
  for(let t of [.377,.521]){
   for(let j=0;j<8;j++){
    const point=i=>at((i-4)*.14,t,-.082*sin(PI*i/8))
    bar(point(j),point(j+1),.012,.051,0x8a3821,'plain')
   }
  }
 }
 // Faggio. A boarded tool chest fixed to the wall beside the hearth.
 for(let j=0;j<10;j++){
  const x=-2.111+.136*j
  box(x,1.666,-2.306,.134,1.294,.086,tint(teal,1.12+.21*sin(j*6.9)))
 }
 for(const s of [-1,1]){
  const x=-1.499+s*.689
  box(x,1.678,-2.227,.077,1.373,.197,oak)
  box(-1.499,1.671+s*.641,-2.213,1.46,.081,.257,ash)
  for(const y of [1.039,2.314])rod([x,y,-2.098],[x,y,-2.068],.033,brass)
 }
 // Frame saw. The keyed windlass tensions a twisted cord, opposite the toothed blade.
 const saw=(u,v,z=-2.138)=>[-1.499+.935*u+.091*v,1.913+v-.091*u,z]
 bar(saw(-.584,0),saw(.584,0),.046,.062,ash)
 for(const s of [-1,1]){
  const x=.563*s
  bar(saw(x,-.225),saw(x,.217),.052,.066,oak)
  rod(saw(x,0,-2.241),saw(x,0,-2.092),.035,brass)
  pole(saw(x,-.16,-2.14),saw(x+s*.099,-.16,-2.14),.066,ash)
  for(const h of [-.012,.012])pole(saw(x,.177+h),saw(0,.177-h),.01,0xf7dfaa,'plain',5)
 }
 bar(saw(0,.228),saw(.093,-.006),.034,.023,dark)
 bar(saw(-.568,-.164),saw(.568,-.164),.013,.061,steel,'iron')
 const teeth=batch('iron')
 for(let k=0;k<37;k++){
  const x=-.541+.029*k
  teeth.tri(saw(x,-.19),saw(x+.021,-.209),saw(x+.028,-.19),tint(steel),0,0,1,0,1,1)
 }
 // Gouges have turned handles with horn ends and a brass ferrule.
 box(-1.75,1.304,-2.206,.772,.054,.141,oak)
 for(let j=0;j<6;j++){
  const x=-2.064+.126*j,h=1.514+.033*sin(7.1*j),z=-2.149
  for(const [a,b,d,c,m] of [[1.109,1.143,.032+j*.004,steel,'iron'],[1.143,1.349,.023,steel,'iron'],
    [1.338,1.381,.055,brass,'iron'],[1.381,h,.066,j%2?ash:oak,'larch'],[h,h+.024,.074,dark,'larch']])
    pole([x,a,z],[x,b,z],d,c,m,8)
 }
 bar([-1.11,1.515,-2.129],[-1.218,1.103,-2.129],.057,.052,ash)
 bar([-1.257,1.465,-2.126],[-.98,1.394,-2.126],.112,.138,oak)
 for(let x of [-1.208,-1.072])rod([x,1.347,-2.333],[x,1.347,-2.082],.024,brass)
 // Deep parts drawers beneath the notebook, and a maple face vise.
 box(1.512,.492,-1.887,1.516,.538,.657,dark)
 for(const s of [-1,1]){
  box(1.512,.224,-1.848+s*.308,1.588,.054,.088,oak)
  box(1.512+s*.773,.474,-1.872,.055,.475,.606,teal)
 }
 for(const s of [-1,1])for(let j=0;j<3;j++){
  const x=1.512+s*.375,y=.322+.169*j
  box(x,y,-1.514,.736,.158,.086,teal)
  box(x,y,-1.469,.66,.108,.015,tint(teal,1.45))
  knob(x,y,-1.463)
  plain(x+.214,y,-1.457,.127,.05,.008,0xc59155)
  plain(x+.214,y,-1.451,.101,.036,.004,0xf0deb6)
  plain(x+.214,y,-1.448,.056,.006,.003,0x6c4a32)
 }
 box(.758,.825,-1.428,.338,.208,.071,ash)
 rod([.758,.824,-1.401],[.758,.824,-1.357],.097,iron)
 pole([.66,.645,-1.34],[.856,1.003,-1.34],.026,oak)
 for(const s of [-1,1]){
  const x=.758+s*.094,y=.824+s*.173
  pole([x-.009,y-.016,-1.34],[x+.009,y+.016,-1.34],.044,ash)
 }
 // Small jointer plane and a ribbon of beech on the open end of the bench.
 box(.78,.993,-1.798,.328,.091,.128,ash)
 plain(.78,.954,-1.798,.329,.011,.129,dark)
 bar([.774,.99,-1.797],[.88,1.141,-1.797],.083,.018,steel,'iron')
 bar([.766,1.013,-1.797],[.825,1.114,-1.797],.067,.035,oak)
 pole([.667,1.01,-1.797],[.649,1.113,-1.797],.046,dark)
 pole([.649,1.113,-1.797],[.656,1.142,-1.797],.066,oak)
 const curl=t=>[.77-.084*t+.028*t*cos(t*11),1.051+.039*t+.029*t*sin(t*11),-1.753]
 for(let i=0;i<14;i++)bar(curl(i/14),curl((i+1)/14),.031,.003,0xffdb91,'plain')

 // Fit the storage loft only after the hoist has come down.
 phase('creels',8)
 // A high slatted loft on knee brackets. The space below it stays clear
 // for moving the high shelf and winding the three bunches of herbs.
 for(let x of [.819,3.297]){
  box(x,2.557,-1.839,.083,.078,1.041,oak)
  bar([x,2.121,-2.349],[x,2.555,-1.399],.071,.084,oak)
  box(x,2.377,-2.31,.092,.471,.071,oak)
 }
 for(let j=0;j<6;j++)box(2.058,2.621,-2.15+j*.149,2.731,.064,.129,j%2?oak:ash)
 box(2.058,2.599,-1.318,2.74,.147,.081,oak)
 for(let x of [.821,3.299])rod([x,2.574,-1.302],[x,2.574,-1.258],.038,brass)
 // Wicker creels with alternating courses and hoops. Each narrow strip
 // changes sides of the upright as it passes from stake to stake.
 function creel(x,y,z,r,h){
  const at=(u,v,bulge=0)=>{
   const a=u*tau,d=r*(.744+.256*v+.07*sin(v*PI))+bulge
   return [x+d*cos(a),y+h*v,z+d*.79*sin(a)]
  }
  const buf=batch('botany')
  for(let j=0;j<12;j++)for(let k=0;k<22;k++){
   const p=(a,b)=>at((k+a)/22,(j+b)/12,.008*cos(PI*(k+a+j)))
   buf.face(p(0,0),p(0,1),p(1,1),p(1,0),tint(j%3?0xc38446:0xe6ad64,.9+.153*sin(31*j+k*23)),0,0,1,1)
  }
  for(let i=0;i<11;i++)pole(at(i/11,0,.004),at(i/11,1,.012),.014,dark,'plain',5)
  for(let i=0;i<22;i++)pole(at(i/22,1,.005),at((i+1)/22,1,.005),.028,ash,'plain',6)
  pole([x,y,z],[x,y+.014,z],r*1.204,dark,'plain',14)
  arch(x,y+h,z,r,h*.659,.031,oak)
 }
 creel(1.75,2.654,-1.736,.308,.324)
 creel(2.371,2.654,-1.705,.238,.246)
 phase()
 // Drying wall. The long batten extends the onion rail over the jug board,
 // with narrow, denser sprays of sage and golden yarrow at the cool end.
 box(-3.531,2.035,.375,.126,.137,2.585,oak)
 rod([-3.375,2.026,.667],[-3.375,2.026,1.622],.036,iron)
 rod([-3.58,2.026,1.577],[-3.375,2.026,1.577],.042,iron)
 for(let k=0;k<2;k++){
  const z=.883+.466*k,top=1.944+.018*k
  pole([-3.375,2.039,z],[-3.385,top,z],.012,0xf5c371,'plain',6)
  for(let j=0;j<13;j++){
   const a=j*2.399,fall=.364+.129*cos(a*4)+.103*k
   const sprig=t=>[-3.397+.051*cos(a)*t,top-t*fall,z+(.138+.036*cos(5*a))*sin(a)*t]
   pole(sprig(0),sprig(1),.007,0xb3a55d,'plain',4)
   for(let i=0;i<6;i++){
    const b=a+i*2.71,p=sprig(.19+i*.141)
    blade(p,[.026*cos(b),-.083,.064*sin(b)],[-sin(b),0,cos(b)],[0,1,0],k?.013:.03,
      tint(k?0x938d44:0x76905f,.99+.23*sin(b*2)))
   }
   const [x,y,u]=sprig(1),c=k?0xe6b043:0xa492c4
   pole([x,y,u],[x,y-(k?.027:.066),u],k?.043:.025,c,'plain',6)
  }
  for(let i=0;i<3;i++)pole([-3.39,top-.013*i,z],[-3.39,top-.013*i-.012,z],.063+i*.009,0xf1c677,'plain',9)
 }
 phase('creels',8)
 // A striped, fringed throw, folded over the end of the rail.
 const sheet=(u,t)=>{
  const a=Math.min(PI*.5,Math.max(0,(t-.27)*PI*4))
  const fall=Math.max(0,t-.395)
  return [2.783+.46*u-.022*fall,2.686+.014*sin(18*u+t*3)-.087*(1-cos(a))-.918*fall,
     -1.518+.893*Math.min(t,.27)+.087*sin(a)+.021*sin(u*26+t*5)]
 }
 clothGrid(batch('ticking'),21,36,sheet,(u,t)=>tint(t>.94||t>.82&&t<.87||Math.abs(u-.5)>.445?
   0xffe1a4:t>.74&&t<.927?0xa14427:0x477b75,.95+.095*sin(26*u+5*t)))
 for(let k=0;k<21;k++){
  const [x,y,z]=sheet((k+.5)/21,1)
  pole([x,y,z],[x+.015*sin(k),y-.052-.012*sin(k*7),z+.009],.009,0xe8c78f,'plain',4)
 }
 phase()
}
