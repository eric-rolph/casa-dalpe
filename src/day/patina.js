import {surroundings as farm} from '../patina.js'

// Bare metal and glaze show what stands round them. In the old game that was a
// yard with two houses, a tent and hills. Here it is a bank in the fog: pale
// all round and paler above, dark turf below, the wall of a house where there
// is one, and the one who looks, who stands in his own light and is the darkest
// thing in it. The rooms need nothing here, for daylight.js hands in what light
// they have.
export * from '../patina.js'
const cut=(s,from,to,by)=>{const a=s.indexOf(from),b=s.indexOf(to,a);if(a<0||b<0)throw Error('patina.js has changed at '+from);return s.slice(0,a)+by+s.slice(b)}
export const surroundings=cut(cut(cut(farm,' vec3 mwSee(',' // Light coming back',`
 vec3 mwSee(vec3 ray,vec3 at,float rough){
  #if NUM_HEMI_LIGHTS>0
   vec3 air=hemisphereLights[0].skyColor,low=hemisphereLights[0].groundColor;
  #else
   vec3 air=ambientLightColor,low=air;
  #endif
  // What lies close below is pale stone or a table, whatever the meadow is like.
  low=max(mix(vec3(dot(low,vec3(.3,.5,.2))),low,.45),air*vec3(.50,.49,.47));
  float soft=.05+1.3*rough*rough,crisp=1.-smoothstep(.1,.42,rough),az=atan(ray.z,ray.x);vec2 way=ray.xz/max(length(ray.xz),.001);
  float ridge=.05+.05*sin(az*2.+1.)+.025*sin(az*5.+.6)+crisp*.012*sin(az*17.)*sin(az*7.);
  vec3 sky=air*mix(vec3(1.28,1.26,1.22),vec3(.80,.84,.90),smoothstep(ridge,.95,ray.y))*(.95+.09*sin(az*3.+ray.y*4.)*sin(ray.y*7.-az*2.));
  vec3 land=low*mix(vec3(.66,.65,.60),vec3(.34,.335,.31),smoothstep(-.8,-.05,ray.y))*(.88+.24*sin(ray.x*7./(.3-min(ray.y,0.)))*sin(ray.z*5./(.3-min(ray.y,0.)))*crisp);
  // Birches and stones in the fog, and no more than their tone.
  vec3 far=mix(land,air*vec3(.50,.52,.53)*(.86+.16*sin(az*9.+2.)*sin(az*23.)*crisp),smoothstep(-.05-soft*.5,.04+soft*.4,ray.y));
  vec3 seen=mix(far,sky,smoothstep(ridge-soft,ridge+soft,ray.y));
  // Whoever bends over it.
  vec3 me=cameraPosition-at;float d=length(me);me/=max(d,.001);float close=1.-smoothstep(1.2,3.5,d);
  float body=smoothstep(.80-soft*.4,.97,dot(way,me.xz/max(length(me.xz),.001)))*(1.-smoothstep(me.y+.02,me.y+.16+soft,ray.y))*smoothstep(-.75,-.1,ray.y),head=smoothstep(.955-soft*.3,.99,dot(ray,me));
  seen=mix(seen,air*vec3(.10,.10,.11),close*.72*max(body,head)*(1.-.45*soft));
  #if NUM_DIR_LIGHTS>0
   vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
   seen+=directionalLights[0].color*(.05+.2*crisp)*pow(max(dot(ray,sun),0.),mix(40.,2.5,smoothstep(0.,.5,rough)));
  #endif
  // At night, what a lamp or a flame close by lights up: the place under it.
  vec3 lit=vec3(0.);
  #if NUM_POINT_LIGHTS>0
   vec3 spot=(viewMatrix*vec4(at+ray*.15,1.)).xyz,to;
   for(int i=0;i<NUM_POINT_LIGHTS;i++){to=pointLights[i].position-spot;lit+=pointLights[i].color/(dot(to,to)+.02);}
  #endif
  return seen*.36+lit*.028*smoothstep(.3,-.55,ray.y);}
`),
 // The yard was twelve metres wide and stood at one place. The bank is wide.
 '  // The yard is some twelve','  return mwSee(ray',`  // What stands in a cup or a pot is a liquid. It mirrors far less than
  // a glaze, and seen flat it shows the wall round it and not the sky.
  float wet=(1.-smoothstep(.14,.17,rough))*(1.-metal);
  vec3 around=mix(vec3(1.),.16+.55*base/max(max(base.r,max(base.g,base.b)),.004),wet*(1.-smoothstep(.5,.92,ray.y)));
`),'  return mwSee(ray',',mix(base',`  return around*mwSee(ray,at,rough)*mix(vec3(mix(.13,.03,wet)+.9*edge)*gloss*gloss`)
