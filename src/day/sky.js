import * as T from 'three'
import {ground,wallHead} from '../site.js'

// The open air: how much of the sky a place between the houses still sees, and
// the sky itself with the haze before it. daylight.js asks for both, sets the
// numbers of the hour, and is the only one who does.
const {abs,atan,cos,exp,hypot,max,min,round,sin,PI}=Math,{clamp}=T.MathUtils

// ── The yard ─────────────────────────────────────────────────────────
// A loose grid round both houses. Every point keeps four numbers: how much sky
// there is, and where the middle of it lies. For a face that looks along n the
// two together give its share, and in the open they are what every meadow has:
// a half, and a half upwards.
export const YARD={at:[-10.4,-4.3,-12.8],step:[.68,.64,.68],n:[27,14,26]}
const FAR=[.22,.45,.75,1.1,1.55,2.1,2.8,3.7,4.9,6.4,8.4,11],TURNS=16,WAYS=Array.from({length:TURNS},(_,i)=>[sin((i+.5)*2*PI/TURNS),cos((i+.5)*2*PI/TURNS)])
const homes=['faggio','sole'],inside=(b,x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]
// A point in a house or in the ground takes the place just outside of it, or it
// would lay its dark over the wall.
function free(plan,p){
 for(const h of homes){
  const c=plan[h],[a,b,q,d]=c.box;if(!inside(c.box,p[0],p[2]))continue
  const top=wallHead(c,p[0],p[2])+.12;if(p[1]>=top)continue
  const ways=[[p[0]-a,0,a-.08],[q-p[0],0,q+.08],[p[2]-b,2,b-.08],[d-p[2],2,d+.08],[top-p[1],1,top+.05]].sort((a,b)=>a[0]-b[0])[0];p[ways[1]]=ways[2]
 }
 p[1]=max(p[1],ground(p[0],p[2])+.08)
}
// It stops now and then, so that it can be done while somebody is waiting.
export function* yard(plan){
 const {at,step,n}=YARD,out=new Float32Array(n[0]*n[1]*n[2]*4),p=[0,0,0],rise=new Float64Array(TURNS*FAR.length),was=[NaN,NaN];let i=0
 for(let z=0;z<n[2];z++)for(let x=0;x<n[0];x++){
  for(let y=0;y<n[1];y++){
   p[0]=at[0]+x*step[0];p[1]=at[1]+y*step[1];p[2]=at[2]+z*step[2];free(plan,p)
   // What stands round a place is the same for all heights over it.
   if(p[0]!==was[0]||p[2]!==was[1]){was[0]=p[0];was[1]=p[2];let k=0;for(const [dx,dz] of WAYS)for(const d of FAR){const X=p[0]+dx*d,Z=p[2]+dz*d;let h=ground(X,Z);for(const o of homes)if(inside(plan[o].box,X,Z))h=wallHead(plan[o],X,Z)+.12;rise[k++]=h}}
   let sum=0,a=0,b=0,c=0,k=0
   for(const [dx,dz] of WAYS){
    let t=0;for(let j=0;j<FAR.length;j++){const s=(rise[k++]-p[1])/FAR[j];if(s>t)t=s}
    const h=atan(t),flat=(PI/2-h)/2-sin(2*h)/4;sum+=1-sin(h);a+=dx*flat;c+=dz*flat;b+=cos(h)**2/2
   }
   i=4*(x+n[0]*(y+n[1]*z));out[i]=a/TURNS;out[i+1]=b/TURNS;out[i+2]=c/TURNS;out[i+3]=sum/TURNS/2
  }
  if(!(x&3))yield
 }
 return out
}

