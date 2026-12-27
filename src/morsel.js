import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {sin,cos,PI,abs,sqrt,max,min}=Math,tau=2*PI
const V=(...v)=>new T.Vector3(...v)
const barley=0xf1c66a,cream=0xffe6ac,bark=0x774321,green=0x64852c
const berryColors={
 'Rose hips':0xd33e17,Blackberries:0x40204e,Sloes:0x4d5075,Elderberries:0x432147,Lingonberries:0xbf1635,
 Juniper:0x556981,'Hawthorn berries':0xb62927,'Rowan berries':0xd84412,'Wild strawberry':0xec283b,
 Bilberries:0x353e85,Raspberries:0xdd2250,Redcurrants:0xe22331,Cherries:0x9e1232,
 Barberries:0xcf2a1c,Crowberries:0x24202c,Gooseberries:0xa9b658,'Sea buckthorn':0xf08a1c
}
const herbs={
 'Mountain thyme':0x678a3a,'Winter savory':0x416626,Genepì:0xa9b29c,'Wild garlic':0x478429,Nettles:0x396d25,
 'Lady’s mantle':0x7d9f55,Sorrel:0x608736,'Meadow sage':0x6b8760,Sage:0x90a675,'Horse mint':0x6b8f68,
 Oregano:0x829538,Caraway:0x6f9448,Yarrow:0x7f9a60,Chives:0x439b36,Fiddleheads:0x67a133,
 'Red chicory':0xa72a53,'Winter leeks':0x80a14e,'Florence fennel':0x93b83e
}
const fungus={
 Porcini:0x965127,'Dried porcini':0x885530,Chanterelles:0xf6a429,'Hedgehog mushrooms':0xeeb169,
 'Oyster mushrooms':0xc2a88a,'Velvet shanks':0xb44e1b,Morels:0x986638,'Spring mushroom':0xe1c6a4,
 'Dryad’s saddle':0x9c6031,'Summer truffle':0x472d26,'Saffron milk caps':0xd97a35,'Golden chanterelles':0xed8817,Boletes:0xbc5226
}
const flowers={Dandelion:0xffc21c,Violets:0x884cd0,Elderflower:0xfff9d7,Primrose:0xffea70}
const skins={
 'Wild apple':0xbd9a3f,'Frosted apple':0xa0662f,'Briançon plums':0xf0b92f,Apple:0xdc2c1f,Lemon:0xf7d136,
 'Ribbed tomatoes':0xe9381b,'Golden carrots':0xf38119,'Striped beets':0xb12956,'Purple turnips':0xa04d93,
 'Breakfast radishes':0xdc173e,Aubergines:0x46204f,'Yellow peppers':0xffba12,'Striped courgettes':0x63932a,
 'Fluted pumpkins':0xed6415,Potato:0xb67737,Onion:0xd9903a
}

