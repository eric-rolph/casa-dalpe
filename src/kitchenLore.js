import {pages,found,unpack,staples} from './ricette.js'

// A nudge towards a method or pairing. The cook can turn the page over
// for the full family note, or collect it from somebody in the valley.
export const whispers=[
 'Look for the scrap under a stone on the camp table.',
 'The hens and the hives supply the rest of this crêpe.',
 'Slice the bulb paper thin. Start the risotto with a pat from the churn.',
 'Rub a grey-green leaf between your fingers. Sweeten the tea from the hive.',
 'The carpenter melts a slice of local cheese on his toast.',
 'Take two from the same tree. A squeeze of citrus helps the jam set.',
 'For rice pudding, scrape the last drops from the comb.',
 'For panissa you’ll need the rice tin and a bulb that makes you cry.',
 'Dark flour and a fresh egg for the dumplings. Brown them in a pat from the churn.',
 'Fry the velvety leaves in butter before the pasta goes in.',
 'For the pastry, rub butter into dark flour. Glaze the fruit with a spoonful from the hive.',
 'The hens supply the egg. Ask at the dairy for a jug and a pat, then sweeten with honey.',
 'Thicken the bean soup with yesterday’s loaf. Start with a sliced bulb.',
 'Ask at the dairy for a jug and a wedge. Stir both into the porridge.',
 'One egg and a splash of milk make the batter. Wrap it round a slice of cheese.',
 'Fry the potato and a sliced bulb in butter. Crack an egg over them and grate some cheese.',
 'There’s a drawing of this risotto on the carpenter’s bench.',
 'Teresa leaves the flour out. One egg binds the cake and the bees supply the icing.',
 'Stir in a spoonful from the hive and squeeze in some citrus.',
 'Shave the local cheese over a plate of pasta and golden caps.',
 'Purple fingers give this tart away. Rub butter into dark flour for the crust.',
 'Pick a sprig of thyme from the rocks. Sweeten the tea from the hive.',
 'Crush the nuts in a splash of milk. The sauce clings to broad ribbons.',
 'For these winter crêpes, beat an egg into dark flour. Leave out the milk.',
 'Two things from the cellar go into this broth. Peel one and dig the eyes out of the other.',
 'One orchard apple and a squeeze of citrus help the jam set.',
 'Viola cooks the leaves in butter and tosses them with ribbons of pasta.',
 'Add a squeeze of yellow citrus and a spoonful from the hive to the cup.',
 'A soft egg and a tart dressing take the edge off these bitter leaves.',
 'Tuck the mushrooms into dumplings made with dark flour and a mashed potato.',
 'Keep the berries whole. Fold them into a cake batter of egg and dark flour.',
 'Nestle the fruit halves in a crust of dark flour and a pat from the churn.',
 'The herder brings a wedge of cheese. Grate it over the rice before adding the shavings.',
 'One twist of yellow peel for the tea.',
 'Soak yesterday’s rye in the tomato juice. Slice a bulb into rings.',
 'A sketch by the spring trough shows what goes into this soup.',
 'Add a crisp orchard fruit and crumble the local cheese over the leaves.',
 'Dust the board with dark flour. Roll pink potato dumplings on it.',
 'Dark flour holds the dumplings together. Fry a velvety leaf in butter for the sauce.',
 'Fill the pan with a yellow pepper, a striped squash, a purple fruit and a red one. Slice an onion over them.'
]
export const linenNames=['Hearth check','Glacier blue','Woodland sage','Quince orchard','Berry picking','Edelweiss']
export function ledger(s){
 const records=Object.entries(s.ricette?.pages||{})
 const recipes=pages.filter(p=>found(s,p)).length
 const wild=new Set()
 let variations=0,freestyle=0
 for(const [id,page] of records){
   for(const key of Object.keys(page.variations)){
     const a=unpack(key)
     if(Number.isNaN(+id))freestyle++
     else if(a.length>pages[id].items.length)variations++
     for(const n of a)if(!staples.includes(n))wild.add(n)
   }
 }
 const goals=[
   ['The camp linen',1,1],
   ['Cook a local recipe',recipes,1],
   ['Improvise',freestyle,3],
   ['Different finds or crops',wild.size,5],
   ['Recipe variations',variations,8],
   ['Local recipes',recipes,pages.length]
 ].map(([hint,n,total],i)=>({i,hint,n,total,unlocked:n>=total,name:linenNames[i]}))
 return {goals,recipes,variations,freestyle}
}
export function active(s){
 const a=[],b=s.ricette
 if(s.lift)a.push('Strong arms ×'+s.lift)
 if(s.gravel)a.push('Steady hands ×'+s.gravel)
 if(b?.pick)a.push('Keen eye ×'+b.pick)
 if(b?.walk>=s.day)a.push('Light feet through day '+(b.walk+1))
 return a.join('  ·  ')
}

// Source survives discovery. These are the voices of the valley residents.
export const letters={
 0:'Wait for the last crackle before you tip the pan.',
 16:'The first rains bring porcini. Look for the beech with a split trunk on the bend.',
 35:'Rinse the roots at the trough. Save the tops for stock.',
 17:'My sister takes the middle slice before it cools. I keep the corners for myself.',
 4:'I’d balance the bread on a clean offcut and warm it by the plane shavings.',
 26:'In April my hands smell of garlic all the way home.',
 18:'A jar on the sill catches the last low sun. For an hour the whole room goes pink.',
 12:'The masons sat on the first course of stones to eat their soup.',
 27:'I keep one blossom back for the blank page in my herbarium.',
 11:'At the dance we wrapped little squares of this cake in a clean handkerchief.',
 7:'Down on the plain the fields look like mirrors in the spring.',
 5:'My mother tucked a strip of peel under the lid so we could tell the jars apart.',
 10:'I gave the first tart I made to the postman. He walked back for the plate in May.',
 13:'When the spoon stood on its own we knew it was time to bring the stools in.',
 3:'On snow days we used to watch the shape of the steam against the window.'
}
