// Compile a local inspection build. Only the work camera differs from
// normal play. This bundle stays in the test directory, outside dist/.
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
const root=resolve(fileURLToPath(new URL('..',import.meta.url)))
const source=resolve(process.argv[3]||root)
await build({
 entryPoints:[join(source,'src/main.js')],bundle:true,format:'iife',target:'es2022',
 outfile:resolve(process.argv[2]),minify:true,
 plugins:[{name:'inspection-camera',setup(ctx){
  ctx.onLoad({filter:/[\\/]rig\.js$/},async({path})=>{
   const file=await readFile(path,'utf8')
   const old='frameCamera(elapsed);locate()'
   if(!file.includes(old))throw Error('Work camera changed')
   const contents=file.replace(old,`frameCamera(elapsed);locate()
    if(step&&window.inspection){
     const {degrees,radius,high}=window.inspection
     const blade=root.getObjectByName('Hollow drawknife')
     const focus=blade?.parent.visible?blade.getWorldPosition(new T.Vector3()):
       (step.parent||root).localToWorld(v(typeof step.from==='function'?step.from():step.from))
     const angle=degrees*Math.PI/180
     camera.position.copy(focus).add(new T.Vector3(radius*Math.sin(angle),high,radius*Math.cos(angle)))
     camera.lookAt(focus);camera.fov=46;camera.updateProjectionMatrix()
     camera.updateMatrixWorld()
    }`)
   return {contents,loader:'js'}
  })
 }}]
})
