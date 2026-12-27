import {harvest,growing,climate,seasons} from './life.js'
import {crops} from './seedling.js'

export const staples=['Toma','Potato','Onion','Rice','Egg','Butter','Rye bread','Honey','Milk','Buckwheat flour','Sage','Beans','Apple','Lemon','Pasta']
export const produce=[...staples,...harvest.flat(),...crops.filter(Boolean)]
export const indexOf=item=>produce.indexOf(item)
export const stored=(s,item)=>staples.includes(item)?Infinity:(s.pantry[item]||0)
export const keyFor=items=>items.map(indexOf).sort((a,b)=>a-b).join('.')
export const unpack=key=>key.split('.').map(k=>produce[+k])
export const missing=(s,items)=>items.filter((n,i)=>stored(s,n)<=items.slice(0,i).filter(m=>m===n).length)
export const count=s=>Object.keys(s.ricette?.pages||{}).length
export const cupboard=s=>s.ricette??={pages:{},clues:[],packed:{},stars:[],basket:[]}

// Exact traditions are small, remembered combinations. Additional ingredients
// are recorded as personal variations under the same page, independent of order.
const traditions=[
 ['The herder’s skillet','skillet','Potato|Toma|Sage','Brown the potato first. Melt the toma over it with a leaf of sage.'],
 ['Amber orchard','pancake','Apple|Honey|Egg','Dip apple slices in beaten egg. Fry until the honey browns at the edges.'],
 ['Onion risotto','risotto','Rice|Butter|Onion','Soften the onion in butter before you add the rice.'],
 ['Snow at the window','tea','Lemon|Honey|Sage','One sage leaf in a cup of hot lemon, sweetened with honey.'],
 ['Aldo’s crust','skillet','Rye bread|Toma','Warm the cheese just until it runs into the holes in the rye.'],
 ['Two orchard apples','jam','Apple|Apple|Lemon','Two apples to one lemon. Leave a little peel for colour.'],
 ['Rice pudding with honey','risotto','Milk|Rice|Honey','Cook rice in milk as slowly as you like. Stir in honey last.'],
 ['Panissa by the hearth','risotto','Beans|Rice|Onion','Start with one onion. Cook the rice in the broth from the beans.'],
 ['Buckwheat gnocchi','gnocchi','Potato|Buckwheat flour|Egg|Butter','Mix potato, egg and buckwheat flour. Roll the gnocchi and brown them in butter.'],
 ['Butterfly pasta','pasta','Pasta|Sage|Butter','Toss in the pasta as soon as the sage crackles in the butter.'],
 ['A tart for two','tart','Apple|Buckwheat flour|Butter|Honey','Lay apple fans on a buttery buckwheat crust. Glaze with honey.'],
 ['Cake for the dance','cake','Buckwheat flour|Milk|Egg|Butter|Honey','Beat an egg with milk, butter and honey. Fold in the buckwheat flour.'],
 ['Stonecutter’s pot','soup','Rye bread|Onion|Beans','A heel of rye thickens the bean pot. Start with an onion.'],
 ['Polenta with toma','polenta','Buckwheat flour|Toma|Milk','Dark flour stirred into milk. Toma melts into the folds.'],
 ['The shepherd’s fold','pancake','Buckwheat flour|Egg|Milk|Toma','Fold a milk and egg buckwheat crêpe over warm cheese.'],
 ['Frittata with toma','skillet','Potato|Onion|Butter|Egg|Toma','Fry potato and onion in butter, then cover with egg and cheese.'],
 ['Under the beeches','risotto','Porcini|Rice|Butter','Butter carries the scent of porcini into the rice.'],
 ['Teresa’s chestnut cake','cake','Chestnuts|Egg|Honey','Chestnuts, an egg and a stripe of honey. No flour in this one.'],
 ['Barberries at first frost','jam','Barberries|Lemon|Honey','Barberries will soften with lemon and honey.'],
 ['Chanterelle pasta','pasta','Chanterelles|Pasta|Toma','Toss yellow chanterelles through your pasta with a shaving of toma.'],
 ['Blackberry tart','tart','Blackberries|Buckwheat flour|Butter','Blackberries stain a buttery buckwheat crust deep purple.'],
 ['Rose hip tea','tea','Rose hips|Mountain thyme|Honey','Steep rose hips with mountain thyme. A teaspoon of honey is plenty.'],
 ['Pasta in pine nut sauce','pasta','Stone pine nuts|Pasta|Milk','Stone pine nuts crushed in a little milk cling to pasta.'],
 ['Lingonberry crêpes','pancake','Lingonberries|Egg|Buckwheat flour','Fold lingonberries into a batter of egg and buckwheat flour.'],
 ['Dried porcini soup','soup','Dried porcini|Potato|Onion','Potatoes take up the broth of dried porcini and onion.'],
 ['Sea buckthorn jam','jam','Sea buckthorn|Apple|Lemon','A cup of sea buckthorn, one apple and the juice of a lemon.'],
 ['Viola’s green ribbons','pasta','Wild garlic|Pasta|Butter','Early garlic leaves stain the pasta green. Finish with butter.'],
 ['A pocket of violets','tea','Violets|Honey|Lemon','Violets from the spring trail, a spoon of honey and lemon.'],
 ['Dandelion salad','salad','Dandelion|Egg|Lemon','Tender dandelions, a soft egg and a squeeze of lemon.'],
 ['Gnocchi with morels','gnocchi','Morels|Potato|Buckwheat flour','Spring morels, potatoes and flour from the dark sack.'],
 ['Bilberry cake','cake','Bilberries|Buckwheat flour|Egg','Fold bilberries through an egg and buckwheat batter.'],
 ['Briançon plum tart','tart','Briançon plums|Butter|Buckwheat flour','Turn the small yellow plums cut side up in butter and buckwheat pastry.'],
 ['Summer truffle risotto','risotto','Summer truffle|Toma|Rice','A sliver of summer truffle over rice and toma.'],
 ['The muleteer’s flask','tea','Horse mint|Lemon','Mint from the summer pass, a twist of lemon.'],
 ['Panzanella at the gate','salad','Ribbed tomatoes|Rye bread|Onion','Tomato juices soften yesterday’s rye. Add a few rings of onion.'],
 ['Carrot soup','soup','Golden carrots|Onion|Butter','Sweet carrots and an onion, softened in butter.'],
 ['Chicory with apple','salad','Red chicory|Apple|Toma','Slice the apple into the red chicory. Crumble the toma over it.'],
 ['Beetroot gnocchi','gnocchi','Striped beets|Potato|Buckwheat flour','Grate striped beets into the potato. Work in the buckwheat flour.'],
 ['Pumpkin gnocchi','gnocchi','Fluted pumpkins|Buckwheat flour|Butter|Sage','Fluted pumpkin and buckwheat dumplings in sage butter.'],
 ['Garden vegetables in the pan','skillet','Yellow peppers|Striped courgettes|Aubergines|Ribbed tomatoes|Onion','Pepper, courgette, aubergine, tomato and onion fill the pan to its rim.']
]
export const pages=traditions.map(([name,form,list,hint],i)=>({name,form,items:list.split('|'),hint,i}))
const priority=pages.slice().sort((a,b)=>b.items.length-a.items.length)
const hasAll=(a,b)=>{
 const left=a.slice()
 for(const n of b){const i=left.indexOf(n);if(i<0)return false;left.splice(i,1)}
 return true
}
export const signature=items=>priority.find(p=>hasAll(items,p.items))
export const found=(s,p)=>!!s.ricette?.pages[p.i]
const colors={pasta:0xe4a942,tart:0xbb4e30,pancake:0xde8933,skillet:0xc46b26,soup:0xcf732a,tea:0xd28132,risotto:0xf0cc80,salad:0x799443,jam:0xb13431,cake:0xb76524,polenta:0xedb838,gnocchi:0xe8bd6b}
const fruit=/apple|berr|cherr|buckthorn|sloe|hips|plum|currant|hawthorn/i
const greens=/sage|garlic|herb|thyme|mint|violet|elderflower|primrose|nettle|genepì|savory|dandelion|fennel|caraway|mantle|yarrow/i
const mushroom=/porcini|mushroom|milk cap|chanterelle|morel|shank|truffle|bolet|dryad/i
function improv(a){
 const has=n=>a.includes(n),sweet=a.some(n=>fruit.test(n))||has('Honey')
 if(has('Pasta'))return 'pasta'
 if(has('Rice'))return 'risotto'
 if(has('Buckwheat flour')){
   if(has('Potato'))return 'gnocchi'
   if(has('Butter')&&sweet)return 'tart'
   if(sweet&&!has('Milk'))return 'cake'
   return has('Egg')?'pancake':'polenta'
 }
 if(has('Egg')&&sweet)return 'pancake'
 if(has('Egg')||has('Butter')||a.some(n=>mushroom.test(n)))return 'skillet'
 if(has('Beans')||has('Potato')||has('Onion'))return 'soup'
 if(a.some(n=>greens.test(n))||has('Lemon'))return 'tea'
 if(sweet)return 'jam'
 return has('Toma')||has('Rye bread')?'skillet':has('Milk')?'tea':'salad'
}
const names={skillet:'skillet',soup:'potage',pasta:'ribbons',pancake:'crêpe',salad:'salad',polenta:'polenta',tea:'infusion',gnocchi:'gnocchi',jam:'compote',cake:'cake',risotto:'risotto',tart:'tart'}
const special={Onion:'Sweet onion',Pasta:'Hand-cut',Egg:'Golden egg',Rice:'White',Milk:'Warm milk','Buckwheat flour':'Buckwheat'}
export const comforts={
 pick:['Keen eye','Gather one extra portion next time'],
 beam:['Strong arms','Set two beams on the next lift'],
 wall:['Steady hands','Repoint two sections on your next wall'],
 walk:['Light feet','Walk faster until morning']
}
// In improvised dishes the cook can discover a second comfort by finding
// ingredients that work together. A pair must come from two separate slots.
const pairings=[
 [/porcini|truffle|mushroom|milk cap|chanterelle|morel|bolet|shank|dryad/i,/sage|garlic|thyme|onion|leek|savory/i,'Under the trees','beam'],
 [/berry|berries|cherr|sloe|buckthorn|hips|currant/i,/lemon|mint|mantle|violet|honey/i,'Berry path','walk'],
 [/toma|milk$/i,/apple|pine nut|chestnut|hazelnut/i,'Lunch in the hay','wall'],
 [/tomato|aubergine|courgette|peppers/i,/oregano|garlic|caraway|fennel/i,'Sun garden','pick'],
 [/carrot|beet|radish|turnip|pumpkin/i,/butter|sage|thyme|savory/i,'Cellar stores','wall'],
 [/rye bread/i,/egg|beans|butter/i,'Loaf for the climb','beam'],
 [/apple|plum/i,/lemon|honey|mint/i,'Orchard walk','walk'],
 [/violet|elderflower|primrose|dandelion/i,/lemon|honey|mint/i,'Among blossoms','pick'],
 [/potato/i,/onion|leek|garlic|chives/i,'Supper in the shed','wall'],
 [/rice|pasta/i,/toma|butter/i,'Dairy round','pick'],
 [/hazelnut|chestnut|pine nut|beech nut|beech mast/i,/honey|butter/i,'By the embers','beam'],
 [/egg/i,/chives|leek|sage|nettle|oregano|garlic/i,'Morning greens','pick']
]
function freestyleName(a,lead,form){
 const base=special[lead]||lead
 const other=[...new Set(a)].filter(n=>n!==lead)
 const second=other.find(n=>!staples.includes(n))||other.find(n=>!['Butter','Milk','Egg','Rice','Buckwheat flour','Pasta'].includes(n))||other[0]
 const count=a.filter(n=>n===lead).length
 const first=count>1?(count===2?'Double ':count===3?'Triple ':'Extra ')+base.toLowerCase():base
 if(!second)return first+' '+names[form]
 const side=second==='Buckwheat flour'?'buckwheat':second.toLowerCase()
 if(['Rice','Pasta'].includes(second))return first+' '+names[form]
 if(second==='Butter')return first+' '+names[form]+' in brown butter'
 return first+' & '+side+' '+names[form]
}
export function resolve(items){
 if(items.length<1||items.length>5||items.some(n=>indexOf(n)<0))throw Error('Invalid cooking basket')
 const key=keyFor(items),a=unpack(key),p=signature(a),form=p?.form||improv(a)
 const lead=a.find(n=>!staples.includes(n))||a.find(n=>!['Milk','Rice','Butter','Buckwheat flour','Pasta','Egg'].includes(n))||a[0]
 const extra=p?a.slice():[]
 if(p)for(const n of p.items)extra.splice(extra.indexOf(n),1)
 const name=p?.name||freestyleName(a,lead,form)
 const perk=['tea','jam','salad'].includes(form)?'pick':['cake','pancake','tart'].includes(form)?'walk':['polenta','gnocchi','skillet'].includes(form)?'beam':'wall'
 const color=/blackber|bilber|elderb|crowb|beet|sloe|violet|chicory/i.test(lead)?0x82334a:/tomato|cherr|raspb|straw|hips|lingon|barber/i.test(lead)?0xc54223:
   greens.test(lead)&&!['tea','cake','tart'].includes(form)?0x759038:/carrot|pumpkin|buckthorn|plums/i.test(lead)?0xe48922:colors[form]
 // Cooking a local dish and using a harvest each add a use of its comfort.
 const strength=1+Number(!!p)+Number(a.some(n=>!staples.includes(n)))
 const pair=!p&&pairings.find(([a1,a2])=>a.some((n,i)=>a1.test(n)&&a.some((q,j)=>i!==j&&a2.test(q))))
 const pairing=pair?pair[2]:null
 const second=pair?(pair[3]===perk?({beam:'wall',wall:'beam',pick:'walk',walk:'pick'})[perk]:pair[3]):null
 return {items:[...items],key,form,name,extra,perk,strength,color,pairing,second,page:p?.i??-1}
}
export function benefit(m){
 if(m.second)return benefit({...m,second:null})+' · '+comforts[m.second][0]+' ×1'
 if(m.strength===1)return comforts[m.perk][1]
 const n=m.strength
 return {wall:'Double progress for the next '+n+' wall repairs',beam:'Set two beams per lift for the next '+n+' lifts',walk:'Walk faster for '+n+' days',pick:'Gather an extra portion the next '+n+' times'}[m.perk]
}
export function source(s,n){
 const k=produce.indexOf(n)-staples.length
 if(k<0)return {text:'Camp staple'}
 if(k>=56)return {text:'Grow in the kitchen garden',to:'garden'}
 const season=Math.floor(k/14),i=growing[season].indexOf(n)
 if(season!==climate(s).index)return {text:seasons[season]+' · Beech trail'}
 return s.harvest[i]===s.day?{text:'Back tomorrow · patch '+(i+1)}:{text:'Forage · patch '+(i+1),to:'pick'+i}
}
export function discover(s,mix,spendCrop){
 const book=cupboard(s)
 if(missing(s,mix.items).length)return false
 for(const item of mix.items){
   const i=crops.indexOf(item)
   if(i>=0)spendCrop(i)
   else if(!staples.includes(item))s.pantry[item]--
 }
 const slot=mix.page<0?mix.form:mix.page
 const page=book.pages[slot]??={day:s.day,variations:{}}
 const v=page.variations[mix.key]??={day:s.day,count:0}
 v.count++;v.last=s.day;book.last=mix.key
 book.packed[mix.key]=(book.packed[mix.key]||0)+1
 book.basket=[]
 if(book.pin===mix.page)delete book.pin
 return true
}
export function taste(s,key){
 const book=cupboard(s)
 if(!book.packed[key])return false
 if(!--book.packed[key])delete book.packed[key]
 const mix=resolve(unpack(key))
 function give(perk,n){
   if(perk==='walk')book.walk=Math.max(book.walk??-1,s.day-1)+n
   if(perk==='wall')s.gravel=(s.gravel||0)+n
   if(perk==='beam')s.lift=(s.lift||0)+n
   if(perk==='pick')book.pick=(book.pick||0)+n
 }
 give(mix.perk,mix.strength)
 if(mix.second)give(mix.second,1)
 return mix
}
