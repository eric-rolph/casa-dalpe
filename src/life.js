export const kinds=['beam','roof','wall','gutter','home']
export const labels=['Timber frame','Schist roof','Lime mortar','Larch gutters','Cabin joinery']
export const homes={A:'Casa del Sole',B:'Casa del Faggio'}
export const parts={
 beam:['First tie beam','North wall plate','Tie above the stove','West brace','Collar above the loft','Eastern truss','Kitchen purlin','The ridge beam'],
 roof:['Starter stones','Verge by the beech','Lower eave','Over the doorway','South slope','The valley side','Around the flue','Ridge caps'],
 wall:['Foot of the west wall','The low corner','Beside the threshold','Window reveal','Lost pointing','Above the lintel','Stove recess','The gable seam'],
 gutter:['Catch the first drip','West outlet','Above the steps','Doorway run','Join at the eaves','Long channel','The return','Last spillway'],
 home:['The bedstead','Weaving frame','Two pantry shelves','Pantry display','Hearth surround','A board for the jugs','Window boxes','The herb planter']
}
export const hours=['Morning','High sun','Golden hour','Moonrise'],seasons=['Autumn','Winter','Spring','Summer']
export const skyNotes={'Amber light':'Warm sun on the south wall. A good light for matching stone.','Light rain':'Rain threads through the birch. The workbench is yours whenever you want it.','Valley mist':'The old mule road disappears into cloud. Listen for the bells.','Fresh snow':'Snow settles in the seams of the canvas. The stove stays warm.','Clear skies':'A clean line of peaks beyond the pasture. A fine day to walk.'}
export function climate(s,add=0){
 const day=s.day+add,season=(day%32)/8,index=Math.floor(season+.5)%4,snow=Math.max(0,Math.min(1,(.78-Math.abs(season-1))*2.1))
 const pattern=[0,2,1,4,3,3,4,3,3,2,3,4,2,1,4,1,4,2,1,4,4,1,0,4,4,2,4,1,0,4,1,0]
 let sky=Object.keys(skyNotes)[pattern[day%32]]
 if(s.weather&&!add)sky=s.weather
 return {day,season,index,snow,sky,night:s.hour===3?1:0,daylight:[.57,1,0,0][s.hour],fog:sky==='Valley mist',rain:sky==='Light rain',flakes:sky==='Fresh snow'}
}
export function fresh(){return {rainJar:1,day:0,hour:2,weather:'',build:Object.fromEntries(['A','B'].flatMap(h=>kinds.map(k=>[h+k,0]))),harvest:{},pantry:{},book:{},plates:{},drawings:{},log:[],visits:[],activity:{},muted:false,started:false}}
import {chosenSlot} from './settlement.js'
export const key=chosenSlot(),sum=(s,h='')=>Object.keys(s.build).filter(k=>k.startsWith(h)).reduce((a,k)=>a+s.build[k],0)
export const harvest=[
 'Porcini|Wild quince|Rose hips|Chanterelles|Hazelnuts|Blackberries|Hedgehog mushrooms|Russet apple|Sloes|Chestnuts|Mountain thyme|Elderberries|Beech nuts|Wild pear',
 'Dried porcini|Medlar|Lingonberries|Oyster mushrooms|Juniper|Hawthorn berries|Velvet shanks|Winter savory|Crab apple|Walnuts|Bay leaves|Rowan berries|Beech mast|Persimmon',
 'Morels|Dandelion|Wild strawberry|Spring mushroom|Wild garlic|Violets|Dryad’s saddle|Nettles|Elderflower|Fiddleheads|Chives|Lemon balm|Sorrel|Primrose',
 'Summer truffle|Bilberries|Raspberries|Golden chanterelles|Meadow sage|Wild plums|Boletes|Peppermint|Redcurrants|Oregano|Wild fennel|Cherries|Marjoram|Apricot'
].map(a=>a.split('|'))
const dishes=[
 'Butter risotto|Quince cheese|Rose hip jelly|Golden tagliatelle|Hazelnut cake|Berry tart|Mushroom toast|Baked apple|Sloe compote|Castagnaccio|Thyme focaccia|Dark fruit syrup|Toasted seed bread|Pears in wine',
 'Porcini broth|Medlar paste|Red berry jam|Creamy polenta|Juniper cabbage|Hawthorn cordial|Winter noodle soup|Savory white beans|Spiced apple butter|Walnut agnolotti|Bay potatoes|Rowan relish|Winter seed loaf|Persimmon cream',
 'Morel omelette|Dandelion greens|Tiny fruit crostata|Mushroom frittata|Wild garlic pesto|Violet biscuits|Spring stew|Nettle gnocchi|Elderflower fritters|Fern pie|Chive ricotta|Balm infusion|Sorrel soup|Primrose shortbread',
 'Truffle tajarin|Bilberry dumplings|Raspberry granita|Chanterelle crêpes|Brown butter ravioli|Plum preserve|Bolete skewers|Cold mint tea|Currant panna cotta|Oregano flatbread|Fennel taralli|Cherry spoon cake|Marjoram torta|Apricot jam'
].map(a=>a.split('|'))
export const recipes=[['Polenta & toma','Cornmeal'],['Bread soup','Rye'],['Beans & onions','Borlotti'],['Sage potatoes','Potato'],...harvest.flatMap((row,i)=>row.map((item,j)=>[dishes[i][j],item]))]
export const visitors=[
 ['Teresa','Chestnut farmer','My father used to hide the key in the dry wall. Then one winter he pointed every last gap with lime.','A handful of chestnuts','Chestnuts'],
 ['Aldo','Village carpenter','I found an axe mark in that lintel. See the two Vs? My grandfather signed his work that way. Give me the heavy end.', 'Raise a beam together'],
 ['Viola','Field botanist','That silver line above the trees is an old irrigation ditch. Follow it in spring and you’ll come home smelling of garlic.','A twist of wild garlic','Wild garlic'],
 ['Teresa','Chestnut farmer','My sister carried a quince in her coat to school. By noon the whole cloakroom smelled like honey.','A quince from the orchard','Wild quince'],
 ['Aldo','Village carpenter','When I was little, a slate would tell us when it was ready. A clear ring for the ridge, a dull knock for the path.','Help with a cross beam'],
 ['Viola','Field botanist','My herbarium has an empty page for every month I spent away. The violets are the first thing I press each year.','Pressed violets','Violets'],
 ['Teresa','Chestnut farmer','We used to dance on the threshing floor. Three turns and you’d have your socks full of husks.','A tin of hazelnuts','Hazelnuts'],
 ['Aldo','Village carpenter','The carpenter up the valley kept a blind mule. It knew every step between the sawmill and this door.','Steady a wall plate'],
 ['Viola','Field botanist','A redcurrant seed can travel all the way up from the valley in a blackbird. That’s how I like to think this bush got here.','Redcurrants in a paper bag','Redcurrants'],
 ['Teresa','Chestnut farmer','We would leave pears wrapped in straw under the bed. Every morning someone would sneak one before breakfast.','Two wild pears','Wild pear'],
 ['Aldo','Village carpenter','Even indoors the beams kept growing darker. Forty years later I can still see the pale square where the old clock hung.','Lift a length of larch'],
 ['Viola','Field botanist','I have walked all afternoon looking for the first elderflower. I found it just as I came back to the gate.','A spray of elderflower','Elderflower']
]
export function caller(s){return s.day%2===1&&s.hour!==3?Math.floor(s.day/2)%visitors.length:-1}
export function visitor(s){return s.farm?.heat<2||s.visits.includes(s.day)?-1:caller(s)}
