import './build.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const mime={'.mp3':'audio/mpeg','.glb':'model/gltf-binary','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.txt':'text/plain'}
const port=Number(process.env.PORT||51632)
const server=createServer(async(req,res)=>{
 const path=req.url.split('?')[0]
 const route=path==='/'?'index.html':['/journey','/together','/camp'].includes(path)?path.slice(1)+'.html':path.slice(1)
 if(!/^(?:(?:assets\/)?[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+)$/.test(route)||!mime[extname(route)]){res.writeHead(404).end();return}
 try {
   const file=await readFile('dist/'+route)
   res.writeHead(200,{'Content-Type':mime[extname(route)],'Cache-Control':'no-store'}).end(file)
 } catch {res.writeHead(404).end()}
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
