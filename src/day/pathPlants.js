import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ground} from '../site.js'
import {oldBeech,spots} from '../places.js'
import {organ,radial,lerp} from '../flora.js'
import {sprig} from '../herbs.js'
import {woody} from '../fruiting.js'
import {fungus} from '../fungi.js'

const {PI,cos,sin,hypot,min,max}=Math,turn=2.399963
export const dice=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const earth=(x,z,h=0)=>[x,ground(x,z)+h,z]
const near=([x,z],dx,dz)=>[x+dx,z+dz]

// From the old beech, along the spring line and back by the two bends.
// The quince is an orchard escape on a low, sheltered bank. No pome trees
// in the high wood. Day numbers are nights between flushes, never a clock.
const kinds={
 cep:['Porcini','porcini',2],hazel:['Hazelnuts','hazelnut',2],mint:['Horse mint','mint',1],garlic:['Wild garlic','garlic',1],gold:['Chanterelles','chanterelle',2],
 bil:['Bilberries','bilberry',1],bramble:['Blackberries','berry',1],hip:['Rose hips','rosehip',2],
 thyme:['Mountain thyme','thyme',1],apple:['Wild apple','apple',2],quince:['Quince','quince',2]
}
export const patches=[
 ['beech','cep',...near(oldBeech,-.78,1.17),4.1],
 ['coppice','hazel',-12.42,3.85,.38],
 ['rill','mint',...near(spots.spring,-.33,-4.2),.2],
 ['ramsons','garlic',-19.47,10.4,.36],
 ['fern','cep',-19.78,13.56,2.55],
 ['gold','gold',-21.92,15.04,-1.12],
 ['runner','bil',-20.42,18.1,.8],
 ['glade','bramble',-18.34,20.45,.6],
 ['scree','thyme',-10.05,21.78,.9],
 ['thorn','hip',...near(spots.bendWood,-1.26,-.65),.02],
 ['verge','thyme',11.1,25.71,4.3],
 ['bend','bramble',...near(spots.bendMeadow,-1.72,.25),-.14],
 ['shell','hazel',20.88,11.85,2.15],
 ['crab','apple',16.15,8.04,1.72],
 ['stone','thyme',9.08,7.84,-.78],
 ['cotogno','quince',15.85,-5.75,2.51],
 ['hedge','hip',14.06,-4.02,2.53]
].map(([id,kind,x,z,a])=>{
 const [name,key,rest]=kinds[kind]
 let seed=417
 for(const c of id)seed=Math.imul(seed,31)+c.charCodeAt(0)|0
 return {id,kind,name,key,rest,x,z,a,seed,tree:kind==='apple'||kind==='quince'}
})

// A season is a chapter. The first one starts in mid October. The journey
// represents dates as continuous months, including the ends of December.
export function stage(p,now){
 const m=now.month,winter=now.season==='winter',spring=now.season==='spring'
 const autumn=now.season==='autumn',summer=now.season==='summer'
 switch(p.kind){
  case 'cep':return (autumn&&m<10.75||summer&&m>=7.4)?'ripe':'litter'
  case 'gold':return (summer&&m>=6.7||autumn&&m<10.25)?'ripe':'litter'
  case 'garlic':return spring?(m>=5?'flower':'ripe'):'rest'
  case 'thyme':return winter?'rest':summer&&m<8.15?'flower':'ripe'
  case 'mint':return winter||autumn&&m>=10?'rest':m>=6.6&&m<=8.6?'flower':'ripe'
  case 'hazel':return autumn||winter&&(m>=11||m<2.2)?'ripe':summer?'green':'catkin'
  case 'hip':return autumn||winter?'ripe':summer&&m>=7?'green':m>=5.1?'flower':'bud'
  case 'bil':return summer&&m>=7||autumn&&m<9.4?'ripe':spring?'flower':winter?'rest':'leaf'
  case 'bramble':return summer&&m>=7.7||autumn&&m<(p.id==='bend'?10.21:9.8)?'ripe':summer||spring&&m>5?'flower':winter?'rest':'leaf'
  case 'apple':return autumn?(m<=10.75?'ripe':'spent'):winter?'rest':spring&&m>=4.45?'flower':spring?'bud':'green'
  case 'quince':return autumn&&m>=9.65?'ripe':winter?'rest':spring&&m>=4.8?'flower':spring?'bud':'green'
 }
}
export const bears=(p,s)=>s==='ripe'||s==='flower'&&(p.kind==='thyme'||p.kind==='mint'||p.kind==='garlic')

