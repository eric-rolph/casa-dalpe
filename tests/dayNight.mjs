// node tests/dayNight.mjs     night and save of the new entry, by their owner
import {world,check,done,drawer,go,onward,say} from './stub/day.mjs'
{
 const wrong=[],box=drawer(),w=world(null,{box}),KEY='casa-dalpe.journey.1',saved=()=>JSON.parse(box.m.get(KEY)||'null')
 go(w,4,1/30);if(box.m.size)wrong.push('a save is written before anything can have happened')
 go(w,3,1/30);if(!saved()?.walk||!saved().days)wrong.push('nothing is kept while the page is open')
 w.walk.place(13,-6,1.2,-.1);go(w,1,1/30);const before=saved().walk
 say('pagehide');const after=saved().walk;if(before.x===13||after.x!==13)wrong.push('the last place is not written when the page is left')
 // Somebody else may be looking at another page for a while.
 w.walk.place(9,7,0,0);say('visibilitychange');if(saved().walk.x===9)wrong.push('it is written although the page can be seen')
 if([...box.m.keys()].join()!==KEY)wrong.push('written: '+[...box.m.keys()])
 onward(w);w.journey.worked(30);go(w,500,1/30);if(w.journey.now.light!=='night')wrong.push('the day does not come to its night: '+w.journey.now.light)
 w.dispose();say('pagehide');check('the day goes on, and what there is of it is kept',wrong)
}
{
 const wrong=[],box=drawer(),w=world(null,{box}),sleep=()=>w.daily.emit('sleep')
 const lie=()=>w.hands.get('back seat').act()
 w.road.arrive()
 sleep();go(w,12,1/20)
 if(w.journey.now.day!==1)wrong.push('sleep away from a bed')
 lie();go(w,2,1/20);sleep();go(w,1.5,1/20);w.walk.stand();go(w,12,1/20)
 if(w.journey.now.day!==1)wrong.push('standing before dark must cancel')
 lie();go(w,2,1/20);sleep();sleep();go(w,24,1/20)
 sleep();go(w,23,1/20)
 if(w.journey.now.day!==2||!w.walk.seat||w.road.report().morning!==2)wrong.push('back seat, still one night')
 say('pagehide')
 const at={...w.walk.data}
 w.dispose()
 const b=world(null,{box});b.tick(0)
 if(b.journey.now.day!==2||b.road.arrive()||Math.hypot(at.x-b.walk.data.x,at.z-b.walk.data.z)>2.6)wrong.push('return to the car in the morning')
 b.dispose();check('sleep at will without changing the meal, hold or sky requirements',wrong)
}
done('The night holds')
