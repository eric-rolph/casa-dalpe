import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {surroundings} from './patina.js'

// Small things of the camp are seen from half a metre, so each one is turned,
// forged or sewn here and ends up as a single mesh. What it is made of is
// written on its vertices: kind, roughness, metal and wear. One material then
// draws the grain, the chips, the tarnish and the weave for all of them.
const V=(...a)=>new T.Vector3(...a),TAU=Math.PI*2
const {clamp,lerp}=T.MathUtils
//      kind, colour, roughness, metal.  0 glaze, 1 wood, 2 enamel, 3 bright
//      metal, 4 iron, 5 cloth, 6 end grain, 7 crust, 8 flecked enamel, 9 bark,
//      10 zinc, 11 a dipped glove, 12 crumb, 13 leather, 14 a woven rug
export const stuff={
 larch:[1,0xb4793f,.72,0],oak:[1,0x91602f,.7,0],ash:[1,0xd0a56a,.7,0],walnut:[1,0x5f3a20,.62,0],beech:[1,0xc18f5b,.66,0],grey:[1,0x8b7a64,.84,0],
 cut:[6,0xd3a467,.8,0],cutDark:[6,0xa8733d,.8,0],bark:[9,0x74513b,.95,0],
 iron:[4,0x35332f,.6,.8],black:[4,0x1d1c1b,.55,.6],steel:[3,0xb4b6b2,.33,.96],brass:[3,0xc1913f,.3,.94],copper:[3,0xb06a40,.32,.94],tin:[3,0xa4a6a1,.44,.92],zinc:[10,0xa6aaa8,.4,.7],lead:[3,0x77797a,.55,.85],
 green:[2,0x3f7a68,.22,0],cream:[2,0xefe5cb,.24,0],red:[2,0xb23a20,.22,0],flecked:[8,0x2e4f55,.22,0],
 clay:[0,0xefe4ca,.3,0],teal:[0,0x1f5d5b,.24,0],paper:[0,0xe9dcbb,.94,0],wax:[0,0xecd8a6,.46,0],horn:[0,0x2a201b,.4,0],soot:[0,0x14110f,.95,0],graphite:[0,0x2a2b2d,.35,.2],ruby:[0,0xa5321f,.5,0],
 leather:[13,0x6a3b20,.58,0],kilim:[14,0xb2543a,.96,0],linen:[5,0xd8ccb0,.93,0],wool:[5,0xb2543a,.97,0],rope:[5,0xb59b69,.95,0],flax:[5,0xcdb78a,.95,0],
 brick:[0,0x7a4a33,.95,0],stone:[4,0x716c66,.92,0],char:[9,0x1b1512,.95,0],
 crust:[7,0x9c602c,.86,0],crumb:[12,0xdcc093,.95,0],glove:[11,0xd8641c,.5,0]
}
export const shared={rain:{value:0},night:{value:0},shelter:{value:[new T.Vector4(6,1,2.36,0),new T.Vector4(0,0,0,0),new T.Vector4(0,0,0,0)]}}
const noise=`
 float wareHash(vec3 p){p=fract(p*.3183099+vec3(.11,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float wareNoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  // The eight corners share their coordinates: four at a time, in a fraction of the code.
  vec3 a=fract(i*.3183099+vec3(.11,.17,.13))*17.,b=fract((i+1.)*.3183099+vec3(.11,.17,.13))*17.;
  vec4 X=vec4(a.x,b.x,a.x,b.x),Y=vec4(a.yy,b.yy),P=X*Y,S=X+Y,h=mix(fract(P*a.z*(S+a.z)),fract(P*b.z*(S+b.z)),f.z);
  vec2 g=mix(h.xy,h.zw,f.y);return mix(g.x,g.y,f.x);}
 // Distance to the nearest of many scattered seeds, to the next one, and which.
 vec3 wareCell(vec3 p){vec3 b=floor(p-.5);float a=9.,c=9.,id=0.;
  for(int i=0;i<8;i++){vec3 o=b+vec3(float(i&1),float((i>>1)&1),float(i>>2));float h=wareHash(o),d=length(p-o-.5-.27*(vec3(h,fract(h*7.13),fract(h*13.7))*2.-1.));if(d<a){c=a;a=d;id=fract(h*91.7);}else c=min(c,d);}
  return vec3(a,c,id);}
 // How high a crust stands, in metres: it rises in soft lumps, blisters where the
 // steam got out, and here and there crazes in plates as it cools.
 float wareCrust(vec3 p,out vec3 dome,out float gap){
  float some=wareNoise(p*61.);dome=wareCell(p*vec3(150.,190.,150.)+1.3*some);vec3 plate=wareCell(p*61.+.9*(vec3(wareNoise(p*43.),wareNoise(p*43.+17.),wareNoise(p*43.+39.))-.5));
  gap=mix(1.,smoothstep(.015,.085,plate.y-plate.x),smoothstep(.36,.62,wareNoise(p*31.+9.)));
  return .0011*wareNoise(p*86.)+.00026*wareNoise(p*270.)+.00042*step(.42,dome.z)*smoothstep(.0,.3,dome.y-dome.x)*(1.-smoothstep(.0,.5,dome.x))+.00016*gap;}
 // Crumb is mostly air: large and small bubbles pulled out of round.
 float wareCrumb(vec3 p,out float air){
  p+=.0016*(vec3(wareNoise(p*210.),wareNoise(p*210.+31.),wareNoise(p*210.+57.))-.5);
  vec3 a=wareCell(p*vec3(126.,146.,120.)),b=wareCell(p*310.+5.);float r=.17+.3*a.z*a.z,q=.17+.24*b.z;
  air=max(step(.12,a.z)*(1.-smoothstep(.45*r,r,a.x)),.7*(1.-smoothstep(.35*q,q,b.x)));
  return .0003*wareNoise(p*420.)-.0014*step(.12,a.z)*(1.-smoothstep(.2*r,1.1*r,a.x))-.0005*(1.-smoothstep(.0,q,b.x));}
 // Latex dries in a fine crinkle.
 float wareCrinkle(vec3 p){p+=.0011*(wareNoise(p*170.)-.5);float a=1.-abs(2.*wareNoise(p*vec3(420.,360.,290.))-1.),b=1.-abs(2.*wareNoise(p*vec3(840.,700.,590.)+3.)-1.);return .6*a*a+.4*b*b;}
 // Forged or cast skin in metres, with pits where rust has eaten into it.
 float wareForge(vec3 p,out float pit){pit=smoothstep(.68,.92,wareNoise(p*430.));return .00026*wareNoise(p*150.)+.00016*wareNoise(p*340.+7.)-.00019*pit;}
 // Scales lying over one another: how high the topmost one stands here, and which it is.
 vec2 wareScale(vec3 p){
  vec3 c=floor(p-.5);vec2 top=vec2(0.);
  for(int i=0;i<8;i++){vec3 o=c+vec3(i&1,(i>>1)&1,(i>>2)&1);float h=wareHash(o),k=fract(h*37.);vec3 d=p-o-.5-.42*(vec3(k,fract(h*71.),fract(h*113.))-.5);
   float r=max(length(d),.86*max(abs(d.x),length(d.yz)*1.1)),q=(.42+.58*k)*(1.-smoothstep(.5,.66,r))*(1.-.22*r+.3*d.x*(h-.5));if(q>top.x)top=vec2(q,h);}
  return top;}
 // Larch bark in metres. Furrows run with the trunk, part and meet again, and the
 // ridges between them are built of scales, large ones first and small ones on top.
 float wareBark(vec3 p,out float cut,out vec2 scale){
  float n=wareNoise(p*vec3(130.,300.,300.)),m=wareNoise(p*vec3(47.,90.,90.)+7.);
  vec3 q=p+vec3(.03,.008,.008)*(vec3(m,wareNoise(p*vec3(26.,44.,44.)),wareNoise(p*vec3(26.,44.,44.)+19.))-.5)+vec3(.006,.0022,.0022)*(n-.5);
  float a=abs(2.*wareNoise(q*vec3(8.,50.,50.)+2.)-1.);cut=smoothstep(.02,.4,a+.12*(m-.5));
  vec2 big=wareScale(q*vec3(17.,43.,43.)),small=wareScale(q*vec3(41.,97.,97.)+3.7);scale=vec2(.62*big.x+.38*small.x,fract(big.y*5.+small.y*3.));
  return .0044*cut+(.0034*big.x+.0016*small.x)*(.3+.7*cut)+.0002*n;}`