// Woodland's fine mottling, here with the waxy bloom, brown lenticels and
// fine ridges all in one repeat. Each world owns just one tiny texture.
export function skins(game){
 const n=96,data=new Uint8Array(n*n*4),r=dice(9617)
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
  const a=2*PI*x/n,b=2*PI*y/n,f=r(),grain=221+25*f+11*sin(6*a+cos(2*b))+7*cos(11*b+sin(a*5))+9*sin(17*a-3*b)
  const spot=f<.022
  data[i++]=spot?154:min(255,grain+4);data[i++]=spot?119:min(255,grain)
  data[i++]=spot?78:min(255,grain-4);data[i++]=255
 }
 const map=new T.DataTexture(data,n,n)
 Object.assign(map,{wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,needsUpdate:true})
 function surface(roughness,bumpScale){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,bumpMap:map,bumpScale,roughness})
  game.dress?.(m)
  return m
 }
 const leaf=surface(.88,.00055),skin=surface(.58,.00024)
 return {leaf,skin,dispose(){skin.dispose();leaf.dispose();map.dispose()}}
}

// A folded blade with a light midrib and a turned edge. The large leaves
// get a second fold at every tooth. Tiny paired leaves use four triangles.
// Use the same interface as flora.js so its canes and umbels grow unchanged.
function shoot(r,reduce=false){
 let distant=null
 const coarse=[]
 const o=organ(r),at=[],ink=[],ix=[],color=new T.Color()
 function leaf(p,a,L,w,rise,hex,form='oval',curl=.14){
  const start=ix.length,small=L<.023,serrated=/hazel|bramble|cherry|hipLeaf|strawberry/.test(form)
  const N=small?2:serrated?8:4,tilt=r()*.8-.4,bow=(r()-.5)*.22
  const c=cos(a),s=sin(a),heart=form==='hazel',petal=form==='petal',base=at.length/3
  color.setHex(hex)
  for(let j=0;j<=N;j++){
   const t=j/N,u=sin(t*PI),d=L*t,wide=w*Math.pow(max(0,u),heart?.57:.7)*(heart?1.46-.94*t:petal?.58+t:1)*(serrated&&j%2?.84:1)
   const mid=p[1]+rise*t+L*curl*(u-.38*t*t)
   const across=L*bow*u,b=j===0||j===N?0:1
   for(let k=-b;k<=b;k++){
    const side=across+k*wide,h=mid+tilt*wide*k+.22*wide*k*k
    at.push(p[0]+c*d-s*side,h,p[2]+s*d+c*side)
    const gain=(.72+.35*t)*(k?.96:1.24)*(.96+r()*.08)
    ink.push(color.r*gain,color.g*gain,color.b*gain)
   }
   if(j===0)continue
   const i=at.length/3-1
   if(j===1)ix.push(base,i-1,i-2,base,i,i-1)
   else if(j===N)ix.push(i-3,i-2,i,i-2,i-1,i)
   else for(let k=i-2;k<i;k++)ix.push(k-3,k-2,k,k-2,k+1,k)
  }
  if(!reduce)return
  if(small){for(let i=start;i<ix.length;i++)coarse.push(ix[i]);return}
  // Beyond the reach of the eye, join the quarter points of the blade
  // to its tip. Keep the exact colour, normals and silhouette vertices.
  const lo=base+1+3*(N/4-1),hi=lo+3*N/2,tip=at.length/3-1
  coarse.push(base,lo+2,lo,lo,lo+2,hi,lo+2,hi+2,hi,hi,hi+2,tip)
 }
 function flake(x,z,w,a,h,dye){
  const start=ix.length,first=at.length/3,n=8,c=cos(a),s=sin(a),outline=[]
  color.setHex(dye)
  for(let i=0;i<n;i++){
   const t=(i+.26*r())*PI*.25
   outline.push([cos(t)*w*(.82+.19*r()),sin(t)*w*(.54+.21*r())])
  }
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){
   const [u,v]=outline[i],scale=[1,.96,.84][j]
   const px=x+(c*u-s*v)*scale,pz=z+(s*u+c*v)*scale
   at.push(px,ground(px,pz)+h+[0,.032,.041][j]+.018*u,pz)
   const k=(.64+.21*j)*(.92+.13*r());ink.push(color.r*k,color.g*k,color.b*k)
   if(j){
    const b=first+j*n+i,t=first+j*n+(i+1)%n
    ix.push(b-n,b,t,t,t-n,b-n)
   }
   if(j===2&&i>1)ix.push(first+2*n,first+2*n+i,first+2*n+i-1)
  }
  if(reduce)for(let i=start;i<ix.length;i++)coarse.push(ix[i])
 }
 const geometry=()=>{
  const g=o.geometry()
  if(!ix.length)return g
  const f=new T.BufferGeometry()
  f.setAttribute('position',new T.Float32BufferAttribute(at,3))
  f.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  const uv=new Float32Array(at.length*2/3)
  for(let j=0,i=0;j<at.length;j+=3){uv[i++]=(at[j]+.38*at[j+2])/.136;uv[i++]=(at[j+1]-.72*at[j+2])/.162}
  f.setAttribute('uv',new T.BufferAttribute(uv,2));f.setIndex(ix);f.computeVertexNormals()
  if(o.empty()){g.dispose();return f}
  if(reduce&&ix.length-coarse.length>1800){
   distant=new T.BufferGeometry()
   const index=Array.from(g.index.array),first=g.attributes.position.count
   for(const i of coarse)index.push(i+first)
   distant.setIndex(index)
  }
  const result=join([g,f])
  if(distant)for(const [k,attr] of Object.entries(result.attributes))distant.setAttribute(k,attr)
  return result
 }
 function flower(at,a,d,hex,n=5){
  for(let j=0;j<n;j++)leaf(at,a+j*2*PI/n,d,d*.5,d*.23,hex,'petal',-.17)
  o.bulb(at,d*.29,d*.22,0xe5ab42,6,3)
  for(let j=0;j<5;j++)o.bulb(radial(at,a+j*turn,d*.24,d*.18),.00098,.0015,0xfad571,4,2)
 }
 return {...o,leaf,flake,flower,geometry,get distant(){return distant},empty:()=>!ix.length&&o.empty()}
}
function join(parts){
 if(parts.length===1)return parts[0]
 const g=mergeGeometries(parts)
 for(const k of parts)k.dispose()
 return g
}

