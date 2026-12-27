// As in `hooks` of contract.js.
const VERTEX=[['shape','begin_vertex'],['lean','beginnormal_vertex'],['place','project_vertex']],FRAGMENT=[['color','color_fragment'],['rough','roughnessmap_fragment'],['metal','metalnessmap_fragment'],['relief','normal_fragment_maps'],['glow','emissivemap_fragment'],['light','lights_fragment_end'],['last','opaque_fragment']]
// The only patch of a material: pieces of GLSL by the name of the hook they
// follow, what stands before both programs, and the uniforms.
// Without a second word the material stays as it is.
export function dress(material,o){
 if(!o){
 const {onBeforeCompile:old,customProgramCacheKey:key}=material;if(!Object.hasOwn(material,'onBeforeCompile')||material.userData.dressed)return material
 material.userData.dressed=true;material.onBeforeCompile=(sh,r)=>{old.call(material,sh,r);sh.fragmentShader=sh.fragmentShader.replace('outgoingLight+=hot/(1.+hot*5.)-hot;','')}
 material.customProgramCacheKey=()=>key.call(material)+' day';return material
 }
 const {name,uniforms={},before='',head='',...own}=o,put=(text,list)=>list.reduce((s,[k,at])=>own[k]?s.replace(`#include <${at}>`,`#include <${at}>\n${own[k]}`):s,text)
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=put(before+'\n'+s.vertexShader,VERTEX);s.fragmentShader=put(head+'\n'+s.fragmentShader,FRAGMENT)
 }
 material.customProgramCacheKey=()=>'dress '+name
 return material
}

// A different binding for an existing program. An object carried inside
// uses the dry uniform without changing its neighbour or the camp.
export function withUniforms(base,bindings){
 const m=base.clone(),old=base.onBeforeCompile.bind(base),key=base.customProgramCacheKey()
 m.customProgramCacheKey=()=>key
 m.onBeforeCompile=(shader,r)=>{
  old(shader,r)
  for(const k of Object.keys(bindings))if(shader.uniforms[k])shader.uniforms[k]=bindings[k]
 }
 return m
}
