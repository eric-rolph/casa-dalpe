# Along the beech trail

Walk up to the dog rose on a clear morning. In late spring it carries pale flowers. Through summer the petals give way to green hips. By autumn the hips are bright red, and a few stay on the bare canes through winter. A robin often starts the day here.

![The old pasture above the trail](pasture.jpg)

## Looking closely

The harvest view uses the same plant you saw on the walk. Choose **Look closer** or press **Z**. Drag, scroll or use the arrow keys. Press **Escape** once to return to your work. For a quick look, hold the right mouse button and release it when you're done.

| Place to pause | Details to look for |
| --- | --- |
| A patch of summer brambles | Each [raspberry](https://plants.ces.ncsu.edu/plants/rubus-idaeus/) has a cluster of small drupelets. Follow a leaflet back to its shared stalk. Look for the hooks along the cane. |
| The small trees of the trail | Each one keeps its place, its branches and its species through the year. Visit the wild apple by Il Gomito in blossom, in fruit and in snow. The Briançon plum by the kitchen garden is a wild plum of the valleys around the Monviso. Its fruit is yellow. |
| Under the beeches | The [beech](https://plants.ces.ncsu.edu/plants/fagus-sylvatica/) husk splits into four parts. Look for three-sided nuts inside. [Hazelnuts](https://plants.ces.ncsu.edu/plants/corylus-avellana/) sit in leafy husks. |
| A low berry bush | [Bilberries](https://www.infoflora.ch/fr/flore/vaccinium-myrtillus.html) hang singly from short stalks. Redcurrants hang in strings. Look for the three needles around a juniper shoot. |
| The broken stump | Oyster mushrooms spread like overlapping fans. Winter velvet shanks have small, warm caps on dark stems. In spring the [dryad’s saddle](https://www.first-nature.com/fungi/polyporus-squamosus.php) forms a much broader patterned shelf. |
| The edge of the kitchen garden | Follow a pumpkin runner and compare it with the compact center of a [courgette](https://gardeningsolutions.ifas.ufl.edu/mastergardener/resources/plantid/vegetables/squash-zucchini/). A beet has deep red veins. Florence fennel has finely divided leaves. |

The game compresses a year into 32 mornings. For variety, the same 14 places can feature different species at different times of year. Plants replenish overnight, and each bed fits three crops at a reduced scale. Winter genepì and sliced porcini hang on drying lines. The trees stay the same all year. Only the plants on the ground between them change. These stylized models are for play. They cannot establish whether a plant or fungus is safe to eat.

## Sound across the valley

Thirteen edited clips play from the game files. In clear weather the robin, blackbird and great tits call from their perches. The sound moves as you turn. A flushed bird cuts off its song. Inside a building the roof softens the higher frequencies. The field recordings fall quiet in rain and falling snow.

The [robin](https://www.inaturalist.org/observations/297884338) was recorded at Cucchiales in Valle Maira. The evening bed combines [bush crickets and the Torrente Varaita](https://freesound.org/people/dobroide/sounds/352706/) from Bellino. Other Italian recordings come from Cantalupa, Cesana Torinese and Villar San Costanzo. The [marmot](https://www.inaturalist.org/observations/130152349) and [wolf](https://www.inaturalist.org/observations/229491499) were recorded across the border in the French Hautes-Alpes. The owl, buzzard, marmot and wolf are distant calls. The animals making them are outside the playable area.

See the [recordists, original sources, edits and excerpt times](../public/assets/valle-recordings.txt). The recordings retain their [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license. The offline HTML includes the audio and credits.

## Verification

- [Trail plants](../tests/flora.mjs) builds 56 harvests at their trail coordinates and checks the cut parts, stems, mesh attributes and nectar after gathering.
- [Stump contacts](../tests/fans.mjs) checks attachment to the wood and cap exposure for all twelve shelf mushrooms.
- [Wildlife](../tests/wildlife.mjs) exercises approach, flight, roosting and seasonal changes on an open slope. It does not test every flight past a building or tree.
- [Trail walk](../tests/beech.py) opens a real journal walk, examines a cluster, changes to a narrow screen and gathers the rose hips. It checks that inspection left the basket empty and all thirteen recordings loaded.
