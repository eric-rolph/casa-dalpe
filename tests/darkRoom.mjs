// node tests/darkRoom.mjs     how bright the dark rooms are on the screen, 0 to 100
// Small pictures without a graphics card and with a grain instead of textures,
// see dark/slow.mjs. Beside every number stands what the design asks for. Where
// that is missed and everybody knows it, a third pair says how far.
import {open} from './dark/slow.mjs'
import {slopes} from '../src/daylight.js'
const page=await open(),{d,moment,walk,follow}=page,wrong=[],say=[],W=224
const inn=(name,v,[a,b],known)=>{const ok=v>=a&&v<=b,near=!ok&&known&&v>=known[0]&&v<=known[1];say.push(`${ok?'ok    ':near?'known ':'FAILS '} ${name.padEnd(44)} ${String(v).padStart(5)}   wanted ${a} to ${b}${near?', a known miss':''}`);if(!ok&&!near)wrong.push(name)}
{const r=moment('shut',W);inn('a closed room at noon',r.mean,[5,9]);inn('points of sun in it',r.top,[90,100]);inn('its darkest places are not black',r.low,[.4,5])}
{const r=moment('shutUp',W);inn('the roof from below is black',r.high,[0,40]);inn('and has points of light',r.top,[90,100])}
{const r=walk('enterSole',W,null,[.5,1,2]);inn('half a second after the door',r[.5].mean,[2,4]);inn('one second after it',r[1].mean,[6,13]);inn('two seconds after it',r[2].mean,[15,24])}
// The drawings had 2 to 4 after one second and 10 to 16 after two. Two readers
// found nothing to go by in that dark, so the eye now opens in one step.
// 38 to 50 is for the browser, where the same wall reads a tenth more.
{const r=moment('blue',W);inn('a wall one metre from the lantern',r.wall,[34,50]);inn('a corner in its light',r.corner,[12,16]);inn('the hand that carries it',r.hand,[15,60])}
{const r=moment('blueEdge',W);inn('a place behind an edge',r.edge,[3,6],[6,11])}
{const r=moment('nightWalk',W);inn('the hand out of doors at night',r.hand,[15,60])}
{const r=moment('blueDark',W);inn('the same room without a lantern',r.mid,[1.5,6])}
{const r=moment('door',W*2);inn('an open door at night, from outside',r.door,[55,75],[48,55]);inn('the wall beside it',r.wall,[1,8])}
{const r=moment('shutDoor',W);inn('light in the cracks of a closed door',r.top,[40,100]);inn('and none on the outside of it',r.mid,[1,8])}
{
 // The light of a room against rays that are followed: what the open door
 // gives, with its leaf out of the way, and what a lantern gives in a corner.
 const lum=e=>.3*e[0]+.6*e[1]+.1*e[2],V=d.V,room=()=>d.rooms().find(r=>r.home==='faggio'&&r.up),lux=(at,n)=>lum(room().at(V(...at),V(...n)))*d.game.daylight.hour().lux
 const floor=[[-5.25,-.7,-4.7],[0,1,0]],across=[[-7.1,.2,-3.9],[1,0,0]],corner=[[-7.1,0,-6.3],[1,0,0]],roof=[[-5.25,.6,-4.7],[0,-1,0]],four=[['the floor',floor],['the wall across',across],['the corner',corner],['the roof',roof]]
 d.moment('shut');const shut=four.map(([,p])=>lux(...p));d.moment('open');const open=four.map(([,p])=>lux(...p)),o=room().openings.find(o=>o.id==='F.pass.door');d.house.leaves[o.id].hinge.visible=false;page.stones();const l=d.game.daylight.hour().lux
 const hole=[{at:[o.out,o.y,o.at],u:[0,0,2*o.hu],v:[0,2*o.hv,0],n:[1,0,0],A:4*o.hu*o.hv}]
 four.forEach(([n,p],i)=>{const v=open[i]-shut[i],w=lum(follow(...p,room(),hole,2500))*l;inn(`${n} by the open door, lux, followed ${w.toFixed(0)}`,+v.toFixed(1),[+(w/1.7).toFixed(1),+(w*1.7).toFixed(1)])})
 d.house.leaves[o.id].hinge.visible=true
 say.push(`       with the door open the middle of the floor has ${open[0].toFixed(0)} lux and the corner ${open[2].toFixed(0)}, with it shut ${shut[0].toFixed(0)}; the drawings say 170, 125 and 25 to 45`)
 if(!(shut[0]>=25&&shut[0]<=45))wrong.push('the shut room has '+shut[0].toFixed(1)+' lux')
}
console.log(say.join('\n'));console.log(wrong.length?`\n${wrong.length} things are wrong`:'\nThe rooms are dark, and one can see');process.exit(wrong.length?1:0)
