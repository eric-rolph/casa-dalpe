import fs from 'node:fs'
import {build} from 'esbuild'
const out='dist'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('public',out,{recursive:true})
await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2022',minify:true,legalComments:'none',outfile:out+'/game.js'})
