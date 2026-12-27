import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {make,here,out} from './build.mjs'
// node tests/toys/serve.mjs, then open the address it says. HOST=0.0.0.0 lets
// a phone in the same house in.
await make()
const assets=fileURLToPath(new URL('../../public/assets/',import.meta.url)),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.txt':'text/plain'}
const port=Number(process.env.PORT||52651),host=process.env.HOST||'127.0.0.1'
createServer(async(req,res)=>{
 const path=req.url.split('?')[0],a=/^\/assets\/([\w-]+\.\w+)$/.exec(path),file=path==='/'?here+'index.html':path==='/film'?here+'film.html':path==='/main.js'||path==='/film.js'?out+path.slice(1):a&&assets+a[1]
 if(!file||!mime[extname(file)]){res.writeHead(404).end();return}
 try{const b=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)],'Cache-Control':'no-store'}).end(b)}catch{res.writeHead(404).end()}
}).listen(port,host,()=>console.log('http://127.0.0.1:'+port+'/'))
