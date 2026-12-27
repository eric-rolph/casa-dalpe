import * as T from 'three'
import {ground,limits} from '../site.js'
import {birches,brook,carBirch,firstBirch,lone,oldBeech,path,spots,tall,wooded} from '../places.js'
import {blade,CARD,dice,heap,LAYER,phone,place,plants,SKIN,tube} from './skins.js'

// Birches, beeches, larches and some spruces, each grown by itself: a trunk
// with the bark of its kind, boughs, and on them twigs that are cut out of a
// picture. The sky shows between them. Where nobody comes a tree is one picture
// that turns with us.
const {abs,cos,hypot,max,min,PI,sin}=Math,{clamp,smoothstep}=T.MathUtils
const mix=(a,b,t)=>a+(b-a)*t,norm=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)}
const beside=(line,x,z)=>{let d=Infinity;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],[c,e]=line[i],u=c-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1);d=min(d,hypot(x-a-u*t,z-b-v*t))}return d}
const DEEP=-92,land=(x,z)=>{const y=ground(x,z);return y>DEEP+12?y:DEEP+12*Math.exp((y-DEEP-12)/12)}

// ── Where they stand ─────────────────────────────────────────────────
// [x, z, radius, height, lowest leaves]. The first birch one sees is slim and
// stands by itself below the brow. In October the sun of the bench goes well
// above it, and in winter it has no leaves to keep it off.
export const first=[...firstBirch,.115,8.2,4.3],alone=lone.map(([x,z,gold],i)=>[x,z,[.17,.14,.16,.15][i],[12.5,10.2,11.5,11][i],!!gold])
// Behind the clearing the slope stays open, or the bench would lose its sun.
export const sunny=(x,z)=>{const k=(z-spots.bench[1])/(spots.bench[0]-x);return x<limits.x[0]&&k>.58&&k<1.7}
export function trees(){
 const near=[],deep=[],birch=[[...carBirch,.19,10.5,2.6],first],r=dice(77),apart=(list,x,z,d)=>list.every(t=>hypot(t[0]-x,t[1]-z)>d)
 for(let i=0;i<900;i++){const x=-33.6+19*r(),z=-19+53*r();if(wooded(x,z)&&beside(brook,x,z)>1.1&&hypot(x-spots.spring[0],z-spots.spring[1])>1.6&&apart(near,x,z,2.5))near.push([x,z,.11+.15*r()*r()+.03,10+3.6*r(),3.2+2.2*r()])}
 near.push([...oldBeech,.31,12.4,3.6])
 for(let i=0;i<900&&deep.length<150;i++){const x=-34.5-46*r(),z=-34+100*r();if(!sunny(x,z)&&apart(deep,x,z,3.4))deep.push([x,z,.17,10+4*r(),3+2*r()])}
 // Below the last meadow one looks down on the heads of the trees.
 for(let i=0;i<1400&&deep.length<430;i++){const x=-80+175*r(),z=-44-62*r();if(apart(deep,x,z,4.4))deep.push([x,z,.18,10+5*r(),2.5+2*r()])}
 for(let i=0;i<500&&deep.length<540;i++){const x=-90+190*r(),z=108+34*r();if(apart(deep,x,z,4.5))deep.push([x,z,.18,10+4*r(),2.5])}
 // Up there the wood has an edge with bays, and young ones stand in front of it.
 {const q=dice(78);for(const t of deep.splice(deep.findIndex(t=>t[1]>100))){const [x,z,w,h,l]=t,a=x+8*sin(x*.11+1.3)+3.5*sin(x*.29),b=112+(z-108)*.7+8*sin(a*.07)+5*sin(a*.19+2);deep.push([a,b,w,h*(.72+.45*q()),l],[a+(q()-.5)*4.5,b-1-3*q(),w,h*(.32+.5*q()),l])}}
 for(const [cx,cz,n] of birches)for(let i=0;i<n;i++){const x=cx+(r()-.5)*7,z=cz+(r()-.5)*7;if(tall(x,z)&&beside(path,x,z)>2)birch.push([x,z,.06+.05*r(),6+3*r(),2+r()])}
 return {near,deep,birch}
}

