import {pages,found,unpack,staples} from './ricette.js'

// A nudge towards a method or pairing. The cook can turn the page over
// for the full family note, or collect it from somebody in the valley.
export const whispers=[
 'Up by the range, a shepherd has pinned a scrap to the upright.',
 'An orchard crêpe. The hens and the hives supply the rest.',
 'A pale risotto. Cut the bulb so thin it almost disappears.',
 'Our winter tisane uses one velvet leaf and something from the hives.',
 'The carpenter melts a slice of the valley’s cheese over his toast.',
 'Pick a pair from the same tree. A little citrus sets the preserve.',
 'A white pudding, sweetened in the comb and stirred in the dairy.',
 'Two pantry sacks and a bulb. The risotto they cook down on the plain.',
 'Dark flour, something from the henhouse and a pat from the churn make these dumplings.',
 'Two things sizzle together before the ribbons go in. A leaf and a pat of gold.',
 'For the lattice, rub a pat of gold into dark flour. Brush the fruit with something from the hive.',
 'A cake from the dark sack. Visit a hen, the dairy twice and a beekeeper.',
 'Yesterday’s loaf thickens a soup of pulses and one white bulb.',
 'Two things from the dairy, one liquid and one solid, soften a porridge of dark grain.',
 'A savoury crêpe. Try a fresh egg and two gifts from the dairy.',
 'An avalanche of cheese over an egg, a bulb and a tuber fried in butter.',
 'There’s a drawing of this forest risotto on the carpenter’s bench.',
 'Teresa bakes a flourless cake with a gift from the hens and one from the bees.',
 'A spoon from the hives and a sour squeeze turn hard fruit into amber.',
 'A tangle of ribbons and golden caps, dusted with the valley’s cheese.',
 'Purple fingers give this pastry away. Rub a little butter into the dark sack.',
 'A hot drink for the pass. Add a fragrant sprig from the rocks and something sweet.',
 'A pale sauce with a splash from the dairy coats these ribbons.',
 'Fold the little red berries into a mountain crêpe. No milk today.',
 'A winter broth with two vegetables that keep well in the cellar.',
 'One orchard apple and a squeeze of citrus brighten the orange preserve.',
 'Viola brings this leaf for a butter sauce to coat her ribbons.',
 'An aromatic cup for spring. Balance the sour fruit with a spoon from the hive.',
 'A salad of lion’s teeth. A hen’s gift and something tart mellow the bitterness.',
 'Spring mushrooms tucked into dumplings of dark flour and a tuber.',
 'A cake as blue as the sky before dawn. A hen binds the dark grain.',
 'Orchard halves in a dark pastry shell. You’ll want something from the churn.',
 'A few shavings perfume this rice dish. The dairy sends a wedge to finish it.',
 'One twist of yellow peel in a cool, fragrant summer tea.',
 'A Tuscan bread salad with a few thin rings of a white bulb.',
 'The spring trough holds a clue to a soup the colour of the setting sun.',
 'A bitter leaf, an orchard crunch and a crumble from the dairy.',
 'Turn potato pillows pink. Dust the board with flour from the dark sack.',
 'Orange dumplings of dark grain. Brown a leaf in butter to finish.',
 'A garden pan of yellow, striped, purple, red and white. The white one makes your eyes water.'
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
   ['Discover a mountain recipe',recipes,1],
   ['Improvise three dishes',freestyle,3],
   ['Use five different wild or garden ingredients',wild.size,5],
   ['Make eight personal variations',variations,8],
   ['Complete the mountain book',recipes,pages.length]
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
 0:'On my first day up here, I learned to wait for the last little crackle from the pan.',
 16:'The first rains bring porcini. Look for the beech with a split trunk on the bend.',
 35:'Cold spring water takes every grain of soil out of the roots. Save the green tops for stock.',
 17:'My sister takes the middle slice before it cools. I keep the corners for myself.',
 4:'I’d balance the bread on a clean offcut and warm it by the plane shavings.',
 26:'You can smell this valley in April with your eyes closed.',
 18:'A jar on the sill catches the last low sun. For an hour the whole room goes pink.',
 12:'The men who built this wall ate their soup resting on the very first course.',
 27:'I keep one blossom back for the blank page in my herbarium.',
 11:'At the dance we wrapped little squares of this cake in a clean handkerchief.',
 7:'Down on the plain the fields look like mirrors in the spring.',
 5:'My mother tucked a strip of peel under the lid so we could tell the jars apart.',
 10:'I gave the first tart I made to the postman. He walked back for the plate in May.',
 13:'When the spoon stood on its own we knew it was time to bring the stools in.',
 3:'On snow days we used to watch the shape of the steam against the window.'
}