// The rock follows the bank, including the buried underside. A narrow
// ledge above the tall grass gives the thyme dry footing.
function schist(o,x,z,w,a){
 for(let j=0;j<5;j++)o.flake(x+.009*j,z-.011*j,w*(1.09-.075*j),a+.06*j,.033*j-.027,[0x524c42,0x706b61,0x6b6854,0x777265,0x918777][j])
 return earth(x,z,.144)
}

function carpet(o,p,r,winter){
 const base=earth(p.x,p.z)
 for(let j=0;j<24;j++){
  const a=p.a+j*turn,d=.085+.34*r(),x=p.x+d*cos(a),z=p.z+d*sin(a),q=earth(x,z,-.002)
  if(j%3&&(p.kind==='cep'||p.kind==='gold')){
   const rad=.021+.036*r(),dye=j%2?0x58612f:0x788349
   o.bulb(q,rad,.012,dye,7,3)
   for(let k=0;k<5;k++)o.bulb(radial(q,k*turn,rad*.6,.007),.011,.009,k%2?dye:0x85874d,5,2)
  }
  const dir=r()*6.28,L=.035+r()*.056
  const top=radial(q,dir,L,0)
  q[1]+=.006
  o.leaf(q,dir,L,L*.36,ground(top[0],top[2])-q[1]+.009,[0x8c572a,0xaa742d,0x724b2d,0x94552a][j%4],'oval',.085)
  if(!winter&&j%5===1)for(let i=0;i<4;i++)o.leaf(q,a+i,.039,.003,.047+.031*r(),0x74723f,'needle',.18)
 }
 if((p.kind==='cep'||p.kind==='gold')){
  const t=radial(base,p.a,.36,0)
  const end=radial(t,p.a+1.3,.36,0);end[1]=ground(end[0],end[2])+.005
  t[1]=ground(t[0],t[2])+.005;o.rod(t,end,.011,0x544835,.006)
 }
}

