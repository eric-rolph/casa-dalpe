import * as T from 'three'
import {texture} from './houses.js'
import {aggregate} from './masonry.js'

// Encode the finish on each piece before merging. The UV is in metres on
// a board, turns and height on pottery. All projections move with the tool.
const finishes=new Map()
function family(i,...colors){for(const c of colors)finishes.set(c,i)}
family(1,0x985523,0xb37942,0xa56a36,0xaa713e,0xb27541,0x96663e,0xbf8750,0xa87342,0xaf7742)
family(2,0x87522c,0x73562c,0x7b4926,0x755034,0x724d30,0xb07542,0x35241a,0x653623,0xa46732,0x925425,0xd19149)
family(3,0x563d2a,0x764527,0x55301f,0x85583a,0x41312d,0x564134,0x31211a)
family(4,0x705c4c,0x65594f,0x493c31,0x877563,0x382c27,0x897869,0x5f5550)
family(5,0x372e2c,0x312e2a,0x97938c,0x221e1a,0x433936,0x667670)
family(6,0xb36135,0xc97342)
family(7,0x527571,0x55736f,0xc8824e)
family(8,0xd8b777)
family(9,0xe2b681)
family(10,0x54823b,0x839b39,0x406d35,0x748d34,0x6b942d,0x51782b,0x4c7334,0x7a9738,0x647b32)
family(11,0xdb4923,0xe04a20,0xef9324,0xffac34,0x87203c,0x9f3651,0xb33751,0xb67133)

export function paintGarden(q,c,p,base){
 const {position:a,uv}=q.attributes,n=a.count
 const data=new Float32Array(n*3)
 let id=finishes.get(c)||0
 if(id===1||c===0x563d2a||id===6||id===7||id===10||id===11)q.computeBoundingBox()
 const span=q.boundingBox?.getSize(new T.Vector3())
 if(id===1&&span.z>span.x)id=12
 if(c===0xb36135&&span.x<.21)id=5
 if(c===0x563d2a&&span?.x>1)id=13
 if(id)for(let j=0;j<n;j++){
  const x=a.getX(j)-p[0],y=a.getY(j)-p[1],z=a.getZ(j)-p[2]
  let u=x+z*.48,v=y+z*.74
  switch(id){
   case 1: case 12:
    u=(id===1?x:z)+base*8.4+p[1]*2.79+p[2]*1.71
    v=y+(id===1?z:x)+base*15.4+p[0]*2.12+p[1]*3.42
    break
   case 2:u=y+z*.38+base;v=x+z*.77+base*2;break
   case 3: case 13:u=x+p[0];v=z+p[2]+y*.22;break
   case 6: case 7:
    u=uv?.getX(j)||0;v=(a.getY(j)-q.boundingBox.min.y)/(span.y||1)
    if(c===0xc97342)v=.77+y/.163
    else if(span.y<.022)v=.99+y/.15
    break
   case 8:u=uv?.getX(j)||0;v=uv?.getY(j)||0;break
   case 9:u=x;v=z;break
   case 10: case 11:
    u=uv?.getX(j)||0
    v=(a.getY(j)-q.boundingBox.min.y)/(span.y||1)
    // Procedural leaf strips have no UVs. Their central vertices are
    // shared by both folded halves, even when split into triangles.
    if(!uv&&n===60){
     const k=j<6?3+j%3:j>=54?j%3:(j-6)%6
     const row=Math.floor((j+6)/12)
     u=(k===1||k>3)&&j>=6?1:0
     v=(row+(k===2||k===3||k===5?1:0))/6
    }
    break
  }
  data[j*3]=u;data[j*3+1]=v;data[j*3+2]=id
 }
 q.setAttribute('finish',new T.BufferAttribute(data,3))
 q.deleteAttribute('uv')
}

const vary='varying vec3 gardenUV; varying vec3 gardenP;\n'
export function dressGarden(m){
 m.customProgramCacheKey=()=> 'orto-finishes-1'
 m.onBeforeCompile=s=>{
  s.uniforms.ortoWood={value:texture('larch')}
  s.uniforms.ortoStone={value:texture('schist')}
  s.uniforms.ortoGrit={value:aggregate()}
  s.vertexShader='attribute vec3 finish;\n'+vary+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ngardenUV=finish;gardenP=position;')
  s.fragmentShader=vary+'uniform sampler2D ortoWood, ortoStone, ortoGrit;\n'+
   s.fragmentShader.replace('#include <normal_fragment_maps>',surface)
 }
 return m
}

