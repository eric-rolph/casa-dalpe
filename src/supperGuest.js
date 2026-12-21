import * as T from 'three'
import {broths,suppers} from './seedling.js'
import {visitors} from './life.js'

const {PI,cos,sin}=Math
// Each neighbor recognizes something different in the same bowl.
const memories=[
 ['We saved the hard ends of the loaf for tomato soup. I always wanted a corner.',
  'The best thyme grows just above my chestnut trees. I can smell it on these carrots.',
  'I dry my beans on a sheet by the stove. They go so well with bitter leaves.',
  'I used to hide the last bit of toma under the rye for my little sister.',
  'My apron still has a beet stain from the first time I made this.',
  'My mother fried the sage until it crackled before she put it on the turnips.',
  'You kept the radish greens! My grandmother always saved those for broth.',
  'That smoky aubergine takes me back to the last fire of the harvest.',
  'I can still smell the peppers roasting on the steps of the old bakehouse.',
  'I grow mint beside the tap. A sprig for the courgettes each time I fetch water.',
  'I know those chestnuts. The little ones are the sweetest with pumpkin.',
  'A wedge of lemon with the fennel. I’ll remember that.',
  'Leek and barley was our supper every night of the chestnut harvest.'],
 ['You’ve got the bread just right. My father liked a little crunch with his tomatoes.',
  'We used to tuck thyme in our pockets. I could smell it all day up on the roof.',
  'I traded a stool for a sack of beans once. Best deal I ever made.',
  'Rye and toma! They brought this up to us in a pail when we laid the ridge.',
  'I carved my first spoon for beet soup. It’s still pink.',
  'I came in for the smell of sage. Save me another piece of turnip.',
  'I’ve thrown away enough radish tops to feed a roofing crew.',
  'That’s a good smoky stew. Did you roast the aubergine right on the coals?',
  'We’d thread peppers on a string and hang them from the workshop rafters.',
  'My boy won’t touch a courgette until you put mint on it.',
  'I once made a cart just to bring one pumpkin home from the fair.',
  'That fennel smells just like the path up to the timber yard.',
  'Barley and leeks. I reckon I could lift another beam after this.'],
 ['There’s a tomato in my garden that only ripens against a warm stone wall.',
  'That’s the thyme from the upper path. The bees found it before we did.',
  'I love how the beans soften the bite of the red chicory.',
  'We used to take rye and toma on every summer plant survey.',
  'Look how the beet turns the cream pink. I’d love that color in my sketchbook.',
  'Rub a sage leaf between your fingers. That’s the scent rising off the turnips.',
  'Most people leave the radish tops behind. My favorite part is in this bowl.',
  'The flower on an aubergine is a little violet star. Have you seen one?',
  'I saved a handful of yellow pepper seeds for next spring. Now I’m glad I did.',
  'You found the mint! A few leaves wake up a whole pot of courgettes.',
  'The chestnut trees up by the bend are older than either house.',
  'Those little fennel fronds taste so bright with lemon.',
  'I leave one leek to flower. The bees love that great pale globe.']
]
const recipe=s=>suppers.indexOf(s.supper)
export function supperLine(s,index){
 return memories[index]?.[recipe(s)]||'I’m glad you kept a place for me.'
}

