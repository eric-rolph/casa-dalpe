// Reads src/ as text. esbuild takes out the comments and sets every file in
// the same way, so that plain expressions find what a file uses.
import fs from 'node:fs'
import {transform} from 'esbuild'

const list=s=>s.split(',').map(p=>p.trim()).filter(p=>p&&!p.startsWith('...')).map(p=>p.split(/\s*[:=]\s*/)[0].replace(/^"|"$/g,''))
// Takes the text from an opening bracket to its partner. Strings are skipped.
export function span(t,i){
 const open=t[i],end={'(':')','{':'}','[':']'}[open];let deep=0
 for(let k=i;k<t.length;k++){
  const c=t[k]
  if(c==='"'||c==="'"||c==='`'){while(++k<t.length&&t[k]!==c)if(t[k]==='\\')k++;continue}
  if(c===open)deep++;else if(c===end&&!--deep)return t.slice(i+1,k)
 }
 return t.slice(i+1)
}
export function parts(s){
 const out=[];let deep=0,from=0
 for(let k=0;k<s.length;k++){
  const c=s[k]
  if(c==='"'||c==="'"||c==='`'){while(++k<s.length&&s[k]!==c)if(s[k]==='\\')k++}
  else if('([{'.includes(c))deep++;else if(')]}'.includes(c))deep--
  else if(c===','&&!deep){out.push(s.slice(from,k).trim());from=k+1}
 }
 const last=s.slice(from).trim();if(last)out.push(last)
 return out
}

export async function read(dir){
 // A file in a folder of its own is called by both names, works/bed.
 const files=fs.readdirSync(dir,{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)),out={}
 await Promise.all(files.map(async f=>{
  const {code}=await transform(fs.readFileSync(new URL(f+'.js',dir),'utf8'),{target:'esnext',charset:'utf8',legalComments:'none',minifySyntax:false})
  out[f]={file:f,text:code,...look(code,f.includes('/')?f.slice(0,f.lastIndexOf('/')+1):'')}
 }))
 return Object.fromEntries(files.map(f=>[f,out[f]]))
}

// Members of an object that keeps its name everywhere: game.x, game?.x, r.game.x,
// const {a,b}=game, and {game:{a,b}} in a list of parameters. With own:true
// a longer path does not count, because phys.world is another world.
export function members(t,name,{own=false}={}){
 const read=new Set(),written=new Set(),lead=own?'(?<![\\w$"\'`./-])(?:kit\\.)?':'(?<![\\w$"\'`/-])'
 for(const m of t.matchAll(new RegExp(`${lead}${name}\\??\\.(\\w+)(\\s*(?:=(?![=>])|\\+=|-=|\\?\\?=))?`,'g')))(m[2]?written:read).add(m[1])
 for(const m of t.matchAll(new RegExp(`\\{([^{}]*)\\}\\s*=\\s*(?:\\w+\\.)*${name}\\b(?!\\??[.(\\[])`,'g')))for(const k of list(m[1]))read.add(k)
 for(const m of t.matchAll(new RegExp(`[{,]\\s*${name}:\\s*\\{([^{}]*)\\}[^()]*\\}\\)\\s*(?:\\{|=>)`,'g')))for(const k of list(m[1]))read.add(k)
 return {read,written}
}

// What is read through a second name: const g=game, const w=walk.data, and
// game["x"]. A second name counts to the end of the block it was given in.
export function aliases(t,path){
 const out=new Set(),tail=path.replace('.','\\??\\.')
 for(const m of t.matchAll(new RegExp(`\\b(\\w+) = (?:\\w+\\??\\.)*${tail}\\b(?!\\??[.(\\[])`,'g'))){
  const from=m.index+m[0].length;let k=from,deep=0
  for(;k<t.length;k++){const c=t[k];if(c==='{')deep++;else if(c==='}'&&--deep<0)break}
  for(const n of t.slice(from,k).matchAll(new RegExp(`(?<![\\w.$])${m[1]}\\??\\.(\\w+)`,'g')))out.add(n[1])
 }
 for(const m of t.matchAll(new RegExp(`\\{([^{}]*)\\}\\s*=\\s*(?:\\w+\\??\\.)*${tail}\\b(?!\\??[.(\\[])`,'g')))for(const k of list(m[1]))out.add(k)
 for(const m of t.matchAll(new RegExp(`(?<![\\w$/])${tail}(?:\\?\\.)?(?:\\.(\\w+)|\\["(\\w+)"\\])`,'g')))out.add(m[1]||m[2])
 return out
}