function orchard(p,s,o,crop,nectar,winter){
 const r=dice(p.seed),base=earth(p.x,p.z,-.15),q=p.kind==='quince',bark=q?0x6d5841:0x584636
 const ankle=radial(base,p.a+.7,.042,.46),fork=radial(ankle,p.a+2,.13,q?.49:.65)
 o.rod(base,ankle,.12,bark,.088,11);o.rod(ankle,fork,.088,bark,.069,10)
 for(let j=0;j<12;j++){
  const a=j*turn,u=radial(base,a,.24+.19*r(),0);u[1]=ground(u[0],u[2])-.038
  const heel=radial(ankle,a,.056,-.15)
  o.rod(heel,u,.038,j%3?bark:0x545338,.015,6)
  o.rod(radial(ankle,a,.086,0),radial(fork,a,.067,0),.007,j%3?0x51402e:0x877255,.003,4)
 }
 // A clipped leader, with a pale lip round old heartwood.
 const old=radial(fork,p.a+3,.13,.22)
 o.rod(fork,old,.051,bark,.035,9)
 o.bulb(old,.036,.014,0xb68b63,10,4)
 o.bulb(radial(old,0,0,.009),.025,.008,0x604534,9,3)
 let perch
 for(let i=0;i<7;i++){
  const a=p.a+i*turn,knee=radial(fork,a,.26+.11*r(),i?.25+r()*.26:.14)
  const high=i>2,tip=radial(knee,a+.2,.36+.32*r(),i?(high?.64:.25)+.34*r():.05)
  o.rod(fork,knee,.044,bark,.032,7);o.rod(knee,tip,.032,0x6a5138,.015,7)
  if(i===2)perch=radial(lerp(knee,tip,.61),0,0,.025)
  for(let j=0;j<6;j++){
   const b=a+(j%2?1:-1)*(j===5?.32:1.16)
   const joint=lerp(knee,tip,.20+.16*j),end=radial(joint,b,.21+.20*r(),-.07+.37*r())
   o.rod(joint,end,.012,0x6d5035,.004,5)
   // Leaves and fruit have their own stream. A bud opening must never
   // move its twig, its siblings, or a bird sitting on the next bough.
   const f=dice(p.seed+33*i+j),ripe=s==='ripe'
   for(let l=0;l<4;l++){
    const foot=lerp(joint,end,.38+.2*l),phase=b+l*turn
    const sprout=radial(foot,phase,.055+.098*f(),.042+.105*f())
    o.rod(foot,sprout,.0039,0x6a5234,.0011,4)
    if(winter)continue
    for(let k=0;k<5;k++){
     const leaf=lerp(foot,sprout,.22+.195*k),d=phase+turn*k
     const color=ripe?(f()<.3?0xb89236:q?0x90913c:0x878439):q?0x637e43:0x456837
     const reach=(s==='bud'?.044:.079)+.035*f()
     o.leaf(leaf,d,reach,reach*(q?.4:.31),.023-.055*f(),color,q?'oval':'cherry')
    }
    if(s==='flower'&&l===3&&j%2===0){
     o.flower(sprout,phase,q?.027:.022,q?0xf6e4df:0xf1d4d1)
     nectar.push(sprout)
    }
   }
   // Fruit bears singly on short spurs. Two others remain green on a
   // high branch. The weighted outer fork is always within a hand's reach.
   if(!winter&&(s==='green'||ripe)&&(i===0&&j===5||i===4&&j===3||i===6&&j===1)){
    const ready=ripe&&i===0,m=ready?crop:o,size=(ready?1:.68)*(q?.045:.036)
    for(let k=0;k<(ready&&!q?2:1);k++){
     const u=b+k*PI,foot=k?lerp(joint,end,.67):end
     const center=radial(foot,u,.015,-size*(q?1.22:.88)-.026)
     m.rod(foot,radial(center,u,0,size*(q?1.19:.77)),.0021,0x654527,.0013)
     m.bulb(center,size,size*(q?1.22:.93),(y,v)=>{
      const sun=cos(v-b)+.26*sin(3*v+y*4)+.16*f()
      if(!ready)return sun>.62?0xa5ab54:0x738738
      if(q)return y<-.75?0xc9932d:sun>.64?0xffd954:0xe8bc39
      return sun>.55?0xb23d22:sun>.28?0xd77a34:0xbab642
     },ready?24:10,ready?16:7,q?'quince':'apple',u)
     const scar=radial(center,u,0,-size*(q?1.18:.77))
     m.bulb(scar,size*.108,.0031,0x613d23,7,3)
     for(let l=0;l<5;l++)m.leaf(scar,l*turn,.007,.0017,-.004,0x715331,'bay')
    }
   }
  }
 }
 return perch
}