const surface=`
#include <normal_fragment_maps>
int craft=int(gardenUV.z+.5);
vec2 st=gardenUV.xy;
vec3 posO=gardenP;
float heightO=0.;
vec3 dye=diffuseColor.rgb;
if(craft==1 || craft==2 || craft==12){
 // A fine dark heart, bent summer growth and bleached grain.
 vec2 g=st*vec2(1.81,5.3);
 vec2 cell=floor(g);
 vec2 hashO=fract(sin(vec2(dot(cell,vec2(45.17,17.3)),dot(cell,vec2(7.51,67.17))))*471.27);
 vec2 e=fract(g)-.24-.52*hashO;
 float eye=length(e*vec2(1.,.85))*6.;
 float liveO=smoothstep(.53,.78,hashO.x)*(1.-smoothstep(.34,1.27,eye));
 vec2 grainUV=st*vec2(.68,1.17);
 grainUV.y+=.018*liveO*e.y*6.+.002*sin(st.x*22.+st.y*5.);
 float grainO=texture2D(ortoWood,grainUV).g;
 float streak=texture2D(ortoWood,grainUV*vec2(1.16,2.8)).r;
 float coreO=liveO*(.31+.48*(1.-smoothstep(.19,.53,eye))+.14*cos(eye*21.));
 float dryO=smoothstep(.57,.83,grainO);
 dye*=max(.22,.06+1.33*grainO+.39*streak)*(1.-coreO);
 dye*=mix(vec3(1.04,.96,.86),vec3(.98,1.13,1.32),dryO);
 heightO=.0018*(grainO+.3*streak);
 roughnessFactor=.87-.18*grainO;
}else if(craft==3 || craft==13 || craft==4){
 vec2 soil=st*(craft==4?1.47:1.91);
 vec3 quartz=texture2D(ortoStone,soil).rgb;
 float fines=texture2D(ortoGrit,soil*1.29).r;
 float humus=texture2D(ortoStone,st.yx*.86+.267).g;
 float lumpO=quartz.r+.63*(humus-.54)+.71*(fines-.68);
 dye*=clamp(.16+1.51*lumpO,.17,1.91);
 dye*=mix(vec3(.88,.88,.99),vec3(1.12,1.05,.92),smoothstep(.32,.71,humus));
 if(craft==13){
  vec2 rimO=vec2(.78,.375)-abs(posO.xz);
  dye*=.53+.47*smoothstep(.0,.067,min(rimO.x,rimO.y));
 }
 if(craft==3)dye*=.65+.36*smoothstep(.369,.388,posO.y);
 if(craft==4)dye*=.62+.43*smoothstep(.035,.13,posO.y);
 heightO=.0033*lumpO;
 roughnessFactor=.96;
}else if(craft==5){
 float pitO=texture2D(ortoStone,st*1.97).g;
 float speckO=texture2D(ortoGrit,st*2.8).r;
 float oxide=smoothstep(.64,.89,pitO+.32*(speckO-.68));
 float polish=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
 dye*=mix(vec3(.69,.89,1.06),vec3(1.56,1.03,.67),oxide)*(.36+pitO+.26*speckO);
 dye+=vec3(.065,.081,.094)*polish*(.43+pitO);
 roughnessFactor=.32+.34*pitO;metalnessFactor=.29;
 heightO=.00091*(pitO+speckO);
}else if(craft==6 || craft==7){
 float clayO=texture2D(ortoStone,st*vec2(2.,.53)).g;
 float dustO=texture2D(ortoGrit,st*vec2(1.5,.33)).r;
 float wheelO=st.y+.007*sin(st.x*25.133)+.006*(dustO-.68);
 float ridge=.5+.5*cos(125.*wheelO+clayO)*(1.-smoothstep(.012,.038,fwidth(wheelO)));
 float lipO=smoothstep(.86,.95,wheelO);
 float bandO=abs(wheelO-(craft==6?.78:.695));
 float slipO=1.-smoothstep(.011,.032,abs(bandO-.047));
 float brushO=1.-smoothstep(.012,.03,abs(wheelO-.695-.046*sin(75.398*st.x)));
 dye*=.48+.61*clayO+.18*dustO+.13*ridge+.27*lipO;
 dye*=.69+.31*smoothstep(.0,.32,wheelO);
 float strokeO=craft==6?.43*slipO:max(.78*brushO,.91*lipO);
 dye=mix(dye,vec3(.89,.66,.36)*(.59+.51*clayO),strokeO);
 roughnessFactor=craft==6?.76:.29;
 heightO=.0011*(clayO+.28*ridge);
}else if(craft==8){
 float helix=st.x*552.92+st.y*6.283;
 dye*=.91+.24*cos(helix)*(1.-smoothstep(1.9,4.,fwidth(helix)));
}else if(craft==9){
 dye*=.91+.22*cos(length(st)*930.+sin(st.x*92.));
}else if(craft==10){
 float veins=pow(.5+.5*cos(28.*st.y-4.*st.x),5.);
 float rib=1.-smoothstep(.012,.090,st.x);
 dye*=mix(vec3(.39,.62,.58),vec3(1.33,1.22,.88),st.y)*(.87+.15*veins+.39*rib);
 dye+=vec3(.042,.039,.008)*rib;
 roughnessFactor=.66;
}else if(craft==11){
 dye*=mix(vec3(.56,.45,.58),vec3(1.17,1.29,1.08),st.y);
 float poresO=texture2D(ortoGrit,gardenP.xz*5.9+gardenP.y*vec2(2.3,4.)).r;
 heightO=.00055*poresO;
 dye*=.62+.49*poresO;
 roughnessFactor=.34+.22*poresO;
}
diffuseColor.rgb=dye;
// Screen derivatives perturb the lit surface without displacing contact points.
vec3 eyeX=dFdx(-vViewPosition),eyeY=dFdy(-vViewPosition);
vec3 axisX=cross(eyeY,normal),axisY=cross(normal,eyeX);
float detO=dot(axisX,eyeX);
vec3 gradO=(axisX*dFdx(heightO)+axisY*dFdy(heightO))*sign(detO)/max(abs(detO),1.e-9);
normal=normalize(normal-gradO*min(1.,.49/max(.00001,length(gradO))));
`
