// Every decoded slice has a unique name and an attribution in the hosted game.
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {soundMap} from '../src/soundMap.js'
const asset=name=>new URL('../public/assets/alpe-'+name,import.meta.url)
const credits=readFileSync(asset('recordings.txt'),'utf8').split(/\r?\n/)
const names=new Set()
for(const [bank,sprites] of Object.entries(soundMap)){
 assert.ok(statSync(asset(bank+'.mp3')).size>0)
 let end=0
 for(const [name,[start,length]] of Object.entries(sprites)){
  assert.ok(!names.has(name),'Duplicate cue across banks '+name)
  names.add(name)
  assert.ok(start>=end&&length>0,'Invalid timing for '+name)
  end=start+length
  const cue=bank+'/'+name+' '
  assert.equal(credits.filter(line=>line.startsWith(cue)).length,1,cue)
 }
}
assert.equal(names.size,credits.filter(line=>/^\w+\/\w+\s/.test(line)).length)
console.log('PASS',names.size,'unique recorded cues in',Object.keys(soundMap).length,'banks')
