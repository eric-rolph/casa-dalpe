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
  return {base,first,tie,bow,end:mark()}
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
 const rail=bundle('iron','larch')
 if(checkpoint<2)fit(rail,'Seat the drying rail against the high shelf',
   [0,-.281,.217],[1.907,railY,railZ],'wood',.061,pass=>{mark(2);pass()})
 // Three different bunches. The player decides which will hang on each hook.
 const order=[]
 const chosenCount=Math.max(0,Math.floor((checkpoint-1)/2))
 order.push(...(r.state.dryOrder||[]).slice(0,chosenCount))
 // Earlier saves always hung the bundles from left to right.
 for(let i=0;i<chosenCount;i++)if(order[i]==null)order[i]=i
 const models=herbs.map(({name,x,thread},i)=>{
  const {first,tie,bow,end}=ranges[i],bunch=r.group([x,knotY,railZ],site)
  const stems=piece('botany',first,tie-first,bunch),cord=piece('botany',tie,end-tie,bunch)
  for(const m of [stems,cord])m.position.set(-x,-knotY,-railZ)
  const slot=order.indexOf(i)
  bunch.visible=slot>=0
  cord.visible=slot>=0&&checkpoint>=4+2*slot
  if(slot>=0)bunch.position.x=herbs[slot].x
  return {bunch,cord,thread,name,tie,bow,end}
 })
 const framing=(seconds=.001)=>r.view([1.907,1.96,.198],[1.907,1.825,railZ],45,site,seconds)
 const focus=(i,seconds=.001)=>{
  const x=herbs[i].x
  r.view([x+.071,2.069,-.824],[x,1.875,railZ],48,site,seconds)
 }
 for(let i=0;i<3;i++){
  const hung=3+2*i
  if(checkpoint>hung)continue
  const target=[herbs[i].x,knotY,railZ]
  let available=[],selected
  const reset=()=>{
   for(const {id,from} of available){
    const b=models[id].bunch
    b.visible=true;b.position.set(...from);b.rotation.z=(id-1)*.29
   }
  }
  if(checkpoint<hung){
   const lift={contactHint:()=>selected.label,mode:'place',grips:true,choices:()=>available,
    choose(q){reset();selected=q},
    hint:'Choose a bunch and lift it onto the '+['left','middle','right'][i]+' hook',fx:'cloth',
    move(p,delta){
     const {bunch}=models[selected.id]
     bunch.position.set(...target).lerp({x:selected.from[0],y:selected.from[1],z:selected.from[2]},1-p)
     if(delta)bunch.position.add(delta)
     bunch.rotation.z=(selected.id-1)*.29*(1-p)
    },
    done(pass){
     order.push(selected.id);r.state.dryOrder=order.slice();mark(hung)
     for(const q of available)if(q!==selected)models[q.id].bunch.visible=false
     focus(i,.41);r.tween(.45,()=>{},pass)
    }
   }
   step(lift,()=>{
    framing()
    available=herbs.flatMap(({x,name},id)=>order.includes(id)?[]:[{from:[x,1.67,-1.415],to:target,id,label:'Hang the '+name}])
    selected=available[0];lift.from=selected.from;lift.to=target
    reset()
   })
  }
  const spindle=r.group(target,site),oak=r.wood(0xb06e40)
  r.rod(oak,[0,-.051,0],[0,.051,0],.016,.016,spindle)
  const thread=r.rod(0xffffff,[0,-.029,0],[0,.029,0],.026,.026,spindle)
  for(let s of [-1,1])r.rod(oak,[0,s*.029,0],[0,s*.036,0],.032,.032,spindle)
  const strand=r.rod(0xffffff,[0,0,0],[0,0,1],.004,.004,site)
  spindle.visible=strand.visible=false
  const tieStep={mode:'turn',turns:1,from:target,fx:'tie',
   move(p){
    const {cord,end,tie,bow}=models[order[i]]
    const a=p*tau*2
    spindle.position.set(target[0]+.134*Math.sin(a),knotY+.019-.035*p,railZ+.134*Math.cos(a))
    strand.position.set(...winding(p)).add({x:target[0],y:knotY,z:railZ})
    strand.scale.y=strand.position.distanceTo(spindle.position)
    strand.position.lerp(spindle.position,.5)
    strand.rotation.set(Math.PI/2,a,0,'YXZ')
    cord.geometry.setDrawRange(0,p===1?end-tie:Math.floor(32*p)*(bow-tie)/32)
   },
   done(pass){
    const {bunch}=models[order[i]]
    spindle.visible=strand.visible=false
    if(i<2)mark(hung+1)
    r.tween(.55,t=>{bunch.rotation.z=.135*Math.sin(t*tau)*(1-t)**2},()=>{
      framing(.49);r.tween(.54,()=>{},pass)
    })
   }
  }
  step(tieStep,()=>{
   if(checkpoint===hung)focus(i)
   const m=models[order[i]]
   tieStep.hint='Wind the wool around the '+m.name+' stems'
   strand.material.color.setHex(m.thread);thread.material.color.setHex(m.thread)
   m.cord.visible=spindle.visible=strand.visible=true
  })
 }
}

// Reposition only the bundle slices. The rail, hooks, and later flower boxes stay fixed.
export function rackLayout(scene){
 const rack=scene.getObjectByName('Baita B').userData.dryingRack
 const geo=scene.getObjectByName('Bhome/botany').geometry
 const p=geo.attributes.position,original=p.array.slice()
 let prev=''
 return state=>{
  const order=state.build.Bhome>=4&&state.dryOrder?.length===3?state.dryOrder:[0,1,2]
  const key=order.join()
  if(prev===key)return
  prev=key
  order.forEach((id,k)=>{
   const {first,end,base}=rack[id],dx=herbs[k].x-herbs[id].x
   for(let i=base+first;i<base+end;i++)p.setX(i,original[3*i]+dx)
  })
  p.needsUpdate=true
 }
}
