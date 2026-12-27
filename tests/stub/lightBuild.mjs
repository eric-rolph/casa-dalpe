// The new page in a folder of its own that is never uploaded, for looks at the
// light. The old game is not built with it.
import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {newEntry} from '../../standIn.mjs'
process.chdir(fileURLToPath(new URL('../../',import.meta.url)))
const out='dist-journey/light/';fs.mkdirSync(out,{recursive:true});fs.copyFileSync('src/day/journey.html',out+'journey.html')
const o={bundle:true,format:'iife',target:'es2022',legalComments:'none',outdir:out}
if(!fs.existsSync(out+'physics.js'))await build({...o,minify:true,entryPoints:{physics:'src/physicsEntry.js'}})
await build({...o,entryPoints:{journey:'src/day/main.js'},plugins:[newEntry]})
