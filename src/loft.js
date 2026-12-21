// Casa del Faggio. The shelf carries a removable rail on two iron outriggers.
// The static foliage and the close-up use identical slices of the house mesh.
const railZ=-1.82,railY=2.112,knotY=1.997
const herbs=[
 {name:'mountain thyme',x:1.405,leaf:0x829749,flower:0xe69bb5,thread:0xf0b94f,width:.009,length:.044},
 {name:'meadow sage',x:1.907,leaf:0x739c78,flower:0xb59df3,thread:0xff7953,width:.021,length:.091},
 {name:'wild fennel',x:2.409,leaf:0x9ba34f,flower:0xffc945,thread:0x78ccbf,width:.004,length:.071}
]
const tau=2*Math.PI
const winding=t=>[.023*Math.sin(t*tau*2),.012-.022*t,.023*Math.cos(t*tau*2)]

export function bakeDryingRack({batch,pole,blade,r,tint}){
 const iron=0x473732,brass=0xc79251
 pole([1.039,railY,railZ],[2.775,railY,railZ],.052,0xbc7944,'larch',12)
 for(const side of [-1,1]){
  const x=1.907+side*.741
  pole([x,railY,-2.071],[x,railY,railZ],.042,iron,'iron')
  pole([x-.029,railY,railZ],[x+.029,railY,railZ],.073,iron,'iron',12)
  for(let k of [-1,1]){
   const u=x+.029*k
   pole([u,railY,railZ],[u+.009*k,railY,railZ],.077,brass,'iron',12)
  }
  pole([x+.09*side,railY,railZ],[x+.129*side,railY,railZ],.072,0x9e6135,'larch',12)
 }
 const buf=batch('botany'),base=buf.p.length/3
 const mark=()=>buf.p.length/3-base
 return herbs.map(({x,leaf,flower,thread,width,length},species)=>{
  const at=(u=0,v=0,w=0)=>[x+u,knotY+v,railZ+w]
  const stalk=(a,b,d,c)=>pole(a,b,d,c,'botany',5)
  // The hook curves forward beneath the stems and catches the first loop.
  pole([x-.013,railY,railZ],[x+.013,railY,railZ],.064,brass,'iron',12)
  pole(at(0,.105,-.023),at(0,-.004,-.025),.012,brass,'iron')
  pole(at(0,-.004,-.025),at(0,-.009,.02),.012,brass,'iron')
  pole(at(0,-.009,.02),at(0,.011,.028),.012,brass,'iron')
  const first=mark()
  for(let j=0;j<11;j++){
   const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a),spread=r(.063,.134)
   const drop=r(.21,.289)+.025*species
   const stem=t=>at(dx*(.012+spread*t*t),-drop*t,dz*(.012+spread*t*t))
   const green=tint(leaf,r(.71,1.26))
   stalk(at(.015*dx,r(.039,.066),.015*dz),stem(0),.007,0xb3a061)
   for(let k=0;k<4;k++)stalk(stem(k/4),stem((k+1)/4),.005,green)
   for(let k=0;k<5;k++){
    const b=a+2.18*k,cs=Math.cos(b),sn=Math.sin(b),l=length*r(.68,1.03)
    const root=stem(.21+k*.142)
    blade(root,[cs*l,-.036,sn*l],[-sn,0,cs],[0,1,0],width,green)
    if(species===2)for(const s of [-1,1]){
     blade(root,[cs*l-.029*s*sn,-.019,sn*l+.029*s*cs],[-sn,0,cs],[0,1,0],.0026,green)
    }
   }
   // Paired purple whorls, pink flower heads, or open golden umbels.
   for(let k=0;k<(species===2?6:4);k++){
    const b=a+k*2.4,u=Math.cos(b),v=Math.sin(b)
    const size=species===1?.023:species===2?.011:.015
    const root=stem(species===1?1-k*.069:1)
    const tip=root.map((q,i)=>q+[u*(species===2?.037:.014),-.021,v*(species===2?.037:.014)][i])
    stalk(root,tip,.0028,green)
    for(let m=0;m<4;m++){
     const angle=b+m*tau/4,c=Math.cos(angle),s=Math.sin(angle)
     blade(tip,[size*c,-size*.64,size*s],[-s,0,c],[0,-1,0],size*.58,tint(flower,r(.86,1.34)),true)
    }
    stalk(tip,[tip[0],tip[1]-.012,tip[2]],.011,0xffcf68)
   }
  }
  const tie=mark()
  for(let k=0;k<32;k++)stalk(at(...winding(k/32)),at(...winding((k+1)/32)),.011,thread)
  const bow=mark()
  for(const side of [-1,1]){
   const loop=t=>at(side*.062*Math.sin(Math.PI*t),-.007+.015*Math.sin(t*tau),.032+.012*Math.sin(t*Math.PI))
   for(let i=0;i<10;i++)stalk(loop(i/10),loop((i+1)/10),.008,thread)
   stalk(loop(0),at(side*.029,-.059+.009*side,.051),.008,thread)
  }
  stalk(at(-.009,-.007,.029),at(.009,-.007,.029),.022,thread)
  return {first,tie,bow,end:mark()}
 })
}