export function supperGuest(r,kit,topping){
 const {state:s,scene,layer,root,game}=r
 const index=(s.bowls||0)%3,who=visitors[index][0],line=supperLine(s,index)
 const id=recipe(s),k=kit(root)
 const visit=scene.userData.breadVisit={slide:0,seconds:-1,soup:true}
 game.props.sharing=index
 const {second}=game.places.fire
 second.visible=false
 r.cleanup(()=>{second.visible=s.bowlsDay!==s.day})
 r.cleanup(()=>{delete game.props.sharing;delete scene.userData.breadVisit})
 r.hide(scene.getObjectByName('Old notebook'))
 root.position.set(5.26,.883,6.02);root.rotation.y=PI
 r.view([.324,.539,.696],[.032,.095,-.055],43,root,.001)
 r.light([-.23,.52,.31],.5,1.56)
 const start=[.065,0,.133],end=[.050,0,-.218]
 const bowl=r.group(start),glaze=0x527571,cream=0xffebb9
 // A low saucer under the green crock catches drips from its rolled lip.
 k.batch(bowl,({pot,put,oval})=>{
   pot(glaze,0,0,0,.15,.02,.64)
   pot(glaze,0,0,.0006,.13,.1004,.53)
   const ring=(c,y,a,w)=>put(new T.TorusGeometry(a,w,8,72),c,[0,y,0],[PI/2,0,0])
   ring(cream,.02,.144,.0014)
   ring(cream,.101,.1245,.0022)
   ring(0xe6b16d,.094,.1274,.0013)
   for(let i=0;i<32;i++){
     const a=PI*i/16
     oval(cream,[.126*cos(a),.088,.126*sin(a)],[.0026,.0031,.0026],[],7)
   }
 })
 const broth=r.mat(broths[id]??0x9c592b,{roughness:.23})
 r.mesh(new T.CylinderGeometry(.117,.091,.032,72),broth,[0,.076,0],bowl)
 const herbs=k.group([0,.092,0],bowl)
 herbs.scale.setScalar(.48)
 if(id>=0)topping(k,herbs,id)
 // The spoon lies on a folded cloth on the side away from the guest's cup.
 const cloth=k.group([.257,0,-.273],root)
 cloth.rotation.y=.21
 k.batch(cloth,({box})=>{
   box(0xd8b777,[0,.004,0],[.122,.008,.286],[],.003)
   for(const z of [-.119,-.11,.11,.119])
    box(0xa13a28,[0,.0082,z],[.121,.0007,.004],[],.0003)
 })
 const spoon=k.group([0,0,0],root)
 k.batch(spoon,({oval,bar})=>{
   oval(0x925425,[0,0,0],[.025,.009,.037],[],20)
   oval(0x6b331a,[0,.007,0],[.019,.003,.028],[],20)
   bar(0xa46732,[0,-.001,.021],[0,-.001,.179],.006,.0085,16)
   oval(0xc37d3d,[0,-.001,.178],[.011,.008,.016])
 })
 const taste=r.sphere(broth,[0,.009,0],[.019,.004,.027],spoon)
 const rest=cloth.localToWorld(new T.Vector3(0,.017,.084))
 root.worldToLocal(rest)
 const dip=new T.Vector3(.085,.079,-.259)
 let scooped=false,down=false
 // The head supplies a moving lip target. Return the grip on the same spoon
 // so the mitten follows the handle throughout the dip, sip and return.
 visit.taste=(time,lips)=>{
   const ease=(a,b)=>T.MathUtils.smoothstep(time,a,b)
   const grab=ease(1.18,1.85)-ease(4.75,5.49)
   const scoop=ease(1.85,2.55),sip=ease(2.55,3.35),set=ease(3.79,4.75)
   const tip=ease(3.3,3.69)-ease(3.72,4.05)
   spoon.position.lerpVectors(rest,dip,scoop)
   if(sip)spoon.position.lerp(root.worldToLocal(lips),sip)
   spoon.position.lerp(rest,set)
   spoon.position.y+=.116*sin(PI*scoop)+.033*sin(PI*sip)+.087*sin(PI*set)
   spoon.rotation.set((-.44*scoop+.63*sip+.1*tip)*(1-set),
     .21-PI-(1.68*scoop+.15*sip)*(1-set),0,'YXZ')
   taste.visible=time>2.49&&time<3.7
   taste.scale.y=.004*(1-tip)
   if(time>2.54&&!scooped){scooped=true;r.sound('stir',.27)}
   if(time>4.74&&!down){down=true;r.sound('wood',.15)}
   if(grab>0)return {grip:spoon.localToWorld(new T.Vector3(0,.037,.138)),grab,
     raise:sip*(1-set)}
 }
 visit.taste(-1)
 const steam=r.mesh(new T.PlaneGeometry(.234,.21),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{age:{value:0}},
   vertexShader:`varying vec2 st;
   void main(){
     st=uv;
     vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
     p.xy+=position.xy;
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`varying vec2 st; uniform float age;
   void main(){
     float y=st.y,a=0.;
     for(int i=0;i<4;i++){
       float f=float(i),t=age*1.8+f*2.7;
       float d=st.x-.31-f*.12+.043*sin(t-7.*y)+.08*y*sin(2.*t-11.*y);
       float w=d/(.014+.09*y);
       a+=exp(-w*w)*(.62+.38*cos(t-9.*y));
     }
     float fade=smoothstep(.01,.18,y)*(1.-smoothstep(.14,.97,y));
     gl_FragColor=vec4(1.,.94,.83,.22*a*fade);
   }`
 }),[0,.195,0],bowl)
 steam.castShadow=steam.receiveShadow=false
 r.update(t=>{steam.material.uniforms.age.value=t})
 let served=false
 r.total=1
 r.detailStatus=()=>({visitor:index,guest:who,supper:s.supper,served,supperTime:visit.seconds,secondAtHearth:second.visible})
 r.step({mode:'place',from:[start[0],.08,start[2]],to:[end[0],.08,end[2]],
   hint:'Slide the bowl across to '+who,fx:'bowl',
   move(t,d){
     visit.slide=t
     const x=T.MathUtils.lerp(start[0],end[0],t)+(d?.x||0)
     const z=T.MathUtils.lerp(start[2],end[2],t)+(d?.z||0)
     bowl.position.set(T.MathUtils.clamp(x,-.045,.075),0,T.MathUtils.clamp(z,-.242,.29))
     herbs.rotation.y=-.12*t
   },
   done(){
     r.earn(index)
     r.hint('Supper with '+who)
     r.view([.71,.555,.64],[-.195,.27,-.62],44,root,1.22)
     r.tween(5.55,u=>{
       visit.seconds=5.55*u
       const pull=T.MathUtils.smoothstep(visit.seconds,.8,1.19)
       // Leave a little more room below Aldo's broad checked sleeve.
       bowl.position.set(end[0]-.018*pull,0,end[2]-(index===1?.031:.041)*pull)
       bowl.rotation.y=.075*pull
       herbs.rotation.y=-.12+.044*sin(visit.seconds*7)*Math.exp(-2*visit.seconds)
     })
     r.tween(1.23,null,()=>{
       served=true
       layer.classList.add('byTheTable')
       layer.querySelector('small').textContent=who+'  ·  '+s.supper
       layer.querySelector('h2').textContent='A first spoonful'
       r.tween(3.08,null,()=>{
         const text=layer.querySelector('h2')
         text.textContent='“'+line+'”'
         text.animate([{opacity:0},{opacity:1}],{duration:380})
       })
       r.hint('')
       const finish=r.finish
       r.finish=()=>finish(index)
       r.linger()
     })
   }})
}
