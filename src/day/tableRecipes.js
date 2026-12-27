import {nights,seasonOf} from '../seedling.js'

// The camp's ricette, in page order. The old resolver imports life, which
// reads a different save and is deliberately absent from the new journey.
// The actual ingredients keep their morsel names, including two apples.
export const food={
 bread:'Rye bread',flour:'Buckwheat flour',bean:'Beans',porcini:'Porcini',chestnut:'Chestnuts',
 barberry:'Barberries',chanterelle:'Chanterelles',berry:'Blackberries',rosehip:'Rose hips',thyme:'Mountain thyme',
 pine:'Stone pine nuts',lingonberry:'Lingonberries',drycap:'Dried porcini',buckthorn:'Sea buckthorn',garlic:'Wild garlic',
 violet:'Violets',morel:'Morels',bilberry:'Bilberries',plum:'Briançon plums',truffle:'Summer truffle',
 mint:'Horse mint',tomato:'Ribbed tomatoes',carrot:'Golden carrots',chicory:'Red chicory',beet:'Striped beets',
 squash:'Fluted pumpkins',pepper:'Yellow peppers',courgette:'Striped courgettes',aubergine:'Aubergines',turnip:'Purple turnips',
 radish:'Breakfast radishes',leek:'Winter leeks',fennel:'Florence fennel',rye:'Rye',hazelnut:'Hazelnuts',
 coffee:'Coffee',quince:'Quince',cream:'Cream',potato:'Potato',toma:'Toma',sage:'Sage',
 apple:'Apple',honey:'Honey',egg:'Egg',rice:'Rice',butter:'Butter',
 onion:'Onion',lemon:'Lemon',milk:'Milk',pasta:'Pasta',dandelion:'Dandelion'
}
const words=s=>s.split(' ')
// An open crock is a measure straight into the bowl. It can never be
// harvested, traded or put into the shared bag by undoing a measure.
export const crocks=words('potato onion toma sage butter egg flour rice pasta honey lemon milk')
export const seeds=words('bean squash rye thyme tomato carrot chicory beet turnip radish aubergine pepper courgette fennel leek garlic mint violet')
const cropRow=words('tomato carrot chicory rye beet turnip radish aubergine pepper courgette squash fennel leek')
export const seasons=['summer','autumn','winter','spring']
// Four cloths from other gardens and the wood. Start with the season of
// the first supper, then take turns. All four can come in one long day.
export const returns=[
 words('bilberry plum truffle berry'),
 words('apple porcini chestnut barberry chanterelle'),
 words('drycap lingonberry buckthorn pine hazelnut'),
 words('morel dandelion rosehip cream')
]
export function grow(key,season){
 const i=cropRow.indexOf(key),warm=season==='winter'&&!['leek','radish','rye','garlic','turnip'].includes(key)
 const best=i<0?({bean:'summer',thyme:'summer',garlic:'spring',violet:'spring',mint:'spring'})[key]:seasons[(seasonOf[i]+1)%4]
 return {nights:(i<0?1:nights(i))+Number(warm),best}
}
export const dishes=[
 ['The herder’s skillet','skillet','potato toma sage'],
 ['Amber orchard','pancake','apple honey egg'],
 ['Onion risotto','risotto','rice butter onion'],
 ['Snow at the window','tea','lemon honey sage'],
 ['Aldo’s crust','skillet','bread toma'],
 ['Two orchard apples','jam','apple apple lemon'],
 ['Rice pudding with honey','risotto','milk rice honey'],
 ['Panissa by the hearth','risotto','bean rice onion'],
 ['Buckwheat gnocchi','gnocchi','potato flour egg butter'],
 ['Butterfly pasta','pasta','pasta sage butter'],
 ['A tart for two','tart','apple flour butter honey'],
 ['Cake for the dance','cake','flour milk egg butter honey'],
 ['Stonecutter’s pot','soup','bread onion bean'],
 ['Polenta with toma','polenta','flour toma milk'],
 ['The shepherd’s fold','pancake','flour egg milk toma'],
 ['Frittata with toma','skillet','potato onion butter egg toma'],
 ['Under the beeches','risotto','porcini rice butter'],
 ['Teresa’s chestnut cake','cake','chestnut egg honey'],
 ['Barberries at first frost','jam','barberry lemon honey'],
 ['Chanterelle pasta','pasta','chanterelle pasta toma'],
 ['Blackberry tart','tart','berry flour butter'],
 ['Rose hip tea','tea','rosehip thyme honey'],
 ['Pasta in pine nut sauce','pasta','pine pasta milk'],
 ['Lingonberry crêpes','pancake','lingonberry egg flour'],
 ['Dried porcini soup','soup','drycap potato onion'],
 ['Sea buckthorn jam','jam','buckthorn apple lemon'],
 ['Viola’s green ribbons','pasta','garlic pasta butter'],
 ['A pocket of violets','tea','violet honey lemon'],
 ['Dandelion salad','salad','dandelion egg lemon'],
 ['Gnocchi with morels','gnocchi','morel potato flour'],
 ['Bilberry cake','cake','bilberry flour egg'],
 ['Briançon plum tart','tart','plum butter flour'],
 ['Summer truffle risotto','risotto','truffle toma rice'],
 ['The muleteer’s flask','tea','mint lemon'],
 ['Panzanella at the gate','salad','tomato bread onion'],
 ['Carrot soup','soup','carrot onion butter'],
 ['Chicory with apple','salad','chicory apple toma'],
 ['Beetroot gnocchi','gnocchi','beet potato flour'],
 ['Pumpkin gnocchi','gnocchi','squash flour butter sage'],
 ['Garden vegetables in the pan','skillet','pepper courgette aubergine tomato onion'],
 ['Rye under the embers','bread','rye'],
 ['Soup at the spring','soup','squash cream thyme'],
 ['Borlotti with mountain thyme','soup','bean thyme'],
 ['Polenta at the hayloft','polenta','flour porcini toma'],
 ['Cream and hazelnut cake','cake','hazelnut cream egg'],
 ['Coffee by the meadow','tea','coffee cream'],
 ['Mushrooms from the beech wood','skillet','porcini thyme'],
 ['The last of the milk','pancake','cream flour berry'],
 ['A white winter pot','soup','leek potato cream'],
 ['The gardener’s bowl','salad','fennel radish lemon'],
 ['Frost on the pass','jam','apple berry honey'],
 ['The field at dusk','tart','plum hazelnut flour'],
 ['The black kettle','soup','turnip carrot bean'],
 ['Braided rye','bread','rye hazelnut honey'],
 ['The seed loaf','bread','rye thyme'],
 ['Beans from the valley','soup','bean squash'],
 ['Quince on the old terrace','jam','quince honey lemon']
].map(([name,form,list],i)=>({name,form,items:words(list),i}))

