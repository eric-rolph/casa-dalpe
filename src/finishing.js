import * as T from 'three'

const {sin,cos,PI}=Math
const ease=T.MathUtils.smoothstep
const stone=0x705c4c,slate=0x65594f,brass=0xc88a45

// Keep the tools in board coordinates so the grip follows the close shot.
function mortar(r,k,base,id){
 const pestle=k.group([0,0,0],base),sprigs=k.group([0,.045,0],base)
 const herb=['dill','sage','radish greens'][id-4]
 k.batch(base,({put,bar,oval})=>{
  const path=[[0,0],[.071,0],[.078,.006],[.077,.017],[.105,.046],[.118,.097],
   [.116,.107],[.109,.111],[.095,.11],[.09,.1],[.081,.07],[.065,.048],[.039,.042],[0,.041]]
  put(new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),40),stone)
  put(new T.TorusGeometry(.113,.004,6,40),slate,[0,.088,0],[PI/2,0,0])
  for(const x of [-.119,.119])oval(slate,[x,.085,0],[.03,.017,.038])
  for(let j=0;j<15;j++){
   const x=-.184+.028*sin(j),z=.058*cos(j*2.2)
   if(!j)bar(0x718033,[-.163,.004,-.091],[-.2,.005,.077],.002)
   oval(j%2?0x69883f:0x91a854,[x,.006,z],[.018,.003,.007],[0,j,0],8)
  }
 })
 k.batch(pestle,({oval,bar})=>{
  oval(slate,[0,0,0],[.033,.032,.033],[],16)
  bar(stone,[0,.004,0],[0,.157,0],.028,.015,16)
  bar(slate,[0,.147,0],[0,.193,0],.016,.024,16)
  oval(stone,[0,.193,0],[.024,.012,.024],[],16)
 })
 k.batch(sprigs,({oval})=>{
  for(let j=0;j<50;j++){
   const a=j*2.4,d=.058*Math.sqrt(j/50)
   oval([0x638033,0x93b555,0x477735][j%3],[d*cos(a),.013+.01*sin(j),d*sin(a)],
    [.021,.005,id===4?.004:.012],[.23,a,.31*sin(a)],8)
  }
 })
 const mash=k.batch(base,({oval})=>{
  for(let j=0;j<105;j++){
   const a=j*2.4,d=.07*Math.sqrt(j/105)
   oval([0x96a631,0x567129,0x758e37][j%3],[d*cos(a),.048+.007*sin(j)+.013*(d/.07)**4,d*sin(a)],[.009,.006,.007],[],6)
  }
 })
 let beat=0
 return {ingredients:[sprigs,mash],mode:'turn',turns:1,from:[0,.114,0],surface:'mortar',seconds:1.25,
  hint:'Circle the pestle to crush the '+herb,fx:'basalt',move(t){
   const a=2*PI*t
   pestle.position.set(.041*cos(a),.083-.007*t+.003*sin(5*a),.041*sin(a))
   pestle.rotation.set(.27*sin(a),0,-.27*cos(a))
   sprigs.scale.set(1-.3*t,1-.95*t,1-.3*t)
   sprigs.rotation.y=-a*.56
   mash.scale.setScalar(.76+.24*t)
   if(t>beat+.21){beat=t;r.sound('mortar',.36)}
  }}
}

