import * as T from 'three'
import {yard as EYE} from '../places.js'
import {slope as spur,spurs} from '../spurs.js'
import {eye,light} from '../daylight.js'
import {CARD,dice,heap,place,plants} from './skins.js'

// What one sees from the yard when the fog has gone: four spurs across the
// gorge, one range behind them with the first snow, and a plain ridge behind
// the meadow and the wood, low enough for the winter sun. Larches stand on them
// in belts, with screes and brown pasture between.
const {cos,hypot,max,min,PI,round,sin}=Math,{clamp,smoothstep}=T.MathUtils
const SCALE=1.75
const across=p=>[EYE[0]+SCALE*(p[0]+2.78),EYE[1]+SCALE*(p[1]-6),EYE[2]+SCALE*(p[2]-18.48)]
// skin: how far along and how far up the slope in metres, how high in the
// measure of the place (woods end at .5, snow begins at 1), and how far away.
const HILL={position:3,normal:3,color:3,skin:4}
// Shallow drainage folds in the interior rows. Leave the skyline and
// its tree roots alone, and spare the clearing with the solitary house.
// Cut into the hillside as well as down so light grazes the banks.
function flank(k,a,t){
 const q=spur(k,a,t),p=across(q.p)
 if(t<=.06||t===1)return p
 const bend=a+.034*sin(7*a+2*t+k)+.043*t*(k%2?1:-1)
 const run=sin(19*bend+3*k+.51*cos(9*a+k))+.31*sin(47*bend+k)
 const cut=.018*q.r*SCALE*smoothstep(.06,.38,t)*(1-smoothstep(.68,1,t))*(1-q.clearing)/(1+8*run*run)
 p[0]+=.75*cut*sin(a);p[1]-=cut;p[2]-=.75*cut*cos(a)
 return p
}
function hills(){
 const put=heap(HILL),ix=[],rows=[0,.06,.12,.2,.3,.45,.6,.8,1]
 // Lit like one large round thing: each place looks up, and a little to where
 // its slope falls. Edges only show where one spur stands before another. Which
 // way a place looks is taken from a wide stretch of the slope, or each small
 // wave of the crest would run down to the foot as a stripe, like a curtain.
 const WIDE=9,mean=(row,from,to)=>{const a=max(0,from),b=min(row.length-1,to),o=[0,0,0];for(let i=a;i<=b;i++)for(let k=0;k<3;k++)o[k]+=row[i][k]/(b-a+1);return o}
 const cover=(net,tone,high,far)=>{
  const m=net.length,n=net[0].length,first=put.count
  const wide=net.map((row,j)=>row.map((p,i)=>{
   const l=mean(row,i-WIDE,i),r=mean(row,i,i+WIDE),u=mean(net[max(0,j-1)],i-WIDE,i+WIDE),d=mean(net[min(m-1,j+1)],i-WIDE,i+WIDE),a=[r[0]-l[0],r[1]-l[1],r[2]-l[2]],b=[d[0]-u[0],d[1]-u[1],d[2]-u[2]];let v=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const k=hypot(...v)||1;v=v.map(e=>e/k*(v[1]<0?-1:1));v[1]+=.45;const o=hypot(...v);return v.map(e=>e/o)}))
  // The pictures of the woods go round the yard and not along the slope, or on a
  // slope that falls to the side all trees would lean.
  const side=net.map(row=>{let o=0;return row.map((p,i)=>{let a=Math.atan2(p[0]-EYE[0],EYE[2]-p[2]);if(i){while(a-o>PI)a-=2*PI;while(o-a>PI)a+=2*PI}o=a;return a*far})})
  net.forEach((row,j)=>row.forEach((p,i)=>{
   // The cool folds see less sky than the shoulders. Vary the tree line
   // continuously across the slope without changing the scale of the trees.
   const flank=wide[j][i],s=side[j][i],k=tone(j,i)
   const cut=clamp((row[max(0,i-5)][1]+row[min(n-1,i+5)][1]-2*p[1])/(far*.063),0,1)
   const rake=.037*sin(.055*s+.021*p[1])+.022*cos(.12*s-.067*p[1])
   put.add(...p,...flank,k*(1-.29*cut),k*(1-.18*cut),k*(1-.065*cut),s,p[1]*1.25,high(p,j,i)+rake,far)
  }))
  for(let j=1;j<m;j++)for(let i=1;i<n;i++){const a=first+(j-1)*n+i-1,b=a+1,c=a+n,d=c+1;ix.push(a,c,d,a,d,b)}
 }
 for(let k=0;k<spurs.length;k++){
  const line=spurs[k][2],a=line[0],b=line.at(-2),n=round((b-a)/.0125),net=rows.map(t=>Array.from({length:n+1},(_,i)=>flank(k,a+(b-a)*i/n,t)))
  // A spur that ended in the air would show its end from the upper meadow. It
  // goes on round the place, further off and lower, until the wood is before it.
  const on=k%2?1:-1,tail=net.map((row,j)=>{const e=on>0?row.at(-1):row[0],x=e[0]-EYE[0],z=e[2]-EYE[2];return Array.from({length:44},(_,i)=>{const u=(i+1)/44,t=on*u*.95,q=1+.22*u*u,c=cos(t),d=sin(t);return [EYE[0]+q*(x*c-z*d),e[1]-(52*u*u*(3-2*u)+3.2*sin(u*17+k)*u*(1-j/9)+1.4*sin(u*47)*u*(1-j/9)),EYE[2]+q*(z*c+x*d)]})})
  net.forEach((row,j)=>on>0?row.push(...tail[j]):row.unshift(...tail[j].reverse()))
  net.push(net.at(-1).map(p=>[p[0],-190,p[2]]))
  const r=[303,229,170,122][k],tree=[.30,.16,.18,.10][k],rise=[5.2,3.6,4,3][k]
  cover(net,(j,i)=>.94+.06*sin(i*.13+j*.43+k)+.044*cos(i*.37-j*.6),p=>tree+(p[1]-EYE[1])/r*rise,r)
 }
 // Where the gorge opens one sees one more range, far away.
 {const n=140,at=(i,r,e)=>{const a=-1.3+2.75*i/n;return [EYE[0]+r*sin(a),EYE[1]+r*e(a),EYE[2]-r*cos(a)]},crest=a=>.079+.03*sin(a*3.1+.6)+.016*sin(a*11)+.009*sin(a*29)+.005*sin(a*67+1)+.003*sin(a*131);cover([crest,a=>crest(a)-.025,a=>crest(a)-.055,a=>crest(a)-.10,()=>-.6].map((e,j)=>Array.from({length:n+1},(_,i)=>at(i,328-j*4,e))),(j,i)=>1.05+.1*sin(i*.9+j),p=>.62+(p[1]-EYE[1])/328*8.5,328)}
 const rise=a=>{const u=clamp((a-1.25)/.9,0,1),v=clamp((2*PI-1.0-a)/.95,0,1);return -.16+(.36+.022*sin(a*5+1)+.012*sin(a*13)+.005*sin(a*41))*u*u*(3-2*u)*(.30+.70*v*v*(3-2*v))},n=190,A=1.25,B=2*PI-.98
 const ring=(r,h)=>Array.from({length:n+1},(_,i)=>{const a=B-(B-A)*i/n;return [EYE[0]+r*sin(a),EYE[1]+h(a),EYE[2]-r*cos(a)]})
 cover([ring(292,a=>292*rise(a)),ring(270,a=>270*(rise(a)-.022)),ring(235,a=>235*(rise(a)-.05-.02*sin(a*17))),ring(165,a=>165*(rise(a)-.17)),ring(140,()=>-120)],(j,i)=>.95+.1*sin(i*.33+j),(p,j)=>[.62,.5,.32,.1,0][j],250)
 return put.done(ix)
}
export const WINDOW=(()=>{const p=across(spur(0,.36,.2).p);return [p[0]*.985,p[1]+2.4,p[2]*.985]})()

