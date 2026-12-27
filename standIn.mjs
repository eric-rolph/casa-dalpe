// Two entries share src/. The old one keeps the names main.js, world.js,
// landscape.js and some more, so the new one has its files of these names in
// src/day/. On the new page such a file stands in for the one in src/: whoever
// asks for ./landscape.js gets it and need not know. Only the stand-in itself
// still reaches the file whose place it takes. Once the files have moved up
// into src/, this rule is not needed any more.
import fs from 'node:fs'
import {dirname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {classOf} from './src/contract.js'
const src=fileURLToPath(new URL('./src/',import.meta.url)),day=src+'day'+sep
// The path that `what` means when the file `from` asks for it, or null where
// this rule has nothing to say.
export function standIn(what,from){
 if(!what.startsWith('.'))return null
 const to=resolve(dirname(from),what),file=to.startsWith(src)&&to.slice(src.length)
 if(!file||file.includes(sep))return null
 const own=resolve(from)===day+file
 if(!own&&fs.existsSync(day+file))return day+file
 // Nothing of the old game may slip in on the way.
 const name=file.replace(/\.js$/,'')
 if('CD'.includes(classOf(name)||'-'))throw Error(`${from.replace(src,'').replaceAll(sep,'/')} asks for ${file}, which belongs to the old game. Write src/day/${file} with the names that are asked for`)
 return null
}
// The same for esbuild.
export const newEntry={name:'new entry',setup(b){
 b.onResolve({filter:/^\.\.?\//},a=>{try{const path=standIn(a.path,a.importer);return path&&{path}}catch(e){return {errors:[{text:e.message}]}}})
}}
