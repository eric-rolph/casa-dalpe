// The small trees of the trail keep their place, their wood and their species.
import assert from 'node:assert/strict'
import {timber,trailTrees,standing} from '../src/alberi.js'
import {gatheringSites,treeFeet,ground} from '../src/landscape.js'
import {growing} from '../src/life.js'

const fruit={cherry:/^Cherries/,hazel:/^Hazelnuts/,hawthorn:/^Hawthorn/,apple:/apple$/,blackthorn:/^Sloes/,rowan:/^Rowan/,elder:/^Elder/,brigantina:/^Briançon/}
const woody=Object.values(fruit)
for(const [season,row] of growing.entries())for(const [i,name] of row.entries()){
 const tree=woody.findIndex(r=>r.test(name))
 if(tree>=0)assert.equal(standing[i],Object.keys(fruit)[tree],name+' has no tree in season '+season)
}
for(const [i,kind] of Object.entries(standing))assert(growing.some(row=>fruit[kind].test(row[i])),kind+' never bears')
const plant=()=>Object.keys(standing).map(i=>timber(+i,treeFeet[i],gatheringSites[i],ground)),trees=plant()
assert.deepEqual(plant(),trees)
const {mesh,season}=trailTrees(trees,{value:0}),count=[]
for(let k=0;k<4;k++){
 season(k)
 const {attributes,index}=mesh.geometry
 for(const a of Object.values(attributes)){assert.equal(a.count,attributes.position.count);assert(a.array.every(Number.isFinite))}
 assert(index.array.every(n=>n<attributes.position.count))
 count.push(index.count/3)
}
// Bare wood in winter, except for catkins, haws and rowan berries.
assert([0,2,3].every(k=>count[1]<count[k]*.4),count.join())
assert(Math.max(...count)<260000,count.join())
console.log('PASS',trees.length,'trees, triangles by season',count.join(' '))
