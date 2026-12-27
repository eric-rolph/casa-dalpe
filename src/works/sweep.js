import * as T from 'three'
import {solve} from '../clasp.js'
import {tone,breath,sound,friction,heard} from '../sound.js'
import {dice} from './bed.js'

// Sweeping. A broom pushes air before it pushes leaves: they stir a hand's
// breadth ahead of the bristles, run together to a swathe that rides along,
// and the swathe loses some at both ends and a few underneath. The boards
// remember where the broom has been.
const V=(...a)=>new T.Vector3(...a),{abs,min,max,hypot,cos,sin,PI,sqrt,exp,floor,sign}=Math,{clamp,lerp,smoothstep}=T.MathUtils
export const say={tone,breath,sound,friction,heard}
const rnd=(a,b)=>a+Math.random()*(b-a),near=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),turned=a=>Math.atan2(sin(a),cos(a))

// ── A hand round a stick ─────────────────────────────────────────────────
// In the frame of the stick: it lies along z, the palm comes from above.
const RODS=new Map(),ONE=V(1,1,1)
export function rod(r){
 if(RODS.has(r))return RODS.get(r)
 const c=[];for(let z=-.12;z<=.12;z+=.004)for(let i=0;i<18;i++){const a=i/18*2*PI;c.push(cos(a)*r,sin(a)*r,z)}
 const fat=clamp((r-.008)/.034,0,1),plan=[{x:V(1,0,0),y:V(0,1,0),z:V(0,0,1),rest:V(lerp(.0905,.060,fat),-(lerp(.0145,.0225,fat)+r),-.002),kind:'shaft',press:.02,lie:[.6,.95]}]
 const s=solve({cloud:new Float32Array(c),q:new T.Quaternion(),at:V(),flip:1,plan}),g={m:new T.Matrix4().compose(s.p,s.q,ONE),a:s.a};RODS.set(r,g);return g
}

// ── The boards ───────────────────────────────────────────────────────────
// How much dust lies on every finger's breadth of the floor. The picture of
// the floor is made from it, and only where something has changed.
const CELL=.0125
export function boards({x0,x1,z0,z1},seed=1,wide=.19){
 const w=Math.round((x1-x0)/CELL),h=Math.round((z1-z0)/CELL),dust=new Float32Array(w*h),wood=new Float32Array(w*h),r=dice(seed),data=new Uint8Array(w*h*4)
 const rows=Array.from({length:Math.ceil((x1-x0)/wide)+1},()=>({t:.9+.2*r(),p:r()*9,e:.4+r()*1.4}))
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=i*CELL,z=j*CELL,k=floor(x/wide),b=rows[k],u=x-k*wide,end=((z+b.p)%2.1)<CELL
  wood[j*w+i]=b.t*(1+.05*sin(u*90+3*sin(z*2.2+b.p))+.03*(r()-.5))*(u<CELL||end?.42:1)
  dust[j*w+i]=clamp(.80+.16*sin(x*3.1+1.3*sin(z*2.3))+.14*(r()-.5),0,1.2)
 }
 const me={w,h,dust,data,dirty:true,x0,z0,cell:CELL,
  tone(n){return wood[n]*lerp(.265,.150,min(1.15,dust[n]))},
  at(x,z){const i=clamp(floor((x-x0)/CELL),0,w-1),j=clamp(floor((z-z0)/CELL),0,h-1);return j*w+i},
  // Bristles over one stretch of floor. Takes most of it, gives back what it took.
  rub(x,z,fx,fz,half,k){
   let took=0;const c=ceilOf(half+.03)
   for(let j=-c;j<=c;j++)for(let i=-c;i<=c;i++){
    const u=i*CELL,v=j*CELL,s=u*fx+v*fz,l=abs(-u*fz+v*fx);if(s<-.032||s>.022||l>half)continue
    const X=floor((x+u-x0)/CELL),Z=floor((z+v-z0)/CELL);if(X<0||Z<0||X>=w||Z>=h)continue
    // Every bristle has its own mind: a stripe has streaks.
    const n=Z*w+X,streak=.78+.22*sin(l*410+sin(l*97)*3),a=dust[n]*k*streak*smoothstep(half-l,0,.012);dust[n]-=a;took+=a
   }
   if(took)me.dirty=true;return took
  },
  spill(x,z,a){const X=floor((x-x0)/CELL),Z=floor((z-z0)/CELL);if(X<0||Z<0||X>=w||Z>=h)return;const n=Z*w+X;dust[n]=min(1.5,dust[n]+a);me.dirty=true},
  // Behind the front of a wind nothing is left but what sits in the joints.
  wipe(z,k){const from=max(0,floor((z-z0)/CELL));for(let n=from*w;n<w*h;n++)if(dust[n]>.03)dust[n]=max(.03,dust[n]-dust[n]*k-.01);me.dirty=true},
  // Where so much still lies that an eye sees it, a hand's breadth at a time.
  patches(least=.36){const l=[];for(let J=0;J+8<=h;J+=8)for(let I=0;I+8<=w;I+=8){let s=0;for(let j=1;j<8;j+=2)for(let i=1;i<8;i+=2)s+=dust[(J+j)*w+I+i];if(s/16>least)l.push({x:x0+(I+4)*CELL,z:z0+(J+4)*CELL})}return l},
  paint(){for(let n=0;n<w*h;n++){const t=me.tone(n),g=255*min(1,t<=.0031308?t*12.92:1.055*t**(1/2.4)-.055);data[4*n]=data[4*n+1]=data[4*n+2]=g;data[4*n+3]=255}me.dirty=false}
 }
 return me
}
const ceilOf=v=>Math.ceil(v/CELL)

