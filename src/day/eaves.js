import {brook,spots} from '../places.js'
import {step,BASIN} from './meadow.js'
import {dice} from './skins.js'

// Rain is made from brief showers at the places it hits. All times below
// are in the already running sound bus's clock. No independent weather.
const {abs,cos,exp,floor,hypot,max,min,PI,sin,sqrt}=Math
const unit=x=>Number.isFinite(x)?max(0,min(x,1)):0
const fade=(a,b,x)=>{const u=unit((x-a)/(b-a));return u*u*(3-2*u)}
const names=['grass','slate','eaves','water','canopy']
const thin=1.28,full=1.83
const density=[[32,164],[24,106],[3.5,11],[11,48],[19,86]]

// A few hard contacts among many small ones. Use the drops that already
// belong to this place for the scatter off a blade, a leaf and the brook.
// The broad, damped knock of a supported slate is unlike a splash below it.
function shower(ac,bank,rate,k){
 const random=dice(7301+k*113),n=floor((thin+full)*rate),b=ac.createBuffer(1,n,rate)
 const out=b.getChannelData?.(0)??new Float32Array(n),edge=floor(thin*rate)
 const pick=k===3?2:k===4?1:0,die=exp(-240/rate)
 const drops=[0,1,2,3].map(i=>bank['drop'+pick+i]?.getChannelData?.(0))
 for(let pass=0;pass<2;pass++){
  const end=pass?n:edge,per=density[k][pass],hard=k===1||k===2
  const gap=()=>max(.12,-Math.log(.001+.998*random()))*rate/per
  for(let t=(pass?edge:0)+gap()*.3;t<end;t+=gap()){
   const at=floor(t),size=random(),a=.10+.90*size*size
   const drop=drops[floor(4*random())]
   const step=.72+.54*random(),m=min(end-at,floor(rate*(hard?.086:k===3?.12:.041)))
   const freq=(k===1?475:k===2?980:k===4?620:1400)*(.82+.57*random())
   const w=2*PI*freq/rate,decay=exp(-(k===1?80:k===2?61:k===3?16:k===4?156:250)/rate)
   // Two short damped modes. Step the resonances without per-sample
   // trigonometry for the busiest showers on the roof and leaves.
   const c1=2*cos(w),c2=2*cos(2.68*w)
   let s1=0,s2=0,a1=-sin(w),a2=-sin(2.68*w),prev=0,soft=0,env=1,spray=1
   for(let j=0;j<m;j++){
    const grit=2*random()-1
    soft+=.33*(grit-soft)
    const splash=drop?.[floor(j*step)]||0,air=grit-prev
    let v
    if(k===0)v=.52*air+.34*grit+.28*splash
    else if(k===1){
     v=.62*soft+.24*air+(.35*s1+.24*s2)*env
     const u=c1*s1-a1,l=c2*s2-a2
     a1=s1;s1=u;a2=s2;s2=l
    }
    else if(k===2)v=.53*soft+.44*grit*env+.41*sin(w*j*(1+2.6*j/rate))+.24*splash
    else if(k===3){v=.83*splash+.36*soft*spray;spray*=die}
    else{
     v=.72*soft+.32*splash+.19*grit+.25*s1
     const u=c1*s1-a1;a1=s1;s1=u
    }
    out[at+j]+=v*a*min(1,j/7)*env
    prev=grit;env*=decay
   }
  }
 }
 // Remove DC and taper both density cuts. Excerpts also get their own
 // envelopes so a head turn or a change in intensity cannot make a click.
 for(let pass=0;pass<2;pass++){
  const start=pass?edge:0,end=pass?n:edge
  let mean=0,peak=1e-7
  for(let j=start;j<end;j++){
   mean+=.018*(out[j]-mean)
   out[j]=(out[j]-mean)*min(1,(j-start)/64,(end-j-1)/64)
   peak=max(peak,abs(out[j]))
  }
  for(let j=start;j<end;j++)out[j]*=(pass?.56:.43)/peak
 }
 if(!b.getChannelData)b.copyToChannel(out,0)
 return b
}