// ── The sky ──────────────────────────────────────────────────────────
// Haze throws the light of the sun on, mostly forwards. So towards the sun the
// far ridges and the sky over them are bright, and away from it they are blue.
// Both ask here. c is the cosine between the way one looks and the sun.
export const haze='vec3 dayHaze(float c,vec3 sun){c=max(c,0.);float d=c*c;d*=d;return sun*(.006*c*c+.016*d*d+.03*pow(c,60.));}\n'
// What shade fog has in one direction, seen from the eye. The sky and all that
// fades have to agree on it, or a tree would end before another grey than its
// own. Whoever makes the fog puts it here: what stands before the program, the
// word for the direction `way`, and the uniforms.
export const shade={head:'',call:'1.',opening:'0.',wet:'0.',uniforms:{}}
export function dome(scene,{rough=false}={}){
 const V=n=>({value:new T.Vector3(n,n,n)}),u={low:V(0),fog:{value:new T.Color()},top:V(0),sun:V(0),to:V(0),warm:V(0),lit:V(0),veil:{value:0},cloud:{value:0},clock:{value:0},back:{value:new T.Matrix4()},wide:{value:new T.Vector4(1,1,0,0)}}
 const sheet=new T.PlaneGeometry(2,2),paint=new T.ShaderMaterial({uniforms:{...u,...shade.uniforms},depthWrite:false,fog:false,
  vertexShader:'uniform mat4 back;uniform vec4 wide;varying vec3 way;void main(){way=mat3(back)*vec3(position.xy*wide.xy+wide.zw,-1.);gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`uniform vec3 low,fog,top,sun,to,warm,lit;uniform float veil,cloud,clock;varying vec3 way;${haze}${shade.head}
   float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*17.);}
   float puff(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
   void main(){
    vec3 d=normalize(way);float up=max(d.y,0.),c=dot(d,to);
    float gap=${shade.opening},wet=${shade.wet};
    // Pale over the ridges and deep above. After sunset the glow stays where the
    // sun went, flat along the ground.
    float h=1.-exp(-up*3.6);vec3 o=mix(low,top,h);
    float side=.5+.5*dot(normalize(d.xz+1e-5),normalize(to.xz+1e-5));o+=warm*exp(-up*7.)*(.12+.88*side*side*side);
    // Under it lies what the haze makes of the valley.
    o+=dayHaze(c,sun)*(.45+.55*exp(-up*5.));
    // High thin cloud, drawn out by the wind, brighter towards the sun.
    float cover=max(cloud,wet*.85),disc=1.-smoothstep(.23,.94,veil);
    if(cover>0.&&d.y>.02){
     vec2 q=d.xz/(d.y+.16);q=vec2(q.x*.86+q.y*.5,q.y*.86-q.x*.5)*vec2(.55,1.9)+vec2(clock*.0016,0.);
     float n=puff(q*1.3+puff(q*.6)*1.6)*.55+puff(q*3.1+7.)*.27${rough?'':'+puff(q*7.3+3.)*.13+puff(q*17.)*.07'};
     float k=smoothstep(.42,.83,n+.065*wet)*smoothstep(.02,.22,d.y)*cover;
     // The thinning edge catches more light than the underside of the bank.
     float edge=gap*(1.-gap)*4.;
     vec3 rim=lit*(.72+.5*pow(max(c,0.),4.))*(1.+.18*edge);
     float blanket=k*(1.-.71*gap);
     o=mix(o,rim,blanket*(.55+.16*wet));disc*=1.-.88*blanket;
    }
    // The sun is half a degree wide.
    o+=sun*30.*disc*smoothstep(.99996,.999985,c);
    // Fog is the grey that a tree fades to. One looks through more of it along
    // the ground than upwards, so it opens above first.
    float openSky=(.29*wet+.57*gap)*smoothstep(.015,.31,up);
    float curtain=clamp(veil*(1.-openSky),0.,1.);
    o=mix(o,fog*(${shade.call})+dayHaze(c,sun),1.-pow(1.-curtain,1./(.22+1.5*up)));
    gl_FragColor=vec4(min(o,vec3(4.)),1.);
   }`})
 const o=new T.Mesh(sheet,paint);o.name='the sky';o.frustumCulled=false;o.renderOrder=900;o.userData.solid=false;o.raycast=()=>{};o.position.y=-5e3
 // It is as far away as anything can be, and turns with the head. Where the
 // sheet itself lies does not matter, so it lies in nobody's way.
 o.onBeforeRender=(r,s,camera)=>{u.back.value.copy(camera.matrixWorld);if(s.fog)u.fog.value.copy(s.fog.color);const p=camera.projectionMatrixInverse.elements;u.wide.value.set(p[0],p[5],p[12],p[13])}
 scene.add(o);return {mesh:o,u,dispose(){scene.remove(o);sheet.dispose();paint.dispose()}}
}