// ── How they grow ────────────────────────────────────────────────────
// A bough: it goes out along `dir`, and gravity and light bend it. Gives back
// the points, so that twigs can be hung on them.
function bough(put,ix,from,dir,long,thick,r,{sag=0,rise=0,late=0,wild=.34,parts=5,sides=5,layer=LAYER.larch,tone=[.62,.6,.6],moss=0}={}){
 const line=[from],wide=[thick],d=[...dir],s=long/parts;let p=from
 for(let i=1;i<=parts;i++){const t=i/parts;d[0]+=(r()-.5)*wild;d[2]+=(r()-.5)*wild;d[1]+=(r()-.5)*wild*.6+rise*s-sag*s*max(0,t-late)*1.6;const u=norm(d);p=[p[0]+u[0]*s,p[1]+u[1]*s,p[2]+u[2]*s];line.push(p);wide.push(max(.0035,thick*(1-.86*t)))}
 tube(put,line,wide,sides,layer,()=>[...tone,moss],ix);return line
}
const at=(line,t)=>{const n=line.length-1,i=min(n-1,t*n|0),f=t*n-i;return line[i].map((v,k)=>mix(v,line[i+1][k],f))}
const heading=(line,t)=>{const n=line.length-1,i=min(n-1,t*n|0);return norm(line[i+1].map((v,k)=>v-line[i][k]))}
// Light in a crown: twigs on its outside look outward and are bright, those by
// the trunk are in its shade.
function shade(p,mid,size){const o=[(p[0]-mid[0])/size[0],(p[1]-mid[1])/size[1],(p[2]-mid[2])/size[0]],l=hypot(...o);return {look:norm([o[0],o[1]*.7+.55,o[2]]),k:.50+.42*min(1,l)+.16*clamp(o[1],-1,1)}}