// ── Leaves ───────────────────────────────────────────────────────────────
// Each has its own weight, its own hold on the floor and its own curl.
export function litter(n,r,{x0,x1,z0,z1,door}){
 const L=[];for(let i=0;i<n;i++){
  // Blown in through the door: thicker there and along the walls.
  const u=r(),v=r(),wall=r()<.28,x=wall?(r()<.5?x0+.03+.16*r()*r():x1-.03-.16*r()*r()):lerp(x0+.05,x1-.05,.5+(u-.5)*(.6+.4*v)),z=wall?lerp(z0+.05,z1-.2,v):z0+.06+(z1-z0-.5)*v**1.25
  L.push({x,z,y:0,vx:0,vz:0,vy:0,a:r()*7,w:0,p:0,q:0,tilt:0,size:.045+.042*r()**1.4,light:.65+.8*r(),hold:.30+.30*r(),curl:.25+.75*r(),out:false,under:0,rank:0,tone:.13+.24*r(),i})
 }
 return L
}
const HALF=.17,WAKE=.09,NEAR=.38,HANDFUL=25
// make(game, plan): boards with leaves, a sill, a broom.
export function sweep(game,{room,door,sill=.025,drop=.16,count=300,seed=5}){
 const {scene,camera}=game,r=dice(seed*131+3),group=new T.Group();group.name='Sweep';scene.add(group)
 const field=boards(room,seed),L=litter(count,r,{...room,door}),mat=(v,o={})=>new T.MeshStandardMaterial({color:new T.Color(v,v,v),roughness:.95,...o})
 // Floor
 const map=new T.DataTexture(field.data,field.w,field.h);map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.anisotropy=8
 const floorMesh=new T.Mesh(new T.PlaneGeometry(room.x1-room.x0,room.z1-room.z0,8,12).rotateX(-PI/2),new T.MeshStandardMaterial({map,roughness:.9}))
 {const uv=floorMesh.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i))}
 floorMesh.position.set((room.x0+room.x1)/2,.001,(room.z0+room.z1)/2);floorMesh.receiveShadow=true;group.add(floorMesh);field.paint();map.needsUpdate=true
 floorMesh.userData.toneAt=(x,y,z)=>field.tone(field.at(x,z))/.75
 // One leaf, folded along its rib.
 const lg=new T.BufferGeometry(),pt=[[-.5,0,0],[-.22,.10,-.27],[.18,.09,-.24],[.5,.03,0],[.18,.09,.24],[-.22,.10,.27],[0,-.02,0]];lg.setAttribute('position',new T.Float32BufferAttribute(pt.flat(),3));lg.setIndex([6,1,0,6,2,1,6,3,2,6,4,3,6,5,4,6,0,5]);lg.computeVertexNormals()
 const leaves=new T.InstancedMesh(lg,mat(1,{side:T.DoubleSide}),count);leaves.castShadow=leaves.receiveShadow=true;leaves.frustumCulled=false;group.add(leaves)
 const tint=new T.Color();L.forEach((l,i)=>leaves.setColorAt(i,tint.setRGB(l.tone,l.tone,l.tone)))
 // Broom: a head, bristles that bend, a long handle.
 const broom=new T.Group(),head=new T.Mesh(new T.BoxGeometry(HALF*2,.042,.05),mat(.30)),stick=new T.Mesh(new T.CylinderGeometry(.0125,.0135,1.34,10).translate(0,.67,0),mat(.38))
 const bg=new T.BoxGeometry(HALF*2,.085,.042,22,3,1).translate(0,-.0425,0),bp=bg.attributes.position,rest0=bp.array.slice(),bristle=new T.Mesh(bg,mat(.20,{flatShading:true}));head.position.y=.021
 for(const m of [head,stick,bristle]){m.castShadow=m.receiveShadow=true}broom.add(head,bristle);group.add(broom,stick)

 const h={x:room.x0*.45+room.x1*.55,z:(door.z??room.z0)+1.2,y:.0,vx:0,vz:0,fx:0,fz:-1,bend:0,load:0,down:false,state:'idle',t:0,carry:0,over:0},want={right:null,left:null}
 const R={m:new T.Matrix4(),key:'broom',time:.2,keep:true},Lh={m:new T.Matrix4(),key:'broom',time:.2,keep:true},bow={at:V(),k:0,low:.10,reach:1.32,near:.62,fast:1.7,stand:null,look:null,steady:false}
 let press=null,now=0,dip=0,gust={t:rnd(3,6),u:0,on:false,side:0},rustle=0,grain=0,jointAt=0,hush=null,out=0,lastOut=-9,idle=0,look=0,last=0
 const pan=x=>clamp((x-camera.position.x)*.5,-.6,.6),zs=room.z0,yonder=V();let over=0,over2=false,stance=-9;const mouse=[0,0,-9],o1=V(),qm=new T.Quaternion()
 // The step at the door and the walls beside it.
 const isDoor=x=>abs(x-door.x)<door.half

 function land(){
  h.down=true;h.state='down';h.t=0;h.comb=.45;dip-=.004;const v=clamp(.35+abs(h.vy||0)*.5,.3,.9);say.heard('broom')
  say.tone(rnd(176,204),.085*v,.055,0,128,pan(h.x),.002);say.breath(rnd(820,1080),.10*v,.045,0,1,pan(h.x));say.breath(rnd(2500,3300),.055*v,.09,.006,.7,pan(h.x))
 }
 function lift(){
  if(!h.down)return;h.down=false;h.state='up';h.t=0
  // At the sill it goes over it with the leaves. Elsewhere what it carried stays
  // as a soft line, and the bristles spring back.
  const over=isDoor(h.x)&&h.z<zs+.20&&h.fz<-.5
  if(over&&h.carry>2)for(const s of [-.3,.05,.35])game.puff?.(clamp(h.x+s*HALF*2,door.x-door.half,door.x+door.half),.05,zs-.12,.22)
  else if(h.carry>.5&&!over){const n=52,wave=rnd(0,9);for(let i=0;i<n;i++){const l=(i/(n-1)-.5)*2*HALF*.96,k=min(.30,h.carry/n*.075)*(.8+.3*sin(l*31+wave))*smoothstep(HALF-abs(l),0,.05);for(const [s,a] of [[.016,.35],[.028,.8],[.040,.7],[.053,.3]])field.spill(h.x+h.fx*s-h.fz*l,h.z+h.fz*s+h.fx*l,k*a)}}
  const v=hypot(h.vx,h.vz);if(v>.35){say.breath(rnd(2900,4200),.05*min(1,v),.05,0,.8,pan(h.x));game.puff?.(h.x+h.fx*.05,.03,h.z+h.fz*.05,.25*v)}
  h.carry=0
 }
 // ── The broom ────────────────────────────────────────────────────────
 // The hand is quicker than the broom. What it has drawn is kept, stroke by
 // stroke, and the broom goes after it: from the beginning, to the end.
 const list=[],begin=(p,open=true)=>{const c={x0:p.x,z0:p.z,x1:p.x,z1:p.z,open};p.now=c;list.push(c);if(list.length>2)list.splice(1,list.length-2)}
 function strokes(p,dt){
  const e=1-exp(-dt*26);p.vx+=((p.x-p.px)/dt-p.vx)*e;p.vz+=((p.z-p.pz)/dt-p.vz)*e;p.px=p.x;p.pz=p.z
  const v=hypot(p.vx,p.vz),along=p.vx*p.dx+p.vz*p.dz,c=p.now
  if(!c){if(v>.15&&along>.10||v<.09&&(p.idle+=dt)>.07){p.idle=0;p.back=0;begin(p)}else if(v>=.09)p.idle=0;return}
  if(!p.back){c.x1=p.x;c.z1=p.z}
  if(v>.25&&(along>0||!p.any)){const k=p.any?1-exp(-7*dt):1;p.dx+=(p.vx/v-p.dx)*k;p.dz+=(p.vz/v-p.dz)*k;const l=hypot(p.dx,p.dz)||1;p.dx/=l;p.dz/=l;p.any=true}
  if(p.any&&along<-.22&&-along>v*.45){p.back+=dt;if(p.back>.035){c.open=false;p.now=null;p.idle=0}}else p.back=0
 }
 const walls=[[1,0,room.x0],[-1,0,-room.x1],[0,1,zs],[0,-1,-room.z1]]
 // Arms are only so long. AWAY: as far from the body as a bent back lets it go.
 // REST: as far as somebody has it who is not working just now.
 const REST=1.12,tallness=()=>1-smoothstep(camera.aspect,.5,1.2),AWAY=()=>1.47-.09*tallness(),tether=(o,most)=>{const x=o.x-game.eye.x,z=o.z-game.eye.z,d=hypot(x,z);if(d<=most)return 0;o.x=game.eye.x+x/d*most;o.z=game.eye.z+z/d*most;return d-most},hung={x:0,z:0}
 const roomX=(x,f=h)=>{const e=HALF*abs(f.fz)+.05*abs(f.fx);return clamp(x,room.x0+e,room.x1-e)},roomZ=(z,f=h)=>{const e=HALF*abs(f.fx)+.055*abs(f.fz);return clamp(z,zs+e+.004,room.z1-e)}
 // Near a wall one means the wall: the end of the head runs along it.
 const wallward=(x,f)=>{const a=roomX(-99,f),b=roomX(99,f),t=roomX(x,f);return abs(f.fz)<.5?t:t-a<.11?a:b-t<.11?b:t}
 function drive(dt){
  h.t+=dt;const p=press,c=list[0];let gx=h.x,gz=h.z,f=h
  if(p)strokes(p,dt)
  if(c&&!h.down){
   // To where the hand began, although it may be long past there.
   if(h.state!=='come'){h.state='come';h.t=0}
   gx=c.x0;gz=c.z0;
   // Out of reach it begins as near to there as the arms let it.
   if(h.t>.12){hung.x=gx;hung.z=gz;tether(hung,AWAY()-.04);gx=hung.x;gz=hung.z}
   // Right at the sill it comes down a hand before what lies there.
   const low=isDoor(gx)&&gz<zs+.20;if(low)gz=zs+.17
   const x=c.x1-c.x0,z=c.z1-c.z0,l=hypot(x,z);let tight=false
   // Close to a wall the head has less room than the hand. It turns on the way
   // and comes down with its back to the wall.
   if(l>.05)f={fx:x/l,fz:z/l};else if(low)f={fx:0,fz:-1};else for(const [nx,nz,d] of walls)if(gx*nx+gz*nz-d<.14&&h.t>.25)f={fx:nx,fz:nz}
   if(!low)for(const [nx,nz,d] of walls)if(gx*nx+gz*nz-d<.20&&(l<=.05||f.fx*nx+f.fz*nz>.5))tight=true
   if(f!==h)aim(f.fx,f.fz,dt,tight?17:11)
   const near2=hypot(roomX(gx,f)-h.x,roomZ(gz,f)-h.z);if(near2<(tight?.03:.10)&&h.y<.004&&!(tight&&(f===h||h.fx*f.fx+h.fz*f.fz<.93)&&h.t<.45)||h.t>.9)land()
  }else if(c){
   gx=c.x1;gz=c.z1
   // A stroke that ends at the sill goes all the way to it.
   if(!c.open){c.late=(c.late||0)+dt*(h.tied?.4:1);const sill=isDoor(h.x)&&gz<zs+.10&&h.fz<-.6&&!h.sill;if(hypot(roomX(gx)-h.x,roomZ(gz)-h.z)<(sill?.012:.09)||c.late>.8){lift();list.shift()}}
  }else if(p){h.state='back';gx=p.x;gz=p.z}
  else{
   if(h.state!=='idle'&&h.state!=='rest'){lift();h.state='rest';h.t=0}
   // Whoever steps back takes it along, a finger's breadth off the boards, and
   // sets it down where he comes to stand.
   const off=hypot(h.x-game.eye.x,h.z-game.eye.z);hung.x=h.x;hung.z=h.z;if(bow.look&&(h.along||off<.9||off>1)){hung.x=door.x+.60;hung.z=max(zs+.44,game.eye.z-.76);gx=hung.x;gz=hung.z;h.along=hypot(gx-h.x,gz-h.z)>.02}
   else if(off<(h.along?.86:.72)){hung.x=game.eye.x+.10;hung.z=game.eye.z-.95;gx=roomX(hung.x);gz=roomZ(hung.z);h.along=hypot(gx-h.x,gz-h.z)>.02}
   else if(hypot(h.x-game.eye.x,h.z-game.eye.z)>REST+(h.along?.012:.09)){tether(hung,REST);gx=hung.x;gz=hung.z;h.along=true}else if(h.along)h.along=false
   if(h.trod&&!h.along){h.t=.5;h.soft=true}h.trod=h.along
  }
  if(c||p)h.along=false
  h.gx=gx;h.gz=gz
  const air=!h.down,go=c||p||h.along,far=go?hypot(roomX(gx,f)-h.x,roomZ(gz,f)-h.z):0,yt=h.along?.040:c&&air&&far<.18?0:h.state==='rest'?(h.t<.5?.05:0):h.state==='idle'?0:.055+.05*clamp(far,0,1)
  const y0=h.y;h.y=h.down?0:h.y+clamp(yt-h.y,-dt*(h.state==='come'?1.5:.7),dt*.9);h.vy=(h.y-y0)/dt
  if(h.soft&&h.y<.002){h.soft=false;say.breath(rnd(900,1200),.05,.04,0,1,pan(h.x));say.breath(rnd(2600,3300),.022,.06,.004,.7,pan(h.x))}
  if(h.nod>0){h.nod-=dt;h.hop=.05*sin(PI*clamp(1-h.nod/.26,0,1));if(h.nod<=0||press){h.nod=h.hop=0;say.heard('broom');say.tone(rnd(176,204),.050,.05,0,128,pan(h.x),.002);say.breath(rnd(820,1080),.06,.04,0,1,pan(h.x))}}
  // It hangs behind the hand, and the more it pushes the more it hangs.
  const w=(air?27:16)/(1+.010*h.load),tx=wallward(gx,f),tz=go?h.down&&isDoor(h.x)&&h.fz<-.7?max(gz,zs-.30):roomZ(gz,f):h.z,z=air?1.7:1.55
  h.vx+=((tx-h.x)*w*w-z*w*h.vx)*dt;h.vz+=((tz-h.z)*w*w-z*w*h.vz)*dt
  let v=hypot(h.vx,h.vz);const most=air?3.6:3.1;if(v>most){h.vx*=most/v;h.vz*=most/v;v=most}
  const had=[h.x,h.z];h.x+=h.vx*dt;h.z+=h.vz*dt
  // Farther than the arms go it waits for the feet.
  if(h.tied=tether(h,AWAY())>0){const x=h.x-game.eye.x,z=h.z-game.eye.z,l=hypot(x,z)||1,out=(h.vx*x+h.vz*z)/l;if(out>0){h.vx-=x/l*out;h.vz-=z/l*out}}
  if(air&&c){const x=roomX(h.x),z=roomZ(h.z);if(x!==h.x){h.x=x;h.vx=0}if(z!==h.z&&!isDoor(h.x)){h.z=z;h.vz=0}}
  // At full reach the tether cancels velocity relative to the hands. The
  // step still carries the bristles into the sill at their floor speed.
  const into=dt>0?(had[1]-h.z)/dt:0
  if(h.down&&h.z<=zs+(isDoor(h.x)?.080:.056)&&into>(isDoor(h.x)?.10:.25)&&!h.sill){h.sill=true;const k=min(1,into*.7)
   // They stop, bend, and spring forward: what lay before them flies over.
   if(isDoor(h.x))for(const l of L){if(l.out)continue;const X=l.x-h.x,Z=l.z-h.z,s=X*h.fx+Z*h.fz,q=-X*h.fz+Z*h.fx;if(s<-.02||s>.20||abs(q)>HALF+.03||!isDoor(l.x))continue;const c=(.55+.8*k)*rnd(.75,1.15)*(1-.5*clamp(s/.20,0,1)*(1-k));l.vz=min(l.vz,-c);l.vx+=rnd(-.12,.12);l.vy=max(l.vy,(.30+.45*k)*rnd(.6,1.1)*l.light**.5);l.w+=rnd(-9,9);l.under=0}
   say.tone(rnd(150,176),.12*k,.07,0,104,pan(h.x),.002);say.breath(1500,.12*k,.04,0,.9,pan(h.x));dip-=.004*k;h.vz*=-.12}
  if(h.down&&h.z<zs+.055){h.z=zs+.055;h.vz=max(h.vz,0)}
  if(h.z>zs+.12)h.sill=false
  if(h.down&&v>.12)aim(h.vx/v,h.vz/v,dt,5.5)
  const along=h.vx*h.fx+h.vz*h.fz;h.bend=near(h.bend,h.down?clamp(along*.030+(v>.02?.006:.003),-.012,.045):0,h.down?24:16,dt)
  if(h.down){
   const go=hypot(h.x-had[0],h.z-had[1]),n=max(1,Math.ceil(go/.010))
   if(go>.0004)for(let i=1;i<=n;i++){const x=lerp(had[0],h.x,i/n),z2=lerp(had[1],h.z,i/n);h.carry+=field.rub(x,z2,h.fx,h.fz,HALF,.80)
    // Fine dust runs off at both ends of the head.
    if(h.carry>3)for(const s of [-1,1]){const a=min(.10,h.carry*.0022);field.spill(x-h.fz*s*(HALF+.006+.012*Math.random()),z2+h.fx*s*(HALF+.006+.012*Math.random()),a);h.carry-=a*1.2}}
   sounds(go,v,dt)
  }
 }
 // The head turns square to the way it goes. Never on the spot.
 function aim(x,z,dt,k){
  let a=Math.atan2(h.fz,h.fx),b=Math.atan2(z,x),d=turned(b-a);d=clamp(d,-1.25,1.25);a+=clamp(d*(1-exp(-k*2*dt)),-k*dt,k*dt);h.fx=cos(a);h.fz=sin(a)
 }
 function sounds(go,v,dt){
  // Straw on wood: many short breaths, one for every finger's breadth of way.
  // Faster is higher and closer together, leaves in front make it duller.
  grain+=go;const step=.0135,k=min(1,v/1.3),full=min(1,h.load/60)
  let n=0;while(grain>step&&n++<4){grain-=step;const a=rnd(.55,1);say.breath(rnd(1500,2500)*(1+.55*k)*(1-.22*full),(.018+.060*k**1.3)*a,rnd(.045,.085),n*.006,.55,pan(h.x+rnd(-.12,.12)));if(Math.random()<.35)say.breath(rnd(4200,6400),.020*k*a,.018,rnd(0,.012),.9,pan(h.x))}
  // The joints between the boards tick, once for each that is crossed.
  const j=floor((h.x-room.x0)/.19);if(j!==jointAt){jointAt=j;if(v>.2){say.tone(rnd(300,380),.018*k,.022,0,260,pan(h.x),.001);say.breath(2100,.035*k,.014,0,1.2,pan(h.x))}}
 }

 // ── Leaves in one step ───────────────────────────────────────────────
 const bins=Array.from({length:12},()=>[]),grid=new Map()
 function blow(dt){
  gust.t-=dt
  if(gust.t<0&&!gust.on){gust.on=true;gust.a=0;gust.k=rnd(.75,1.15);gust.side=rnd(-.35,.35);const d=pan(door.x);say.breath(rnd(230,300),.050*gust.k,1.7,0,.5,d);say.breath(rnd(520,700),.026*gust.k,1.3,.35,.6,d)}
  if(gust.on){gust.a+=dt;const a=gust.a-.55,T=gust.last?gust.long:1.5;gust.u=a>0?3.1*gust.k*(gust.last?1.3*min(1,a/.5,(T-a)/.7):sin(PI*min(1,a/T))**2):0
   // The last one blows until the boards are bare.
   if(gust.last&&T-a<.8&&T<7){if(L.some(l=>!l.out)){gust.long+=.5;if(gust.long%1<.1)say.breath(rnd(230,300),.040,1.4,0,.5,pan(door.x))}}   // It takes the thin dust along, in one front from the far wall to the door.
   if(gust.last&&a>0){const z=lerp(room.z1,zs-.2,a/1.45);field.wipe(z,1-exp(-9*dt));if(z>zs&&(gust.dust=(gust.dust||0)-dt)<0){gust.dust=.07;game.puff?.(rnd(room.x0+.1,room.x1-.1),.03,z,rnd(.10,.22))}}
   if(a>T){gust.on=gust.last=false;gust.t=rnd(4.5,9);gust.u=0}}
 }
 // Set down at a wall the bristles slide down behind what lies there, and
 // comb it out when the broom is drawn away from it.
 function comb(dt){
  if(!(h.comb>0)||!h.down)return
  let any=false;for(const [nx,nz,d] of walls){const far=h.x*nx+h.z*nz-d;if(far>.20)continue;any=true;const go=h.vx*nx+h.vz*nz;if(go<.08||h.fx*nx+h.fz*nz<.5)continue;h.comb-=dt
   for(const l of L){if(l.out)continue;const a=l.x*nx+l.z*nz-d;if(a>far+.035||abs((l.x-h.x)*nz-(l.z-h.z)*nx)>HALF+.01)continue;const u=max(.9,go*1.5)*(.85+.3*l.light),f=l.vx*nx+l.vz*nz;if(f<u){l.vx+=nx*(u-f);l.vz+=nz*(u-f)}l.under=0;if(l.y<.01)l.vy=max(l.vy,rnd(.05,.20))}}
  if(!any)h.comb=0
 }
 const runs=(l,v)=>{if(l.run>0)return;l.run=rnd(.55,.95);l.rv=sign(door.x-l.x)*clamp(v*.5,.62,1.1)*rnd(.85,1.15)}
 function step(dt){
  comb(dt)
  const v=hypot(h.vx,h.vz),along=max(0,h.vx*h.fx+h.vz*h.fz),lx=-h.fz,lz=h.fx,active=h.down&&along>.04
  for(const b of bins)b.length=0
  let load=0,stir=0,g0=9.8
  if(h.down)for(const l of L){if(l.out||l.under>0)continue;const X=l.x-h.x,Z=l.z-h.z,s=X*h.fx+Z*h.fz,q=X*lx+Z*lz;if(s>-.035&&s<.24&&abs(q)<HALF+.012&&l.y<.09){l.s=s;l.q=q;bins[clamp(floor((q/HALF+1)*6),0,11)].push(l);if(s<.15)load++}}
  h.load=near(h.load,load,12,dt)
  for(const b of bins){b.sort((a,c)=>a.s-c.s);b.forEach((l,i)=>l.front=.016+min(.13,i*.0125))}
  for(const l of L){
   if(l.out&&l.y<=-drop+.004&&hypot(l.vx,l.vz)<.02&&gust.u<1.6)continue
   const X=l.x-h.x,Z=l.z-h.z,s=X*h.fx+Z*h.fz,q=X*lx+Z*lz,edge=abs(q)-HALF;let sp=hypot(l.vx,l.vz)
   if(l.under>0)l.under-=dt
   if(active&&!l.out&&edge<.10){
    const side=edge<0?1:exp(-edge/.035)
    if(s>-.02&&s<.42&&l.under<=0){
     // The air in front of it is already on its way.
     const u=along*1.06*exp(-max(0,s-.02)/WAKE)*side
     if(u>.20*l.hold/.45){const k=min(1,15*l.light*dt);l.vx+=(h.fx*u-l.vx)*k*.9;l.vz+=(h.fz*u-l.vz)*k*.9;if(l.y<.02&&Math.random()<u*dt*9)l.vy=max(l.vy,rnd(.12,.34)*min(1.5,u)*l.light);l.w+=rnd(-1,1)*u*dt*90}
     // At the ends it curls round and takes some with it.
     // Between the end and a wall there is nowhere to go but on.
     const e=smoothstep(abs(q),.105,.185)*side,O=sign(q),shut=min((l.x-room.x0)*(O*lx<0?1:9),(room.x1-l.x)*(O*lx>0?1:9))<.10&&abs(lx)>.6;if(e&&s<.12){const o=O*along*e*3.1*dt*l.light*(shut?-.4:1);l.vx+=lx*o;l.vz+=lz*o}
    }
    if(h.fz<-.5&&along>.25&&l.z<zs+.13&&s>-.02&&s<.16&&edge<.02&&!isDoor(l.x))runs(l,along)
    // The bristles themselves.
    if(l.front!=null&&bins[clamp(floor((q/HALF+1)*6),0,11)].includes(l)&&s<l.front+.004){
     const f=l.vx*h.fx+l.vz*h.fz,to=along*.985;if(f<to){l.vx+=h.fx*(to-f);l.vz+=h.fz*(to-f)}
     const back=min(l.front-s,.9*dt);if(back>0){l.x+=h.fx*back;l.z+=h.fz*back}
     // Now and then one gets underneath: a flat one, a quick stroke, a full load.
     const p=(.10+.55*max(0,along-1.0)+.0042*h.load)*(1.35-l.curl)*dt;if(Math.random()<p){l.under=.30;l.vx*=.32;l.vz*=.32}
    }
   }
   if(l.under>0&&h.down&&s<.02&&s>-.06){l.vx*=1-min(1,9*dt);l.vz*=1-min(1,9*dt)}
   // The draught pulls towards the door, most of all close to it.
   if(gust.u>.2){const d=l.z-zs,X2=door.x-l.x,f=l.out?exp(d/.55):gust.last?.9:exp(-max(0,d)/.85)*exp(-((X2/(door.half+.35+d*.3))**2)),u=gust.u*f*(.8+.4*sin(now*9+l.i*2.4));if(u>.75*l.hold/.45||sp>.12&&u>.3){const k=min(1,2.3*l.light*dt);
     // The last one finds everything, also along the walls, and takes it round
     // the corner of the door.
     if(gust.last&&!l.out){const wx=abs(X2)>door.half-.10?X2-sign(X2)*(door.half-.22):X2*.2,wz=abs(X2)>door.half-.10?min(-.02,zs+.13-l.z):-.6,q2=hypot(wx,wz)||1,v2=min(u,2.4);l.vx+=(wx/q2*v2-l.vx)*min(1,k*2.2);l.vz+=(wz/q2*v2-l.vz)*min(1,k*2.2);l.under=0;if(isDoor(l.x)&&l.z<zs+.07&&l.y<.006){l.vy=rnd(.42,.60);l.vz=min(l.vz,-.55)}}
     else{l.vz+=(-u-l.vz)*k;l.vx+=(clamp(X2*1.3,-.5,.5)*u*.5+gust.side*u*.3-l.vx)*k*.6}
     if(l.y<.01&&Math.random()<dt*2.5*u)l.vy=rnd(.10,.30);l.w+=rnd(-1,1)*dt*50}}
   // Floor, piles and falling.
   const ground=l.out?(l.z<zs-.06?-drop:sill):0,key=(floor(l.x/.05)*4096+floor(l.z/.05));let n=0
   if(l.y<ground+.05){n=grid.get(key)||0;grid.set(key,n+1)}
   const base=ground+min(.034,n*.0030)
   sp=hypot(l.vx,l.vz)
   if(l.y>base+.004||l.vy>0){l.vy-=(l.out?4.2:3.4)*dt;l.vy=max(l.vy,-.75*(.7+.5*l.curl));l.y+=l.vy*dt;const d=exp(-2.4*dt);l.vx*=d;l.vz*=d;if(l.out||l.y>.03){l.vx+=sin(now*7+l.i)*.35*dt*l.curl;l.vz+=cos(now*6.1+l.i*1.7)*.25*dt*l.curl}
    if(l.y<base){if(l.vy<-.30&&Math.random()<.5)stir+=.12;l.y=base;l.vy=0}
   }else{
    l.y=near(l.y,base,18,dt);l.vy=0;const cut=l.hold*g0*dt*.92;if(sp<=cut){l.vx=l.vz=0}else{const k=(sp-cut)/sp*exp(-1.6*dt);l.vx*=k;l.vz*=k}
   }
   if(l.run>0){l.run-=dt;if(l.out||l.z>zs+.16)l.run=0;else{l.vx=near(l.vx,l.rv,20,dt);l.w+=rnd(-1,1)*dt*60;if(abs(l.x-door.x)<door.half-.05){l.vz=min(l.vz,-.60);if(l.y<.01)l.vy=max(l.vy,rnd(.36,.5))}}}
   l.x+=l.vx*dt;l.z+=l.vz*dt;stir+=sp*dt
   l.w*=exp(-(sp>.05?3:14)*dt);l.a+=clamp(l.w,-14,14)*dt
   const tilt=clamp(sp*.55+(l.y-base)*7,0,1.1)*l.curl;l.tilt=near(l.tilt,tilt,sp>.05?14:7,dt)
   // Walls, and the sill: only what is quick enough gets over it.
   if(!l.out){
    if(l.x<room.x0+.02){l.x=room.x0+.02;l.vx=abs(l.vx)*.2}if(l.x>room.x1-.02){l.x=room.x1-.02;l.vx=-abs(l.vx)*.2}
    if(l.z>room.z1-.02){l.z=room.z1-.02;l.vz=0}
    if(l.z<zs+.012){
     if(isDoor(l.x)&&(l.vz<-.42||l.y>sill)){l.out=true;l.vy=max(l.vy,.20+.22*min(1.6,-l.vz)*l.light);l.y=max(l.y,sill);out++;gone(l)}
     // Beside the opening it runs along the wall towards it, half as quick as
     // the stroke, and what gets there goes round the jamb.
     else{l.z=zs+.012;if(l.vz<-.2){if(isDoor(l.x))l.vx+=rnd(-.2,.2);else runs(l,-l.vz)}l.vz=abs(l.vz)*.15}
    }
   }else{if(l.z>zs-.03&&l.vz>-.05)l.vz-=.8*dt;if(l.z<zs-1.75){l.z=zs-1.75;l.vz=0;l.hold=9}}
  }
  grid.clear();rustle=near(rustle,stir/dt,14,dt)
 }
 // One is over. When many go together it is one sound.
 function gone(l){if(now-lastOut<.028)return;lastOut=now;const v=min(1,-l.vz);say.breath(rnd(2700,4400),.045*v+.012,rnd(.03,.07),0,.9,pan(l.x));say.breath(rnd(900,1300),.03*v,.05,.01,1,pan(l.x))}

 // ── The picture of it ────────────────────────────────────────────────
 const q=new T.Quaternion(),q1=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),m=new T.Matrix4(),p=V(),S=V(),top=V(),d=V(),hp=V(),x=V(),y=V(),z=V(),yaw=()=>Math.atan2(-h.fx,-h.fz)
 function draw(dt){
  for(let i=0;i<L.length;i++){const l=L[i];e.set(l.tilt*sin(now*8+i*1.9)*.9,l.a,l.tilt*cos(now*7+i*2.7));q.setFromEuler(e);p.set(l.x,l.y+.004+l.size*.06+l.tilt*l.size*.32,l.z);S.set(l.size,l.size*(.5+l.curl),l.size);leaves.setMatrixAt(i,m.compose(p,q,S))}
  leaves.instanceMatrix.needsUpdate=true
  // Bristles bend back at the tips, those on the floor.
  for(let i=0;i<bp.count;i++){const Y=rest0[3*i+1],u=clamp(-Y/.085,0,1),n=i%7*.0006;bp.array[3*i]=rest0[3*i]*(1+.05*u);bp.array[3*i+1]=Y+(h.down?u*u*.010:0);bp.array[3*i+2]=rest0[3*i+2]*(1+.25*u)+h.bend*u*u+n*u}
  bp.needsUpdate=true
  broom.position.set(h.x,h.y+(h.hop||0)+(h.down?.076:.085),h.z);broom.rotation.set(-.10-h.bend*1.2,yaw(),0);broom.updateMatrixWorld()
  // The stick goes from the head to where the hands have it before the body.
  // Close by it stands steep and the hands are far apart. The farther off, the
  // flatter it lies, and the lower hand comes up to the other one.
  // In portrait the top hand stays closer to the shoulder. Spread the
  // hands as the shaft rises, so both cuffs clear the path of the head.
  const g=game.yaw,E=camera.position,C=cos(g),N=sin(g);hp.set(h.x,h.y+(h.hop||0)+.115,h.z);const u=smoothstep(hypot(E.x-h.x,E.z-h.z),.85,1.35),tall=tallness(),fwd=lerp(.17,.30,u)-.14*tall,out=.18-(.46-.10*smoothstep((E.x-h.x)*C-(E.z-h.z)*N,.05,.60))*tall;top.set(E.x+C*out-N*fwd,E.y-lerp(.46,.60,u)-.12*tall+(h.hop||0)*.9,E.z-N*out-C*fwd)
  const len=d.subVectors(top,hp).length(),hold=clamp(len-.02,.92,1.30);d.divideScalar(len);h.gap=near(h.gap??.32,lerp(.32,.20,u)*(1-.42*tall)+.09*tall*(1-u),12,dt||1)
  stick.position.copy(hp);stick.quaternion.setFromUnitVectors(V(0,1,0),d);stick.updateMatrixWorld()
  const G=rod(.0135);z.copy(d).negate();x.set(-sin(g),0,-cos(g)).addScaledVector(z,sin(g)*z.x+cos(g)*z.z).normalize()
  for(const [w,side,at] of [[R,1,hold-h.gap],[Lh,-1,hold]]){y.crossVectors(z,x).multiplyScalar(side).normalize();const X=x;m.makeBasis(X,y,z).setPosition(p.copy(hp).addScaledVector(d,at));w.m.copy(m).multiply(G.m);w.a=G.a}
  want.right=R;want.left=Lh
  if(field.dirty){field.paint();map.needsUpdate=true}
 }
 const plane=new T.Plane(V(0,1,0),0),hit=V()
 draw(0)
 // The wall over the sill is the floor at its foot: a hand that draws on over
 // the end of the boards has not left them.
 let wall=false
 const spot=r2=>{wall=false;const s=r2.intersectPlane(plane,hit),o=r2.origin,g=r2.direction,t=(zs-o.z)/(g.z||-1e-6),x=o.x+g.x*t,y=o.y+g.y*t;if(o.z>zs&&g.z<0&&y>0&&(!s||s.z<zs)&&y<1.3&&(!isDoor(x)||press)){const far=isDoor(x)?max(-.3,s?s.z-zs:-1):0;wall=!isDoor(x)||!s||s.z<zs-.3;return hit.set(isDoor(x)&&s?lerp(x,s.x,min(1,-far/max(.001,zs-s.z))):x,0,zs+far)}return s}
 // From where one sees all that still lies there, leaves and dust, and beside
 // one's own arms: as near as that goes. A narrow picture shows the most of it
 // from one side.
 function overlook(){
  // As long as nearly the whole floor is dusty the leaves show the way.
  const l=L.filter(l=>!l.out),d=field.patches(),dw=.5*clamp(1.6-d.length/130,0,1),n=l.length+d.length*dw;if(!n)return null
  const e=1.54,c=cos(.74),s=sin(.74),th=Math.tan(camera.fov*PI/360),tw=th*camera.aspect,t=tallness();let best=null
  for(let z=zs+1.1;z<=room.z1+.76;z+=.15)for(let x=-.45;x<=.46;x+=.15){
   let miss=0;const X=door.x+x;for(const [w,a] of [[1,l],[dw,d]])if(w)for(const p of a){const f=z-.17-p.z,k=e*s+f*c,u=(p.x-X)/k/tw,v=(f*s-e*c)/k/th;if(k<.2||abs(u)>.92||abs(v)>.90)miss+=w;else if(t>.5?v<-.45:u>.10&&v<-.20)miss+=w*.7}
   const cost=miss/n*40+.5*abs(z-game.eye.z)+.4*abs(X-game.eye.x)+.4*(z-zs)+.2*abs(x);if(!best||cost<best.cost)best={x:X,z,cost}}
  return best
 }
 return {
  name:'broom',group,want,bow,leaves:L,field,h,gust,get out(){return out},get rustle(){return rustle},get dip(){return dip},get phase(){return h.state},
  // Whoever points just beside the boards, or at the foot of a wall, means the
  // boards: the leaves lie along the walls.
  pick(r2){const s=spot(r2);if(!s||s.x<room.x0-NEAR||s.x>room.x1+NEAR||s.z<zs-.60||s.z>room.z1+NEAR||s.distanceTo(r2.origin)>4.8)return null;const f=V(clamp(s.x,room.x0,room.x1),0,clamp(s.z,zs-(isDoor(s.x)?.35:0),room.z1));return {floor:f,point:f.clone(),distance:r2.origin.distanceTo(s)}},
  down(r2,o){const f=o.point;press={x:f.x,z:f.z,s:f.clone(),ox:0,oz:0,px:f.x,pz:f.z,vx:0,vz:0,dx:0,dz:0,any:false,back:0,idle:0};begin(press);return true},
  // While only the body moves the broom stays where the hand has it. What the
  // steps have shifted under the pointer it makes up for while the hand goes on.
  move(r2,still){
   if(!press)return;const p=press,s=spot(r2);p.wall=!s||wall;if(!s)return
   if(still){p.ox-=s.x-p.s.x;p.oz-=s.z-p.s.z;p.s.copy(s);return}
   const way=min(1,hypot(s.x-p.s.x,s.z-p.s.z)*32);p.ox=clamp(p.ox,-.5,.5)*(1-way);p.oz=clamp(p.oz,-.5,.5)*(1-way);p.s.copy(s);p.x=clamp(s.x+p.ox,room.x0,room.x1);p.z=clamp(s.z+p.oz,zs-.3,room.z1)
  },
  // Pointed at something that no broom sweeps: it knocks once on the boards.
  // Whoever stands at the door and looks out turns back to the room.
  nod(){if(over&&!over2){over2=true;bow.stand=bow.look=null}if(press||list.length||h.nod>0)return;h.nod=.26},
  up(){if(press?.now){press.now.x1=press.x;press.now.z1=press.z;press.now.open=false}press=null},
  // Whoever is just pointing somewhere has the feet stand still for it.
  hover(r2){if(!r2)return;const d=o1.copy(r2.direction).applyQuaternion(qm.copy(camera.quaternion).invert()),x=d.x/d.z,y=d.y/d.z;if(hypot(x-mouse[0],y-mouse[1])>.004)mouse[2]=now;mouse[0]=x;mouse[1]=y},
  meant(){return press&&!press.wall?V(press.s.x,0,press.s.z):null},turn(a){const b=Math.atan2(h.fz,h.fx)-a;h.fx=cos(b);h.fz=sin(b)},
  tick(dt,mine=true){
   if(!(dt>0))return
   now+=dt;dip=near(dip,0,9,dt);blow(dt)
   const n=dt>.02?3:2;for(let i=0;i<n;i++){drive(dt/n);step(dt/n)}
   // Leaves among themselves: one voice, as loud as they are quick.
   if(rustle>.6&&Math.random()<dt*min(48,rustle*7)){const a=min(1,rustle/9);say.breath(rnd(3600,7200),.016+.040*a*Math.random(),rnd(.012,.045),0,rnd(.6,1.6),pan(h.x+rnd(-.25,.25)))}
   bow.at.set(roomX(h.gx??h.x),0,clamp(h.gz??h.z,zs,room.z1));bow.k=press||list.length?lerp(.55,.95,smoothstep(hypot(bow.at.x-game.eye.x,bow.at.z-game.eye.z),.9,1.4)):.12
   // After a stroke one steps back to where it began, unless the next one comes
   // right after it. When the broom rests, on until what still lies there is
   // before one's feet and not behind.
   const was=idle;idle=press||list.length?0:idle+dt;bow.look=null
   bow.steady=!!press;bow.quick=2.1
   // Step into a distant stroke. The tether, head acceleration and drag
   // under a load still determine how quickly the bristles can travel.
   if(!idle){if(was)stance=was>1?game.eye.z:max(stance,game.eye.z);bow.stand=null;bow.fast=1.7+.35*smoothstep(hypot(bow.at.x-game.eye.x,bow.at.z-game.eye.z),1.4,1.9);look=0;if(over)over2=true}
   else{
    if(!bow.stand&&!look)bow.stand=idle<.30?null:{x:game.eye.x,z:max(stance,game.eye.z)}
    bow.fast=1.1
    if(idle>.95&&(look-=dt)<0){look=.4;const n=L.reduce((n,l)=>n+!l.out,0),dirt=n?1:field.patches(.10).length
     if(n>4||n+dirt&&!gust.last&&n>HANDFUL){const o=overlook();bow.stand=o&&{x:o.x,z:o.z};if(o)stance=o.z}else bow.stand=null
     // The last handful goes with the draught, and the dust that is left.
     if((n||dirt)&&n<=HANDFUL&&idle>.7&&!gust.last)gust.on=false,gust.t=0,gust.u=0,gust.last=true,gust.long=2.2
     // Swept. One steps to the door and sees what lies out there now. Then one
     // steps back slowly over the bare boards, until the next press.
     if(!n&&!dirt&&!over){over=now;say.breath(240,.05,1.5,.1,.5,0);say.breath(560,.02,1.2,.5,.6,.2)}}
    if(over&&!over2&&now-over>.35){const t=smoothstep(now-over,3.0,5.6);bow.stand={x:door.x-.06,z:zs+lerp(1.10,2.25,t)};bow.fast=t?.55:1.2;bow.quick=t?1.3:2.1;bow.look=yonder.set(door.x+.02,-.10*(1-t),zs+lerp(-.55,.62,t))}
    // And then back by half a step: the bare boards, and the broom.
    else if(over2&&game.eye.z<zs+1.6)bow.stand={x:door.x-.06,z:zs+1.55}}
   // The thumb can be up while the bristles are still travelling. A moving
   // pointer may pause an idle step back, never the step into an unfinished push.
   if(idle&&now-mouse[2]<.35&&(!over||over2))bow.k=.12;else if(bow.stand)bow.k=.4
   if(mine)draw(dt)
  },
  refresh(){const k=dice(++seed*131+3);const n=litter(count,k,{...room,door});L.forEach((l,i)=>Object.assign(l,n[i]));out=over=idle=look=0;over2=false;gust.on=gust.last=false;gust.u=0;gust.t=rnd(3,6);list.length=0},dispose(){scene.remove(group)}
 }
}
