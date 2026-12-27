// Run without a browser, a builder or branch history. When integrating onto a
// different parent, WORKSHOP_BASE is a separate, untouched copy of that parent.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync,realpathSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=fileURLToPath(new URL('../../',import.meta.url))
const source=(dir,p)=>readFileSync(join(dir,p),'utf8').replace(/\r\n/g,'\n')
const digest=(dir,paths)=>{
 const h=createHash('sha256')
 for(const p of paths)h.update(p+'\0'+source(dir,p)+'\0')
 return h.digest('hex')
}

// Sorted repo-relative names and raw file hashes outside the three workshop
// paths. 811 files in the supplied 59c84fd checkout, including all shared code.
const parent='ca1665857c59f29e896f8ff53de4fcbb930d8e69ae5ba35bb04a71edf7f9b283'
const shell=['tests/toys/index.html','tests/toys/main.js']
const allowed=new Map([
 ['src/works/bed.js',['three','../clasp.js','../hand.js','../sound.js']],
 ['src/works/hang.js',['three','../hand.js','../sound.js','./bed.js']],
 ['src/works/sweep.js',['three','../clasp.js','../sound.js','./bed.js']],
 ['tests/toys/room.js',['three','../../src/works/bed.js','../../src/works/sweep.js','../../src/works/hang.js','./arms.js']],
 ['tests/toys/arms.js',['three','../../src/hand.js']],
 ['tests/toys/loose.js',['@dimforge/rapier3d-compat']],
 ['tests/toys/dust.js',['three']]
])

// Compare both additions and removals outside src/works, tests/toys and
// docs/toys.md. Omit generated bundles, caches, dependencies and local settings.
function protectedFiles(dir){
 const files=Object.create(null)
 function walk(rel){
  for(const entry of readdirSync(join(dir,rel),{withFileTypes:true})){
   const name=entry.name,p=rel?rel+'/'+name:name
   if(p==='src/works'||p==='tests/toys'||p==='docs/toys.md')continue
   if(!rel&&['dist','dist-journey','Casa-dAlpe.html','The-Camp.html','Table-for-Two.html','The-Old-Houses.html'].includes(name))continue
   if(['.git','.wrangler','.DS_Store','__pycache__','node_modules','rounds'].includes(name))continue
   if(name.startsWith('.env')||name.startsWith('.dev.vars')||name.endsWith('.log'))continue
   if(rel==='tests'&&name.startsWith('capture-'))continue
   assert.ok(!entry.isSymbolicLink(),'unexpected link '+p)
   if(entry.isDirectory())walk(p)
   else files[p]=createHash('sha256').update(readFileSync(join(dir,p))).digest('hex')
  }
 }
 walk('')
 return files
}

function unchanged(a,b,where){
 const paths=new Set([...Object.keys(a),...Object.keys(b)])
 assert.deepEqual([...paths].filter(p=>a[p]!==b[p]),[],where)
}

export function workshopBoundary(dir=root,base=process.env.WORKSHOP_BASE){
 const before=protectedFiles(dir)
 if(base){
  assert.notEqual(realpathSync(base),realpathSync(dir),'a separate pre-overlay tree is required')
  unchanged(before,protectedFiles(base),'files outside the workshop differ from the integration parent')
 }else{
  const h=createHash('sha256')
  for(const p of Object.keys(before).sort())h.update(p+'\0'+before[p]+'\0')
  assert.equal(h.digest('hex'),parent,'outside workshop differs from 59c84fd. Set WORKSHOP_BASE to the untouched integration parent')
 }
 return ()=>{
  const html=source(dir,shell[0])
  const words=html.replace(/<(style|title)[\s\S]*?<\/\1>/g,'').replace(/<[^>]+>/g,' ').trim().split(/\s+/)
  assert.deepEqual(words,['stones','broom','door'])
  // Also catch hidden controls, CSS-generated words and JS-created overlays.
  assert.equal(digest(dir,shell),'0ce9d2a2869a657e5b7294baf1c8d34ae5e5a97ee249b4f24b4d88fbc89a21ea','the three-button page or its event wiring changed')
  assert.deepEqual(readdirSync(join(dir,'src/works')).sort(),['bed.js','hang.js','sweep.js'])
  for(const [file,deps] of allowed){
   const js=source(dir,file)
   const imports=[...js.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?['"]([^'"]+)['"]/g)].map(m=>m[1])
   assert.deepEqual(imports,deps,file+' dependencies')
   assert.doesNotMatch(js,/\b(?:document|window|globalThis|innerHTML|textContent|createElement|fillText|strokeText|localStorage|sessionStorage|indexedDB|fetch|WebSocket)\b|\b(?:require|import|eval)\s*\(/,file+' must stay inside the local scene')
  }
  unchanged(protectedFiles(dir),before,'running the workshop changed another file')
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 workshopBoundary()()
 console.log('ok   workshop isolation and three-button page')
}