function trunk(put,ix,[x,z,w,h],r,{layer,bend=.25,lean=[0,0],parts=11,sides=9,foot=1.45,look}){
 const y=land(x,z),a=r()*6.3,b=r()*6.3,line=[],wide=[]
 for(let i=0;i<=parts;i++){const t=i<2?i*.045:mix(.045,1,(i-1)/(parts-1)),u=t*h;line.push([x+lean[0]*u*(.6+.4*t)+bend*w*4*(sin(t*5+a)-sin(a)),y-.12+u,z+lean[1]*u*(.6+.4*t)+bend*w*4*(sin(t*4.3+b)-sin(b))]);wide.push(max(.012,w*(1-t)**.85*(1+(foot-1)*(1-smoothstep(t*h,0,w*5)))))}
 tube(put,line,wide,sides,layer,(i,t)=>look(line[i][1]-y,t),ix);return line
}
const hang=(put,ix,p,mid,size,r,long,k=1,drift=.32)=>{
 const t=r()*6.3,{look,k:light}=shade(p,mid,size),q=k*light*(.82+.36*r()),yellow=r();blade(put,ix,p,[(r()-.5)*drift,-1,(r()-.5)*drift],[cos(t),0,sin(t)],[long],plants.birch[r()*6|0],{parts:1,turned:true,look,tone:[q,q*mix(.94,1.03,yellow),q*.9],sway:.42*long+.12,beat:r()})
}
function birchTree(wood,leaf,tree,r,{fine=1,lean=[(r()-.5)*.14,(r()-.5)*.14]}={}){
 const [x,z,w,h,low]=tree,y=land(x,z),[put,ix]=wood,[card,iy]=leaf
 // White above, and at the foot black and split.
 const line=trunk(put,ix,tree,r,{layer:LAYER.birch,lean,bend:.35,sides:fine>1?14:8,look:(u,t)=>{const k=mix(1.02,.55,smoothstep(t,.55,.95));return [k,k*mix(1,.92,t),k*mix(1,.86,t),-clamp(1.02-u*(fine>1?.95:.8),0,1)]}})
 const mid=[line[8][0],y+(low+h)*.52,line[8][2]],size=[h*.24,(h-low)*.55],n=Math.round(h*(fine>1?3:2.1)*(phone?.75:1)),long=fine>1?.44:.74
 for(let i=0;i<n;i++){
  // Boughs of a birch go up steeply and thin out fast. Only their last third
  // gives way, and what hangs from there hangs straight down.
  const t=mix(low/h*.92,.97,(i+.5*r())/n),p=at(line,t),a=i*2.4+r(),u=max(0,(t-low/h)/(1-low/h)),l=h*.27*(1-u**1.5*.70)*(.7+.5*r()),w0=max(.005,w*.20*(1-t)+.004),dark=[.42,.37,.37]
  const b=bough(put,ix,p,norm([cos(a),mix(.95,1.7,u)*(.8+.4*r()),sin(a)]),l,w0,r,{sag:2.6,late:.42,wild:.30,parts:fine>1?9:6,sides:fine>1?5:3,tone:dark}),lines=[[b,.42]]
  for(let j=0,m=Math.round(l*(fine>1?3.4:1.5));j<m;j++){const v=mix(.2,.85,(j+r())/m),q=at(b,v),d=heading(b,v),e=(j%2?1:-1)*(.6+.6*r());lines.push([bough(put,ix,q,norm([d[0]-d[2]*e,d[1]*.8+.15,d[2]+d[0]*e]),l*mix(.42,.2,v)*(.7+.6*r()),w0*.42,r,{sag:3.4,late:.25,wild:.36,parts:fine>1?5:3,sides:3,tone:dark}),.25])}
  for(const [q0,from] of lines){const len=q0===b?l:l*.32,m=Math.round(len*(fine>1?10:4.4)*(phone?.7:1)+1);for(let j=0;j<m;j++){const q=at(q0,mix(from,1,(j+r())/m));hang(card,iy,[q[0]+(r()-.5)*.05,q[1]+.02,q[2]+(r()-.5)*.05],mid,size,r,long*(.6+.65*r()))}
   // The last ends hang down in strings.
   if(r()<.55){const q=q0.at(-1);for(let j=0,m=1+r()*2.6|0;j<m;j++)hang(card,iy,[q[0]+(r()-.5)*.06*j,q[1]-j*long*.66,q[2]+(r()-.5)*.06*j],mid,size,r,long*(.8+.35*r()),1,.10)}}
 }
 return line
}
// A spray of beech lies flat in the light, like a hand held out.
const spray=(card,iy,q,d,mid,size,r,long,list,k=1,flat=.35)=>{const {look,k:light}=shade(q,mid,size),c=k*light*(.8+.4*r()),side=norm([-d[2],(r()-.5)*flat*2,d[0]]);blade(card,iy,q,[d[0],d[1]*.5-.1+.25*(r()-.5),d[2]],side,[long],list[r()*list.length|0],{parts:2,drop:.16+.14*r(),look,tone:[c,c,c],sway:.22*long,beat:r()})}
const BEECH=plants.beech
function beechTree(wood,leaf,tree,r,{old=false}={}){
 const [x,z,w,h,low]=tree,y=land(x,z),[put,ix]=wood,[card,iy]=leaf,dry=.35+.65*r()
 const line=trunk(put,ix,tree,r,{layer:LAYER.beech,lean:[(r()-.5)*.1,(r()-.5)*.1],bend:.3,sides:old?14:8,foot:old?1.75:1.5,look:(u,t)=>{const k=mix(.80,1.05,smoothstep(u,.2,3));return [k,k,k,clamp(.75-u*.32,0,.75)]}})
 const mid=[line[7][0],y+(low+h)*.54,line[7][2]],size=[h*(old?.36:.25),(h-low)*.55],n=Math.round((old?19:12)*(phone?.75:1)),big=old?.74:.92
 // The boughs of a beech go up at a slant and fork, the lowest go out furthest
 // and then lie flat, and the head is round.
 for(let i=0;i<n;i++){
  const t=mix(low/h*.9,.93,((i+.4*r())/n)**.9),p=at(line,t),a=i*2.4+r()*.8,k=max(0,(t-low/h)/(1-low/h)),l=h*(old?.40:.29)*Math.sqrt(max(.05,1-(.12+.88*k)**2.2))*(.78+.4*r()),b=bough(put,ix,p,norm([cos(a),mix(.75,2.1,k),sin(a)]),l,max(.01,w*.42*(1-t)+.008),r,{sag:.55*(1-k),late:.3,wild:.42,parts:6,sides:4,layer:LAYER.beech,tone:[.72,.72,.70]})
  const m=Math.round(l*(old?3:2.3));for(let j=0;j<m;j++){
   const u=mix(.22,.96,(j+r()*.8)/m),q=at(b,u),d=heading(b,u),s=(j%2?1:-1)*(.6+.6*r()),e=norm([d[0]*.8-d[2]*s,d[1]*.55+(r()-.35)*.5,d[2]*.8+d[0]*s]),c=bough(put,ix,q,e,l*.40*(1.15-.6*u),.008,r,{sag:.3,late:.3,parts:3,sides:3,layer:LAYER.beech,tone:[.55,.55,.55]}),f=old?5:4
   for(let g=0;g<f;g++){if(r()>dry*.55+.45)continue;const v=.2+.8*(g+r()*.6)/f,qq=at(c,min(1,v)),dd=heading(c,.6),z_=(g%2?1:-1)*.8*(1-v*.6);spray(card,iy,qq,norm([dd[0]-dd[2]*z_,dd[1]+(r()-.5)*.5,dd[2]+dd[0]*z_]),mid,size,r,big*(.7+.5*r()),BEECH)}
  }
  for(let g=0;g<2;g++)spray(card,iy,at(b,1-.12*g),norm(heading(b,.9).map(v=>v+(r()-.5)*.9*g)),mid,size,r,big,BEECH)
 }
}
function needleTree(wood,leaf,[x,z,w,h],r,gold){
 const y=land(x,z),[put,ix]=wood,[card,iy]=leaf,line=trunk(put,ix,[x,z,w*.95,h],r,{layer:LAYER.larch,bend:.12,sides:8,foot:1.35,look:(u,t)=>{const k=gold?1:.8;return [k,k*.97,k*.94,clamp(.55-u*.3,0,.55)]}})
 const n=Math.round(h*(gold?4.6:5.6)*(phone?.7:1)),low=gold?.2:.09,mid=[x,y+h*.5,z],size=[h*.17,h*.5],list=gold?plants.larch:plants.spruce
 for(let i=0;i<n;i++){
  const t=mix(low,.985,(i+r()*.6)/n),p=at(line,t),a=i*2.4+r()*.7,l=h*(gold?.185:.2)*(1-t)**.78*(.72+.45*r())+.22,b=bough(put,ix,p,norm([cos(a),mix(gold?-.05:-.18,.7,t**3),sin(a)]),l,.006+w*.13*(1-t),r,{sag:gold?.05:.16,rise:gold?.05:.12,parts:3,sides:3,tone:[.55,.5,.46]})
  const m=Math.max(1,Math.round(l*(gold?1.9:2)));for(let j=0;j<m;j++){const u=mix(.18,.8,(j+.5*r())/m),q=at(b,u),d=heading(b,u),{look,k}=shade(q,mid,size),c=k*(.82+.36*r()),s=(r()-.5)*1.1,long=min(1.05,l*.62+.3)*(.8+.35*r());blade(card,iy,q,norm([d[0]-d[2]*s*.7,d[1]-.12,d[2]+d[0]*s*.7]),norm([-d[2],gold?(r()-.5)*1.4:(r()-.5)*.5,d[0]]),[long],list[r()*list.length|0],{parts:2,drop:gold?.12:.26,look,tone:gold?[c*1.02,c*.98,c*.8]:[c*.60,c*.47,c*.70],sway:.10*long,beat:r()})}
 }
 const top=line.at(-1);for(const e of [0,1.57])blade(card,iy,[top[0],top[1]-.55,top[2]],[0,1,0],[cos(e),0,sin(e)],[.8],list[0],{parts:1,look:[0,1,0],tone:gold?[.9,.88,.72]:[.58,.46,.68],sway:.05,beat:r()})
}
// Many stems out of one root, at the edge of the wood.
function hazel(wood,leaf,x,z,h,r){
 const y=land(x,z),[put,ix]=wood,[card,iy]=leaf,mid=[x,y+h*.55,z],size=[h*.5,h*.5],n=5+(r()*4|0)
 for(let i=0;i<n;i++){const a=i/n*6.3+r(),b=bough(put,ix,[x+.18*cos(a),y-.05,z+.18*sin(a)],norm([cos(a)*.42,1,sin(a)*.42]),h*(.75+.4*r()),.014+.012*r(),r,{sag:.10,parts:6,sides:4,layer:LAYER.beech,tone:[.66,.6,.52]}),m=Math.round(h*3.2*(phone?.7:1));for(let j=0;j<m;j++){const u=mix(.28,1,(j+r())/m),q=at(b,u),t=r()*6.3;spray(card,iy,q,norm([cos(t),.35,sin(t)]),mid,size,r,.42+.22*r(),plants.hazel,.92,.7)}}
}