// A slope is felt out along three axes in a loop whose length the compiler does
// not know. Written out three times, bread and bark took it half a minute.
const surface=`
 vec3 wp=vGrain,wG=vec3(0.);float wk=vFinish.x,wRough=vFinish.y,wMetal=vFinish.z,wear=vFinish.w,wH=0.;
 // near lets go of marks of three millimetres, tiny of those of one.
 vec3 span=fwidth(wp);float foot=length(span),near=1.-smoothstep(.0011,.0038,foot),tiny=1.-smoothstep(.0005,.0013,foot),keep=near;
 float big=wareNoise(wp*9.+3.),mid=wareNoise(wp*47.),fine=mix(.5,wareNoise(wp*310.),near);
 vec3 base=max(diffuseColor.rgb,0.);
 // Whatever compares a pixel with its neighbours stands out here. Inside a branch
 // it would make every pixel work out all fourteen kinds.
 float ring=length(wp.yz*vec2(1.,1.35)+vec2(.043,.021))*980.+wareNoise(wp*vec3(5.,26.,26.))*7.,ringed=fwidth(ring);
 float disc=length(wp.yz+.0035*vec2(big,mid)),rounded=fwidth(disc*1250.),rim=fwidth(wear);
 if(wk<.5){base*=.93+.1*big+.05*fine;wRough+=.1*(mid-.5);}
 else if(wk<1.5){
  float late=mix(.42,smoothstep(.1,1.,.5+.5*sin(ring)),1.-smoothstep(.5,1.7,ringed));
  float fibre=mix(.5,wareNoise(wp*vec3(24.,640.,640.)),tiny),pore=tiny*smoothstep(.68,.92,wareNoise(wp*vec3(48.,820.,820.)+5.));
  // The broad figure still reads from across the yard, long after the fibres have gone.
  float fig=wareNoise(vec3(wp.x*2.7+wp.y*3.,wp.y*64.+3.2*big,wp.z*64.+2.2*wareNoise(wp*4.)));
  base*=(1.13-.37*late)*(.84+.3*fibre)*(1.-.42*pore)*(.91+.16*big)*(.8+.4*smoothstep(.15,.85,fig));
  base=mix(base,base*1.3+.012,wear*(.35+.65*mid)*.8);
  wRough+=.09*late+.08*fibre-.16*wear;wH=.35*fibre-.4*pore-.35*late;
 }else if(wk<2.5||wk>7.5&&wk<8.5){
  if(wk>5.){float f=smoothstep(.72,.8,wareNoise(wp*vec3(330.)))*near;base=mix(base,vec3(.78,.78,.71),f*.85);}
  base*=.93+.1*big;
  float edge=wear*.95+.55*(wareNoise(wp*120.)-.5)+.5*(mid-.5),chip=smoothstep(.72,.78,edge),halo=smoothstep(.6,.72,edge);
  base=mix(base,base*.42,halo);base=mix(base,mix(vec3(.022,.021,.026),vec3(.12,.045,.02),smoothstep(.45,.7,mid)),chip);
  wRough=mix(wRough+.07*(mid-.4),.72,chip);wH=-1.3*chip;
 }else if(wk<3.5){
  float brush=mix(.5,wareNoise(wp*vec3(7.,900.,40.)),tiny),tarnish=smoothstep(.42,.8,.6*big+.4*mid)*(1.-.8*wear);
  base*=.82+.26*brush+.1*fine;base=mix(base,base*vec3(.52,.47,.4),tarnish*.75);
  base=mix(base,base*1.35+.02,wear*.7);wRough+=.24*tarnish-.12*wear+.1*(brush-.5);wH=.12*brush;
 }else if(wk<4.5){
  float scale=wareNoise(wp*150.),rust=smoothstep(.62,.95,.42*big+.36*mid+.34*wareNoise(wp*118.))*(1.-wear);
  float pit,t,px=max(.0003,.8*foot),skin=wareForge(wp,pit);if(near>.01)for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);wG+=e*near*(wareForge(wp+px*e,t)-skin)/px;}
  pit*=near;base*=(.74+.2*scale+.24*fine)*(1.-.4*pit);base=mix(base,vec3(.17,.062,.024)*(.6+.8*fine),rust*.5);
  base=mix(base,vec3(.32,.31,.3),wear*(.25+.55*mid));wRough+=.2*rust+.14*scale-.24*wear;wRough+=.2*pit;wMetal*=1.-.7*rust;
 }else if(wk<5.5){
  vec2 th=wp.xy*vec2(2300.);float show=1.-smoothstep(.5,2.,2300.*length(span.xy));
  float weave=mix(.5,.5+.25*sin(th.x)+.25*sin(th.y+3.14*step(0.,sin(th.x))),show);
  base*=.8+.24*weave+.14*big+.06*fine;base=mix(base,base*1.22,wear*.6);wH=1.1*weave;
 }else if(wk<6.5){
  float r=disc,q=r*1250.,ring=mix(.5,.5+.5*sin(q+2.*mid),1.-smoothstep(.5,1.7,rounded));
  float a=atan(wp.z,wp.y),check=smoothstep(.8,.9,wareNoise(vec3(a*3.2,1.,r*3.+big)))*smoothstep(.006,.03,r);
  base*=(.9+.26*ring)*(.86+.24*fine);base=mix(base,base*.42,check*.8);wRough+=.1*ring;wH=.3*ring-.9*check;
  // Under zero, wear says how close the rim with its bark is.
  float skirt=-wear+.02*(mid-.5),px=max(rim,.004);if(wear<-.01){base=mix(base,vec3(.30,.13,.055)*(.7+.5*fine),smoothstep(.915-px,.915+px,skirt));base=mix(base,vec3(.10,.062,.042)*(.6+.8*fine),smoothstep(.95-px,.95+px,skirt));wear=0.;}
#ifdef WARE_BREAD
 }else if(wk<7.5){
  // Dark where the oven caught it, crazed as it cooled, dusted with flour from the
  // basket and torn open where it was slashed. How much flour and how open is on
  // the vertices. The slope is felt out point by point, so it is smooth in any light.
  float open=wMetal,px=max(.0003,.8*foot);wMetal=0.;keep=1.-smoothstep(.0009,.0032,foot);
  float some=wareNoise(wp*86.),grist=mix(.5,wareNoise(wp*760.),tiny);
  float torn=smoothstep(.44,.52,open+.34*(some-.5)+.16*(mix(.5,wareNoise(wp*260.),near)-.5));
  vec3 dome=vec3(1.),pulled=vec3((wp.x+wp.z*.52)*1.5,wp.y,(wp.z*.86-wp.x*.4)*.55);float gap=1.,air=0.;
  if(torn<.99){
   vec3 o;float t,high=wareCrust(wp,dome,gap);
   if(keep>.01)for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);wG+=e*keep*(1.-torn)*(wareCrust(wp+px*e,o,t)-high)/px;}
  }
  if(torn>.01&&keep>.01){
   float t,low=wareCrumb(pulled,air);
   vec3 g=vec3(0.);for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);g+=e*(wareCrumb(pulled+px*e,t)-low)/px;}
   wG+=1.3*keep*torn*vec3(1.5*g.x-.22*g.z,g.y,.78*g.x+.47*g.z);air*=keep;
  }
  float rise=near*step(.42,dome.z)*smoothstep(.0,.3,dome.y-dome.x)*(1.-smoothstep(.06,.5,dome.x));gap=mix(.85,gap,near);
  float bake=smoothstep(.26,.76,.46*big+.38*mid+.16*some);
  base=mix(base*vec3(.98,.98,1.05),base*vec3(.4,.31,.27),bake)*(.84+.18*fine+.14*grist);
  base=mix(base,base*mix(vec3(1.4,1.36,1.25),vec3(.55,.42,.34),step(.72,dome.z)),.5*rise);base*=.8+.2*gap;
  float deep=smoothstep(.5,1.,open);
  base=mix(base,mix(vec3(.50,.27,.10),vec3(.78,.56,.31),deep)*(.7+.3*some+.14*grist)*(1.-.5*air),torn);
  // The crust has cracked through the flour, and grains hold on in the hollows.
  float dust=smoothstep(.14,.86,wear+.5*(some-.5)+.3*(fine-.5)+.22*(grist-.5)-.25*rise)*mix(.35,1.,gap)*(1.-.85*torn),grit=mix(.6,smoothstep(.3,.62,grist*.6+.4*fine),tiny);
  base=mix(base,vec3(.74,.66,.53)*(.86+.2*fine),dust*(.3+.66*grit));
  wRough=mix(.56+.2*bake+.1*fine,.97,max(dust,torn));
#endif
#ifdef WARE_RUG
 }else if(wk>13.5){
  // A rug beaten tight on a small loom: thick weft ribs, each dyed a little
  // differently, tied down by a hidden warp.
  float row=wp.y*290.,rib=1.-smoothstep(.12,.4,290.*span.y),knot=1.-smoothstep(.12,.4,125.*span.x);
  float one=wareNoise(vec3(floor(row)*.37,floor(wp.x*2.3+wareHash(vec3(floor(row),3.,1.))*4.),2.)),up=abs(fract(row)*2.-1.);
  float tie=mix(.5,abs(fract(wp.x*125.+.5*floor(row))*2.-1.),knot),lint=mix(.5,wareNoise(wp*vec3(900.,2400.,900.)),near);
  base*=(.8+.34*mix(.5,one,rib))*mix(.93,.74+.36*(1.-up*up),rib)*(.86+.22*tie)*(.84+.3*lint)*(.88+.24*big);
  base=mix(base,base*vec3(1.25,1.2,1.12)+.012,smoothstep(.55,.85,.6*big+.4*mid)*.45);
  wH=mix(.0,2.6*(1.-up*up)+1.3*tie+.7*lint,rib);
#endif
#ifdef WARE_HIDE
 }else if(wk>12.5){
  // Oiled hide: fine pores, creases where it bends, a dull bloom in the
  // hollows, and paler, rougher skin where it has been knocked.
  vec3 cell=wareCell(wp*410.+.6*mid);float pores=1.-smoothstep(.0004,.0014,foot),grainy=pores*(1.-smoothstep(.0,.2,cell.y-cell.x)),n2=1.-smoothstep(.004,.014,foot);
  float bend=1.-abs(2.*wareNoise(wp*vec3(16.,74.,38.)+vec3(0.,3.*mid,0.))-1.),crease=n2*smoothstep(.86,.98,bend)*smoothstep(.42,.66,big);
  float scuff=smoothstep(.55,.95,wear*.7+.4*mid+.2*(mix(.5,wareNoise(wp*vec3(60.,240.,240.)),pores)-.35));
  base*=(.76+.3*big+.2*mid)*(.98+.12*(fine-.5))*(1.-.26*grainy)*(1.+pores*.16*(cell.z-.5))*(1.-.45*crease);
  base=mix(base,base*1.5+vec3(.022,.016,.011),scuff*.6);
  wRough+=.2*(mid-.5)+.22*scuff-.12*smoothstep(.5,.8,big)*(1.-scuff);wH=-.34*grainy-3.2*crease+.8*bend*n2;
#endif
#ifdef WARE_BREAD
 }else if(wk>11.5){
  // Bubbles are pits here, darker the deeper they go. Towards the outside, which
  // wear tells, the crumb is denser and ends in a baked rind.
  float air,t,px=max(.0003,.8*foot),low=wareCrumb(wp,air);keep=1.-smoothstep(.0009,.0032,foot);air*=keep;
  if(keep>.01)for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);wG+=e*keep*(wareCrumb(wp+px*e,t)-low)/px;}
  float rind=smoothstep(.905,.955,wear+.03*(mid-.5));
  base*=(.86+.2*mid+.1*fine)*(1.-.42*air*(1.-rind));base=mix(base,base*vec3(.93,.8,.6),air*.6);
  base=mix(base,base*vec3(.86,.72,.5),smoothstep(.7,.93,wear)*.6);base=mix(base,vec3(.21,.098,.036)*(.8+.4*fine),rind);
#endif
#ifdef WARE_GLOVE
 }else if(wk>10.5){
  // A grey knitted glove dipped in rubber from the palm side. The yarn still
  // shows through the thin edge of the dip.
  float turn=atan(wp.y-.018,wp.x),cuff=step(wp.z,-.0478),show=1.-smoothstep(.26,.9,foot*330.);
  vec2 st=mix(vec2(wp.x*300.,wp.z*400.),vec2(turn*10.504,wp.z*400.),cuff);
  float a=abs(fract(st.x)-.5)*2.,row=abs(fract(st.y+.62*a)*2.-1.),loop=mix(.62,sqrt(max(0.,4.*a*(1.-a)))*(1.-row*row*row),show);
  float dry=min(min(wp.y-mix(.0055,.0205,smoothstep(-.046,-.004,wp.z))-.0022*sin(wp.z*88.+1.)-.0034*(wareNoise(wp*55.)-.5),.0275+.0022*sin(wp.x*170.)+.003*(mid-.5)-wp.z),wp.x+.0465);
  dry=max(dry,-.0478+.0016*sin(turn*3.)-wp.z);
  float px=max(foot*.6,.0003),yarn=smoothstep(-px,px,dry),thick=smoothstep(.0004,.0034,-dry);
  float step1=max(.00028,.8*foot),crinkle=wareCrinkle(wp),crease=mix(.36,crinkle,near),dirt=smoothstep(.42,.75,.55*big+.45*mid);
  vec3 wool=mix(vec3(.185,.178,.15),vec3(.29,.28,.245),mix(.5,wareNoise(vec3(st*vec2(3.,1.4),1.)),show))*(.3+.86*loop);
  // The hem is oversewn, green for a large hand.
  float hem=smoothstep(-.0955+px,-.0955-px,wp.z);wool=mix(wool,vec3(.05,.12,.07)*(.45+.9*mix(.6,abs(fract(turn*8.4352+wp.z*120.)*2.-1.),show)),hem);
  if(near>.01&&thick>.01)for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);wG+=e*.00034*near*thick*(wareCrinkle(wp+step1*e)-crinkle)/step1;}
  vec3 dip=base*(.74+.46*crease);dip=mix(dip,dip*vec3(.4,.37,.46),dirt*.55*(1.25-crease));dip=mix(dip*(.55+.55*loop),dip,thick);
  base=mix(dip,wool,yarn);wRough=mix(mix(.66,.5+.14*crease+.18*dirt,thick),.97,yarn);wH=mix(mix(1.4*loop,.6,thick),2.*loop,yarn);
#endif
 }else if(wk>9.5){
  // Zinc freezes in flat crystals, each with its own sheen.
  vec3 cp=wp*62.+.35*mid,ci=floor(cp);float best=9.,id=0.;
  for(int i=0;i<8;i++){vec3 o=ci+vec3(i&1,(i>>1)&1,(i>>2)&1);float h=wareHash(o);float d=length(cp-o-.5*vec3(h,fract(h*7.),fract(h*13.)));if(d<best){best=d;id=fract(h*91.);}}
  base*=.74+.42*mix(.5,id,near)+.08*fine;base=mix(base,base*vec3(.6,.58,.54),smoothstep(.55,.85,big)*(1.-wear)*.7);
  base=mix(base,base*1.3+.02,wear*.6);wRough+=.22*(id-.5)*near+.14*smoothstep(.5,.8,big);wH=.25*id;
#ifdef WARE_BARK
 }else{
  // Furrowed larch bark. Weather greys the scales on top, the furrows stay dark and
  // red, and worn spots and torn edges show the red inner bark.
  keep=1.-smoothstep(.003,.014,foot);
  float cut,t,px=max(.0004,.8*foot),rag=mix(.5,wareNoise(wp*vec3(210.,520.,520.)),near),own=step(.02,diffuseColor.r);vec2 lie,o;float high=wareBark(wp,cut,lie);
  if(keep>.01)for(int i=0;i<wareWays;i++){vec3 e=vec3(i==0,i==1,i==2);wG+=e*keep*(wareBark(wp+px*e,t,o)-high)/px;}
  cut=mix(.7,cut,keep);lie=mix(vec2(.5),lie,keep);float up=smoothstep(.05,.62,lie.x)*(.12+.88*cut);
  base*=(.7+.5*lie.y)*(.76+.48*rag);
  base=mix(base,vec3(.22,.185,.15)*(.7+.6*lie.y)*(.8+.4*rag),own*.7*smoothstep(.4,.8,lie.x)*smoothstep(.34,.66,big+.4*(lie.y-.5)));
  base=mix(base,vec3(.21,.22,.17)*(.7+.5*rag),smoothstep(.72,.9,big)*.3*cut*own);
  base*=mix(mix(vec3(1.),vec3(.17,.12,.1),own),vec3(1.),up);
  base=mix(base,vec3(.3,.135,.058)*(.62+.6*rag)*(.4+.6*up),smoothstep(.5,.72,wear+.4*(mid-.5))*own);
#endif
 }
 float wet=0.;
 if(rain>.01){
  wet=rain;for(int i=0;i<3;i++)if(shelter[i].z>0.&&distance(vWare.xz,shelter[i].xy)<shelter[i].z)wet=0.;
  float bead=smoothstep(.62,.7,wareNoise(wp*190.))*near;
  base*=1.-.32*wet*(wk<.5||wk>1.4&&wk<4.5||wk>7.5&&wk<8.5?.25:1.);wRough=mix(wRough,min(wRough,.2),wet*(.55+.35*bead));wH+=1.4*bead*wet;
 }
 diffuseColor.rgb=base;wRough=clamp(wRough,.07,1.);`