export function dryingRack({r,site,step,view,fit,piece,bundle}){
 const ranges=r.scene.getObjectByName('Baita B').userData.dryingRack
 const wide=[1.907,1.963,-.147],center=[1.907,1.932,-2.017]
 view(wide,center,48)
 // The rail, hooked bundles and knots stay put after an interruption.
 const checkpoint=r.state.dried??0
 r.offset=checkpoint
 const mark=n=>{r.state.dried=n;r.save()}
 const jars=piece('plain')
 if(!checkpoint)fit(jars,'Set the glazed jars on the lower shelf',[.091,.211,.396],[1.907,1.702,-2.19],'stone',.055,pass=>{mark(1);pass()})
 const focus=(i,pass)=>{
  const x=herbs[i].x
  r.view([x+.071,2.069,-.824],[x,1.875,railZ],48,site,.43)
  r.tween(.46,()=>{},pass)
 }
 const rail=bundle('iron','larch')
 if(checkpoint<2)fit(rail,'Seat the drying rail against the high shelf',
   [0,-.281,.217],[1.907,railY,railZ],'wood',.061,pass=>{mark(2);focus(0,pass)})
 else{
  const x=herbs[Math.min(2,Math.floor((checkpoint-2)/2))].x
  r.view([x+.071,2.069,-.824],[x,1.875,railZ],48,site,.001)
 }
 for(const [i,{name,x,thread}] of herbs.entries()){
  const {first,tie,bow,end}=ranges[i]
  const target=[x,knotY,railZ],side=i===1?1:-1
  const from=[x+.266*side,knotY-.224,railZ+.07]
  const bunch=r.group(target,site)
  const stems=piece('botany',first,tie-first,bunch)
  const cord=piece('botany',tie,end-tie,bunch)
  for(const m of [stems,cord])m.position.set(-x,-knotY,-railZ)
  const hung=3+2*i
  if(checkpoint>hung)continue
  bunch.visible=checkpoint===hung;cord.visible=false
  if(!bunch.visible)step({mode:'place',from,to:target,hint:'Lift the '+name+' into the brass hook',fx:'cloth',
    move(p,delta){
     bunch.position.set(...target).lerp({x:from[0],y:from[1],z:from[2]},1-p)
     if(delta)bunch.position.add(delta)
     bunch.rotation.z=side*.48*(1-p)
    }
  },()=>{bunch.visible=true},()=>mark(hung))
  const spindle=r.group([0,0,0],bunch),oak=r.wood(0xb06e40)
  r.rod(oak,[0,-.051,0],[0,.051,0],.016,.016,spindle)
  r.rod(thread,[0,-.029,0],[0,.029,0],.026,.026,spindle)
  for(let s of [-1,1])r.rod(oak,[0,s*.029,0],[0,s*.036,0],.032,.032,spindle)
  const strand=r.rod(thread,[0,0,0],[0,0,1],.004,.004,bunch)
  spindle.visible=strand.visible=false
  step({mode:'turn',turns:1,from:target,hint:'Wind the wool around the '+name+' stems',fx:'tie',
   move(p){
    const a=p*tau*2
    spindle.position.set(.134*Math.sin(a),.019-.035*p,.134*Math.cos(a))
    spindle.rotation.y=a*2
    strand.position.set(...winding(p))
    strand.scale.y=strand.position.distanceTo(spindle.position)
    strand.position.lerp(spindle.position,.5)
    strand.rotation.set(Math.PI/2,a,0,'YXZ')
    cord.geometry.setDrawRange(0,p===1?end-tie:Math.floor(32*p)*(bow-tie)/32)
   },
   done(pass){
    spindle.visible=strand.visible=false
    if(i+1<herbs.length)mark(hung+1)
    r.tween(.57,t=>{bunch.rotation.z=.135*Math.sin(t*tau)*(1-t)**2},()=>{
      if(i+1<herbs.length)focus(i+1,pass)
      else{
       r.view(wide,center,48,site,.57)
       r.tween(.78,()=>{},pass)
      }
    })
   }
  },()=>{cord.visible=spindle.visible=strand.visible=true})
 }
}