// ── What comes down from them ────────────────────────────────────────
// [where, how far around, from how high, how many leaves, how many drops]
function falling(birch,near,r){
 const spot=[],fall=[],rect=[],add=(x,z,top,wide,k,dead,drop)=>{const p=drop?plants.leaf[0]:plants.leaf[k*4+(r()*4|0)];spot.push(x,z,r(),dead?.5+.4*r():r());fall.push(top,dead?1e9:drop?2.6+7*r():13+17*r(),wide,drop?-.011:(k===3?.15:k===2?.10:k===1?.085:.056)*(.8+.45*r()));rect.push(p[0]/2048,p[1]/2048,p[2]/2048,p[3]/2048)}
 const few=phone?.5:1
 for(let i=0;i<52*few;i++)add(first[0]+.3,first[1]+.7,4.5+3*r(),5.4,0);for(let i=0;i<340*few;i++)add(first[0]+.3,first[1]+.3,0,3+7*r()*r(),0,true)
 for(let i=0;i<70*few;i++)add(first[0]+.2,first[1]+.5,3.4+3*r(),4.4,0,false,true)
 for(let i=0;i<40*few;i++)add(carBirch[0]-1,carBirch[1]-2,8,7,0);for(let i=0;i<220*few;i++)add(carBirch[0]-1,carBirch[1]-2,0,3+8*r(),0,true)
 for(let i=0;i<60*few;i++)add(oldBeech[0],oldBeech[1],9,9,1);for(let i=0;i<420*few;i++)add(oldBeech[0],oldBeech[1],0,4+8*r(),1,true)
 for(const t of birch.slice(2))for(let i=0;i<6*few;i++)add(t[0],t[1],t[3]*.8,4,0);for(const t of birch.slice(2))for(let i=0;i<14*few;i++)add(t[0],t[1],0,2+4*r(),0,true)
 for(const t of near.filter(t=>t[0]>-19))for(let i=0;i<5*few;i++)add(t[0],t[1],t[3]*.7,5,1);for(const t of near.filter(t=>t[0]>-20))for(let i=0;i<16*few;i++)add(t[0]+1.5,t[1],0,6,r()<.75?1:2,true)
 const g=new T.InstancedBufferGeometry(),n=spot.length/4,at=[],uv=[];for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){at.push(x*.5,0,z*.5);uv.push(x/2+.5,z/2+.5)}
 g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex([0,2,1,1,2,3]);g.instanceCount=n
 for(const [k,v] of Object.entries({spot,fall,rect}))g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(v),4));return g
}

