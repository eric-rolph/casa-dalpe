// Structural audit of the supplied MP3s and cue sheets. No audio device,
// codec, network, browser, OS clock or generated media required.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {soundMap} from '../src/soundMap.js'
import {excerpt} from '../src/day/pathRecordings.js'

const dir=new URL('../public/assets/',import.meta.resolve('../src/soundMap.js'))
const file=name=>readFileSync(new URL(name,dir))
const wildlife=file('valle-recordings.txt').toString('utf8')
const foley=file('alpe-recordings.txt').toString('utf8')
const artists={robin:'Roberto Cirio',blackbird:'avduma',greatTit:'Roberto Cirio',owl:'marika abbà',
 buzzard:'marika abbà',wolf:"Sandrine D'Hooge",marmot:'Yves Bas',crickets:'dobroide'}

// These banks have an ID3v2 tag and a fixed-rate Info frame. Read the
// stored sample count, including encoder delay and padding. Count frames
// separately so a truncated final MP3 cannot inherit the original duration.
function read(name){
 const bytes=file(name)
 assert.equal(bytes.toString('ascii',0,3),'ID3',name)
 const first=10+bytes.subarray(6,10).reduce((n,a)=>128*n+a,0)
 const info=bytes.indexOf('Info',first)
 assert.ok(info>=first&&info<first+40,name)
 assert.equal(bytes.readUInt32BE(info+4),15,name)
 assert.equal(bytes.readUInt32BE(info+12),bytes.length-first,name)
 const count=bytes.readUInt32BE(info+8),padding=bytes.readUIntBE(info+141,3)
 let i=first,n=0,rate,unit
 while(i<bytes.length){
  const h=bytes.readUInt32BE(i),v=h>>>19&3,bit=h>>>12&15
  assert.equal(h>>>21,2047,name)
  assert.equal(h>>>17&3,1,name)
  assert.ok(v===3||v===2,name)
  const freq=[44100,48000,32000][h>>>10&3]/(v===3?1:2)
  const kbps=(v===3?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[bit]
  assert.ok(freq&&kbps&&(!rate||freq===rate),name)
  rate=freq;unit=v===3?1152:576
  i+=Math.floor(125*unit*kbps/rate)+(h>>>9&1)
  n++
 }
 assert.equal(i,bytes.length,name)
 assert.equal(n,1+count,name)
 return {name,rate,bytes,stereo:(bytes.readUInt32BE(first)>>>6&3)!==3,duration:(unit*count-(padding>>>12)-(padding&4095))/rate,tag:bytes.toString('utf8',0,first)}
}

export const recordings=new Map()
for(const name of readdirSync(dir).filter(f=>/^(valle|alpe)-.+\.mp3$/.test(f))){
 recordings.set(name,read(name))
}
const field=new Set(),slices=new Map(),licenses=new Set()
assert.match(wildlife,/CC BY 4\.0/)
assert.ok(wildlife.includes('https://creativecommons.org/licenses/by/4.0/'))
for(const block of wildlife.split(/\r?\n\r?\n/)){
 for(const [,name,species,from,end] of block.matchAll(/^(valle-(\w+)-\d\.mp3) · ([\d.]+) to ([\d.]+) seconds/gm)){
  const r=recordings.get(name),by=artists[species]
  assert.ok(by&&r&&!field.has(name),name)
  assert.ok(block.includes(by)&&r.tag.includes(by)&&r.tag.includes('CC BY 4.0'),name)
  assert.match(block,/https:\/\/(?:www\.inaturalist\.org\/observations|freesound\.org\/people)\//)
  assert.ok(Math.abs(r.duration-(end-from))<.05,name)
  assert.equal(r.rate,24000,name)
  field.add(name)
 }
}
assert.equal(field.size,13)
for(const [name,bytes] of Object.entries(excerpt)){
 const take='valle-'+name+'-1.mp3'
 assert.ok(field.has(take)&&Buffer.from(bytes,'base64').equals(recordings.get(take).bytes),take)
}
// Original workshop recordings credit their individual Signal Arcade takes.
const workshop='work_c4cbc9d35d'
const sourceTakes=new Set()
for(const block of foley.split(/\r?\n\r?\n/)){
 for(const [,id,from,end] of block.matchAll(/^(\w+\/\w+) +([\d.]+)–([\d.]+) s/gm)){
  assert.ok(!slices.has(id)&&Number(end)>Number(from),id)
  if(id.startsWith(workshop+'/')){
   assert.ok(block.startsWith('Signal Arcade · Workshop and kitchen · alpe-'+workshop+'.mp3'))
   const line=block.split(/\r?\n/).find(s=>s.startsWith(id+' '))
   const source=line?.split(' · ').at(-1)
   assert.match(source,/^ex_[a-z]+_0[1-3]$/)
   assert.ok(!sourceTakes.has(source),source)
   sourceTakes.add(source)
   const [offset,length,trim]=soundMap[workshop][id.split('/')[1]]
   assert.ok(Math.abs(+from-offset)<.00001&&Math.abs(+end-offset-length)<.00001,id)
   assert.ok(trim>0&&trim<=2,id)
   slices.set(id,false)
   continue
  }
  assert.match(block,/https:\/\/(?:opengameart\.org|freesound\.org)\//)
  const license=block.match(/^(CC0 1\.0|CC BY [34]\.0) · https:\/\/creativecommons\.org\//m)
  assert.ok(license,id);licenses.add(license[1])
  slices.set(id,false)
 }
}
assert.equal(sourceTakes.size,36)
let cuts=0
for(const [bank,row] of Object.entries(soundMap)){
 const r=recordings.get('alpe-'+bank+'.mp3')
 if(bank===workshop){
  assert.equal(r?.rate,48000,bank)
  assert.ok(r.stereo)
  assert.equal(createHash('sha256').update(r.bytes).digest('hex').slice(0,10),workshop.slice(5))
 }else assert.equal(r?.rate,32000,bank)
 let prior=0
 for(const [k,[offset,length]] of Object.entries(row)){
  const id=bank+'/'+k
  assert.equal(slices.get(id),false,id)
  assert.ok(offset>=prior&&length>0&&offset+length<=r.duration+.001,id)
  slices.set(id,true);prior=offset+length;cuts++
 }
}
assert.deepEqual([...slices].filter(([,used])=>!used),[])
assert.equal(recordings.size,field.size+Object.keys(soundMap).length)
console.log('Audio assets',recordings.size,'MP3s,',field.size,'field credits,',cuts,'bank cues,',Array.from(licenses).sort().join(', '))