function grate(r,k,base){
 const tin=r.metal(0xc7cbc8)
 // Pressed steel sheet with real openings and a rolled cutting lip.
 const sheet=new T.Shape()
 sheet.moveTo(-.183,-.067);sheet.lineTo(.183,-.067)
 sheet.lineTo(.183,.067);sheet.lineTo(-.183,.067);sheet.closePath()
 k.batch(base,({box,oval,bar,arc,put})=>{
  for(const x of [-.177,.177]){
   box(0x7b4926,[x,.023,-.023],[.021,.046,.145],[],.005)
   bar(brass,[x,.049,-.087],[x,.049,.041],.005)
   for(const z of [-.08,.034]){
    oval(0x88562b,[x,.052,z],[.005,.003,.005])
    bar(0x4c311a,[x-.002,.055,z-.002],[x+.002,.055,z+.002],.00065)
   }
  }
  for(const z of [-.088,.042]){
   bar(0xbcc7c8,[-.17,.049,z],[.17,.049,z],.0034)
   bar(0x6a777b,[-.17,.045,z],[.17,.045,z],.0034)
  }
  for(let i=-6;i<=6;i++)for(let j=-2;j<=2;j++){
   const x=i*.024+(j%2 ? .005 : -.005),z=j*.023-.023
   const hole=new T.Path()
   hole.absellipse(x,-.023-z,.007,.0075,0,2*PI,true)
   sheet.holes.push(hole)
   const side=j%2?1:-1
   put(new T.TorusGeometry(.0075,.00135,5,12,PI),0xe1e6df,
    [x,.048,z],[-PI/2,.48*side,side*PI/2])
  }
  arc(0x925425,[[.18,.042,-.067],[.222,.046,-.067],[.223,.046,.016],[.18,.042,.016]],.009)
  for(const z of [-.05,-.043,-.036,-.029,-.022,-.015,-.008,-.001])
   bar(0xd39b56,[.229,.046,z],[.229,.046,z+.002],.01)
 })
 const metal=new T.ExtrudeGeometry(sheet,{depth:.002,curveSegments:7,bevelEnabled:false})
 metal.rotateX(-PI/2)
 r.mesh(metal,tin,[0,.046,-.023],base)
 const wedge=k.group([0,.053,-.026],base)
 const outline=new T.Shape()
 outline.moveTo(-.058,-.044);outline.lineTo(.055,-.011);outline.lineTo(.055,.012)
 outline.lineTo(-.058,.044);outline.quadraticCurveTo(-.07,0,-.058,-.044)
 const cheese=new T.ExtrudeGeometry(outline,{depth:.062,bevelSize:.002,bevelThickness:.002,bevelSegments:2})
 cheese.rotateX(-PI/2)
 r.mesh(cheese,r.mat(0xffdd8e,{roughness:.59}),[0,0,0],wedge)
 k.batch(wedge,({oval,put,arc})=>{
  // Irregular amber rind follows the circumference of the old wheel.
  const rind=new T.CylinderGeometry(.177,.177,.066,28,12,true,-PI/2-.26,.52)
  const p=rind.attributes.position,colors=new T.BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i),grain=sin(y*811+sin(z*197))*cos(z*546)
   const c=new T.Color(0xd78b32).lerp(new T.Color(0x844019),.28+.24*grain+.17*cos(213*z+109*y))
   colors.setXYZ(i,c.r,c.g,c.b)
   p.setX(i,p.getX(i)+.0008*grain)
  }
  rind.computeVertexNormals();rind.setAttribute('color',colors)
  put(rind,0xd78b32,[.109,.031,0])
  for(const y of [.003,.063])arc(0xefaa45,[[-.061,y,-.045],[-.067,y,0],[-.061,y,.045]],.0028)
  for(let j=0;j<25;j++){
   const x=.049*sin(j*2.4),z=.018*cos(j*7.3)*(1-11*x)
   const d=.0016+.0011*sin(j*2.7)
   oval(j%4?0xeab354:0xb77c3a,[x,.064,z],[1.32*d,.00065,d],[0,j,0],8)
   oval(0xffecae,[x,.009+.044*(.5+.5*sin(j)),.029-.292*x],[d,d,.0009],[],7)
  }
 })
 const flakes=Array.from({length:8},(_,i)=>k.batch(base,({put,oval})=>{
  for(let j=0;j<9;j++){
   const x=.097*cos(PI*(i+.5)/4)+.034*sin(j*4+i),z=.077+.028*cos(i+2*j)
   const curl=new T.TorusGeometry(.009+.002*sin(i+j),.0019,5,11,1.9+1.7*sin(j)**2)
   put(curl,j%2?0xffecad:0xffcb63,[x,.006+.005*(j%3),z],[1.3,j*4,i+j],[1,1,1.8])
   oval(0xf6d275,[x+.009,.002,z-.009],[.002,.002,.004],[0,j,0],6)
  }
 }))
 let last=0
 return {ingredients:flakes,mode:'scrub',passes:2,from:[.099,.1,-.026],to:[-.099,.1,-.026],seconds:1.15,
  hint:'Rub the toma back and forth across the grater',surface:'steel',fx:'snip',
  move(t){
   wedge.position.x=.099*cos(2*PI*t)
   wedge.rotation.y=-.063*sin(2*PI*t)
   wedge.scale.y=1-.39*t
   flakes.forEach((o,i)=>{
    const f=ease(t,i/8,(i+1)/8)
    o.visible=f>0;o.position.set(.009*sin(PI*f),.031*(1-f)+.006*sin(PI*f),-.056*(1-f))
   })
   if(t>last+.23){last=t;r.sound('metal',.23)}
  }}
}

