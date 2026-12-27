import * as T from 'three'

// The painted panorama around the homestead. The painting was made in one
// light. A second picture tells its parts from each other: red for open air,
// green for cloud and mist, blue for the gold of the larches. So every hour,
// season and weather can give each of them its own colour. All sums are done in
// the colours of the screen and turned into light at the end.
export function vault(scene){
 const load=name=>{const t=new T.TextureLoader().load('./assets/'+name);t.minFilter=T.LinearFilter;t.generateMipmaps=false;return t}
 const u={art:{value:load('maira.png')},parts:{value:load('maira-parts.webp')},to:{value:new T.Vector3(0,1,0)},air:{value:new T.Vector4()},year:{value:new T.Vector3()},night:{value:0}}
 const tones=['zenith','low','lit','shade','land','peaks','halo','haze'];for(const k of tones)u[k]={value:new T.Color()}
 const dome=new T.Mesh(new T.SphereGeometry(208,64,48),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:u,
  vertexShader:`varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  // air: closed cloud, mist, how the air burns towards the sun, seconds.
  // year: summer green, snow, noon.
  fragmentShader:`uniform sampler2D art,parts;uniform vec3 to,zenith,low,lit,shade,land,peaks,halo,haze,year;uniform vec4 air;uniform float night;varying vec3 dir;
  float hash(vec2 p){return fract(sin(dot(p,vec2(43.492,13.45)))*24491.237);}
  float cloud(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  void main(){
    vec3 d=normalize(dir);float yaw=atan(d.x,-d.z),up=asin(clamp(d.y,-1.,1.));
    // Carry the painting forward around the back of the dome. Overlap
    // the two rocky shoulders narrowly, feathering wider in open sky.
    float turn=mod(yaw/3.141593+.403,2.)+.09;
    float v=up*1.042+.501;
    float width=mix(.012,.037,smoothstep(.74,.85,v));
    float back=smoothstep(.962-width,.962+width,turn)*(1.-smoothstep(2.045-width,2.045+width,turn));
    vec2 a=vec2(fract(turn),clamp(v,.005,.992)),b=vec2((turn-.91)/1.18,a.y);
    vec3 rgb=mix(texture2D(art,a).rgb,texture2D(art,b).rgb,back),part=mix(texture2D(parts,a).rgb,texture2D(parts,b).rgb,back);
    float tone=dot(rgb,vec3(.3,.6,.1)),open=max(part.r,smoothstep(.8,.86,v)),over=smoothstep(.84,1.02,v);
    float s=max(0.,dot(d,to)),bright=smoothstep(.56,.9,tone);
    // Open air, with the strokes of the brush still in it.
    vec3 sky=mix(low,zenith,1.-exp(-max(0.,up)*2.7))*(1.+(1.-over)*.3*(tone-.58)*(1.-part.g));
    sky=mix(sky,halo,min(1.,air.z*(pow(s,4.)*.62*exp(-max(0.,up)*1.7)+pow(s,36.)*.4)));
    vec3 puff=mix(shade,lit,bright);puff=mix(puff,halo*1.03,air.z*pow(s,3.)*.6*bright);
    sky=mix(sky,puff,part.g*(1.-over)*mix(.92,.7,night));
    // Slopes and summits. The warm cast of the paint goes, the light of the hour comes.
    vec3 rock=mix(rgb,tone*vec3(1.02,1.,.96),.5+.12*year.z);
    rock=mix(rock,tone*vec3(.72,1.02,.5),part.b*year.x*.9);
    rock=mix(rock,tone*vec3(.93,.87,.8),part.b*year.y);
    rock=mix(rock,vec3(.87,.915,.97)*(.5+.64*tone),year.y*(.32+.36*smoothstep(.34,.62,tone)));
    rock*=mix(land,peaks,smoothstep(.0,.24,up)*smoothstep(.36,.66,tone));
    rock=mix(rock,mix(shade,haze,bright)*1.02,part.g*.86);
    rock=mix(rock,haze,.10+.34*(1.-smoothstep(-.16,.13,up)));
    rgb=mix(mix(rock,sky,open),haze,smoothstep(.2,-.1,v));
    if(air.x>.01){
     // Low cloud. It hangs into the valley and takes the summits first.
     vec2 q=d.xz/(max(d.y,0.)+.2)*1.25+air.w*vec2(.011,.006);
     float roll=cloud(q)*.5+cloud(q*2.2+3.7)*.3+cloud(q*4.9+air.w*.01)*.2;
     vec3 deck=haze*(mix(.84,1.1,smoothstep(.28,.72,roll))-.05*smoothstep(.2,1.2,up));
     float hem=cloud(vec2(yaw*5.+air.w*.012,3.1))*.6+cloud(vec2(yaw*14.-air.w*.01,up*18.))*.4;
     vec3 far=mix(mix(vec3(tone),rock,.45)*haze*1.12,haze,.36+.34*smoothstep(-.12,.1,up));
     rgb=mix(rgb,mix(mix(far,haze,smoothstep(.24,-.02,v)),deck,max(open,smoothstep(.0,.13,up+.13*(hem-.42)))),air.x);
    }
    if(air.y>.01){
     // Mist: gone in it at eye level, thinner overhead, bright where the sun stands.
     float deep=mix(smoothstep(.0,.55,air.y)*.985,air.y*air.y*.84,smoothstep(.0,.8,up));
     vec3 milk=haze*(1.+.05*smoothstep(.0,.5,up));milk=mix(milk,halo,min(1.,air.z*(pow(s,3.)*.4+pow(s,24.)*.55)));
     rgb=mix(rgb,milk,deep);
    }
    float clear=(1.-air.x)*(1.-.75*air.y);
    vec3 off=d-to;float gap=length(off);
    if(night>.5){
     vec2 sp=d.xz/(.4+max(d.y,0.))*274.;float star=hash(floor(sp));
     rgb+=open*(1.-part.g*(1.-over))*clear*clear*smoothstep(.9962,1.,star)*(1.-smoothstep(.05,.3,length(fract(sp)-.5)))*smoothstep(.2,.5,d.y)*(.6+.4*sin(air.w*1.7+star*9e4));
     // A full moon is half a degree wide. A little more than that reads as the
     // moon one remembers. The seas are where they belong.
     rgb+=vec3(.27,.34,.47)*(exp(-gap*7.)*.34+exp(-gap*34.)*.5)*(1.-air.x*.8);
     vec3 side=normalize(cross(to,vec3(0.,1.,0.)));vec2 m=vec2(dot(off,side),dot(off,cross(side,to)))/.0118;float r=length(m);
     if(r<1.2){
      float sea=0.;
      sea=max(sea,smoothstep(1.,.45,length((m-vec2(-.30,.44))/vec2(.36,.31))));sea=max(sea,smoothstep(1.,.45,length((m-vec2(.22,.36))/vec2(.24,.22))));
      sea=max(sea,smoothstep(1.,.45,length((m-vec2(.42,.12))/vec2(.27,.22))));sea=max(sea,smoothstep(1.,.45,length((m-vec2(-.56,.0))/vec2(.32,.5))));
      sea=max(sea,smoothstep(1.,.45,length((m-vec2(.73,.28))/vec2(.13,.17))));sea=max(sea,smoothstep(1.,.45,length((m-vec2(-.22,-.36))/vec2(.26,.22))));
      vec3 face=vec3(.99,.965,.9)*(1.-.24*sea-.10*r*r+.05*smoothstep(.2,.0,length(m-vec2(-.12,-.72))));
      rgb=mix(rgb,face,smoothstep(1.07,.95,r)*clear);
     }
    }else rgb=mix(rgb,vec3(1.,.985,.93),(smoothstep(.0155,.0125,gap)+.5*exp(-gap*42.)*(.5+air.z))*(1.-air.x)*(1.-.86*air.y*air.y)*open);
    gl_FragColor=vec4(pow(max(rgb,0.),vec3(2.2)),1.);
   }`
 }))
 dome.renderOrder=-100;scene.add(dome)
 dome.userData.set=(L,sky)=>{
  for(const k of tones)u[k].value.copy(L[k])
  u.to.value.copy(L.to);u.night.value=L.night;u.air.value.set(L.cover,L.veil,L.glow,u.air.value.w)
  // The larches turn green after April and gold in September.
  const green=T.MathUtils.smoothstep(sky.season,1.55,2.1)*(1-T.MathUtils.smoothstep(sky.season,3.55,3.95))
  u.year.value.set(green,sky.snow,L.hour===1?1:0)
 }
 dome.userData.tick=t=>{u.air.value.w=t}
 return dome
}
