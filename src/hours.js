import * as T from 'three'

// The light of an hour. Everything that shows the time of day asks here: the
// sun or the moon, the open sky, the haze, and the colours the painting is
// given. Colours are written the way they should look on the screen.
const raw=h=>new T.Color().setHex(h,T.LinearSRGBColorSpace),{lerp,smoothstep,degToRad}=T.MathUtils
const hour=(q)=>{for(const k in q)if(!['power','open','glow'].includes(k))q[k]=raw(q[k]);return q}
// sun and power: colour and strength. sky, ground, open: what the vault and the
// earth give back. haze: what distance turns into. zenith, low: the open sky.
// lit, shade: the clouds. land, peaks: how the painted slopes and summits stand.
// glow: how much the air burns towards the sun.
const table=[
 hour({sun:0xffc391,power:4.5,sky:0xbccbf4,ground:0x9296b2,open:1.27,haze:0xc6cbde,zenith:0x6b90c4,low:0xf4d3c0,lit:0xffd0b2,shade:0x9a9bbd,land:0xb6bbd6,peaks:0xffd9b8,halo:0xffd6a4,glow:.5}),
 hour({sun:0xfff3df,power:4.1,sky:0xdce8fa,ground:0xbbab91,open:1.98,haze:0xd2e2ee,zenith:0x4c8bcb,low:0xcbe1f0,lit:0xffffff,shade:0xb4c3d6,land:0xf4f6f6,peaks:0xffffff,halo:0xfff2d6,glow:.16}),
 hour({sun:0xffb067,power:5.2,sky:0xd2c4dc,ground:0xb08a72,open:1.62,haze:0xdbbba9,zenith:0x5a73a8,low:0xf6bf8c,lit:0xffb48e,shade:0x84759c,land:0xa58fa6,peaks:0xffb08a,halo:0xff9e55,glow:.62}),
 hour({sun:0xc3d4f8,power:2.05,sky:0x96b6ec,ground:0x62657a,open:.84,haze:0x2f4263,zenith:0x0c1b38,low:0x2b456d,lit:0x5f789f,shade:0x1f3152,land:0x32456a,peaks:0x5c76a4,halo:0x9fb4d8,glow:.10})]
// How a wet, a snowy and a misty sky look at the same four hours.
const wet=[0x9fabb8,0xaab6bf,0x9390a1,0x27364f].map(raw),white=[0xd3d6e0,0xdfe6ee,0xd3bfc1,0x35486a].map(raw),veil=[0xdcdde4,0xe4ebef,0xe6cdbf,0x30425f].map(raw)

export function daylight(){
 const L={to:new T.Vector3(0,1,0),sun:new T.Color(),sky:new T.Color(),ground:new T.Color(),haze:new T.Color(),zenith:new T.Color(),low:new T.Color(),lit:new T.Color(),shade:new T.Color(),land:new T.Color(),peaks:new T.Color(),halo:new T.Color(),
  power:3,open:1,glow:0,density:.008,bank:0,cover:0,veil:0,hour:1,summer:0,snow:0,night:0}
 const snowlight=raw(0xccd9ec),cool=raw(0xc3d0dd)
 L.read=sky=>{
  const h=sky.hour,q=table[h],year=-Math.cos((sky.season-1)*Math.PI/2),night=h===3
  for(const k of ['sun','sky','ground','haze','zenith','low','lit','shade','land','peaks','halo'])L[k].copy(q[k])
  Object.assign(L,{power:q.power,open:q.open,glow:q.glow,hour:h,summer:year,snow:sky.snow,night:night?1:0,cover:0,veil:0,density:h===1?.0062:.0078,bank:h===1?.0:h===0?.0035:.002})
  // The valley runs north. Seen from the terrace the sun rises over the tent,
  // stands behind the beeches at noon and leaves over the bend in the trail.
  // It climbs to 68 degrees in July and to 22 at Christmas.
  const [side,up]=[[108-12*year,24+2*year],[174,45+23*year],[248+11*year,23+2*year],[101,33]][h].map(degToRad)
  L.to.set(Math.sin(side)*Math.cos(up),Math.sin(up),-Math.cos(side)*Math.cos(up))
  // Snow on the ground throws light back up.
  L.ground.lerp(snowlight,sky.snow*(night?.25:.62))
  if(sky.rain){
   L.cover=1;L.power*=night?.22:.16;L.open=night?1.2:[2.2,2.7,2.0][h];L.density=night?.0165:.0145;L.bank=.007;L.glow*=.12
   L.haze.copy(wet[h]);if(!night){L.sky.lerp(cool,.8);L.sun.lerp(cool,.7)}
  }else if(sky.flakes){
   L.cover=.94;L.power*=night?.2:.16;L.open=night?.92:[1.6,1.95,1.5][h];L.density=night?.017:.016;L.bank=.006;L.glow*=.2
   L.haze.copy(white[h]);if(!night){L.sky.lerp(cool,.45);L.sun.lerp(cool,.5)}
  }else if(sky.fog){
   // Mist lies thick before the sun is on it, lifts by noon and comes back.
   L.veil=[1,.62,.9,.92][h];L.power*=[.34,.62,.42,.5][h];L.open*=[1.12,1.16,1.14,1.05][h];L.density=[.0195,.0105,.0155,.0145][h];L.bank=[.022,.009,.016,.015][h];L.glow*=.8
   L.haze.copy(veil[h])
  }
  return L
 }
 return L
}