// One index for the trees near the listener. The hang of the crown, not
// a sweep of the visible scene, decides where a wet canopy can be heard.
const bin=(x,z)=>floor(x/4)+128*floor(z/4)
function locations(stand){
 const crowns=new Map(),pools=[]
 for(const p of stand){
  const x=p[0],z=p[1]
  for(let i=floor((x-4)/4);i<=floor((x+4)/4);i++)for(let j=floor((z-4)/4);j<=floor((z+4)/4);j++){
   const k=i+128*j
   if(!crowns.has(k))crowns.set(k,[])
   crowns.get(k).push(p)
  }
 }
 // The wheel hollows and the two dishes from landscape.puddles.
 for(const [s,by] of [[2.2,-.68],[4.4,.7],[5.9,-.7],[7.5,.66],[7.9,-.66],[10.9,-.1],[BASIN,.03]]){
  const [x,z,u,v]=step(s)
  pools.push([x-v*by,z+u*by])
 }
 return {crowns,pools}
}
const roomIds={'F.up':'up','F.down':'down','S.hill':'hill','S.view':'view','S.low':'low','S.deep':'deep'}
function roomAt(light,id){
 const rooms=typeof light?.rooms==='function'?light.rooms():null
 for(let i=0;i<min(rooms?.length||0,8);i++){
  const r=rooms[i]
  if(r.name===roomIds[id]||r.id===id)return r
 }
}

// Use the live dimensions and swing of exterior openings. The light
// coming through closed glass is not a measure of the air it lets in.
function opening(room,x,y,z,mix){
 const list=room?.openings
 let best=0
 for(let i=0;i<min(list?.length||0,24);i++){
  const o=list[i]
  if(o.next||o.filled||o.kind==='filled'||o.kind==='shut')continue
  const across=o.axis===0?z:x,along=o.axis===0?x:z
  const span=max(0,abs(across-o.at)-o.hu),rise=max(0,abs(y-o.y)-o.hv)
  const d=abs(along-o.in),area=4*o.hu*o.hv
  const glass=o.kind==='pane'||o.kind==='glass'||o.kind==='deep'
  const k=glass?.055+.82*fade(.81,1,o.share):unit(o.share)
  const v=k*area/(area+.15+1.45*d*d+3*(span*span+rise*rise))
  if(v>best){
   best=v
   const lip=o.out??o.in
   mix.dx=(o.axis===0?lip:o.at)-x
   mix.dz=(o.axis===0?o.at:lip)-z
  }
 }
 return best
}

