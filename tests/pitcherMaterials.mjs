// The loose pieces own their descendants. The struck match and airborne
// effects are scene siblings in coffee.js. Include hidden pieces and points.
export function coffeeMaterials(game){
 const materials=new Set()
 function count(root,id){
  if(!root)throw new Error('Missing coffee piece '+id)
  root.traverse(o=>{
   if(o.isMesh||o.isPoints)for(const m of [o.material].flat())materials.add(m)
  })
 }
 for(const id of ['coffee crate','crate board','gas ring','moka base','moka jug','coffee cup 1','coffee cup 2',
  'coffee tin','coffee spoon','matches','canister'])count(game.hands.get(id)?.root,id)
 for(const id of ['Match','match flame','steam','thread','specks'])count(game.find(id),id)
 const wedge=game.find('Stone under the crate')
 if(wedge)count(wedge,wedge.name)
 return materials
}