function chop(r,k,base){
 base.rotation.y=-.27
 const knife=k.group([0,0,0],base)
 const blade=new T.Shape()
 blade.moveTo(-.069,.002);blade.lineTo(.048,.002);blade.quadraticCurveTo(.119,.003,.14,.047)
 blade.lineTo(-.069,.052);blade.closePath()
 const edge=new T.ExtrudeGeometry(blade,{depth:.004,bevelSize:.001,bevelThickness:.001,bevelSegments:1})
 edge.rotateY(PI/2)
 r.mesh(edge,r.metal(0xc7cccb),[-.002,0,-.021],knife)
 k.batch(knife,({box,bar})=>{
  box(0x754322,[0,.039,.102],[.027,.03,.12],[],.009)
  box(brass,[0,.039,.052],[.029,.032,.014])
  for(const z of [.08,.132])bar(brass,[-.014,.039,z],[.014,.039,z],.004)
 })
 const steps=7
 // Keep a single continuous shaft on the uncut side of the blade. The
 // remaining bundle becomes shorter only as each stroke touches the board.
 function stalks(j,remainder){
  const center=-.132+.044*j
  const q=k.batch(base,({put,bar})=>{
   for(let i=0;i<11;i++){
    const h=.006+.010*Math.floor(i/4),z=(i%4-1.5)*.012-.014
    const a=j?-.154+j*.044:-.164+.009*sin(5*i)
    const b=(remainder||j===steps-1) ? .152+.017*cos(9*i) : -.11+j*.044
    const point=x=>new T.Vector3(x-center,h+.001*sin(28*x+i),
      z+.005*sin(14*x+2*i)+.012*sin(4*i)*x*x*36)
    const path=new T.CatmullRomCurve3(Array.from({length:7},(_,n)=>point(a+(b-a)*n/6)))
    const d=.0053+.00072*sin(i*3.61)
    const tube=new T.TubeGeometry(path,remainder?14:4,d,9,false)
    const p=tube.attributes.position
    for(let k=0;k<p.count;k++){
     const x=p.getX(k)+center,o=point(x),f=1-.76*ease(x,.084,.184)
     p.setY(k,o.y+(p.getY(k)-o.y)*f)
     p.setZ(k,o.z+(p.getZ(k)-o.z)*f)
    }
    put(tube,[0x799c38,0x508232,0x39754b,0x65983d][i%4])
    const end=point(a),radius=d*(1-.76*ease(a,.084,.184))
    bar(0xc6d779,end.toArray(),[end.x+.0006,end.y,end.z],radius,radius,9)
    bar(0x44732e,[end.x-.0001,end.y,end.z],end.toArray(),radius*.61,radius*.61,8)
   }
  })
  q.position.x=center
  return q
 }
 const intact=Array.from({length:steps-1},(_,j)=>stalks(j,true))
 const bunch=Array.from({length:steps},(_,j)=>stalks(j,false))
 let hit=0
 return {ingredients:bunch,from:[-.11,.081,.108],to:[.154,.081,.108],surface:'hardwood',seconds:1.48,
  hint:'Draw the knife right to chop the chives',fx:'leaves',resumeDrag:true,move(t){
   const x=t*(steps-1),n=Math.floor(x),s=x-n
   knife.position.set(-.11+.044*(n+ease(s,.58,.94)),.055*cos(PI*s)**2,0)
   knife.rotation.x=-.11*cos(PI*s)**2
   const count=Math.floor(x+.5)
   intact.forEach((q,i)=>q.visible=count===i)
   bunch.forEach((q,i)=>{
    q.visible=i<count||count===steps-1
    const u=ease(x-i,.5,.97)
    q.position.set(-.132+.044*i-.008*(steps-1-i)*u,.006*sin(PI*u),u*(.049*sin(i*4.2+1)))
    q.rotation.y=.64*sin(i*7.6)*u
   })
   if(count>hit){hit=count;r.sound('snip',.56);r.sound('wood',.26)}
  }}
}

