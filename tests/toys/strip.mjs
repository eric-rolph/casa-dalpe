// node tests/toys/strip.mjs <folder> [film ...]: the scenes of films.js as
// strips, painted without a browser. PHONE=1 upright with a thumb.
import {player,png,sheet} from './play.mjs'
import {films} from './films.js'
const [out,...names]=process.argv.slice(2),tall=!!process.env.PHONE
for(const name of names.length?names:Object.keys(films)){
 const P=await player({settle:.3,...(tall?{aspect:390/844,touch:true}:{})}),list=[];let every=0,n=0
 const W=+process.env.W||(tall?200:420),snap=()=>list.push(P.shot(W))
 P.watch(()=>{if(every&&n++%every===0)snap()})
 films[name](P,snap,k=>{every=k;n=0});png(out+'/'+name+(tall?'-phone':'')+'.png',sheet(list,tall?10:5));console.log(name,list.length)
}
process.exit(0)
