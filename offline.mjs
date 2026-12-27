import fs from 'node:fs'
import {build} from 'esbuild'

const together=process.argv.includes('--together'),houses=process.argv.includes('--journey')
if(together&&houses)throw Error('Choose a single edition')
const name=houses?'journey':together?'together':'game',page=name==='game'?'index':name
const get=p=>fs.readFileSync('dist/'+p,'utf8'),credits=[],data={}
let html=get(page+'.html').replace(/<link rel="preload".*?>/g,''),css=houses?'':get('style.css')
const type={mp3:'audio/mpeg',woff2:'font/woff2',jpg:'image/jpeg',png:'image/png',webp:'image/webp',glb:'model/gltf-binary'}
for(const file of fs.readdirSync('dist/assets')){
 const ext=file.split('.').pop(),path='assets/'+file
 if(ext==='txt'){credits.push(file+'\n'+get(path));continue}
 if(!houses&&(/^(?:house-|day-)/.test(file)||ext==='glb'))continue
 if(!type[ext])throw Error('Unknown asset '+file)
 const uri='data:'+type[ext]+';base64,'+fs.readFileSync('dist/'+path).toString('base64')
 if(css.includes(path)||html.includes(path)){
  const embed=s=>s.replaceAll('./'+path,uri).replaceAll(path,uri)
  html=embed(html);css=embed(css)
 }else data['./'+path]=uri
}
if(!together)data['./physics.js']='data:text/javascript;base64,'+fs.readFileSync('dist/physics.js').toString('base64')
// The old camp still starts its texture loader inside main.js. The new
// journey installs its loader on import, before the first surface is made.
let code=get(name+'.js')
if(name==='game'){
 const contents=fs.readFileSync('src/main.js','utf8').replace('game=world(', 'T.DefaultLoadingManager.setURLModifier(u=>window.CASA_ART[u]||u);game=world(')
 code=(await build({stdin:{contents,resolveDir:process.cwd()+'/src'},bundle:true,write:false,format:'iife',target:'es2022',minify:true,legalComments:'none'})).outputFiles[0].text
}
const src='window.CASA_ART='+JSON.stringify(data)+';\n'+code,tag='<script src="./'+name+'.js"></script>'
if(!html.includes(tag))throw Error('Missing script in '+page)
html=html
 .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
 .replace('href="./journey.html"','href="./The-Old-Houses.html"')
 .replace('href="./index.html"','href="./Casa-dAlpe.html"')
 .replace('href="./together.html"','href="./Table-for-Two.html"')
 .replace(tag,()=>'<script>'+src.replaceAll('</script','<\\/script')+'</script>')
html+='\n<!--\n'+credits.join('\n\n').replaceAll('--','—')+'\n-->'
fs.writeFileSync(process.argv.slice(2).find(a=>!a.startsWith('--'))||(houses?'The-Old-Houses.html':together?'Table-for-Two.html':'Casa-dAlpe.html'),html)
