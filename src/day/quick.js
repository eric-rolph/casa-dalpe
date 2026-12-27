import {skin} from '../ware.js'

// On the first morning, the lantern and the loose slates share a material.
// The other pieces have their own finishes chosen by ware.js at mesh creation.
// Leave the bread, rug and work gloves out of the shared program.
export function quick(shader){
 const s=shader
  .replace(/#ifdef WARE_(?:BREAD|RUG|GLOVE)\n[\s\S]*?#endif\n/g,'')
  .replace(/ \/\/ How high a crust[\s\S]*?(?= \/\/ Forged or cast)/,'')
 const start=s.indexOf('float high=wareBark(wp,cut,lie);'),end=s.indexOf('  cut=mix(.7,cut,keep)',start)
 if(start<0||end<0)throw Error('No bark surface on the shared material')
 // Keep one call site. The material already supplies the number of axes.
 return s.slice(0,start)+
  'float high=0.;\n  for(int i=0;i<=wareWays;i++){vec3 e=vec3(i==1,i==2,i==3);float h=wareBark(wp+px*e,t,o);if(i==0){high=h;cut=t;lie=o;}else if(keep>.01)wG+=e*keep*(h-high)/px;}\n'+
  s.slice(end)
}
for(const both of [false,true]){
 const m=skin(undefined,both),whole=m.onBeforeCompile
 m.onBeforeCompile=(sh,r)=>{whole(sh,r);sh.fragmentShader=quick(sh.fragmentShader)}
 m.customProgramCacheKey=()=>'ware of the first day'
}
