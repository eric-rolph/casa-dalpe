// Part of the existing dwelling batches. Local +Z faces the hands.
// One support, two purchases. The upright bears on the deck even after
// stripping a return. No independent scene node, material, or tick.
const old=0x79664e,oak=0x86563b,end=0xbd9061,flax=0xae8b52,iron=0x4e453e
const shale=0x787670,split=0x9c9a8c,lichen=0x656750

function post(k,p){
 k.wood([0,-p.floor-.004,-.089],[0,.167,-.089],.064,.077,old,2)
 k.wood([-.099,-p.floor+.032,-.09],[.102,-p.floor+.032,-.09],.14,.065,old)
 k.wood([0,.077,-.29],[0,.077,-.018],.068,.061,oak)
 k.rod([-.098,.087,-.003],[.098,.087,-.003],.012,iron)
 for(const s of [-1,1])k.rod([s*.074,.087,-.046],[s*.074,.087,.038],.008,iron)
}

function cleat(k,p,m,j,t){
 // Offset grips and separate strands identify the pitches. Under a bar,
 // one takes the toe of a slab, the other the little stiff root brush.
 for(const s of [-1,1]){
  const x=s*.065,draw=j&&((j.side<0)===(s<0))?t:0
  const y=.016-.087*draw
  if(m==='beam'?!p.ends[s<0?0:1]:s>0&&!p.brush){
   k.rod([x,.088,-.04],[x,.088,.012],.012,iron)
   continue
  }
  k.rod([x,.095,-.044],[x,.095,.019],.03,old,10)
  k.rod([x,.095,.024],[x,y-.089,.041],.007,flax,6)
  if(m==='beam'){
   const a=.032*s
   k.wood([x-a,y-.058,.033],[x+a,y-.025,.033],.043,.042,s<0?old:end,2)
   k.rod([x,y-.093,.027],[x,y-.012,.042],.009,flax)
  }else if(s<0){
   k.stone(x,y-.062,.019,.094,.025,p.thin?.044:.078,shale)
   k.stone(x+.003,y-.037,.018,.081,.016,p.thin?.040:.068,split)
   k.rod([x-.026,y-.109,.038],[x+.017,y-.067,.04],.008,iron)
  }else{
   k.wood([x,y+.012,.028],[x,y-.055,.028],.027,.021,end)
   k.wood([x-.037,y-.057,.029],[x+.037,y-.057,.029],.03,.028,oak)
   for(let i=-3;i<=3;i++)k.rod([x+i*.009,y-.066,.027],[x+i*.011,y-.096-k.r()*.009,.035],.005,i%2?flax:old,5)
  }
 }
}

export function roofButton(k,p,m,j){
 if(p.kind==='prop'&&p.shoe){
  const [x,z]=p.shoe,t=j?.kind==='release'?j.k/j.n:0
  k.wood([x,-.034,z],[0,-.034,0],.098,.056,old,2)
  k.wood([-.142,-.007,0],[.142,-.007,0],.089,.035,oak)
  for(const u of [-.096,.096])k.rod([u,-.023,0],[u,.023,0],.009,iron)
  k.wood([-.079,.023,.028],[.081,.023,-.018+t*.08],.03,.023,end)
  return true
 }
 if(p.kind!=='roof'&&p.kind!=='cleat')return false
 post(k,p)
 const mat=j?.m||m,t=j?j.k/j.n:0
 if(p.kind==='cleat'){cleat(k,p,mat,j,t);return true}
 // The cross handle goes down under tension. The return strand comes
 // back up as each pair of courses changes the actual roof overhead.
 const y=-.127-(j?.rows?j.k%2*.057:t*.067)
 k.rod([-.039,.087,0],[.039,.087,0],.046,end,12)
 for(const s of [-1,1]){
  const x=s*.054
  k.rod([x,.091,.025],[x,y,.037],.009,flax)
  k.rod([x,.091,-.029],[x,-.252-y*.6,-.047],.007,old)
  k.rod([x-.014,.087,.013],[x+.014,.087,.013],.016,iron)
 }
 k.wood([-.111,y,.035],[.111,y,.035],.038,.036,oak,2)
 for(const s of [-1,1])k.rod([s*.077,y-.017,.041],[s*.077,y+.018,.041],.006,flax)
 if(mat==='slate'||j?.rows){
  const n=j?.rows?1+(j.k%2):2
  for(let i=0;i<n;i++)for(const s of [-1,1]){
   k.stone(s*.06,y+.032+.021*i,.018,.095,.021,.076,s<0?split:i?lichen:shale)
  }
 }else if(mat==='larch'){
  for(const x of [-.027,.027])k.wood([x,y+.02,.014],[x,y+.089,.014],.046,.029,end)
 }
 return true
}