// The elaborate kinds, by the numbers they have on the vertices. A material is
// only given the ones its thing is made of: all of them together take a graphics
// driver six seconds, a loaf alone two.
const rich={BREAD:[7,12],BARK:[9],GLOVE:[11],HIDE:[13],RUG:[14]}
function dress(m,own){
 const head=own.map(k=>'#define WARE_'+k+'\n').join('')
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{rain:shared.rain,shelter:shared.shelter,wareWays:{value:3}})
  sh.vertexShader='attribute vec4 finish;attribute vec3 grain;varying vec4 vFinish;varying vec3 vGrain,vWare;\n'+sh.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;vGrain=grain;vWare=(modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader=head+'uniform float rain;uniform int wareWays;uniform vec4 shelter[3];varying vec4 vFinish;varying vec3 vGrain,vWare;\n'+sh.fragmentShader
   .replace('#include <common>','#include <common>\n'+noise)
   .replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=wRough;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=wMetal;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    if(keep>.01){
     vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
     float det=dot(sx,r1);vec2 dh=vec2(dFdx(wH),dFdy(wH))*.00042*keep+vec2(dot(wG,dFdx(wp)),dot(wG,dFdy(wp)));
     // No mark stands steeper than a roof, so none flares up in the light of a lamp.
     vec3 lean=(dh.x*r1+dh.y*r2)*sign(det)/max(abs(det),1e-12);normal=normalize(normal-lean/(1.+.85*length(lean)));
    }`)
   // Metal shows the yard it stands in, paint and glaze a thin skin of it.
   .replace('void main() {',surroundings+'\nvoid main() {')
   .replace('#include <opaque_fragment>',`
    outgoingLight+=mwShine(diffuseColor.rgb,metalnessFactor,roughnessFactor,normal,geometryViewDir,vWare)*(wk>1.5&&wk<2.5?1.5:1.);
    vec3 hot=max(vec3(0.),outgoingLight-.7);outgoingLight+=hot/(1.+hot*5.)-hot;
    #include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'ware-21 '+own
 return m
}
const skins={}
export function skin(geometry,both=false){
 const f=geometry?.attributes.finish,has=new Set();for(let i=0;i<(f?.count||0);i++)has.add(f.getX(i))
 const own=Object.keys(rich).filter(k=>!f||rich[k].some(n=>has.has(n)))
 return skins[both+' '+own]??=dress(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:both?T.DoubleSide:T.FrontSide}),own)
}