// Hazelnuts in fringed involucres. In winter only a windfall remains,
// exposed in the dry litter beneath a stool with next year's catkins.
function coppice(p,s,o,crop,winter){
 let perch
 const r=dice(p.seed),foot=earth(p.x,p.z,-.075)
 for(let i=0;i<8;i++){
  const a=p.a+i*turn,root=radial(foot,a,r()*.091,0),knee=radial(root,a,.16,.41+.22*r())
  const tip=radial(knee,a,.19+.36*r(),i?.49+.56*r():.3)
  if(i===1)perch=radial(lerp(knee,tip,.83),0,0,.008)
  o.rod(root,knee,.021,0x614c3d,.015,6);o.rod(knee,tip,.015,0x796144,.005)
  for(let j=0;j<6;j++){
   const b=a+turn*j,from=lerp(knee,tip,.15+.17*j),end=radial(from,b,.13+.15*r(),.09+.055*r())
   o.rod(from,end,.005,0x8a6949,.0016,4)
   const g=dice(i*317+j)
   if(!winter)for(let l=0;l<6;l++){
    const at=lerp(from,end,.25+.15*l),d=b+l*turn,dye=s==='ripe'?(l%2?0x969342:0xb69237):0x668238
    o.leaf(at,d,.086+.036*g(),.046,.026-.065*g(),dye,'hazel')
   }
   if((s==='catkin'||winter)&&(i+j)%3===0)for(let k=0;k<2;k++){
    const c=radial(end,b+k*PI,.011,-.022),d=radial(c,b,.008,winter?-.026:-.055)
    o.rod(end,c,.0026,0x917448,.0035);o.rod(c,d,.0043,0xb39b48,.003)
    for(let l=1;l<6;l++)o.bulb(lerp(c,d,l/6),.0047,.0036,0xc8a654,5,2)
   }
   if(i===0&&j===4&&(s==='green'||s==='ripe')){
    const m=s==='green'?o:crop,base=winter?radial(foot,p.a,.38,0):end
    if(winter)base[1]=ground(base[0],base[2])+.048
    for(let k=0;k<4;k++){
     const a=b+turn*k,heel=radial(base,a,.023,-.01-(k%2)*.019),nut=radial(heel,a,.003,-.013)
     m.rod(base,heel,.0029,0x867034,.002)
     m.bulb(nut,.011,.014,s==='green'?0x99a757:0xaf5e27,12,8,'chestnut',a)
     m.bulb(heel,.008,.004,0xe2bc73,8,4)
     for(let l=0;l<9;l++)m.leaf(heel,a+l*turn,.017,.004,-.012-.007*g(),winter?0x90632d:l%2?0xada150:0x868740,'hazel')
     m.rod(radial(nut,0,0,-.012),radial(nut,0,0,-.017),.0018,0x633619,.0004,4)
    }
   }
  }
 }
 return perch
}