// Build one indexed mesh per ingredient. Microrelief, peel markings and
// cut faces use linear vertex colours, including when previewed offscreen.
export function morsel(r,itemName,parent,diameterMeters,cut=false){
 const name=itemName||'Apple',test=re=>re.test(name)
 const root=r.group([0,0,0],parent)
 root.name=name+(cut?' · prepared':' · fresh')
 const xyz=[],rgb=[],index=[],tint=new T.Color(),mix=new T.Color()
 let seed=137
 for(const ch of name)seed=Math.imul(seed,31)+ch.charCodeAt(0)
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tone=(a,b,t)=>tint.set(a).lerp(mix.set(b),t).getHex()
 const vertex=(x,y,z,c,value=1)=>{
   xyz.push(x,y,z)
   tint.set(c)
   rgb.push(tint.r*value,tint.g*value,tint.b*value)
   return xyz.length/3-1
 }
 function add(g,c,bump=0){
   const p=g.attributes.position,n=xyz.length/3
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
     vertex(x,y,z,c,1+bump*sin(42*x-33*z+5*y))
   }
   if(g.index){for(const j of g.index.array)index.push(n+j)}
   else for(let i=0;i<p.count;i++)index.push(n+i)
   g.dispose()
 }
 function block(c,x,y,z,w,h,d,radius,spin=0){
   add(new RoundedBoxGeometry(w,h,d,2,min(radius,.4*min(w,h,d))).rotateY(spin).translate(x,y,z),c,.078)
 }
 function thread(c,points,rad,count=12){
   add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),count,rad,6),c)
 }
 // A fluted, optionally tapered fruit or cap. Rings share a single pole
 // at either end so the dimple stays free of collapsed triangles.
 function oval(c,x,y,z,rx,ry,rz,opts={}){
   const {n=10,m=6,flutes=0,ripple=.07,taper=0,dent=0,angle=0,rough=0,shade}=opts
   const turn=cos(angle),lean=sin(angle)
   let prev=[]
   for(let j=0;j<=m;j++){
     const v=j*PI/m,h=-cos(v),w=sin(v),row=[]
     const pole=j===0||j===m
     for(let k=0;k<(pole?1:n);k++){
       const a=tau*k/n,s=sin(a),u=cos(a)
       const q=flutes?cos(a*flutes+.3*h):0
       const f=(1+rough*(rand()-.5)+q*ripple)*(1+taper*h)
       const dx=w*u*rx*f,dy=ry*(h-dent*max(0,h)**20)
       const color=shade?shade(a,h,q):c
       row.push(vertex(x+turn*dx-lean*dy,y+lean*dx+turn*dy,z+w*s*rz*f,color,
         (.89+.13*h+.12*rand())*(1+.23*q)))
     }
     if(j)for(let k=0;k<n;k++){
       const next=(k+1)%n,l=prev[k]??prev[0],r=prev[next]??prev[0],a=row[k]??row[0],b=row[next]??row[0]
       if(j>1)index.push(l,a,r)
       if(j<m)index.push(a,b,r)
     }
     prev=row
   }
 }
 function ring(c,x,y,z,radius,width){
   add(new T.TorusGeometry(radius,width,6,24).rotateX(PI/2).translate(x,y,z),c)
 }
 function blade(c,x,y,z,angle,len,width,up,crinkle=0){
   const f=cos(angle),g=sin(angle),pale=tone(c,0xfff19b,.43)
   let prev
   for(let i=0;i<=8;i++){
     const t=i/8,shape=.024+sin(PI*t)**.72
     const row=[]
     for(const u of [-1,-.78,-.055,0,.055,.78,1]){
       const across=u*width*shape*(1+crinkle*(i%2?-.14:.09)*abs(u))
       const a=t*len
       const h=up*t+width*(.42*shape+.18*abs(u)*shape+.13*sin(8*t)*u+(!u?.045:0))
       row.push(vertex(x+f*a-g*across,y+h,z+g*a+f*across,u?c:pale,.7+.32*t+.15*rand()))
     }
     if(prev)for(let k=0;k<6;k++)index.push(prev[k],prev[k+1],row[k],row[k],prev[k+1],row[k+1])
     prev=row
   }
 }
 function skinFruit(c){
   const pumpkin=test(/pumpkin/),tomato=test(/tomato/),plum=test(/plum/)
   const bulb=test(/beet|turnip|radish|Onion/),potato=test(/Potato/),lemon=test(/Lemon/)
   const long=test(/carrot|courgette|Aubergine/),carrot=test(/carrot/),radish=test(/radish/),turnip=test(/turnip/)
   const pepper=test(/pepper/),stripe=test(/courgette/),beet=test(/beet/)
   if(cut){
     const flesh=tomato?0xff6640:beet?0xdb4560:carrot||pumpkin?0xffa521:pepper||lemon?0xffdf65:plum?0xf4ae5a:cream
     // The rind wraps the rounded edge of a freshly cut medallion.
     const end=potato?.76:1
     oval(c,0,0,0,.49,.13,.47*end,{n:28,m:8,rough:.054,flutes:pumpkin?10:tomato?6:0})
     oval(flesh,0,.066,0,.456,.085,.436*end,{n:28,m:6})
     if(lemon||tomato||stripe||pepper){
       const n=lemon?9:tomato?4:5
       for(let j=0;j<n;j++){
         const a=tau*j/n
         thread(lemon?cream:tomato?0xf9ad62:0xf1d28a,[[0,.148,0],[.226*cos(a),.137,.226*sin(a)],[.412*cos(a),.108,.412*sin(a)]],.012,5)
         if(!lemon)for(let k=0;k<3;k++){
           const b=a+.27+.22*k,d=.27+.04*sin(j+k)
           oval(cream,d*cos(b),.13,.98*d*sin(b),.034,.014,.019,{n:7,m:4})
         }
       }
     }else if(bulb||carrot){
       for(let i=1;i<=3;i++)ring(beet?0xffd2b0:carrot?0xff7620:0xd5b780,0,.151-.004*i*i,0,.11*i,.012)
     }else if(!long&&!pumpkin&&!potato){
       for(let i=0;i<3;i++)oval(bark,.098*cos(i*tau/3),.154,.095*sin(i*tau/3),.039,.015,.023)
     }else for(let i=0;i<14;i++){
       const a=i*2.4,d=.37*sqrt(i/14)
       oval(barley,d*cos(a),.147-.023*i/14,d*sin(a)*end,.023,.009,.017,{n:6,m:4})
     }
     return
   }
   const height=long?.57:potato||pumpkin||tomato?.345:pepper?.445:.42
   const width=long?carrot?.133:.224:potato?.512:.438
   const angle=long?-1.19:lemon?-.92:0
   const f=long?height*.97:height*.83
   const tip=[-sin(angle)*f,cos(angle)*f,0]
   oval(c,0,0,0,width,height,potato?.323:width*.97,{
     n:32,m:18,dent:long||lemon||potato?0:.23,taper:carrot?.68:test(/Aubergine/)?-.39:bulb?-.12:tomato?0:.09,
     angle,flutes:pumpkin?10:tomato?7:pepper?4:stripe?9:bulb?12:0,
     rough:potato?.126:.047,ripple:pepper?.134:pumpkin?.108:bulb?.025:.052,
     shade:(a,h,q)=>{
       if(radish||turnip)return tone(c,0xf8ecd6,min(1,max(0,(-h+.08)*3)))
       if(stripe)return q>.6?0xcad869:c
       if(plum||lemon||tomato)return tone(c,0xffb32f,.13+.13*sin(a+.31))
       return tone(c,0xffb930,.11+.095*cos(2*a+2*h))
     }
   })
   if(potato){
     for(let i=0;i<9;i++){
       const a=i*2.4,h=.51*sin(i*3.9)
       oval(0x754322,.51*sqrt(1-h*h)*cos(a),.343*h,.321*sqrt(1-h*h)*sin(a),.024,.016,.021)
     }
   }else if(bulb||carrot){
     const color=beet?0x964258:green
     for(let i=0;i<4;i++)blade(color,...tip,(i-1.4)*1.04,.182+.028*i,.046,.125+.021*i,carrot?1:0)
     if(!carrot)thread(cream,[-1,-1.08,-1.24].map((v,i)=>[.027*i,height*v,.018*sin(i)]),.013,7)
   }else if(!lemon){
     const [x,y,z]=tip
     thread(pumpkin?0x64702e:bark,[tip,[x+.033,y+.073,z],[x+.071,y+.182,z-.017]],pumpkin?.043:.019)
     const n=tomato||pepper||long?6:1
     for(let j=0;j<n;j++)blade(j%2?0x517e24:green,x,y+.07,z,j*tau/n+.13,n===1?.309:.208,n===1?.097:.043,n===1?.048:-.061)
   }
 }
 function berry(c){
   const raspberry=test(/Rasp|Black/),strawberry=test(/strawberry/),cherry=test(/Cherries/)
   const n=cut?1:cherry?2:strawberry||raspberry?3:7
   const R=cut?.39:cherry?.244:n===3?.211:.145
   for(let j=0;j<n;j++){
     const a=j*tau/(n===7?6:n)+.5,spread=n===1||j===6?0:n===7?.285:.238
     const x=spread*cos(a),z=spread*sin(a),y=j===6?.088:0
     if(raspberry){
       oval(c,x,y,z,R*.87,R*.95,R*.87,{n:8})
       for(let k=0;k<32;k++){
         const h=2*(k+.5)/32-1,d=R*.79*sqrt(1-h*h)
         oval(tone(c,0xffbdd9,.037*rand()),x+d*cos(2.4*k),y+h*R*.853,z+d*sin(2.4*k),R*.288,R*.292,R*.288,{m:4,n:6})
       }
     }else{
       oval(c,x,y,z,R,strawberry?1.19*R:R,R,{n:14,m:10,taper:strawberry?.35:0,dent:.09})
       if(strawberry)for(let k=0;k<22;k++){
         const h=2*(k+.5)/22-1,d=R*(1+.35*h)*sqrt(1-h*h)
         oval(0xffce76,x+d*cos(2.4*k),y+h*R*1.18,z+d*sin(2.4*k),R*.067,R*.088,R*.067,{n:5,m:3})
       }
       if(!cherry)oval(0x461a22,x,y+R*.95,z,.12*R,.038*R,.12*R,{n:6,m:4})
     }
     if(strawberry||raspberry)for(let k=0;k<3;k++)blade(green,x,y+R*.97,z,k*tau/3+a,R*.67,R*.18,-R*.124)
     if(cherry&&!cut)thread(green,[[x,y+.21,z],[x*.81,.389,z*.88],[0,.578,0]],.011)
   }
   if(!cut&&!raspberry&&!strawberry)blade(green,0,cherry?.57:.202,0,.31,.322,.093,.052,1)
 }
 function mushroom(c){
   const morel=test(/Morels/),fan=test(/Oyster|Dryad/),gold=test(/hanterell/),truffle=test(/truffle/),milk=test(/milk cap/)
   const speckled=fan||test(/Hedgehog|Dried/)
   if(truffle){
     oval(c,0,0,0,.44,.315,.395,{n:22,m:14,rough:.175,flutes:6})
     for(let i=0;i<39;i++){
       const a=i*2.4,h=i/39,d=sqrt(1-h*h)
       oval(c,.42*d*cos(a),.29*h,.368*d*sin(a),.064,.042,.061,{n:7,m:5})
     }
     return
   }
   // A longitudinal slice lies flat, showing the pale gill line.
   if(cut){
     oval(cream,0,.045,.154,.163,.064,.286,{taper:.22})
     oval(c,0,.045,-.113,.49,.088,.221,{n:22,m:10,rough:.074})
     oval(gold?0xffc655:cream,0,.098,-.11,.432,.067,.169,{n:20,m:7})
     for(let i=-4;i<=4;i++)oval(0xce985a,.086*i,.131,-.021,.013,.009,.036,{n:6,m:4})
     return
   }
   const height=morel?.43:.409
   oval(gold?0xffbe44:0xf6d5a0,0,.245,0,fan?.105:.163,.248,.142,{taper:-.29,angle:.11,rough:.09,n:16,m:12})
   if(morel){
     oval(c,0,.67,0,.277,.422,.266,{taper:-.23,flutes:8,n:24,m:14})
     for(let i=0;i<54;i++){
       const a=i*2.4,h=(i+.5)/27-1,d=.266*sqrt(1-h*h)*(1-.23*h)
       oval(0x513220,d*cos(a),.67+h*.414,d*sin(a),.043,.058,.043,{n:6,m:5})
     }
   }else{
     const w=fan?.32:.43,d=fan?.29:.417
     oval(gold?0xffd45a:0xf1d199,0,height,0,w,.123,d,{n:32,m:12,flutes:16,ripple:.024})
     oval(c,0,height+.061,0,w*1.03,gold?.114:fan?.129:.219,d*1.03,
       {n:32,m:15,flutes:gold?7:fan?5:0,rough:.064,ripple:gold?.114:.057,dent:gold?.88:milk?.62:0,taper:gold?.19:-.18,
        shade:milk?(a,h)=>h>.1&&sin(24*Math.acos(min(1,h)))>.25?0xb9602a:c:undefined})
     for(let i=0;i<24;i++){
       const a=tau*i/24
       thread(gold?0xe58b23:0xbd8c51,[[.091*cos(a),.331,.091*sin(a)],[.22*cos(a),.312,.21*sin(a)],[w*.928*cos(a),.374,d*.928*sin(a)]],.006,5)
     }
     if(speckled)for(let i=0;i<22;i++){
       const a=i*2.4,p=.866*sqrt(i/22)
       oval(0x693e1c,w*p*cos(a),height+.06+(fan?.129:.219)*sqrt(1-p*p),d*p*sin(a),.024,.009,.018,{n:7,m:4})
     }
   }
 }
 function sprig(c){
   if(test(/Chives|leeks/)){
     for(let i=0;i<(cut?4:9);i++){
       const a=i*2.4
       if(cut){
         const x=.224*cos(a),z=.224*sin(a)
         ring(c,x,.045,z,.109,.045)
         ring(0xbfdb76,x,.071,z,.111,.027)
       }else{
         const z=(i-4)*.05
         thread(c,[[-.49,.004,z*.43],[-.17,.062,z*.82],[.17,.061+.021*i,z],[.45+.051*sin(a),.039+.019*i,z*1.114]],.029)
         thread(cream,[[-.49,.004,z*.43],[-.38,.024,z*.62],[-.26,.05,z*.73]],.03,6)
       }
     }
     return
   }
   if(test(/Fiddleheads/)){
     for(let i=0;i<(cut?1:3);i++){
       const z=.26*i,points=[]
       for(let j=0;j<=24;j++){
         const angle=2.62+j*.412,d=.221-.0079*j
         points.push([d*cos(angle)+.17,d*sin(angle)+.16,z])
       }
       points.unshift([-.48,0,z-.06],[-.236,.098,z])
       thread(c,points,.032,40)
     }
     return
   }
   if(test(/chicory|Florence/)){
     const n=cut?4:10
     oval(cream,0,.151,0,.241,.161,.246)
     for(let i=0;i<n;i++){
       const a=i*2.4
       blade(c,.135*cos(a),.127,.135*sin(a),a,i<6?.31:.151,.189,i<6?.28:.414,1)
     }
     return
   }
   const small=test(/thyme|savory|fennel|Oregano|Genepì|Caraway|Yarrow/),long=test(/garlic|Sage|sage/)
   const branches=cut?1:small?3:2
   for(let k=0;k<branches;k++){
     const a=(k-(branches-1)/2)*.52,dx=cos(a),dz=sin(a)
     thread(tone(c,barley,.33),[[0,.014,0],[.365*dx,.043,.36*dz],[.727*dx,.089,.727*dz]],small?.009:.014)
     const n=cut?2:small?5:3
     for(let i=0;i<n;i++)for(let sign of [-1,1]){
       const d=.117+.514*(i+1)/(n+1)+.02*sign
       const len=(small?.192:long?.38:.31)*(1.05-i*.064)
       const tint=tone(c,0xc5e34b,.23*rand())
       blade(tint,d*dx,.009+d*.117,d*dz,a+sign*(.98+rand()*.31),len,len*(long?.167:.32),.04+.079*rand(),1)
     }
     blade(tone(c,0xc5e34b,.18),.695*dx,.087,.695*dz,a,.203,.051,.085,1)
   }
 }
 function blossom(c){
   const dandelion=test(/Dandelion/),elder=test(/Elderflower/)
   const count=cut?1:elder?6:dandelion?1:3
   for(let j=0;j<count;j++){
     const x=count===1?0:.292*cos(j*tau/count),z=count===1?0:.292*sin(j*tau/count)
     const rad=elder?.14:count===1?.4:.228,n=dandelion?22:5
     const y=.037*j
     if(!cut)thread(green,[[0,-.119,0],[x*.81,-.067,z*.81],[x,y,z]],.011,7)
     for(let i=0;i<n;i++){
       const a=tau*i/n+.34*j
       const petal=tone(c,0xfff7c1,.095*rand())
       blade(petal,x,y,z,a,rad,dandelion?.05:.36*rad,.066)
     }
     oval(0xf3a822,x,y+.022,z,rad*.31,.045,rad*.31)
     for(let i=0;i<6;i++)oval(0xffd346,x+rad*.19*cos(i*tau/6),y+.064,z+rad*.19*sin(i*tau/6),.015,.015,.015,{n:6,m:4})
   }
 }
 function nuts(){
   const pine=test(/pine/),chestnut=test(/Chestnut/)
   // Seeds of the stone pine, thick shelled, without a wing.
   if(pine){
     for(let k=0;k<(cut?7:12);k++){
       const a=k*2.4,d=.125*sqrt(k)*(cut?1.15:1),y=.1+(cut?0:max(0,.17-.05*k))
       oval(cut?0xf6e6bd:k%3?0x8a5a34:0x6c4226,d*cos(a),y,d*sin(a),.112,.08,.15,{n:12,m:8,taper:.12,angle:.4*sin(k*3),rough:cut?.03:.05})
     }
     return
   }
   const n=cut?2:3
   for(let k=0;k<n;k++){
     const a=tau*k/n+.439,x=.239*cos(a),z=.239*sin(a)
     if(cut){
       oval(0xc78338,x,.06,z,.226,.088,.184,{taper:.23,rough:.102})
       oval(cream,x,.109,z,.197,.052,.147,{rough:.088})
     }else{
       oval(chestnut?0x843916:0xa95921,x,.17,z,.212,.227,.196,{taper:-.294,n:20,m:12,flutes:12,ripple:.01})
       oval(0xe4b76c,x,.035,z,.199,.081,.178,{n:18,m:7})
       oval(bark,x+.016,.39,z,.022,.034,.021)
     }
   }
 }
 function cheese(){
   if(cut){
     for(let j=0;j<4;j++)block(j%2?cream:0xffdb76,.232*cos(2.4*j),.037*j,.23*sin(2.4*j),.296,.179,.241,.023,j*.46)
     return
   }
   const wedge=(c,r0,r1)=>{
     const shape=new T.Shape()
     for(let i=0;i<=14;i++){
       const a=(i-7)*.075
       shape[i?'lineTo':'moveTo'](r1*sin(a),r1*cos(a))
     }
     for(let i=14;i>=0;i--){
       const a=(i-7)*.075
       shape.lineTo(r0*sin(a),r0*cos(a))
     }
     shape.closePath()
     add(new T.ExtrudeGeometry(shape,{depth:.332,bevelThickness:.012,bevelSize:.011,bevelSegments:2}).rotateX(-PI/2),c,.042)
   }
   wedge(0xffdf86,.065,.854)
   wedge(0xc46b22,.864,.925)
   for(let k=0;k<19;k++){
     const a=.876*(rand()-.5),d=.19+.604*rand()
     const rad=.015+.025*rand()
     oval(0xd7993b,d*sin(a),.345,-d*cos(a),rad,.006,rad*.79,{n:8,m:4})
   }
 }
 function bread(){
   if(cut){
     for(let i=0;i<3;i++){
       const a=i*tau/3+.3,x=.258*cos(a),z=.258*sin(a)
       block(0x9d501f,x,.097,z,.394,.184,.277,.04,a)
       block(0xeab673,x,.131,z,.333,.153,.238,.03,a)
     }
     return
   }
   block(0x91411c,0,.132,0,.907,.264,.633,.116)
   block(0xd89958,0,.207,0,.823,.149,.542,.064)
   for(let j=0;j<32;j++){
     const d=sqrt(j/32),a=j*2.4
     oval(j%3?0x8b5025:barley,.393*d*cos(a),.282,.242*d*sin(a),.017+.017*rand(),.01,.013,{m:4,n:6})
   }
 }
 function staples(){
   if(test(/Toma|cheese/i))return cheese()
   if(test(/bread|Rye/i))return bread()
   if(name==='Butter'){
     for(let j=0;j<(cut?3:2);j++){
       block(0xffdd73,.076*j,.216*j,.103*j,.77,.214,.38,.037,.183*j)
       block(0xffec8b,.076*j,.101+.216*j,.103*j,.716,.025,.362,.018,.183*j)
     }
   }else if(name==='Egg'){
     if(cut){
       oval(0xfff3de,0,.043,0,.49,.097,.367,{n:20,m:10,rough:.076})
       oval(0xf7a51b,.021,.128,-.024,.19,.109,.171,{n:18,m:10})
     }else{
       oval(0xeeb991,0,.393,0,.326,.437,.315,{n:24,m:14,taper:.16,angle:.87})
       for(let k=0;k<29;k++){
         const a=k*2.4,h=(k+.5)/14.5-1,d=sqrt(1-h*h)*(1+.16*h),x=.327*d*cos(a),y=.436*h
         oval(0xb67545,x*cos(.87)-y*sin(.87),.393+x*sin(.87)+y*cos(.87),.316*d*sin(a),.011,.012,.01,{n:5,m:3})
       }
     }
   }else if(name==='Honey'||name==='Milk'){
     const honey=name==='Honey',c=honey?0xed9318:0xfffaeb
     // In the prep bowl, a lifted drop. On the finished plate, a glossy
     // zigzag of honey or a shallow ripple of cream.
     if(!cut){
       oval(c,0,.376,0,.319,.42,.308,{n:24,m:16,taper:-.65,flutes:3,ripple:.019})
       oval(honey?0xffd363:0xffffff,.122,.431,.249,.042,.093,.015,{angle:.33})
     }else if(honey){
       const line=[]
       for(let j=0;j<=32;j++)line.push([.342*sin(j*.467),.04+.009*sin(j*.28),.397-j*.025])
       thread(c,line,.043,52)
       for(const [x,y,z] of [line[0],line.at(-1)])oval(c,x,y,z,.064,.05,.057)
     }else{
       oval(c,0,.047,0,.465,.099,.398,{n:22,m:9,flutes:5,ripple:.08})
       ring(0xfff2c9,0,.139,0,.192,.014)
       for(let k=0;k<4;k++)oval(c,.175*cos(k),.111,.17*sin(k),.045,.053,.051)
     }
   }else if(name==='Pasta'){
     for(let i=0;i<(cut?2:5);i++){
       const noodle=[]
       for(let k=0;k<=21;k++){
         const a=tau*k/22+2.4*i,d=.334+.047*sin(a*3+i)
         noodle.push(V(d*cos(a),i*.067+.051*sin(a*2+i*1.37),d*sin(a)))
       }
       add(new T.TubeGeometry(new T.CatmullRomCurve3(noodle),28,.044,7),i%2?0xffdc7c:0xe6ac38,.054)
     }
   }else{
     const beans=test(/Beans|Borlotti/)
     const count=beans?cut?2:8:cut?6:27
     if(!beans&&!cut)oval(name==='Rice'?cream:0xcc9856,0,0,0,.403,.209,.352,{n:24,m:10,rough:.139})
     for(let i=0;i<count;i++){
       const a=i*2.4,d=.371*sqrt(i/count)
       const x=d*cos(a),y=(beans?.169:.218)*sqrt(1-i/count),z=d*sin(a)
       if(beans){
         oval(i%3?0x993c24:0xc47158,x,y,z,.166,.088,.097,{n:12,m:6})
         oval(cream,x+.018,y+.08,z,.068,.011,.024)
       }else{
         oval(name==='Rice'?cream:i%2?0xd29a57:barley,x,y,z,.092,.033,.044,{n:7,m:4,angle:.28*sin(a)})
       }
     }
   }
 }
 if(berryColors[name])berry(berryColors[name])
 else if(herbs[name])sprig(herbs[name])
 else if(fungus[name])mushroom(fungus[name])
 else if(flowers[name])blossom(flowers[name])
 else if(skins[name])skinFruit(skins[name])
 else if(test(/nut|mast/i))nuts()
 else staples()

 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 geometry.computeBoundingBox()
 const bounds=geometry.boundingBox,center=bounds.getCenter(V()),extent=bounds.getSize(V())
 const scale=diameterMeters/max(extent.x,extent.y,extent.z)
 geometry.translate(-center.x,-bounds.min.y,-center.z)
 geometry.scale(scale,scale,scale)
 const gloss=test(/berr|currant|Cherries|Honey|Milk|Apple|tomato|plum|Aubergine|Egg/)
 const mat=r.mat(0xffffff,{vertexColors:true,roughness:gloss?.34:cut?.58:.69,side:T.DoubleSide})
 r.mesh(geometry,mat,[0,0,0],root)
 return root
}