// Seventeen vertical height samples. Only the centre and the inner eight
// can admit rain to the listener. The outer ring hears the neighbouring
// slate and the foot of the eave, never through a closed wall as a hole.
const taps=[[0,0,.36]]
for(let i=0;i<4;i++){
 const u=cos(i*PI/2),v=sin(i*PI/2)
 taps.push([u*.24,v*.24,.11],[(u-v)*.52,(u+v)*.52,.05])
}
for(let i=0;i<8;i++)taps.push([2.15*cos(i*PI/4),2.15*sin(i*PI/4),0])
function roof(light,id,room,x,y,z,mix){
 const query=typeof light?.rainTop==='function',box=room?.box
 const below=room?.up===false||id==='S.low'||id==='S.deep'||id==='F.down'
 let closed=false,sky=0,mass=0,plate=0,u=0,v=0,l=0,h=0,seam=0,sx=0,sz=0
 for(let i=0;i<taps.length;i++){
  const p=taps[i],dx=p[0],dz=p[1],px=x+dx,pz=z+dz
  const top=query?light.rainTop(px,pz):undefined
  const known=top===-Infinity||Number.isFinite(top)
  const covered=known?top>y:!!id
  const slate=covered||(Number.isFinite(top)&&top>=y-2.2)
  if(i===0){closed=slate;mix.onSlate=slate&&!covered}
  const local=!box||i===0||(px>=box[0]&&px<=box[2]&&pz>=box[1]&&pz<=box[3])
  if(!covered&&(!id||(!below&&local)))sky+=p[2]
  const distance=dx*dx+dz*dz,w=1/(1+.45*distance)
  mass+=w
  if(slate){
   const lift=known?abs(top-y):1
   const a=w/(1+.07*lift*lift)
   plate+=a;u+=a*dx;v+=a*dz
  }else{l+=w*dx;h+=w*dz}
  if(slate!==closed){
   seam+=w;sx+=w*dx;sz+=w*dz
  }
 }
 mix.sky=unit(sky)
 mix.roof=unit(plate/mass)
 mix.seam=unit(seam/2.25)
 mix.rx=u/max(.01,plate);mix.rz=v/max(.01,plate)
 mix.ex=sx/max(.01,seam);mix.ez=sz/max(.01,seam)
 mix.gx=l/max(.01,mass-plate);mix.gz=h/max(.01,mass-plate)
 mix.probes=query?taps.length:0
 mix.below=below
}

// All positions are relative to the ears, in site axes. The same yaw as
// place-sound.ear puts a drop to the other side when the listener turns.
function aim(lane,dx,dz,value,cut,c,s){
 const d=hypot(dx,dz)
 lane.pan=.84*(dx*c-dz*s)/max(1.08,d)
 lane.cut=cut*(1-.24*unit((dx*s+dz*c)/max(1,d)))
 lane.gain=value
}
function listen(game,land,w,now,mix,lanes,gust){
 const {position:{x,y,z},rotation}=game.camera,c=cos(rotation.y),s=sin(rotation.y)
 const light=game.daylight,id=game.walk?.data?.room,room=id?roomAt(light,id):null
 mix.dx=mix.dz=0
 mix.opening=id?opening(room,x,y,z,mix):0
 roof(light,id,room,x,y,z,mix)
 const gap=mix.sky,ajar=mix.opening,door=unit(.76*ajar+.9*gap)
 const cold=mix.hush,weather=fade(0,.11,max(mix.rain,cold))
 // Outside sounds come through the door. The slates directly overhead,
 // however, are heard through the boards even with the door fastened.
 // At the faintest onset, ease out of the dry October mix. A trace
 // of weather must not suddenly throw a door open or close the field.
 const openCut=id?950:18000,openLevel=id?.34:.72
 mix.cut=openCut+weather*((id?950+13400*door:11200+6800*gap)*(1-.65*cold)-openCut)
 mix.level=openLevel+weather*((id?.34+.35*door:.62+.10*gap)*(1-.34*cold)-openLevel)
 if(!land)return
 const wet=unit(w.wet),snow=unit(w.snow),month=w.month??now?.month??10
 const leaf=w.season==='winter'?.24:.32+.68*fade(3.4,5.9,month)*(1-fade(9.6,11.7,month))
 const pressure=sqrt(mix.rain)*(.82+.18*unit(gust)),through=id?.055+.77*ajar:.23+.77*gap
 const clear=(id?.085+.74*ajar+.14*gap:.62+.38*gap)*(1-.54*cold)
 const fromX=id?mix.dx*ajar:mix.gx,fromZ=id?mix.dz*ajar:mix.gz
 const canopy=land.crowns.get(bin(x,z))
 let leaves=0,cx=0,cz=0
 if(canopy)for(let i=0;i<canopy.length;i++){
  const p=canopy[i],u=p[0]-x,v=p[1]-z,k=(1-fade(.6,4,hypot(u,v)))**2
  leaves+=k;cx+=u*k;cz+=v*k
 }
 cx/=max(.01,leaves);cz/=max(.01,leaves)
 leaves=unit(leaves)*leaf
 // Match the meander in landscape.brookBand. Also listen at the small
 // spring overflow, and the shallow pools on the approach.
 const bz=max(brook[1][1],min(brook[0][1],z))
 let wx=brook[0][0]+.22*sin(bz*.7)+.1*sin(bz*1.9)-x,wz=bz-z
 let water=1-fade(.22,3.4,hypot(wx,wz))
 const spring=game.store?.plan?.site?.water?.box??spots.spring
 for(let i=-1;i<land.pools.length;i++){
  const p=i<0?spring:land.pools[i]
  const u=p[0]-x+(i<0?.224:0),v=p[1]-z-(i<0?.752:0)
  const k=(i<0?.69:.48)*(1-fade(.16,1.84,hypot(u,v)))
  if(k>water){water=k;wx=u;wz=v}
 }
 // When the roof is open, a drop lands close. A lower room has
 // another floor above it and only hears the distant edge.
 const close=id&&!mix.below?gap:0
 const lid=id?(mix.below?.24:.74+.21*door):1
 const flow=max(mix.seam*(id?.15+.73*ajar+.68*close:1),.88*close)
 const grass=pressure*through*(1-.53*leaves)*(1-.67*water)*(1-.68*snow)*(mix.onSlate?.19:1)
 aim(lanes[0],fromX+.34*sin(.69*x+.22*z),fromZ+.33*cos(.45*z-.3*x),
  .037*grass,(9200-1900*wet)*clear,c,s)
 aim(lanes[1],mix.rx,mix.rz,.045*pressure*lid*sqrt(mix.roof)*(1-.52*snow),
  (id?mix.below?870:2050+4250*door:9500)*(1-.43*cold),c,s)
 aim(lanes[2],mix.ex+fromX*.42,mix.ez+fromZ*.42,.037*pressure*unit(flow)*(.61+.39*wet),
  (id?1250+8500*door:10300)*(1-.34*cold),c,s)
 aim(lanes[3],wx,wz,.044*water*pressure*through*(1-.72*snow),7900*clear,c,s)
 aim(lanes[4],cx,cz,.033*leaves*pressure*through*(.83+.17*wet),6700*clear,c,s)
}

