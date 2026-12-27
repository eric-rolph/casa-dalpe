// Puts other files in the place of some of those in src/. Call it before the
// first import of the game. three always comes without a picture. With
// stub:true everything that will be written again, or stays behind, comes from
// world.mjs, and has only the names that the contract promises. A file that
// takes any other name does not load. With day:true the files of the new entry
// stand in, as they do on its page.
import {registerHooks} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {needs,classOf} from '../../src/contract.js'
import {standIn} from '../../standIn.mjs'
import {dom} from './dom.mjs'
const src=new URL('../../src/',import.meta.url).href,here=new URL('./',import.meta.url).href
export function swap({stub=false,day=false}={}){
 dom()
 registerHooks({
  resolve(what,from,next){
   if(what==='three'&&from.parentURL?.startsWith(src))return {url:here+'blind.mjs',shortCircuit:true}
   const other=day&&from.parentURL?.startsWith('file:')&&standIn(what,fileURLToPath(from.parentURL))
   if(other)return {url:pathToFileURL(other).href,shortCircuit:true}
   const to=stub&&what.startsWith('.')?new URL(what,from.parentURL).href:'',file=to.startsWith(src)&&to.slice(src.length).match(/^([\w-]+)\.js$/)?.[1]
   if(file&&'CD'.includes(classOf(file)||'-'))return {url:'stub:'+file,shortCircuit:true}
   return next(what,from)
  },
  load(url,from,next){
   if(!url.startsWith('stub:'))return next(url,from)
   const names=Object.keys(needs[url.slice(5)]||{})
   return {format:'module',shortCircuit:true,source:names.length?`export {${names}} from ${JSON.stringify(here+'world.mjs')}`:'export {}'}
  }
 })
}