function look(t,folder){
 // ./sound.js, ../sound.js from a folder, ./sweep.js inside it.
 const at=p=>p.startsWith('../')?p.slice(3):folder+p.slice(2)
 const takes={},gives=new Set(),names=new Set(),built=new Set(),tests=new Set(),asks={ground:[],blocked:[]}
 for(const m of t.matchAll(/^(?:import|export)\s*(?:(\w+)\s*,?\s*)?(?:\{([^{}]*)\})?(?:\*(?: as (\w+))?)?\s*from\s*"(\.\.?\/[\w/-]+)\.js"/gm)){
  const got=takes[at(m[4])]??=[]
  if(m[2])got.push(...m[2].split(',').map(s=>s.trim().split(' as ')[0]).filter(Boolean));else got.push('*')
 }
 for(const m of t.matchAll(/^import\s*"(\.\.?\/[\w/-]+)\.js"|\bimport\(\s*"(\.\.?\/[\w/-]+)\.js"\s*\)/gm))takes[at(m[1]||m[2])]??=[]
 for(const m of t.matchAll(/^export (?:async )?(?:function\*?|class) (\w+)/gm))gives.add(m[1])
 // export const a=1,b=2
 for(const m of t.matchAll(/^export (?:const|let) (?!\{)/gm)){
  const from=m.index+m[0].length,to=t.slice(from).search(/;$/m)
  for(const p of parts(t.slice(from,from+to)))gives.add(p.match(/^\w+/)?.[0])
 }
 for(const m of t.matchAll(/^export \{([^{}]*)\}/gm))for(const s of m[1].split(','))if(s.trim())gives.add(s.trim().split(' as ').at(-1))
 for(const m of t.matchAll(/^export const \{([^{}]*)\}/gm))for(const s of list(m[1]))gives.add(s)
 // A word in quotes is a name. Anything put together is kept as a pattern
 // with a star for each part that changes. Of a choice, both sides count.
 const word=s=>{
  const [,yes,no]=s.match(/\?([^?:]*):(.*)$/)||[]
  if(yes!==undefined)return word(yes),word(no)
  const bits=s.split('+').map(p=>p.trim())
  if(bits.length===1&&/^"/.test(s.trim()))names.add(s.trim().slice(1,-1))
  else built.add(bits.map(p=>/^"/.test(p)?p.slice(1,-1):'*').join(''))
 }
 for(const m of t.matchAll(/\.getObjectByName\(/g))word(parts(span(t,m.index+m[0].length-1))[0])
 for(const m of t.matchAll(/\.getObjectsByProperty\(/g)){const [k,v]=parts(span(t,m.index+m[0].length-1));if(k==='"name"')word(v)}
 for(const m of t.matchAll(/\.name\s*[!=]==?\s*("[^"]*"|[\w.$]+(?:\s*\+\s*(?:"[^"]*"|[\w.$]+))*)/g))word(m[1])
 for(const m of t.matchAll(/("[^"]*")\s*[!=]==?\s*[\w.?]+\.name\b/g))word(m[1])
 for(const m of t.matchAll(/\[([^\[\]]*)\]\.includes\([\w.?]*\.name\)/g))parts(m[1]).forEach(word)
 for(const m of t.matchAll(/(\/(?:[^/\\\n]|\\.)+\/[a-z]*|[\w$.[\]]+?)(?:\?\.|\.)(?:test|has)\([\w.?$]*\.name\b/g))tests.add(m[1])
 for(const m of t.matchAll(/\.name\??\.(?:startsWith|endsWith|includes|match)\(([^()]*)\)/g))tests.add(m[1])
 for(const m of t.matchAll(/(?<![\w$])(game\??\.)?(ground|blocked)(?:\?\.)?\(/g)){
  if(/function\s+$/.test(t.slice(Math.max(0,m.index-12),m.index)))continue
  asks[m[2]].push(parts(span(t,m.index+m[0].length-1)))
 }
 return {takes,gives,names,built,tests,asks,
  patches:(t.match(/\.onBeforeCompile\s*=(?!=)|(?<!\.)\bonBeforeCompile[:(]/g)||[]).length,
  redraws:(t.match(/\bshadowMap\b[\w.?]*\.?(?:needsUpdate|autoUpdate|enabled|type)\s*=(?!=)|shadow\.needsUpdate\s*=(?!=)/g)||[]).length,
  says:new Set([...t.matchAll(/userData\.(solid|surface|soft|hard|touch|trim)\s*=(?!=)/g)].map(m=>m[1]))}
}