// A finite excerpt is faded over its neighbour. At most two sources for
// each of five surfaces. A stalled frame never calls for missed drops.
function strand(k){
 return {k,buffer:null,filter:null,level:null,side:null,sources:new Set(),next:0,
  gain:0,cut:0,pan:0,starts:0,random:dice(319+173*k)}
}
function release(lane,v){
 if(!lane.sources.delete(v))return
 v.source.onended=null
 v.source.disconnect();v.env.disconnect()
}
function unplug(lane){
 if(!lane.filter)return
 for(const v of lane.sources){v.source.stop();release(lane,v)}
 lane.filter.disconnect();lane.side.disconnect();lane.level.disconnect()
 lane.filter=lane.side=lane.level=null
 lane.next=0
}
function sound(lane,bus,bank,rate,rain){
 const ac=bus.context,t=ac.currentTime
 for(const v of lane.sources)if(t>=v.until)release(lane,v)
 if(lane.gain<.00035){
  lane.gain=0
  if(!lane.sources.size)unplug(lane)
  else lane.level.gain.setTargetAtTime(0,t,.045)
  return
 }
 if(!lane.filter){
  lane.buffer??=shower(ac,bank,rate,lane.k)
  const f=lane.filter=ac.createBiquadFilter(),p=lane.side=ac.createStereoPanner(),g=lane.level=ac.createGain()
  f.type='lowpass';f.Q.value=-5;f.frequency.value=lane.cut
  p.pan.value=lane.pan;g.gain.value=0
  f.connect(g).connect(p).connect(bus)
 }
 lane.filter.frequency.setTargetAtTime(lane.cut,t,.11)
 lane.level.gain.setTargetAtTime(lane.gain,t,.085)
 lane.side.pan.setTargetAtTime(lane.pan,t,.09)
 if(lane.next>t+.11||lane.sources.size>=2)return
 const r=lane.random,dense=r()<fade(.15,.79,rain)
 const start=max(t,lane.next),speed=.84+.31*r(),span=.56+.35*r()
 const from=(dense?thin:0)+r()*((dense?full:thin)-speed*span-.01)
 const until=start+span,fadeIn=lane.sources.size?.145:.043
 const source=ac.createBufferSource(),env=ac.createGain(),v={source,env,until}
 source.buffer=lane.buffer;source.playbackRate.value=speed
 env.gain.value=0;env.gain.setValueAtTime(0,start)
 env.gain.linearRampToValueAtTime(1,start+fadeIn)
 env.gain.setValueAtTime(1,until-.145);env.gain.linearRampToValueAtTime(0,until)
 source.connect(env).connect(lane.filter)
 lane.sources.add(v);source.onended=()=>release(lane,v)
 source.start(start,from);source.stop(until)
 lane.starts++;lane.next=until-.145
}

