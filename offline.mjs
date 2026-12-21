import fs from 'node:fs'
import {build} from 'esbuild'
const game='dist',together=process.argv.includes('--together')
const assets = game+'/assets/'
const get=p=>fs.readFileSync(game+'/'+p,'utf8')
let html=get(together?'together.html':'index.html'),css=get('style.css'),credits=[]
const data={}
for(const name of fs.readdirSync(assets)){
 const file=fs.readFileSync(assets+name)
 if(name.endsWith('.txt')){credits.push(name+'\n'+file.toString());continue}
 let type=name.endsWith('.mp3')?'audio/mpeg':name.endsWith('woff2')?'font/woff2':name.endsWith('jpg')?'image/jpeg':name.endsWith('png')?'image/png':'image/webp'
 const uri='data:'+type+';base64,'+file.toString('base64')
 if(css.includes('assets/'+name)){css=css.replaceAll('./assets/'+name,uri).replaceAll('assets/'+name,uri);continue}
 data['./assets/'+name]=uri
}
const src=together?get('together.js'):fs.readFileSync('src/main.js','utf8').replace('game=world(', 'T.DefaultLoadingManager.setURLModifier(u=>window.CASA_ART[u]||u);game=world(')
const output=await build({stdin:{contents:src,resolveDir:process.cwd()+'/src'},bundle:true,write:false,format:'iife',target:'es2022',minify:true,legalComments:'none'})
let js='window.CASA_ART='+JSON.stringify(data)+';\n'+output.outputFiles[0].text
html=html.replace(/<link rel="preload".*?>/,'').replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>').replace(together?'<script src="./together.js"></script>':'<script src="./game.js"></script>',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>')
html+='\n<!--\n'+credits.join('\n\n').replaceAll('--','—')+'\n-->'
fs.writeFileSync(process.argv.slice(2).find(a=>a!=='--together')||(together?'Table-for-Two.html':'Casa-dAlpe.html'),html)