// As at camp, recognise the longest tradition inside the basket. The
// signature of a variation is independent of order, the knife order isn't.
const priority=dishes.slice().sort((a,b)=>b.items.length-a.items.length)
const berry=words('berry barberry lingonberry bilberry rosehip buckthorn')
const fruit=[...berry,'plum','apple','quince']
const herb=words('mint sage thyme violet rosehip')
const caps=words('chanterelle morel porcini truffle drycap')
const roots=words('bean leek onion potato squash carrot turnip beet')
const families=[
 [caps,words('garlic thyme onion leek sage'),'Under the trees'],
 [berry,words('lemon mint honey'),'Berry path'],
 [words('toma cream milk'),words('apple pine hazelnut chestnut'),'Lunch in the hay'],
 [words('tomato pepper courgette aubergine'),words('garlic fennel thyme'),'Sun garden'],
 [roots,words('butter thyme sage'),'Cellar stores'],
 [words('bread rye'),words('egg bean butter'),'Loaf for the climb'],
 [words('apple plum'),words('mint honey lemon'),'Orchard walk'],
 [words('dandelion violet'),words('mint honey lemon'),'Among blossoms'],
 [['potato'],words('onion garlic leek'),'Supper in the shed'],
 [words('rice pasta'),words('toma butter'),'Dairy round'],
 [words('pine hazelnut chestnut'),words('honey butter'),'By the embers'],
 [['egg'],words('garlic sage thyme'),'Morning greens']
]
export const steps={
 skillet:['sizzle','turn'],pancake:['pour','turn','fold'],risotto:['toast','pour','stir'],
 tea:['pour','steep'],jam:['press','stir','jar'],gnocchi:['roll','cut','turn'],
 tart:['roll','fan','bake'],cake:['fold','bake'],salad:['tear','toss'],
 polenta:['pour','stir','fold'],bread:['knead','fold','score','bake'],
 soup:['pour','stir','ladle'],pasta:['roll','cut','toss']
}
const colours={skillet:0xb56b31,soup:0xc47121,pasta:0xe9b547,pancake:0xe3a139,salad:0x7b9633,
 polenta:0xe8b338,tea:0xd68626,gnocchi:0xf1ce8d,jam:0xb32139,cake:0xb9662a,risotto:0xefd492,tart:0xb3522c,bread:0x924721}
export const signature=items=>items.slice().sort().join('.')
export function resolve(items){
 if(!Array.isArray(items)||!items.length||items.length>5||!items.every(k=>Object.hasOwn(food,k)))return null
 const sorted=items.slice().sort(),has=n=>items.includes(n),any=row=>row.some(has)
 let extra=[]
 const page=priority.find(p=>{
  if(p.items.length>sorted.length)return false
  const left=sorted.slice()
  for(const k of p.items){const i=left.indexOf(k);if(i<0)return false;left.splice(i,1)}
  extra=left;return true
 })
 const sweet=any(fruit)||has('honey')
 function improv(){
  if(has('pasta'))return 'pasta'
  if(has('rice'))return 'risotto'
  if(has('flour')){
   if(has('potato')||has('squash'))return 'gnocchi'
   if(has('butter')&&sweet)return 'tart'
   if(sweet&&!has('milk'))return 'cake'
   return has('egg')?'pancake':'polenta'
  }
  if(has('coffee'))return 'tea'
  if(has('egg')&&sweet)return 'pancake'
  if(has('egg')||has('butter')||any(caps)||has('toma')||has('bread'))return 'skillet'
  if(any(roots))return 'soup'
  if(any(herb)||has('lemon')||has('milk'))return 'tea'
  if(sweet)return 'jam'
  return 'salad'
 }
 const form=page?.form||improv(),pair=families.find(([a,b])=>any(a)&&any(b))?.[2]||null
 const lead=sorted.find(k=>!crocks.includes(k))||sorted[0]
 const color=any(['beet','chicory','berry','bilberry'])?0x932740:any(['tomato','lingonberry','barberry'])?0xc94321:
  any(['squash','carrot','buckthorn'])?0xe68126:has('coffee')?0x61341a:colours[form]
 return {key:form,items:[...items],id:signature(items),name:page?.name||food[lead]+' '+form,
  page:page?.i??-1,pair,extra,color}
}