function slung(k,t,contents){
 const y=-.456+t*.175
 k.wood([-.21,y,.154],[.21,y,.154],.243,.039,old)
 for(const x of [-.19,.19])for(const z of [.056,.256])k.rod([x,y-.015,z],[0,.081,.023],.006,flax)
 contents(y+.02)
}

// Called inside the normal fitting stage. The end lifts still belong to
// the shared two-sling jig. Row strokes already move the numbered stones.
export function roofFitting(k,c,p,j,op){
 if(j.kind==='shore'&&j.ends?.every(n=>n===2)){
  const [x,z]=op.deeds[0].at,Y=c.floors[1]
  if(Object.values(c.rooms).some(r=>r.level&&r.gap&&x>r.gap[0]&&x<r.gap[2]&&z>r.gap[1]&&z<r.gap[3]))
   k.wood([x,Y-c.deck,z],[x,Y,z],.132,.132,old,2)
 }
 if(j.ends||j.rows)return false
 const n=j.k,t=n/j.n
 if(p.kind==='roof'){
  k.within(p,()=>{
   if(j.m==='slate'){
    slung(k,t,y=>{
     for(let i=0;i<j.n-n;i++)k.stone(.006*(i%3),y+.019+.034*i,.154,.33,.036,.218,[shale,lichen,split][i%3])
    })
   }else if(j.kind==='gutter'||j.kind==='ungutter'){
    const q=j.kind==='gutter'?t:1-t
    slung(k,q,y=>{
     k.wood([-.235,y+.023,.149],[.235,y+.023,.149],.149,.046,end)
     for(const s of [-1,1]){
      const z=.149+.062*s
      k.wood([-.231,y+.067,z],[.231,y+.067,z],.032,.084,old)
      k.rod([s*.139,y-.003,.066],[s*.139,y+.115,.066],.006,iron)
     }
    })
   }else{
    const drawing=j.kind==='sarking'
    slung(k,drawing?t:1-t,y=>{
     for(let i=0;i<(drawing?j.n-n:1+n);i++)
      k.wood([-.197,y+.018+.033*i,.133],[.205,y+.018+.033*i,.152],.139,.031,i%2?old:end,2)
    })
   }
  })
  return true
 }
 if(p.kind==='cleat')return true
 if(p.kind==='upper'&&j.m!=='larch'){
  k.within(p,()=>{
   if(j.m==='slate'){
    for(let i=0;i<=n;i++){
     const h=-.237+.097*i
     k.stone((i%2?1:-1)*.027,h,-.161,.34,.102,.214,i%2?shale:split)
    }
   }else{
    const z=.106-.118*t
    for(const x of [-.164,.164])k.wood([x,-.29,z],[x,.207,z],.032,.044,old)
    k.wood([-.164,-.27,z],[.164,-.27,z],.046,.04,oak)
    if(n)k.pane([-.153,-.259,z],[.153,-.259,z],[.153,.18,z],[-.153,.18,z])
   }
  })
  return true
 }
 if(p.kind==='prop'&&j.kind==='release'){
  k.within(p,()=>{
   const [X,Z]=op.deeds[0].at,dx=X-p.at[0],dz=Z-p.at[2]
   const a=Math.cos(p.yaw),b=Math.sin(p.yaw)
   const x=(dx*a-dz*b)*(1-t),z=(dx*b+dz*a)*(1-t)
   k.wood([x-.138,-.033,z],[x+.138,-.033,z+.007],.067,.04,end,2)
   k.rod([x,-.034,z+.037],[x*.2,.24,.17],.013,iron)
  })
  return true
 }
 return false
}
