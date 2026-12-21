// Reclaimed schist retains an olive seam when it moves from the
// trestle into partial and finished roofs. Skip the 36 bedding vertices.
export function weatherSlate(col,start){
 for(let v=36;v<150;v++){
  const i=v+start,u=.75+.25*Math.sin((v/3|0)*71.34)
  col.setXYZ(i,col.getX(i)*.86+.043*u,col.getY(i)*.84+.048*u,col.getZ(i)*.7+.014*u)
 }
 col.needsUpdate=true
}
export function restoreTint(mesh){
 const attr=mesh.geometry.attributes.color,cuts=mesh.userData.courses
 const previous=new Map()
 return saved=>{
  const starts=new Set(saved.map(([level,index])=>cuts[level]+index*150))
  for(const [offset,data] of previous)if(!starts.has(offset)){
   attr.array.set(data,offset*3);attr.needsUpdate=true;previous.delete(offset)
  }
  for(const offset of starts)if(!previous.has(offset)&&offset>=0&&offset+150<=attr.count){
   previous.set(offset,attr.array.slice(offset*3,offset*3+450))
   weatherSlate(attr,offset)
  }
 }
}
