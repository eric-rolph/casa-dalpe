import fs from 'node:fs'
import {build} from 'esbuild'
import {newEntry} from './standIn.mjs'
const out='dist'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('public',out,{recursive:true})
await build({entryPoints:{front:'src/front.js',game:'src/main.js',together:'src/together.js',physics:'src/physicsEntry.js'},bundle:true,format:'iife',target:'es2022',minify:true,legalComments:'none',outdir:out})
// Keep the separate artifact for the scene tests. The website and the
// standalone edition both use its exact script.
const own='dist-journey',page=['journey.html','journey.js']
fs.mkdirSync(own,{recursive:true})
fs.copyFileSync('src/day/journey.html',own+'/journey.html')
await build({entryPoints:{journey:'src/day/main.js'},bundle:true,format:'iife',target:'es2022',minify:true,legalComments:'none',outdir:own,plugins:[newEntry]})
for(const f of page)fs.copyFileSync(own+'/'+f,out+'/'+f)