// Single trees on the crests, so that no edge is drawn with a ruler.
function crests(r){
 const put=heap(CARD),ix=[],P=plants
 for(const [k,n,high] of [[0,150,2.5],[1,170,3.4],[2,170,3.6],[3,200,4.2]])for(let i=0;i<n;i++){
  const line=spurs[k][2],a=line[0]+(line.at(-2)-line[0])*r(),t=.004+.05*r()*r(),p=across(spur(k,a,t).p);if(sin(a*41+k)+.7*sin(a*97)<-.35)continue
  const q=r(),rect=(q<.6?P.farLarch:P.farSpruce)[0],[u0,v0,u1,v1]=place(rect),h=high*(.6+.75*r()),half=h*rect[2]/rect[3]*.55,c=.62+.4*r(),beat=r(),m=put.count
  for(let j=0;j<2;j++)for(const e of [-1,1])put.add(p[0]*.998,p[1]-.3+h*j,p[2]*.998,0,.8,.6,c,c,c*.96,e<0?u0:u1,j?v0:v1,0,beat,e*half,0)
  ix.push(m,m+1,m+2,m+1,m+3,m+2)
 }
 return put.done(ix)
}

export function make(game,skin,air){
 const {scene,journey}=game,own=[],stuff=[],r=dice(63),body=(name,g,m)=>{const o=game.name(name,g.isBufferGeometry?new T.Mesh(g,m):g);o.userData.solid=false;o.castShadow=o.receiveShadow=false;scene.add(o);own.push(o);return o}
 body('Valley',hills(),skin.hill);body('Crest leaves',crests(r),skin.leaf)

 // One window on the other side, as warm as any, and its shine in the haze.
 const flame=new T.Color(0xffb45e),lit=new T.MeshBasicMaterial({color:flame,fog:true});stuff.push(lit)
 const lone=body('Window across the valley',new T.PlaneGeometry(1.5,1.7),lit);lone.position.set(...WINDOW);lone.lookAt(EYE[0],14,EYE[2]);lone.visible=false

 // Stars, some large and most of them small, a little restless near the horizon.
 const N=1100,dir=new Float32Array(3*N),much=new Float32Array(3*N);for(let i=0;i<N;i++){const y=.05+.95*r(),a=r()*6.2832,l=Math.sqrt(1-y*y),m=r()**7;dir.set([l*cos(a),y,l*sin(a)],3*i);much.set([.18+1.5*m,r(),r()],3*i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(dir,3));g.setAttribute('much',new T.BufferAttribute(much,3))
 const sight=new Float32Array(4),look={sight:{value:sight},dayEye:light.dayEye},m=new T.ShaderMaterial({uniforms:look,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,
  vertexShader:'attribute vec3 much;varying vec4 c;uniform vec4 sight;void main(){gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99995;float low=1.-smoothstep(.05,.5,position.y);c=vec4(mix(vec3(1.,.86,.7),vec3(.78,.88,1.),much.y),much.x*(1.-.5*low)*(1.+low*.35*sin(sight.y*(2.+5.*much.z)+much.z*60.)));gl_PointSize=sight.z*(1.3+1.5*min(much.x,1.));}',
  fragmentShader:`varying vec4 c;uniform vec4 sight;${eye}void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb*c.a*sight.x*(1.-smoothstep(.35,1.,d)),1.);}`})
 stuff.push(m);const stars=body('Stars',new T.Points(g,m));stars.frustumCulled=false;stars.renderOrder=-9
 function tick(dt=0){
  const now=journey.now,at=now.at??0,eye=light.dayEye.value
  // Basic materials use the indoor eye. Give this pane the outside
  // exposure instead. Extinction, including a whiteout, still applies.
  lone.visible=at>=2.7
  if(lone.visible)lit.color.copy(flame).multiplyScalar(clamp(eye[2],.9,1.3)/max(.02,eye[0]))
  const k=smoothstep(at,2.95,3.9)*(1-clamp((air.density-.004)/.02,0,1))
  stars.visible=k>0;sight[0]=.55*k;sight[1]+=dt;sight[2]=game.renderer?.getPixelRatio?.()||1
 }
 return {own,tick,dispose(){for(const o of own){if(game.find(o.name)===o)game.name(o.name,null);o.removeFromParent();o.geometry.dispose()}for(const e of stuff)e.dispose()}}
}
