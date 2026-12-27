import * as T from 'three'
import {standing} from '../site.js'
import {breath,tone} from '../sound.js'

// What lies on a floor that nobody has swept for fifty years: dust that keeps
// the boards dull, and beech leaves that the draught has brought in. A broom, a
// door and two feet move the leaves, and only the broom takes the dust away.
const {abs,atan2,ceil,cos,exp,floor,hypot,max,min,PI,random,round,sin,sqrt}=Math,clamp=(v,a,b)=>max(a,min(b,v)),near=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt)),step=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
export const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const rnd=(a,b)=>a+random()*(b-a)
// Half as wide as the head of a birch broom is where it bends on the boards.
export const HALF=.17
const CELL=.025,PILE=.05,LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

// ── A leaf ───────────────────────────────────────────────────────────
// A beech leaf, as long as one unit, folded a little along its rib and turned up
// at the tip. Most are copper, some have gone grey, and a few are birch.
export function leafShape(){
 const p=[],n=[],across=[0,.36,.56,.6,.46,.22,0],m=across.length-1
 across.forEach((w,i)=>{const z=i/m-.5,up=.26*z*z;for(const s of [-1,0,1])p.push(s*w/2+.05*sin(z*3),up+(s?.17*w+.05*s*z:0),z)})
 for(let i=0;i<m;i++)for(let s=0;s<2;s++){const a=i*3+s,b=a+3;if(i<m-1||i===m-1)n.push(a,b,a+1);if(i)n.push(a+1,b,b+1);else n.push(a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(n);g.computeVertexNormals();return g
}
const HUES=[[.172,.090,.046],[.220,.122,.062],[.112,.064,.040],[.275,.185,.104],[.162,.120,.084],[.36,.245,.068]]
export function hue(r,c=new T.Color()){const a=r(),[x,y,z]=HUES[a<.3?0:a<.55?1:a<.73?2:a<.87?3:a<.96?4:5],k=.72+.56*r();return c.setRGB(x*k,y*k,z*k)}
export function leaves(n,material,name){
 const o=new T.InstancedMesh(leafShape(),material,n);o.name=name;o.receiveShadow=true;o.castShadow=false;o.frustumCulled=false
 // Nothing stands on them, and no hand meets one.
 o.userData.solid=false;return o
}

// ── A floor ──────────────────────────────────────────────────────────
// room: {box, y, door: {side, z0, z1, out, sill}}. side says at which end of x
// the opening is, out where the wall ends, sill how high it is there.
export function litter({room,count,seed,material,mesh}){
 const [x0,z0,x1,z1]=room.box,y0=room.y,{door,but}=room,W=ceil((x1-x0)/CELL),H=ceil((z1-z0)/CELL),r=dice(seed),dust=new Uint8Array(W*H),L=[]
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=i*CELL,z=j*CELL,wall=min(x,z,W*CELL-x,H*CELL-z);dust[j*W+i]=255*clamp(.80+.14*sin(x*3.1+1.3*sin(z*2.3+seed))+.10*(r()-.5)+.2*exp(-wall*9),0,1)}
 const before=dust.slice()
 const map=new T.DataTexture(dust,W,H,T.RedFormat);map.magFilter=map.minFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
 // It lies on whatever floor somebody has made: it takes a share of its light
 // away and gives some back where the broom has been, and makes none itself.
 const film=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.SrcColorFactor,uniforms:{dust:{value:map}},
  vertexShader:'varying vec2 st;varying vec2 at;void main(){st=vec2(uv.x,1.-uv.y);at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;varying vec2 at;uniform sampler2D dust;
   float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
   // One straw in some of the squares of a grid, each lying as it fell.
   float straw(vec2 p,float s,float foot){vec2 i=floor(p*s),f=fract(p*s)-.5-.3*(vec2(h2(i+3.1),h2(i+5.7))-.5);float a=h2(i+1.3)*6.283,w=(.0007+.0009*h2(i+9.2))*s,e=foot*s;
    vec2 q=vec2(f.x*cos(a)+f.y*sin(a),f.y*cos(a)-f.x*sin(a));q.y+=.9*q.x*q.x*(h2(i+4.4)-.5);
    return step(.74,h2(i+11.9))*smoothstep(w+e,w,abs(q.y))*smoothstep(.13+.16*h2(i+7.7),.11+.14*h2(i+7.7),abs(q.x))*min(1.,w/e*1.4)*(.55+.45*h2(i+2.2));}
   void main(){
    float d=texture2D(dust,st).r,foot=length(fwidth(at)),fine=mix(.5,n2(at*310.),1.-smoothstep(.0012,.004,foot)),mid=n2(at*34.),big=n2(at*7.);
    // The twigs leave the last of it in the grain of the boards, in fine lines.
    float thin=mix(.5,n2(at*vec2(60.,420.)),1.-smoothstep(.0014,.005,foot));d+=(mid-.5)*.22+(thin-.5)*.34*smoothstep(.02,.2,d);
    // Chaff: bits of hay in the dust, as long as a finger is wide.
    float hay=max(straw(at,13.,foot),straw(at+3.7,19.,foot))*smoothstep(.12,.5,d);
    vec3 dull=vec3(.78,.75,.70)*(.82+.20*mid+.18*big+.16*fine)+vec3(.62,.52,.33)*hay;
    vec3 pale=vec3(1.38,1.29,1.17)*(.95+.08*fine);
    gl_FragColor=vec4(.5*mix(pale,dull,smoothstep(.08,.66,d)),1.);}`}))
 film.name='Dust '+mesh;film.position.set((x0+x1)/2,y0+.006,(z0+z1)/2);film.renderOrder=1;film.userData.solid=false
 // The free side of that which is nearest.
 const spot=[0,0];function keepOff(x,z){
  spot[0]=x;spot[1]=z;if(!but||x<but[0]||x>but[2]||z<but[1]||z>but[3])return spot
  const l=[but[0]-x0>.2?x-but[0]:9,x1-but[2]>.2?but[2]-x:9,but[1]-z0>.2?z-but[1]:9,z1-but[3]>.2?but[3]-z:9],k=l.indexOf(min(l[0],l[1],l[2],l[3]))
  if(k===0)spot[0]=but[0]-.02;else if(k===1)spot[0]=but[2]+.02;else if(k===2)spot[1]=but[1]-.02;else spot[1]=but[3]+.02;return spot
 }
 for(let i=0;i<count;i++){
  // Blown in through the opening: thicker there, in the corners and along the
  // walls, and thinner where one would walk.
  const along=r()<.36,u=r(),v=r(),deep=(x1-x0)*(along?v:u*u*.8+.2*u),x=door.side>0?x1-.05-deep*.97:x0+.05+deep*.97,dz=(door.z0+door.z1)/2
  const z=along?(r()<.5?z0+.03+.22*r()*r():z1-.03-.22*r()*r()):clamp(dz+(r()-.5)*(.7+1.1*deep)+(r()-.5)*.6,z0+.05,z1-.05)
  // Where something large lies already they stopped before it.
  const [X,Z]=keepOff(clamp(x,x0+.03,x1-.03),z)
  L.push({x:X,z:Z,y:0,vx:0,vy:0,vz:0,a:r()*7,w:0,tilt:.25*r()*r(),size:.05+.035*r()**1.4,light:.65+.8*r(),hold:.30+.30*r(),curl:.4+.9*r(),under:0,s:0,out:0,live:true,i})
 }
 const o=leaves(count,material,'Leaves '+(mesh||''))
 const c=new T.Color();for(let i=0;i<count;i++)o.setColorAt(i,hue(r,c));o.instanceColor.needsUpdate=true
 const group=new T.Group();group.name='Litter';group.add(film,o)

 // ── Moving ─────────────────────────────────────────────────────────
 const inDoor=z=>z>door.z0+.02&&z<door.z1-.02,wall=door.side>0?x1:x0,under={y:0,id:'',surface:''}
 let dirty=false,rustle=0,stirred=0,clock=0,took=0,grain=0,joint=0,open=1,leafAt=null,out=0
 // The dust of one stretch of floor, taken by bristles that go there.
 function rub(x,z,fx,fz,k){
  const n=ceil((HALF+.02)/CELL);let sum=0
  for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
   const u=i*CELL,v=j*CELL,s=u*fx+v*fz,l=abs(-u*fz+v*fx);if(s<-.045||s>.03||l>HALF)continue
   const X=floor((x+u-x0)/CELL),Z=floor((z+v-z0)/CELL);if(X<0||Z<0||X>=W||Z>=H)continue
   const q=Z*W+X,a=dust[q]*k*(.74+.26*sin(l*310+3*sin(l*97)))*step(0,.075,HALF-l),b=dust[q];dust[q]=max(8,b-a);const d=b-dust[q];sum+=d;if(b>120&&dust[q]<=120)took+=CELL*CELL
  }
  if(sum>1)dirty=true
 }
 const grid=new Uint8Array(ceil((x1-x0)/PILE)*ceil((z1-z0)/PILE)),GW=ceil((x1-x0)/PILE)
 // head: {x,z,fx,fz,vx,vz,down}, feet: {x,y,z,vx,vz}, leaf: how far the door is
 // open, with the hinge {x,z}, the way of the shut leaf {dx,dz}, its length.
 function tick(dt,head,feet,leaf,wind){
  clock+=dt;let busy=0
  const n=dt>.02?2:1,h=dt/n
  const was=leafAt===null?leaf?.at||0:leafAt;leafAt=leaf?.at||0;open=leaf?leaf.at:1.5
  for(let i=0;i<n;i++)busy=max(busy,move(h,head,feet,leaf,was+(leafAt-was)*i/n,was+(leafAt-was)*(i+1)/n,wind))
  if(head?.down)sweep(dt,head)
  rustle=near(rustle,stirred/dt,14,dt);stirred=0
  if(rustle>.35&&random()<dt*min(46,rustle*7)){const a=min(1,rustle/8);breath(rnd(3400,7000),.020+.045*a*random(),rnd(.012,.045),0,rnd(.6,1.6),head?.pan||0)}
  if(busy)draw()
  if(dirty){dirty=false;map.needsUpdate=true}
 }
 function sweep(dt,h){
  const v=hypot(h.vx,h.vz),go=v*dt;if(go<2e-4)return
  const m=max(1,ceil(go/.018)),k=min(1,v/1.2);for(let i=0;i<m;i++)rub(h.x-h.vx*dt*i/m,h.z-h.vz*dt*i/m,h.fx,h.fz,.30)
  // Twigs on wood: many short breaths, one for every finger's breadth of way.
  grain+=go;let c=0
  while(grain>.0135){grain-=.0135;if(c++>4)continue;const a=rnd(.55,1);breath(rnd(1500,2600)*(1+.5*k),(.024+.07*k**1.3)*a,rnd(.045,.085),c*.006,.55,h.pan);if(random()<.35)breath(rnd(4200,6400),.022*k*a,.018,rnd(0,.012),.9,h.pan)}
  const j=floor((h.x-x0)/.21);if(j!==joint){joint=j;if(v>.2){tone(rnd(300,380),.018*k,.022,0,260,h.pan,.001);breath(2100,.035*k,.014,0,1.2,h.pan)}}
 }
 function move(dt,h,feet,leaf,from,to,wind){
  const along=h?.down?max(0,h.vx*h.fx+h.vz*h.fz):0,fast=feet?hypot(feet.vx,feet.vz):0,turned=abs(to-from)>1e-5;let any=0
  if(any===0&&along<.02&&fast<.1&&!turned&&!(wind>.05)){let l=false;for(let i=0;i<L.length;i++)if(L[i].live){l=true;break}if(!l)return 0}
  grid.fill(0);let load=0
  for(let i=0;i<L.length;i++){
   const l=L[i];if(l.out===2)continue
   let hit=false
   if(along>.02&&!l.out){
    const X=l.x-h.x,Z=l.z-h.z,s=X*h.fx+Z*h.fz,q=-X*h.fz+Z*h.fx,edge=abs(q)-HALF
    if(edge<.10&&s>-.06&&s<.42){
     const side=edge<0?1:exp(-edge/.035);hit=true;if(l.under>0)l.under-=dt
     if(l.under<=0){
      // The air in front of it is already on its way.
      const u=along*1.06*exp(-max(0,s-.02)/.10)*side
      if(u>.2*l.hold/.45){const k=min(1,15*l.light*dt)*.9;l.vx+=(h.fx*u-l.vx)*k;l.vz+=(h.fz*u-l.vz)*k;if(l.y<.02&&random()<u*dt*8)l.vy=max(l.vy,rnd(.12,.34)*min(1.5,u)*l.light);l.w+=rnd(-1,1)*u*dt*90}
      // The twigs themselves. Many leaves before them lie in several rows.
      const front=.03+min(.12,.0035*load)*abs(sin(l.i*2.4))
      if(edge<.01&&s<front){load++;const f=l.vx*h.fx+l.vz*h.fz;if(f<along){l.vx+=h.fx*(along-f);l.vz+=h.fz*(along-f)}const back=min(front-s,.9*dt);l.x+=h.fx*back;l.z+=h.fz*back
       // Now and then one gets underneath, mostly in a hasty stroke.
       if(random()<(.10+.5*max(0,along-1.1))*(1.35-l.curl)*dt){l.under=.3;l.vx*=.3;l.vz*=.3}}
      // At the ends it curls round and takes some with it.
      const e=step(.105,.185,abs(q))*side;if(e&&s<.12){const o=(q<0?-1:1)*along*e*2.4*dt*l.light;l.vx-=h.fz*o;l.vz+=h.fx*o}
     }
    }
   }
   if(fast>.25&&l.y<.1&&!l.out){const X=l.x-feet.x,Z=l.z-feet.z,d=hypot(X,Z);if(d<.17&&X*feet.vx+Z*feet.vz>0){const k=min(1,fast)*.55*(1-d/.2)*l.light;l.vx+=(feet.vx*k*.8+X/(d||1)*k*.5)*dt*16;l.vz+=(feet.vz*k*.8+Z/(d||1)*k*.5)*dt*16;if(l.y<.01&&random()<dt*9)l.vy=rnd(.15,.35)*min(1,fast);l.w+=rnd(-6,6)*dt*10;hit=true}}
   if(turned&&!l.out){
    // A leaf of the door goes a finger's breadth over the boards.
    const X=l.x-leaf.x,Z=l.z-leaf.z,d=hypot(X,Z)
    if(d<leaf.long+.02&&d>.03){const a=atan2(X*leaf.ix+Z*leaf.iz,X*leaf.dx+Z*leaf.dz),way=to>from?1:-1,lead=.045/d+.012*(l.i%5)/d
     if((a-from)*way>-.09&&(a-to)*way<lead){const v=(to-from)/dt*d,g=to+way*lead,tx=cos(g)*leaf.ix-sin(g)*leaf.dx,tz=cos(g)*leaf.iz-sin(g)*leaf.dz
      l.x=leaf.x+d*(cos(g)*leaf.dx+sin(g)*leaf.ix);l.z=leaf.z+d*(cos(g)*leaf.dz+sin(g)*leaf.iz);l.vx=tx*v*1.05;l.vz=tz*v*1.05;if(l.y<.01&&random()<dt*6)l.vy=rnd(.05,.2);l.w+=rnd(-2,2);hit=true}}
   }
   if(wind>.05&&open>.4&&!l.out){const d=abs(l.x-wall),u=wind*exp(-d/1.1)*exp(-(((l.z-(door.z0+door.z1)/2)/(.5+d*.4))**2))*(.8+.4*sin(clock*7+l.i));if(u>.55*l.hold/.45){const k=min(1,2.6*l.light*dt);l.vx+=(-door.side*u-l.vx)*k;l.vz+=(sin(l.i)*u*.4-l.vz)*k*.5;if(l.y<.01&&random()<dt*2*u)l.vy=rnd(.1,.3);l.w+=rnd(-1,1)*dt*50;hit=true}}
   let sp=hypot(l.vx,l.vz)
   if(!hit&&!l.live&&sp<.01)continue
   any++
   // Floor, piles and falling.
   let base=y0
   if(l.out){standing(l.x,l.oy,l.z,.12,under);base=under.y;if(under.surface==='wall')base=door.sill}
   else if((l.x-wall)*door.side>0)base=door.sill
   else{const g=clamp(floor((l.z-z0)/PILE),0,1e3)*GW+clamp(floor((l.x-x0)/PILE),0,GW-1);if(g<grid.length)base+=min(.045,.0035*grid[g]++)}
   l.oy??=y0;const high=l.oy+l.y-base
   if(high>.004||l.vy>0){
    l.vy=max(l.vy-3.4*dt,-.75*(.7+.5*l.curl));let yy=l.oy+l.y+l.vy*dt;const d=exp(-2.4*dt);l.vx*=d;l.vz*=d
    if(high>.03){l.vx+=sin(clock*7+l.i)*.35*dt*l.curl;l.vz+=cos(clock*6.1+l.i*1.7)*.25*dt*l.curl}
    if(yy<base){if(l.vy<-.3)stirred+=.02;yy=base;l.vy=0}
    l.oy=base;l.y=yy-base
   }else{l.oy=base;l.y=0;l.vy=0;const cut=l.hold*9.02*dt;if(sp<=cut)l.vx=l.vz=0;else{const k=(sp-cut)/sp*exp(-1.6*dt);l.vx*=k;l.vz*=k}}
   l.x+=l.vx*dt;l.z+=l.vz*dt;stirred+=sp*dt*.16;l.w*=exp(-(sp>.05?3:14)*dt);l.a+=clamp(l.w,-14,14)*dt
   l.tilt=near(l.tilt,clamp(sp*.55+l.y*7,0,1.1)*l.curl,sp>.05?14:5,dt)
   if(!l.out){
    if(l.z<z0+.02){l.z=z0+.02;l.vz=abs(l.vz)*.2}if(l.z>z1-.02){l.z=z1-.02;l.vz=-abs(l.vz)*.2}
    if(but&&l.x>but[0]&&l.x<but[2]&&l.z>but[1]&&l.z<but[3]){const q=keepOff(l.x,l.z);if(q[0]!==l.x)l.vx*=-.1;else l.vz*=-.1;l.x=q[0];l.z=q[1]}
    const past=(l.x-wall)*door.side,far=door.side>0?x0:x1
    if((l.x-far)*door.side<.02){l.x=far+door.side*.02;l.vx=-l.vx*.2}
    if(past>-.015){
     if(inDoor(l.z)&&open>.5){if(past>abs(door.out-wall)){l.out=1;out++;l.vy=max(l.vy,.15)}}
     else if(past>.05&&open>.5)l.z=clamp(l.z,door.z0+.03,door.z1-.03)
     else{l.x=wall-door.side*.016;l.vx=-abs(l.vx)*.15*door.side}
    }
   }else if(abs(l.x-door.out)>5||l.oy<y0-3.5)l.out=2
   l.live=hypot(l.vx,l.vz)>.004||l.y>.002||l.tilt>.3*l.curl||abs(l.w)>.05||l.under>0
  }
  return any
 }
 const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),S=new T.Vector3()
 function draw(){
  for(let i=0;i<L.length;i++){
   const l=L[i];if(l.out===2){o.setMatrixAt(i,m.makeScale(0,0,0));continue}
   e.set(l.tilt*sin(clock*(l.live?8:0)+i*1.9)*.9,l.a,l.tilt*cos(clock*(l.live?7:0)+i*2.7));q.setFromEuler(e);p.set(l.x,(l.oy??y0)+l.y+.007+l.tilt*l.size*.32,l.z);S.set(l.size,l.size*(.35+.8*l.curl),l.size);o.setMatrixAt(i,m.compose(p,q,S))
  }
  o.instanceMatrix.needsUpdate=true
 }
 for(const l of L)l.oy=y0;draw();for(const l of L)l.live=false

 // ── Keeping ────────────────────────────────────────────────────────
 // A square of dust as wide as a hand has one of eight steps, two of them are
 // a letter. A leaf is two letters for its place, and one that is out is '--'.
 const FAR=3,xa=min(x0,door.out),xb=max(x1,door.out),mid=(door.z0+door.z1)/2,N=4,wide=ceil(W/N),deep=ceil(H/N)
 function keep(){
  let s='',a=-1
  for(let j=0;j<deep;j++)for(let i=0;i<wide;i++){
   let sum=0,was=0;for(let v=0;v<N;v++)for(let u=0;u<N;u++){const x=min(W-1,i*N+u),z=min(H-1,j*N+v);sum+=dust[z*W+x];was+=before[z*W+x]}
   const k=clamp(round(7*sum/max(1,was)),0,7);if(a<0)a=k;else{s+=LETTERS[a*8+k];a=-1}
  }
  if(a>=0)s+=LETTERS[a*8]
  // Out of doors they lie before the door, and the wind has the rest.
  let t='',f='';for(const l of L){if(l.out)t+=l.out===1&&abs(l.x-door.out)<FAR&&abs(l.z-mid)<FAR?(f+=LETTERS[round(abs(l.x-door.out)/FAR*62)]+LETTERS[round((l.z-mid+FAR)/FAR*31)],'--'):'-.';else t+=LETTERS[clamp(round((l.x-xa)/(xb-xa)*61),0,61)]+LETTERS[clamp(round((l.z-z0)/(z1-z0)*61),0,61)]}
  return s+' '+t+' '+f
 }
 function restore(text){
  if(typeof text!=='string')return
  let next=0;const [s,t='',f='']=text.split(' '),k=n=>{const v=LETTERS.indexOf(s[n>>1]);return v<0?7:n&1?v&7:v>>3}
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)dust[j*W+i]=before[j*W+i]*k(floor(j/N)*wide+floor(i/N))/7
  L.forEach((l,i)=>{const a=t.slice(2*i,2*i+2);l.vx=l.vy=l.vz=l.y=0;l.oy=y0;if(a==='--'){l.out=1;l.x=door.out+door.side*FAR*max(0,LETTERS.indexOf(f[next++]))/62;l.z=mid-FAR+FAR*max(0,LETTERS.indexOf(f[next++]))/31;standing(l.x,door.sill+.05,l.z,.3,under);l.oy=under.surface==='wall'?door.sill:under.y}else if(a==='-.')l.out=2;else if(a.length===2){l.out=0;l.x=xa+(xb-xa)*max(0,LETTERS.indexOf(a[0]))/61;if((l.x-wall)*door.side>0)l.oy=door.sill;l.z=z0+(z1-z0)*max(0,LETTERS.indexOf(a[1]))/61}})
  map.needsUpdate=true;draw()
 }
 return {
  group,film,room,tick,keep,restore,list:L,dust,size:[W,H],
  // The boards at this place, from 0 swept to 1.
  at:(x,z)=>dust[clamp(floor((z-z0)/CELL),0,H-1)*W+clamp(floor((x-x0)/CELL),0,W-1)]/255,
  has:(x,z,y)=>x>x0-.02&&x<x1+.02&&z>z0-.02&&z<z1+.02&&abs(y-y0)<.12,
  inDoor,get still(){return !L.some(l=>l.live)},get wall(){return wall},get rustle(){return rustle},get out(){return out},
  // Square metres that were taken since somebody asked last.
  taken(){const a=took;took=0;return a},
  dispose(){map.dispose();film.geometry.dispose();film.material.dispose();o.geometry.dispose();o.dispose();group.removeFromParent()}
 }
}
