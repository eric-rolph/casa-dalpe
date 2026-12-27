import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {newEntry} from '../../standIn.mjs'
// node tests/dark/build.mjs     the trial page of the light, in a folder that
// is never uploaded. The stones, the look of the rock and the finish of the
// picture are cut out of the files of the game while it is built, so that they
// are the real ones without a change to those files.
const root=fileURLToPath(new URL('../../',import.meta.url)),src=f=>fs.readFileSync(root+'src/'+f,'utf8')
export const here=root+'tests/dark/',out=root+'dist-journey/dark/'
const cut=(s,a,b,what)=>{const i=s.indexOf(a),j=s.indexOf(b,i+a.length);if(i<0||j<0)throw Error('cannot find '+what);return s.slice(i,j)}
// One wall face at a time, anywhere, each with its own dice.
function mason(){
 let s=src('thin.js');const all=s,put=(a,b)=>{if(!s.includes(a))throw Error('thin.js has changed at '+a.slice(0,50));s=s.replace(a,()=>b)}
 const face=cut(all,' function face(origin,',' outer.forEach((o,i)=>face(','the face of a wall')
 put("import {jointProfile} from './masonry.js'",'')
 put(cut(s,'export function thinWalls(','{\n const r=dice','the maker')+'{\n const r=dice(seed),','export function masonry(seed){\n let r=dice(seed);const cur={slot:0};const ')
 s=s.slice(0,s.indexOf(' // Corner stones first.'))+face+' return {pile,face,cur,tone,dice:n=>{r=dice(n)}}\n}\n'
 put("const side=abs(c.nx)>.5,slot=",'const slot=cur.slot,side=abs(c.nx)>.5,old=')
 put('pile.mark(slot,side?c.z:c.x,side?d.z:d.x,','pile.mark(slot,cur.a+c.s,cur.a+d.s,')
 // Where along the face a stone begins is known only to the one who lays it.
 put('stone({cols,lo,hi,out,rows:split(H),col:tone(wx,y,wz),layer:layer(y+H-.012),inside})','cur.a=a+gl;stone({cols,lo,hi,out,rows:split(H),col:tone(wx,y,wz),layer:layer(y+H-.012),inside})')
 return s+'export {MAP,DOTS,FLOOR,SPAN,slots,room4,dice}\n'
}
// The colour of one stone, without the long cabin's own numbers.
function rock(){
 let s=cut(src('thin.js'),' if(vThin>.5){\n  float id=',' }else if(vBack>.5','the colour of a stone')+' }'
 for(const [a,b] of [['max(q3.x-3.9,q3.z-2.7)>0.','vOut>.5'],['if(vCasaP.z<-2.68)','if(vOut>.5&&vCasaN.z<-.3)']]){if(!s.includes(a))throw Error('the colour of a stone has changed');s=s.replace(a,b)}
 return s
}
const finish=()=>cut(src('world.js'),'fragmentShader:`varying vec2 st;uniform sampler2D frame','`\n })','the finish').slice('fragmentShader:`'.length)
const dark={name:'cut from the game',setup(b){
 b.onResolve({filter:/^cut:/},a=>({path:a.path,namespace:'cut'}))
 b.onLoad({filter:/.*/,namespace:'cut'},a=>({resolveDir:root+'src',contents:a.path==='cut:mason'?mason():a.path==='cut:rock'?'export const rock='+JSON.stringify(rock()):'export const finish='+JSON.stringify(finish())}))
}}
export async function make(minify=false){
 fs.mkdirSync(out+'assets',{recursive:true})
 for(const f of ['larch.webp','larch-n.webp','schist.webp','schist-n.webp','maira.png','maira-parts.webp','aerial_grass_rock_diff_1k.jpg'])fs.copyFileSync(root+'public/assets/'+f,out+'assets/'+f)
 fs.copyFileSync(here+'index.html',out+'index.html')
 await build({entryPoints:{main:here+'main.js'},bundle:true,format:'iife',target:'es2022',minify,legalComments:'none',outdir:out,plugins:[dark,newEntry]})
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])await make()
