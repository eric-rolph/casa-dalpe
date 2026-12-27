// Import in the capture harness only. The function is self-contained so
// Playwright can evaluate distanceViews.toString() on a fresh ?review page.
// Use a disposable context for each comparison. No changes to the save,
// release bundle, input handlers or controls are needed for this switch.
export function distanceViews(game){
 const clock=game.journey,original=Object.getOwnPropertyDescriptor(clock,'now')
 const sky=game.find('the sky').material.uniforms
 const preset={
  arrival:{day:1,month:10,hour:10.5,at:0,light:'morning'},
  coffee:{day:1,month:10,hour:12.2,at:.34,light:'morning'},
  clear:{day:1,month:10,hour:13.5,at:.60,light:'morning'},
  blue:{day:1,month:10,hour:17.86565821213959,at:3,light:'blue'},
  night:{day:1,month:10,hour:19.03758946213956,at:4,light:'night'},
  dawn:{day:2,month:10,hour:7.2,at:0,light:'morning'},
  whiteout:{day:1,month:10,hour:10.5,at:0,light:'morning',whiteout:1}
 }
 // walk.place(x,z,yaw,pitch,feetY). Shots 1, 3, 4, 5 match tests/day.py.
 const places={
  brow:[22,41,.4766903476314137,-.2764112751288907],
  passage:[-1.6,6,.1,-.18],meadow:[13,-6,1.45,-.02],below:[-6,-21,3.35,.12],
  valley:[-1.2,-9.4,-.34,-.06],window:[2.25,-7.65,0,.035,0],
  lamp:[-4,-4,1.1071487177940904,-.2,-.75]
 }
 // Drive from the same journey tick as the wind, never a wall-clock delay.
 // Optional pinning holds a still frame. Leave it off to study movement.
 const tick=game.tick
 function release(){
  game.tick=tick
  Object.defineProperty(clock,'now',original)
 }
 function set(name,place,phase){
  release()
  if(!Object.hasOwn(preset,name))throw RangeError('Unknown study')
  if(place&&!Object.hasOwn(places,place))throw RangeError('Unknown position')
  if(phase!=null&&!(Number.isFinite(phase)&&phase>sky.clock.value))throw RangeError('Use a fresh page for an earlier phase')
  const now={...clock.now,whiteout:0,...preset[name]}
  Object.defineProperty(clock,'now',{configurable:true,enumerable:original.enumerable,value:now})
  if(place)game.walk.place(...places[place])
  if(phase!=null)game.tick=function(dt){
   const left=phase-sky.clock.value
   if(left>0)tick.call(game,Math.min(dt,left))
  }
 }
 return {places,preset,set,release,phase:()=>sky.clock.value}
}