export function eaves(game,bus,stand,bank,rate){
 const ac=bus.context,doc=globalThis.document
 const mix={rain:0,hush:0,level:.72,cut:18000,sky:1,opening:0,roof:0,seam:0,probes:0}
 let land=null,lanes=null,done=false
 const quiet=()=>doc?.hidden||(ac.state&&ac.state!=='running')
 function interrupt(){
  if(!lanes||(!done&&!quiet()))return
  for(const lane of lanes){lane.gain=0;unplug(lane)}
 }
 function tick(now,gust){
  if(done)return mix
  const w=game.weather?.(),snow=unit(w?.snow),flakes=unit(w?.flakes),storm=unit(w?.whiteout)
  const rain=unit(w?.rain)*(1-.8*flakes)*(1-storm)
  mix.rain=rain
  mix.hush=unit(max(w?.season==='winter'?.12:0,.77*snow+.28*flakes,storm))
  const wet=rain>.001&&!quiet()
  if(wet&&!land){
   land=locations(stand);lanes=names.map((_,i)=>strand(i))
   doc?.addEventListener?.('visibilitychange',interrupt)
   ac.addEventListener?.('statechange',interrupt)
  }
  if(wet||mix.hush)listen(game,wet?land:null,w,now,mix,lanes,gust)
  else{
   const room=!!game.walk?.data?.room
   mix.cut=room?950:18000;mix.level=room?.34:.72
   mix.sky=room?0:1;mix.opening=mix.roof=mix.seam=mix.probes=0
  }
  if(lanes){
   if(quiet())interrupt()
   else{
    // Build at most one new mono buffer per update. If the first
    // shower finds several surfaces, start with the nearest strong one.
    let first=null
    if(wet)for(const lane of lanes)if(!lane.buffer&&lane.gain>=.00035&&(!first||lane.gain>first.gain))first=lane
    for(const lane of lanes){
     if(!wet||(!lane.buffer&&lane!==first))lane.gain=0
     if(lane.gain||lane.filter)sound(lane,bus,bank,rate,rain)
    }
   }
  }
  return mix
 }
 return {tick,interrupt,report(){
  const sites={}
  if(lanes)for(const q of lanes)sites[names[q.k]]={gain:q.gain,cut:q.cut,pan:q.pan,starts:q.starts,live:q.sources.size}
  return {rain:mix.rain,hush:mix.hush,sky:mix.sky,opening:mix.opening,roof:mix.roof,seam:mix.seam,
   cut:mix.cut,level:mix.level,probes:mix.probes,sites}
 },dispose(){
  if(done)return
  done=true;interrupt()
  if(lanes){
   doc?.removeEventListener?.('visibilitychange',interrupt)
   ac.removeEventListener?.('statechange',interrupt)
   lanes=land=null
  }
 }}
}
