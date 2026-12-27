// One front crosses the slope in a day. A change in light moves its edge.
// Only a new morning can add snow under a boot or a crock.
export const breeze=new Float32Array([0,.3,.8,.6])
const {max,min,sin}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const bounded=x=>x===true?1:Number.isFinite(x)?min(1,max(0,x)):0
const showers={
 autumn:[0,.48,0,.84,.14,0,0,.31,.62,0,.23],
 spring:[.54,.84,0,.33,.76,0,.61,.13,0],
 summer:[0,.62,0,0,.28,0,.82,0,0,.19],
 winter:[.52,.16,.84,0,.41,.73,.22,0,.35]
}
const snowpack=[.47,.63,.81,.76,.68,.9,1,.82,.64,.52,.4,.27]

export function forecast(n,out={}){
 const day=max(1,n.day|0),age=max(0,n.nights|0),winter=n.season==='winter',spring=n.season==='spring'
 const row=showers[n.season]||showers.autumn
 const index=(age+max(0,(n.year|0)-1)*3)%row.length
 const first=day===1&&n.season==='autumn'
 const storm=first?0:row[index],dusk=n.at??0
 const early=(index+day)%3!==0&&n.season!=='summer'
 const rise=early?1:ease((dusk-.22)/.94)
 const fade=1-ease((dusk-(early?.71:1.84))/(early?1.49:1.87))
 const load=bounded(storm*rise*fade)
 // The first spring sees only the last shadowed patches. Assign them an
 // entire day so that objects do not drift up and down with the sun.
 const snow=winter?snowpack[min(age,snowpack.length-1)]:spring&&age<2?(age?.055:.14):0
 out.day=day;out.month=n.month;out.season=n.season;out.nights=age
 out.snow=bounded(n.snow??snow)
 out.flakes=bounded(n.flakes??(winter?load:0))
 out.rain=bounded(n.rain??(winter?0:load))
 out.wet=bounded(n.wet??max(out.rain,spring&&age<2?.5:0,winter?0:storm*rise*(.55+.45*fade)))
 out.whiteout=n.whiteout===true?1:bounded(n.whiteout??(.38*ease((out.flakes-.48)/.48)))
 return out
}

export function weather(journey){
 const out={}
 let day=-1,phase,age,season,month,year,overridden=false
 return ()=>{
  const n=journey.now
  const custom=n.whiteout!=null||n.rain!=null||n.snow!=null||n.flakes!=null||n.wet!=null
  if(overridden||custom||day!==n.day||phase!==n.at||age!==n.nights||season!==n.season||month!==n.month||year!==n.year){
   overridden=custom
   day=n.day;phase=n.at;age=n.nights;season=n.season;month=n.month;year=n.year
   forecast(n,out)
  }
  return out
 }
}

// As on the grass blades. Fingers and the nearest grass meet one gust.
export function windAt(breeze,p,share,out){
 const w=breeze[0]*2.6,x=p.x-breeze[2]*w,z=p.z-breeze[3]*w
 const gust=(.5+.3*sin(x*.31+1.3*sin(z*.17))+.2*sin(z*.53-x*.23+breeze[0]*.4))*breeze[1]*share
 out.power=gust;out.x=breeze[2]*gust;out.z=breeze[3]*gust
 return out
}
