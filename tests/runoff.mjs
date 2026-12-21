import assert from 'node:assert/strict'
import {catchRain,irrigate} from '../src/runoff.js'
import {mature} from '../src/seedling.js'

function valley(runoff,Agutter=0,Bgutter=1){
 return {day:3,build:{Agutter,Bgutter},rainJar:0,patch:{sown:3,count:1,fruit:7},runoff}
}
const rain={rain:true}
for(const mode of ['garden','barrel',undefined]){
 const s=valley(mode)
 assert.equal(catchRain(s,{rain:false}),false)
 assert.equal(catchRain(s,rain),true)
 assert.equal(catchRain(s,rain),false)
 assert.equal(s.rainJar,mode==='garden'?0:1)
 assert.equal(mature(s.patch,0,3),false)
 assert.equal(mature(s.patch,0,4),mode==='garden')
 assert.equal(mature(s.patch,0,5),true)
}
const double=valley('garden',5,6)
delete double.patch
assert.equal(catchRain(double,rain),true)
assert.equal(double.rainJar,2)
double.patch={sown:3,count:1,fruit:7}
assert.equal(irrigate(double),true)
double.day++
assert.equal(irrigate(double),false)
assert.equal(catchRain(double,rain),true)
assert.equal(double.rainJar,3)
const start=valley('garden',0,0)
assert.equal(catchRain(start,rain),false)
assert.equal(irrigate(start),false)
console.log('PASS runoff, barrel capacity, one catch per day, rain before planting, old saves, slow crops')