// Blown glass for lamps and jars: nearly nothing face on, bright at the rim,
// smoked where the flame has licked it.
let blown
export function glassware(){
 if(blown)return blown
 blown=new T.MeshStandardMaterial({color:0xe9e2cf,roughness:.08,transparent:true,depthWrite:false,side:T.DoubleSide})
 blown.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 vPane;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPane=uv;').replace('#include <common>','#define USE_UV\n#include <common>')
  sh.fragmentShader='varying vec2 vPane;\n'+sh.fragmentShader.replace('#include <common>','#include <common>\n'+noise)
   .replace('#include <opaque_fragment>',`
    float side=saturate(1.-abs(dot(geometryViewDir,normal))),rim=pow(side,3.);
    float lick=wareNoise(vec3(vPane.x*9.,vPane.y*5.,1.)),smoke=smoothstep(.45,1.05,vPane.y+.35*(lick-.5));
    vec3 ray=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
    float pane=(1.-smoothstep(.02,.11,abs(ray.x+.42)))*smoothstep(-.3,.2,ray.y)+.5*(1.-smoothstep(.01,.05,abs(ray.x-.55)));
    outgoingLight=mix(outgoingLight*.6+irradiance*(.5*pane+.35*rim),vec3(.012,.009,.007),smoke*.75);
    diffuseColor.a=clamp(.07+.5*rim+.38*pane+.62*smoke,0.,.93);
    #include <opaque_fragment>`)
 }
 blown.customProgramCacheKey=()=>'glassware-2'
 return blown
}

