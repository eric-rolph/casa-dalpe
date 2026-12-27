// The inspection build in inspect.mjs needs a camera and its own output path.
import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const here=new URL('./',import.meta.url)
const tests=readdirSync(here).filter(name=>name.endsWith('.mjs')&&name!=='inspect.mjs').sort()
const failed=[]
for(const test of tests){
 const result=spawnSync(process.execPath,[fileURLToPath(new URL(test,here))],{encoding:'utf8',cwd:new URL('../',here)})
 if(result.status!==0){
  failed.push(test)
  console.error(test,result.error||result.stdout+result.stderr)
 }else console.log('PASS',test)
}
console.log(tests.length-failed.length,'passed out of',tests.length)
if(failed.length)process.exitCode=1