export function seasonPot(r,k,id,done){
 const group=k.group([-.075,.373,.766])
 k.batch(group,({box,bar})=>{
  box(0xbf8750,[0,.012,0],[.51,.024,.265],[],.012)
  for(const x of [-.222,.222])for(const z of [-.105,.105])
   bar(0x7b4926,[x,.023,z],[x,.0245,z],.007)
 })
 const base=k.group([0,.024,0],group)
 const step=id<=6?mortar(r,k,base,id):id<=9?grate(r,k,base):chop(r,k,base)
 step.move(0)
 r.view([-.122,1.018,1.167],[-.075,.448,.766],36,r.root,.32)
 r.tween(.33,null,()=>r.step({...step,parent:base,done(){
  // Follow the prepared food back to the pot. The handle rises on
  // the board side, then a small roll releases each piece over the lip.
  const spoon=k.group([-.079,.446,.794])
  k.batch(spoon,({bar,oval})=>{
   oval(0x925425,[0,0,0],[.083,.016,.062],[],22)
   bar(0xa46732,[.051,0,0],[.299,.042,0],.016,.012)
   bar(brass,[.274,.038,0],[.282,.039,0],.013)
  })
  const pieces=Array.from({length:24},(_,i)=>{
   const shade=id<=6?[0x849f45,0x536c29]:id<=9?[0xffd069,0xffeca6]:[0x48752b,0x95b946]
   const o=r.box(r.mat(shade[i%2]),[0,0,0],id<=9?[.028,.006,.009]:[.029,.012,.011],.002,spoon)
   o.rotation.y=i*2.4
   return o
  })
  const before=spoon.position.clone(),tip=new T.Vector3(-.054,.928,.037)
  r.hint(id<=6?'A spoonful of crushed herbs':id<=9?'Let the toma melt into the broth':'A handful of fresh chives')
  r.view([-.36,1.415,1.554],[.012,.698,.205],48,r.root,.62)
  let dipped=false
  r.tween(1.55,t=>{
   const f=ease(t,.095,.62)
   spoon.visible=t>.1
   spoon.position.lerpVectors(before,tip,f)
   spoon.position.y+=.208*sin(PI*f)
   spoon.rotation.x=-1.23*ease(t,.56,.81)
   for(let i=0;i<step.ingredients.length;i++){
    const o=step.ingredients[i]
    o.visible=t<.095+.12*(i+1)/step.ingredients.length
   }
   pieces.forEach((o,i)=>{
     const u=ease(t,.608+.078*sin(i*4),.898+.056*sin(i*4))
     const a=i*2.4,d=.05*Math.sqrt(i/24)
     o.visible=t>.1+.078*i/24&&u<1
     o.position.set(d*cos(a),.018+.006*(i%3),d*sin(a))
     if(u>0){
      const dest=new T.Vector3(.149*cos(a),.644,.136*sin(a)).sub(spoon.position)
      dest.applyQuaternion(spoon.quaternion.clone().invert())
      o.position.lerp(dest,u*u)
      o.rotation.z=u*4
     }
   })
   if(t>.78&&!dipped){r.sound('simmer',.51);dipped=true}
   if(t>.91)spoon.position.x+=ease(t,.91,1)*.47
  },()=>{spoon.visible=group.visible=false;done()})
 }}))
}