// Canes bend under their own weight and bear from last year's wood.
// Keep the sheaf and spent spurs after taking just the fruit.
function briar(p,s,o,crop,nectar,winter){
 const bil=p.kind==='bil',hip=p.kind==='hip',r=dice(p.seed)
 if(bil&&winter)return
 for(let j=0;j<(bil?6:5);j++){
  const a=p.a+j*turn,root=radial(earth(p.x,p.z),a,.045+r()*.12,0)
  root[1]=ground(root[0],root[2])-.017
  let heel=root
  if(!bil){
   const elbow=radial(root,a,.09,.19+.11*r())
   heel=radial(elbow,a,.10+.28*r(),.13+.27*r())
   o.rod(root,elbow,.009,0x6a3932,.006);o.rod(elbow,heel,.006,hip?0x6e4830:0x903d33,.004)
   for(let i=0;i<5;i++){
    const x=lerp(elbow,heel,i*.2),b=a+i*turn
    o.rod(x,radial(x,b,.011,-.009),.0023,0x633c23,.0001,3)
    if(!winter)o.leaf(x,b,.058,.024,.009,hip?0x7b7c34:0x62813c,hip?'hipLeaf':'bramble')
   }
  }
  const f=dice(p.seed+37*j),joint=radial(heel,a,.035,(bil?.174:.299)*(.81+f()*.47))
  // The woody model samples this height first. Replay with the same seed
  // so the blossom and the later fruit occupy exactly the same tip.
  const use=s==='ripe'&&(j===0||bil&&j===3)
  const sink=use?crop:{rod(){},leaf(){},bulb(){},flower(){}}
  woody(bil?'Bilberries':hip?'Rose hips':'Blackberries',j,heel,a,o,sink,dice(p.seed+37*j),[],null,winter)
  if(s==='flower'){
   if(bil)o.bulb(joint,.004,.006,0xd7a492,7,4)
   else{o.flower(joint,a,hip?.026:.014,hip?0xffced1:0xfff6de);nectar.push(joint)}
  }else if(!winter&&(s==='green'||s==='ripe')&&!use){
   o.bulb(joint,.008,.011,0x859140,7,5,hip?'hip':'')
  }
 }
}

// A clipped tuft keeps a low, woody, leafy mat. The separate flowering
// stems can be cut, so a feeding insect must leave the severed flower.
function herbs(p,s,o,crop,nectar,tips){
 const r=dice(p.seed),base=schist(o,p.x,p.z,.19,p.a)
 const u=radial(base,p.a+PI,.095,0),heel=earth(u[0],u[2],-.015)
 o.rod(heel,base,.018,0x6d5336,.009,6)
 if(s==='flower')for(let i=0;i<3;i++){
  const b=p.a+turn*i,q=radial(base,b,.045,0)
  o.rod(base,q,.0038,0x685333,.002)
  sprig('Mountain thyme',i,q,b,o,i?o:crop,dice(p.seed+82*i),i?nectar:tips)
 }
 for(let j=0;j<39;j++){
  const b=p.a+j*turn,d=j===0?.012:r()*.168,foot=radial(base,b,d,-d*.25)
  o.rod(base,foot,.0029,0x715136,.0015,4)
  const cut=radial(foot,b,.009,.028)
  const chosen=s==='ripe'&&j%3===0&&d<.048
  const end=radial(cut,b,.022+.043*r(),(s==='rest'?.024:chosen?.103:.054)+.053*r())
  const m=chosen?crop:o
  o.rod(foot,cut,.002,0x684539,.0016,4)
  m.rod(cut,end,.0014,0x8d5943,.0009,5)
  if(chosen)crop.rod(radial(cut,0,0,-.005),cut,.0018,0x684539,.0016,4)
  for(let k=0;k<5;k++)for(let l=0;l<2;l++){
   const from=lerp(cut,end,.20+k*.20)
   m.leaf(from,b+k*PI/2+l*PI,.011+r()*.004,.004,.004,s==='rest'?0x555d41:k<3?0x476b4e:0x78935d)
  }
 }
}