// ── The bench where things are made ──────────────────────────────────────
export function ware(seed=1){
 const parts=[],frames=[]
 let s=seed*7919+13
 const rnd=(a=0,b=1)=>{s=Math.imul(s^s>>>15,1|s);s^=s+Math.imul(s^s>>>7,61|s);return a+((s^s>>>14)>>>0)/4294967296*(b-a)}
 const look=st=>{const [name,o={}]=Array.isArray(st)?st:[st],q=stuff[name];if(!q)throw new Error('No stuff '+name);return [q[0],new T.Color(o.c??q[1]),o.r??q[2],o.m??q[3]]}
 const m4=({at=[0,0,0],rot,q,scale=1}={})=>new T.Matrix4().compose(V(...at),q||new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0]))),typeof scale==='number'?V(scale,scale,scale):V(...scale))
 // along: which local axis the fibres run. shade(p,n) can tint a vertex.
 function put(st,g,{along='x',wear,shade,drift=1,...o}={}){
  const [kind,color,rough,metal]=look(st),p=g.attributes.position,n=p.count
  if(!g.attributes.normal)g.computeVertexNormals()
  const c=new Float32Array(n*3),f=new Float32Array(n*4),k=new Float32Array(n*3),w=g.userData.wear,bare=g.userData.bare,off=[rnd(-.4,.4)*drift,rnd(-.012,.012)*drift,rnd(-.012,.012)*drift],tone=1+rnd(-.05,.05)*drift
  const a=V(),b=V(),q=new T.Color()
  for(let i=0;i<n;i++){
   a.fromBufferAttribute(p,i);const u=g.userData.cloth?g.userData.cloth[i]:along==='x'?[a.x,a.y,a.z]:along==='y'?[a.y,a.x,a.z]:[a.z,a.x,a.y]
   for(let j=0;j<3;j++)k[3*i+j]=u[j]+off[j]
   q.copy(color).multiplyScalar(tone)
   if(shade){const r=shade(a,b.fromBufferAttribute(g.attributes.normal,i),q);if(typeof r==='number')q.multiplyScalar(r)}
   c[3*i]=q.r;c[3*i+1]=q.g;c[3*i+2]=q.b
   f[4*i]=kind;f[4*i+1]=rough;f[4*i+2]=bare?bare[i]??0:metal;f[4*i+3]=typeof wear==='function'?wear(a):wear??(w?w[i]:0)
  }
  const out=new T.BufferGeometry()
  out.setAttribute('position',p);out.setAttribute('normal',g.attributes.normal)
  out.setAttribute('color',new T.BufferAttribute(c,3));out.setAttribute('finish',new T.BufferAttribute(f,4));out.setAttribute('grain',new T.BufferAttribute(k,3))
  out.setIndex(g.index||[...Array(n).keys()])
  out.applyMatrix4(m4(o));for(let i=frames.length;i--;)out.applyMatrix4(frames[i])
  parts.push(out);return api
 }
 // A planed block with eased, rubbed edges.
 function box(st,[w,h,d],{r=.004,rub=.018,plain=false,...o}={}){
  r=Math.min(r,w*.46,h*.46,d*.46)
  // Small blocks need only their eased edges, large ones a rubbed border too.
  const N=plain||Math.max(w,h,d)<.07?3:5,stops=x=>{const e=x/2-r,i=Math.max(e*.4,e-rub);return N===3?[-x/2,-e,e,x/2]:[-x/2,-e,-i,i,e,x/2]},X=stops(w),Y=stops(h),Z=stops(d)
  const g=new T.BoxGeometry(1,1,1,N,N,N),p=g.attributes.position,nn=g.attributes.normal,wear=new Float32Array(p.count),a=V(),c=V()
  for(let i=0;i<p.count;i++){
   const ix=Math.round((p.getX(i)+.5)*N),iy=Math.round((p.getY(i)+.5)*N),iz=Math.round((p.getZ(i)+.5)*N)
   a.set(X[ix],Y[iy],Z[iz]);c.set(clamp(a.x,-w/2+r,w/2-r),clamp(a.y,-h/2+r,h/2-r),clamp(a.z,-d/2+r,d/2-r))
   const n=a.clone().sub(c).normalize();a.copy(c).addScaledVector(n,r)
   p.setXYZ(i,a.x,a.y,a.z);nn.setXYZ(i,n.x,n.y,n.z)
   const edge=[ix,iy,iz].filter(q=>q===0||q===N).length,close=N===5?[ix,iy,iz].filter(q=>q===1||q===4).length:0
   wear[i]=edge>1?1:edge&&close?.55:0
  }
  g.userData.wear=wear
  const long=w>=h&&w>=d?'x':h>=d?'y':'z'
  return put(st,g,{along:long,...o})
 }
 // Anything from the wheel or the lathe. path: [radius, height, wear].
 function turn(st,path,{n,wob=0,arc=TAU,from=0,...o}={}){
  const R=Math.max(...path.map(p=>p[0]));n??=Math.round(clamp(18+R*330,20,64))
  // Break the shading where the outline turns a real corner.
  const rows=[]
  const dir=i=>{const a=path[i],b=path[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]}
  let run=0
  for(let i=0;i<path.length;i++){
   const p=path[i],a=i?dir(i-1):null,b=i<path.length-1?dir(i):null
   if(i)run+=Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1])
   if(a&&b&&a[0]*b[0]+a[1]*b[1]<.72){rows.push([p,a,run],[p,b,run,1])}
   else{const x=(a?.[0]||0)+(b?.[0]||0),y=(a?.[1]||0)+(b?.[1]||0),l=Math.hypot(x,y)||1;rows.push([p,[x/l,y/l],run])}
  }
  const pos=[],nor=[],wear=[],cloth=[],idx=[]
  rows.forEach(([p,nn,len],j)=>{
   for(let i=0;i<=n;i++){
    const a=from+arc*i/n,k=1+wob*Math.sin(3*a+p[1]*40)*.6+wob*Math.sin(2*a+1.3)*.6,x=Math.sin(a),z=Math.cos(a)
    pos.push(p[0]*k*x,p[1],p[0]*k*z);nor.push(nn[0]*x,nn[1],nn[0]*z);wear.push(p[2]||0);cloth.push([a*Math.max(.02,R)*.7,len,p[0]*.3])
   }
   if(j&&!rows[j][3])for(let i=0;i<n;i++){const q=j*(n+1)+i,b=q-n-1;idx.push(b,b+1,q,b+1,q+1,q)}
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);g.userData.wear=wear
  const kind=look(st)[0];if(kind===3||kind===5)g.userData.cloth=cloth
  return put(st,g,{along:'y',...o})
 }
 // A bar, rope, wire or limb along points. r may change along the way.
 function tube(st,pts,r=.005,{n=10,steps,closed=false,flat=1,caps=true,twist=0,wear=0,ply=0,...o}={}){
  if(r<.0034&&!ply)n=Math.min(n,6)
  const list=pts.map(p=>p.isVector3?p:V(...p)),curve=list.length===2?new T.LineCurve3(...list):new T.CatmullRomCurve3(list,closed,'centripetal')
  steps??=list.length===2?1:Math.max(6,list.length*6)
  const fr=curve.computeFrenetFrames(steps,closed),rad=typeof r==='function'?r:()=>r,rows=[]
  for(let i=0;i<=steps;i++)rows.push([i/steps,0,1])
  if(caps&&!closed){rows.unshift([0,-1,.02],[0,-.8,.6],[0,-.35,.93]);rows.push([1,.35,.93],[1,.8,.6],[1,1,.02])}
  const pos=[],nor=[],w=[],cloth=[],idx=[],p=V(),q=V(),len=curve.getLength()
  rows.forEach(([t,out,k],j)=>{
   const i=Math.round(t*steps),R=rad(t);curve.getPointAt(t,p);p.addScaledVector(fr.tangents[i],out*R*.8)
   for(let a=0;a<=n;a++){
    const an=a/n*TAU+twist*t,c=Math.cos(an),z=Math.sin(an),lay=ply?1+.13*Math.cos(ply*(an-len*t/R*.32)):1
    q.copy(fr.normals[i]).multiplyScalar(c).addScaledVector(fr.binormals[i],z*flat)
    pos.push(p.x+q.x*R*k*lay,p.y+q.y*R*k*lay,p.z+q.z*R*k*lay)
    q.copy(fr.normals[i]).multiplyScalar(c*flat).addScaledVector(fr.binormals[i],z).multiplyScalar(k).addScaledVector(fr.tangents[i],Math.sign(out)*Math.sqrt(Math.max(0,1-k*k))).normalize()
    nor.push(q.x,q.y,q.z);w.push(typeof wear==='function'?wear(t):wear);cloth.push([t*len+out*R,an*R,0])
   }
   if(j)for(let a=0;a<n;a++){const e=j*(n+1)+a,b=e-n-1;idx.push(b,b+1,e,b+1,e+1,e)}
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);g.userData.wear=w;g.userData.cloth=cloth
  if(ply)g.computeVertexNormals()
  return put(st,g,o)
 }
 const rod=(st,a,b,r,r2=r,o={})=>tube(st,[a,b],t=>lerp(r,r2,t),{n:Math.round(clamp(8+r*600,8,28)),...o})
 const ball=(st,r,{flatten=1,...o}={})=>put(st,new T.SphereGeometry(r,r<.007?8:Math.round(clamp(9+r*430,9,32)),r<.007?5:Math.round(clamp(6+r*280,6,20))).scale(1,flatten,1),{along:'y',...o})
 const ring=(st,R,r,{n=10,steps,flat=1,wear=0,...o}={})=>{
  const pts=[];for(let i=0;i<16;i++)pts.push(V(R*Math.sin(i*TAU/16),0,R*Math.cos(i*TAU/16)))
  return tube(st,pts,r,{closed:true,n,steps:steps??Math.round(clamp(20+R*340,20,64)),flat,wear,...o})
 }
 // Cloth, paper, leather and sheet metal: at(u,v) gives the middle surface.
 function sheet(st,at,nu,nv,{thick=0,flip=false,wear=0,turned:lengthwise=false,solid=false,bare,...o}={}){
  const pos=[],idx=[],cloth=[],w=[],open=[],size=[0,0]
  const P=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(V(...at(i/nu,j/nv)))
  // Measured across the widest row: the first one is often drawn to a point.
  for(let j=0;j<=nv;j++){let l=0;for(let i=0;i<nu;i++)l+=P[j*(nu+1)+i].distanceTo(P[j*(nu+1)+i+1]);size[0]=Math.max(size[0],l)}for(let j=0;j<nv;j++)size[1]+=P[j*(nu+1)].distanceTo(P[(j+1)*(nu+1)])
  const face=(list,turned)=>{
   const base=pos.length/3
   list.forEach((p,i)=>{pos.push(p.x,p.y,p.z);const u=(i%(nu+1))/nu,v=Math.floor(i/(nu+1))/nv;cloth.push(lengthwise?[v*size[1],u*size[0],0]:[u*size[0],v*size[1],0]);w.push(typeof wear==='function'?wear(u,v):wear);if(bare)open.push(bare(u,v))})
   for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,b=a+nu+1;turned?idx.push(a,b,a+1,a+1,b,b+1):idx.push(a,a+1,b,a+1,b+1,b)}
  }
  if(!thick)face(P,flip)
  else{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P.flatMap(p=>p.toArray()),3))
   const f=[];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;f.push(a,a+1,b,a+1,b+1,b)}
   g.setIndex(f);g.computeVertexNormals();const n=i=>V().fromBufferAttribute(g.attributes.normal,i).multiplyScalar((flip?-1:1)*thick/2)
   const A=P.map((p,i)=>p.clone().add(n(i))),B=P.map((p,i)=>p.clone().sub(n(i)))
   face(A,flip);face(B,!flip)
   const edge=[];for(let i=0;i<=nu;i++)edge.push(i);for(let j=1;j<=nv;j++)edge.push(j*(nu+1)+nu);for(let i=nu-1;i>=0;i--)edge.push(nv*(nu+1)+i);for(let j=nv-1;j>=0;j--)edge.push(j*(nu+1))
   const b0=pos.length/3
   edge.forEach((i,k)=>{for(const q of [A[i],B[i]]){pos.push(q.x,q.y,q.z);cloth.push([k*.01,0,0]);w.push(1)}})
   for(let k=0;k<edge.length-1;k++){const a=b0+2*k;flip?idx.push(a,a+2,a+1,a+1,a+2,a+3):idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.userData.wear=w;if(!solid)g.userData.cloth=cloth;if(bare)g.userData.bare=open
  return put(st,g,o)
 }
 const api={rnd,parts,put,box,turn,tube,rod,ball,ring,sheet,
  // Everything made inside fn sits in a turned or shifted frame.
  within(o,fn){frames.push(o.isMatrix4?o:m4(o));fn(api);frames.pop();return api},
  geometry(){const g=mergeGeometries(parts);for(const p of parts)p.dispose();parts.length=0;return g},
  mesh(name='',both=false){const g=api.geometry(),o=new T.Mesh(g,skin(g,both));o.name=name;o.castShadow=o.receiveShadow=true;return o}
 }
 return api
}
export const group=(name,at,...kids)=>{const g=new T.Group();g.name=name;if(at)g.position.set(...at);if(kids.length)g.add(...kids);return g}