// ── Far away ─────────────────────────────────────────────────────────
function pictures(list,r){
 const put=heap(CARD),ix=[],P=plants
 for(const [x,z,,h,,kind] of list){
  const y=land(x,z),q=r(),rect=kind||(z<-40?q<.46?P.farLarch:q<.72?P.farSpruce:q<.9?P.farBeech:P.farBirch:q<.45?P.farBeech:q<.7?P.farLarch:q<.9?P.farSpruce:P.farBare)[0],[u0,v0,u1,v1]=place(rect),high=h*(rect===P.farBeech[0]?.92:1.12),half=high*rect[2]/rect[3]/2*(.9+.25*r()),flip=r()<.5,k=.78+.4*r(),warm=.94+.12*r(),beat=r(),n=put.count
  for(let i=0;i<=2;i++)for(const e of [-1,1]){const t=i/2,c=k*mix(.55,1.08,t),red=rect===P.farBeech[0]?.72:.94;put.add(x,y-.25+high*t,z,0,.75,.66,c*warm*red,c*.98,c*(2-warm)*.96,flip===(e<0)?u1:u0,mix(v1,v0,t),t*t*.25,beat,e*half,0)}
  for(let i=0;i<2;i++){const a=n+2*i;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
 }
 return put.done(ix)
}
export const farPictures=pictures

export function make(game,skin){
 const own=[],body=(name,g,m,{surface,solid=false,cast=true}={})=>{const o=game.name(name,new T.Mesh(g,m));o.userData.solid=solid;if(surface)o.userData.surface=surface;o.castShadow=cast;o.receiveShadow=true;game.scene.add(o);own.push(o);return o}
 const {near,deep,birch}=trees(),r=dice(5),pile=()=>[[heap(SKIN),[]],[heap(CARD),[]]],done=([put,ix])=>put.done(ix)
 {
  const [wood,leaf]=pile(),kind=dice(91)
  for(const t of near){const old=t[2]===.31,q=kind();if(old)beechTree(wood,leaf,t,r,{old});else if(q<.60)beechTree(wood,leaf,t,r);else if(q<.82&&t[1]>-4||q<.68)needleTree(wood,leaf,[t[0],t[1],t[2],t[3]*1.12],r,true);else if(q<.93)needleTree(wood,leaf,t,r,false);else birchTree(wood,leaf,t,r)}
  // The wood has a seam of hazel towards the meadow.
  for(let i=0;i<(phone?14:26);i++){const x=-14.4+2.2*kind(),z=mix(-18,19,kind()),h=2.2+1.5*kind();if(hypot(x-oldBeech[0],z-oldBeech[1])>2.5&&hypot(x-spots.spring[0],z-spots.spring[1])>2.2&&tall(x,z)&&beside(brook,x,z)>1.6)hazel(wood,leaf,x,z,h,r)}
  // On the floor lies what the wind has broken off, grey, with some twigs left.
  const lie=dice(17);for(let i=0;i<(phone?18:46);i++){
   const x=mix(-32,-13.5,lie()),z=mix(-17,33,lie());if(!wooded(x,z)||beside(brook,x,z)<.7||beside(path,x,z)<1||near.some(t=>hypot(t[0]-x,t[1]-z)<.5))continue
   const a=lie()*6.3,long=.5+1.7*lie()**2,w=.008+.016*lie()*long,n=4,line=[],wide=[];for(let k=0;k<=n;k++){const u=k/n,b=a+.35*sin(u*4+i),px=x+cos(b)*long*u,pz=z+sin(b)*long*u;line.push([px,land(px,pz)+w*.8+.03*u*lie(),pz]);wide.push(w*(1-.6*u))}
   tube(wood[0],line,wide,5,LAYER.beech,()=>[.6,.58,.55,.45*lie()],wood[1]);for(let k=0;k<2;k++)bough(...wood,at(line,.35+.3*k),norm([cos(a+.8-1.6*k),.25+.3*lie(),sin(a+.8-1.6*k)]),long*.4,w*.5,lie,{sag:.8,parts:3,sides:3,layer:LAYER.beech,tone:[.55,.53,.5]})
  }
  // The first rows beyond the last step still have boughs of their own.
  for(const t of deep)if(t[0]>-42&&t[1]<62&&t[1]>-40){const q=kind();if(q<.6)beechTree(wood,leaf,t,r);else needleTree(wood,leaf,t,r,q<.85)}
  const o=body('Beech posts',done(wood),skin.skin,{surface:'bark'});body('Beech leaves',done(leaf),skin.leaf)
  for(const [x,z,w] of near)game.block(x-w*.8,z-w*.8,x+w*.8,z+w*.8,0,o,-Infinity,ground(x,z)+5)
 }
 {
  const [wood,leaf]=pile();for(const t of birch)birchTree(wood,leaf,t,r,t===first?{fine:2,lean:[.075,-.03]}:t[2]===.19?{fine:1.5,lean:[-.05,-.03]}:undefined)
  // Two larches and a spruce where the meadow ends, against the sky.
  for(const [x,z,w,h,gold] of alone)needleTree(wood,leaf,[x,z,w,h],r,gold)
  const o=body('Birch posts',done(wood),skin.skin,{surface:'bark'});body('Birch leaves',done(leaf),skin.leaf)
  for(const [x,z,w] of [...birch,...alone])game.block(x-w*.8,z-w*.8,x+w*.8,z+w*.8,0,o,-Infinity,ground(x,z)+5)
 }
 body('Wood beyond leaves',pictures(deep.filter(t=>!(t[0]>-42&&t[1]<62&&t[1]>-40)),r),skin.leaf,{cast:false})
 const down=body('Fallen leaves',falling(birch,near,r),skin.drift,{cast:false});down.frustumCulled=false
 return {own,dispose(){for(const o of own){if(game.find(o.name)===o)game.name(o.name,null);o.removeFromParent();o.geometry.dispose()}}}
}