// Opposite, downy blades up the tall mint stems at the rill. Ramsons
// vanish back into the beech litter after their white umbels set seed.
function bankHerbs(p,s,o,crop,nectar,tips){
 if(s==='rest')return
 const mint=p.kind==='mint',r=dice(p.seed)
 for(let j=0;j<13;j++){
  const a=p.a+turn*j,point=radial(earth(p.x,p.z),a,.05+r()*.25,0)
  point[1]=ground(point[0],point[2])
  if(s==='flower'&&j%4===1){
   sprig(mint?'Horse mint':'Wild garlic',j,point,a,o,j===1?crop:o,dice(p.seed+j),j===1?tips:nectar)
   if(mint||j!==1)continue
  }
  const m=j===1&&(s==='ripe'||!mint)?crop:o
  const root=radial(point,a,0,-.014),cut=radial(point,a,.005,.038)
  o.rod(root,cut,.003,0x659247,.002,4)
  const end=radial(cut,a,.08,.18+.27*r())
  if(mint){
   m.rod(cut,end,.0023,0x85604d,.0009,4)
   for(let i=0;i<7;i++)for(const side of [0,PI]){
    const b=a+i*PI/2+side
    m.leaf(lerp(cut,end,.03+.16*i),b,.081-.006*i,.021-.0014*i,.029,0x66805b,'bramble')
   }
  }else for(let i=0;i<4;i++)m.leaf(cut,a+i*turn,.10+r()*.09,.026,.13+r()*.12,i%2?0x518139:0x366033,'bay',.25)
 }
}

function caps(p,s,o,extra){
 if(s!=='ripe')return
 for(let i=0;i<4;i++){
  const d=[.047,.102,.121,.26][i],a=p.a+turn*i,x=p.x+cos(a)*d,z=p.z+sin(a)*d
  const small=i===3,scale=[1.32,.94,.74,.47][i],gold=p.kind==='gold'
  if(small){
   const foot=earth(x,z,-.009)
   o.rod(foot,radial(foot,0,0,.042),.012,0xd2ba88,.009,9)
   o.bulb(radial(foot,0,0,.045),.026,.019,gold?0xcf8430:0x92522b,12,7)
  }else{
   const g=fungus(gold?'Golden chanterelles':'Porcini',(i+p.id.length)%5).children[0].geometry
   g.scale(scale,scale,scale);g.rotateY(a);g.translate(x,ground(x,z)-.009,z);extra.push(g)
  }
 }
}

// Everything in metres. Each patch becomes one rooted mesh and one
// centred, removable cutting, independent of the number of organs.
export function grow(p,s,winter=false){
 const o=shoot(dice(p.seed+1),p.tree||['hazel','bramble','hip'].includes(p.kind)),crop=shoot(dice(p.seed+2)),extra=[],nectar=[],tips=[]
 let perch=null
 if(p.tree)perch=orchard(p,s,o,crop,nectar,winter)
 else if(p.kind==='garlic'||p.kind==='mint')bankHerbs(p,s,o,crop,nectar,tips)
 else if(p.kind==='thyme')herbs(p,s,o,crop,nectar,tips)
 else{
  carpet(o,p,dice(p.seed-1),winter)
  if((p.kind==='cep'||p.kind==='gold'))caps(p,s,o,extra)
  else if(p.kind==='hazel')perch=coppice(p,s,o,crop,winter)
  else briar(p,s,o,crop,nectar,winter)
 }
 if(!crop.empty())extra.push(crop.geometry())
 const fruit=extra.length?join(extra):null,body=o.empty()?null:o.geometry()
 let at=null
 if(fruit){
  fruit.computeBoundingBox()
  const center=fruit.boundingBox.getCenter(new T.Vector3())
  at=center.toArray();fruit.translate(-center.x,-center.y,-center.z)
 }
 return {body,distant:o.distant,fruit,at,perch,nectar,tips}
}
