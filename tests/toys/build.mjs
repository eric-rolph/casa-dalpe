import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
// Its own small bundle. The game's build does not know of it.
export const here=fileURLToPath(new URL('.',import.meta.url)),out=fileURLToPath(new URL('../../dist/toys/',import.meta.url))
export const make=()=>build({entryPoints:[here+'main.js',here+'film.js'],bundle:true,format:'esm',target:'es2022',minify:true,legalComments:'none',outdir:out})
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await make()
