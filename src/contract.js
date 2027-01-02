// What the files in this folder may count on from each other: names, types
// and who makes them. It is kept as data, so that tests/contract.mjs can hold
// the code against it. docs/contract.md explains each table with an example.
// Only one person changes this file. Everybody else asks for the line they
// need, and gets it in both places.
const words=s=>s.trim().split(/\s+/)

// ── Files ─────────────────────────────────────────────────────────────
// A stays as it is. B stays too, but takes its places from places.js. C is
// written again under the same names. D stays with the rooms it was made for,
// and nothing new may import it.
export const files={
 A:words(`edges swift alberi alpenPot alpina arrivalRolls audioCache barrel beechLeaf botanicals campFire carry carve clasp cordwood craft crema dishArt
  doorway drinks enamel espresso feel fieldAudio fieldUi finishing fireRing flora foley fruiting fungi garnish grasp hand
  handLens haul herbs irrigation joinery kitchenLore knock ladle lantern leafFall linen melt moka morsel new-texture notebook
  paint paintMedia parterre patina physicsEntry pinch placing pointer pour purr ricette riders ritual roomInk seedling simmer sleeve soundMap
  spout stones tableware tilth toolHands toolMetal ui ware wildModels windowSoil`),
 B:words(`panelDrive bodies reach sound photo
  arrivalBrambles arrivalCloth arrivalCrates arrivalFell arrivalGround arrivalProps touchArrival touchBarrow
  campGround campNotebook campRange campTable campTent campWork firewood touchCamp touchFire
  bedwork handiwork kitchen roomBench roomBooks roomDesk roomHangs roomKit roomRest roomShelves roomStove touchBasics
  touchCandles touchDrapes touchRooms table basin rainbutt runoff solarGlass touchOpenings touchStores touchWater utilities
  brook elements leafwork leaves motes northside settled spurs sward terraces touchBrook touchGround valley
  bread conserva herbRail keepsake orto touchBoughs touchForage touchGarden touchTrail touchWood touchYard woodland yardKit
  insects micio neighbors roe songbirds supperGuest touchAnimals touchCat touchWild together
  byHand downpour drifts haze hours thin vault`),
 C:words('camp contacts exposure houses landscape life main rig roomlight settlement walk world'),
 D:words(`arrivalArt arrivalStakes arrivalStones arrivalView canopy cookbook firstCamp footings homesteading interiors loft
  maquette masonry meadow oldStone pane recipeNotes restoration salvage terraceView touchHides trailmap treenail waymarks`),
 // Files written against this contract. A new one is entered here first, and
 // may still be missing. Those in day/ stand in for the file of the same name
 // in src/, on the new page alone.
 N:words(`contract site foundState plans places store stays front journey daylight lamps day/dress night surfaces slabs timber works/bed works/sweep works/hang
  day/road day/roadArt day/roadGifts
  day/winter day/winterWork day/winterWare day/winterAir day/winterShelter day/roomHeat day/roomFire day/roomWare day/waterLine day/waterLineSite day/waterLineWare day/waterLineMetal day/waterLineFlex
  day/dwelling day/dwellingCraft day/dwellingFinish day/dwellingFit day/dwellingPlan day/dwellingWork day/dwellingFire day/dwellingFlights day/dwellingFlightsWalk day/dwellingFlightsCraft day/highRoof day/highRoofCover day/highRoofCraft
  day/path day/pathBirds day/pathInsects day/pathPlants day/pathRecordings day/pathRoe day/pathVoice
  day/table day/tableArt day/tableGarden day/tableHands day/tableKitchen day/tableLife day/tableProduce day/tableRecipes day/tableVessels
  day/company day/companyFoot day/companyLife day/companyWare day/companyYard day/companyHome day/companyRoute day/companyStay day/companyCloth day/figures day/figuresAssets day/figuresMotion day/figuresSurface
  day/joins day/joinsDepth day/joinsFall day/joinsFold day/joinsGrain day/joinsInset day/joinsLarch day/joinsPitch day/joinsSpall day/joinsStock day/joinsTrim day/joinsTurn day/joinsWear
  day/tandem day/tandemInput day/tandemWalk day/tandemBody day/tandemCloth day/tandemHands day/tandemLift day/tandemView
  day/main day/world day/forecast day/art day/daily day/ink day/bearings day/prints day/fieldbook day/panes day/landscape day/houses day/walk day/handiwork day/things day/litter day/oldWare day/reach day/holding day/bodies day/falling day/placing
  day/sky day/quick day/drifts day/orto day/patina day/crate day/coffee day/coffeeWare day/coffeeAir day/coffeeSound day/mason day/frameCuts day/frameWalls day/frameRoof day/frameTimber day/stone day/wood day/found
  day/skins day/slopeSeasons day/snowpack day/air day/meadow day/trees day/valley day/place-sound day/eaves day/rain`)
}
// What the new files give to everybody, once they are there.
export const gives={'day/panes':words('panes pointerAt'),'day/fieldbook':['fieldbook'],'day/ink':words('icon picture'),'day/prints':words('stones closeTo bearing album'),'day/art':['art'],'day/daily':['daily'],site:words('ground earth standing sun limits lost'),foundState:['found'],stays:words('journeyKey arrivalKey legacyKey slotKey lastKey stays doorstep remember asked'),plans:words('apply may'),places:words('place spots wood oldBeech carBirch birches yard'),store:words('openStore named'),journey:['startJourney'],
 'day/forecast':words('forecast weather windAt breeze'),daylight:words('make cover spots DOTS rainTop'),'day/sky':words('yard dome haze shade YARD'),'day/quick':['quick'],night:['make'],surfaces:words('surfaces rub PERSON CAT'),slabs:words('lay slopes plate'),timber:words('floor rafters poles under'),
 'day/frameCuts':words('prism meets subtract outside upperCut eaveSeat recess'),'day/frameWalls':words('wallCut cutWay cutPanel bedSeat finishWall'),
 'day/frameRoof':words('roofLights openingsIn mask lifted fittedPlate fittedBed'),'day/frameTimber':words('fittedFloor ridgeSpan ridgeCore fittedPoles'),
 'day/houses':words('houses finish pieces shut'),'day/mason':words('masonry again'),'day/stone':words('SKIN HUE ready material silk'),'day/wood':words('hull log plank nail rod strap leaf'),'day/found':words('rests webs spin islands'),'day/reach':words('reach mend heavy flicks materials'),'day/holding':words('reach mend heavy flicks materials'),'day/bodies':words('bodies loadPhysics groups'),'day/falling':words('bodies loadPhysics groups'),
 'day/placing':words('placing rim'),'day/drifts':['drifts'],'day/world':words('world makers assemble ground'),'day/landscape':words('make terrain ground pastureAt snowAt turfAt lying BEARS'),
 'day/snowpack':words('snowpack footing pastureAt turfAt snowAt lying BEARS bankVersion'),
 'day/slopeSeasons':words('climate groundCover seasons turf stoneWeather crown hillside'),
 'day/dress':words('dress withUniforms'),'day/eaves':['eaves'],'day/rain':words('precipitation shelter'),
 'day/walk':words('make indoors'),
 'day/skins':words('skins shared paint read dice'),'day/air':words('make air tear'),'day/meadow':words('make cover toWay step'),'day/trees':words('make trees'),'day/valley':words('make WINDOW'),'day/place-sound':['make'],'day/handiwork':['make'],'day/things':['make'],'day/litter':words('litter leaves hue dice leafShape'),'day/oldWare':words('plank slab shapes nail wick halo none DARK'),
 'day/coffee':['make'],'day/crate':['crates'],'day/patina':['surroundings'],
 'day/roadGifts':words('meetings'),'day/road':words('make names'),'day/roadArt':words('parked palette batch estate tokens overnight'),
 'day/winter':words('make'),'day/winterWork':words('positions work'),'day/winterWare':words('finishes part armful timber putage coupling plumbing sunbox'),'day/winterAir':words('elements flame vapour mist'),'day/winterShelter':words('shelter voice'),'day/roomHeat':['firesides'],'day/roomFire':['hearths'],'day/roomWare':words('furnace outlet'),
 'day/waterLine':['waterLine'],'day/waterLineSite':words('sites mainRun feed'),'day/waterLineWare':['waterWare'],'day/waterLineMetal':['cast'],'day/waterLineFlex':['cable'],
 'day/highRoof':words('roofJoints hasPoles closedHead roofDry courses rowDeeds highRoof roofReceipt cleatLens roofSound'),
 'day/highRoofCover':words('fixedLaps dressedPlate cover sarking propSeats packProps'),'day/highRoofCraft':words('roofButton roofFitting'),
 'day/dwelling':words('make'),'day/dwellingFlights':words('steps gapFor fixedPlace stairRun layout fittingFor'),'day/dwellingFlightsWalk':words('landing route canFit climber'),'day/dwellingFlightsCraft':words('cleat gripRope pendant brace score'),'day/dwellingFire':words('firePlaces firing'),'day/dwellingCraft':words('oak sap cut iron old rock felt hemp milk red dice shop clear batch rack top rackAt dims trestle scores jamb bundle supply button hingeRope lifted'),'day/dwellingFinish':words('stool fittings'),'day/dwellingFit':words('fitting'),'day/dwellingPlan':words('HOMES MATERIALS DOORS bench charges surface propAt steps stoop isDoor coat faceAt position joints courses rowDeeds intersects furnishing allowed offer'),'day/dwellingWork':words('seed rackId toolId jointId endPoints workshop'),
 'day/path':words('make'),'day/pathBirds':words('birds'),'day/pathInsects':words('pollinators'),'day/pathPlants':words('dice patches stage bears skins grow'),'day/pathRecordings':words('excerpt'),'day/pathRoe':words('roe'),'day/pathVoice':words('voices'),
 'day/table':words('make'),'day/tableArt':words('tau dice WOOD Batch studio'),'day/tableGarden':words('garden'),'day/tableHands':words('handwork'),'day/tableKitchen':words('kitchen'),'day/tableLife':words('tableLife'),'day/tableProduce':words('tint ear pod flower sample'),'day/tableRecipes':words('food crocks seeds seasons returns grow dishes steps signature resolve'),'day/tableVessels':words('blue basket bowl iron burner flames knife ladle dough serving'),
 'day/companyHome':words('closeTo footing onBoard supperRoom opening ajar passages'),'day/companyRoute':['walkHome'],'day/companyStay':words('requested shelter lodging'),'day/companyCloth':words('two satchel laySupper'),
 'day/company':words('make shareable'),'day/companyFoot':words('makeFeet'),'day/companyLife':words('people ids seasons seasonOf makeLife nameOf'),'day/companyWare':words('wood wares enamel littleLoaf provisions token chest hookCoat corner'),'day/companyYard':words('layout makeYard'),'day/figures':words('cast figure'),'day/figuresAssets':words('borrow'),'day/figuresMotion':words('cast animation'),'day/figuresSurface':words('wardrobe'),
 'day/joins':words('make'),'day/joinsDepth':words('depth'),'day/joinsFall':words('back fall'),'day/joinsFold':words('bank folds scale setOf'),'day/joinsGrain':words('record'),'day/joinsInset':words('build carve'),'day/joinsLarch':words('boardMat frame front makeBoard noise'),'day/joinsPitch':words('crossing pitch'),'day/joinsSpall':words('endAt spall spallGeometry'),'day/joinsStock':words('along basis shade shift stock'),'day/joinsTrim':words('finish lay'),'day/joinsTurn':words('stopAt turn'),'day/joinsWear':words('blank cut drop fit grit imprint joint marks months night note pack press read setting trim use'),
 'day/tandem':words('make'),'day/tandemInput':words('input'),'day/tandemWalk':words('walker'),'day/tandemBody':words('pair'),'day/tandemCloth':words('cloth lengths'),'day/tandemHands':words('gestures'),'day/tandemLift':words('lifting'),'day/tandemView':words('views'),
 'works/bed':['bed'],'works/sweep':['sweep'],'works/hang':['hang']}
export const classOf=f=>Object.keys(files).find(k=>files[k].includes(f))||null
export const kept=f=>'AB'.includes(classOf(f)||'-')

// Names that a file of A or B takes from another class. Whoever writes the
// left file again has to export these. B may import A freely.
export const needs={
 // A takes these from B
 bodies:{groups:'riders'},
 keepsake:{colors:'paint',block:'paint'},
 kitchen:{espressoCup:'espresso'},
 leaves:{muffle:'fieldAudio foley',escaping:'foley'},
 sound:{runoff:'barrel irrigation melt',tone:'knock',breath:'knock',heard:'knock',soundBus:'purr',recordedPurr:'purr'},
 // A and B take these from C
 world:{
  ground:`arrivalBrambles arrivalCloth arrivalCrates arrivalFell arrivalGround arrivalProps elements motes northside reach
   touchArrival touchBarrow touchCat touchFire touchGarden touchStores touchWood yardKit`,
  cabins:'northside settled touchOpenings',coords:'northside settled',world:'together'},
 landscape:{
  ground:`basin brook campGround campWork conserva insects micio roe settled songbirds sward touchAnimals touchBoughs
   touchBrook touchForage touchGround touchTrail touchWild woodland`,
  pastureAt:'brook downpour touchAnimals touchBoughs touchBrook touchForage touchGround touchTrail woodland',
  path:'brook sward touchAnimals touchBoughs touchForage touchGround touchTrail touchWild',
  trail:'songbirds touchTrail touchWild',trodden:'sward',brushed:'touchBoughs touchGround',
  // How deep the snow lies, how much of it a thing sinks, and what holds the grass down.
  snowAt:`arrivalCloth arrivalGround motes songbirds sward touchAnimals touchBarrow touchBoughs touchBrook touchCat touchForage
   touchGround`,lying:'bodies drifts sward',BEARS:'bodies drifts',turfAt:'drifts',lid:'sward',held:'sward',lidLore:'sward',snowLore:'sward',
  gatheringSites:'touchForage touchWild',stand:'touchWild',treeFeet:'woodland',pathSide:'woodland'},
 life:{
  climate:'campTable kitchen leafFall photo ricette utilities',seasons:'photo ricette',hours:'photo',key:'campNotebook photo',
  sum:'photo',harvest:'ricette',growing:'ricette woodland',visitors:'supperGuest table',caller:'table',fresh:'together'},
 houses:{texture:'craft fireRing herbRail new-texture roomKit yardKit'},
 exposure:{wetWood:'kitchen utilities'},
 roomlight:{roomlight:'touchOpenings',spots:'touchOpenings'},
 walk:{indoors:'elements'},
 // and these from D. The three makers are left out of the list in the parts,
 // the other three names move into a file that stays.
 masonry:{aggregate:'new-texture',jointProfile:'thin'},
 waymarks:{landmarks:'touchTrail touchWild'},
 arrivalStones:{stones:'touchArrival'},
 arrivalStakes:{stakes:'touchArrival'},
 touchHides:{hides:'touchOpenings'}
}
export const needed=(from,name)=>needs[from]?.[name]?words(needs[from][name]):[]

// ── Who builds what ───────────────────────────────────────────────────
// The new page is a list of six parts, which day/world.js calls in this
// order. Each part and each of its files has one owner, and so has every
// member that it puts on game. page is the integrator, who makes the rest.
export const lanes={
 page:{files:words('stays front contract site foundState plans places day/main day/world day/forecast day/art day/daily day/ink day/bearings day/prints day/fieldbook day/panes'),gives:words('scene camera renderer store journey weather daily sound name find solids obstacles block')},
 light:{make:'daylight',files:words('daylight lamps day/dress day/sky day/quick'),gives:words('shadow lamps daylight dress')},
 land:{make:'day/landscape',files:words('day/landscape day/skins day/slopeSeasons day/snowpack day/air day/meadow day/trees day/valley day/place-sound day/eaves day/rain day/houses day/mason day/frameCuts day/frameWalls day/frameRoof day/frameTimber day/stone day/wood day/found slabs timber'),gives:[]},
 walk:{make:'day/walk',files:words('day/walk surfaces'),gives:words('walk blocked')},
 hands:{make:'day/handiwork',files:words('day/handiwork day/reach day/holding day/bodies day/falling day/placing day/drifts day/orto works/bed works/sweep works/hang'),gives:words('hands world')},
 things:{make:'day/things',files:words('day/things day/litter day/oldWare'),gives:[]},
 coffee:{make:'day/coffee',files:words('day/coffee day/coffeeWare day/coffeeAir day/coffeeSound day/crate day/patina'),gives:[]},
 road:{make:'day/road',files:words('day/road day/roadArt day/roadGifts'),gives:words('road')},
 winter:{make:'day/winter',files:words('day/winter day/winterWork day/winterWare day/winterAir day/winterShelter day/roomHeat day/roomFire day/roomWare day/waterLine day/waterLineSite day/waterLineWare day/waterLineMetal day/waterLineFlex'),gives:words('winter')},
 dwelling:{make:'day/dwelling',files:words('day/dwelling day/dwellingCraft day/dwellingFinish day/dwellingFit day/dwellingPlan day/dwellingWork day/dwellingFire day/dwellingFlights day/dwellingFlightsWalk day/dwellingFlightsCraft day/highRoof day/highRoofCover day/highRoofCraft'),gives:words('dwelling')},
 path:{make:'day/path',files:words('day/path day/pathBirds day/pathInsects day/pathPlants day/pathRecordings day/pathRoe day/pathVoice'),gives:words('path')},
 table:{make:'day/table',files:words('day/table day/tableArt day/tableGarden day/tableHands day/tableKitchen day/tableLife day/tableProduce day/tableRecipes day/tableVessels'),gives:words('table')},
 company:{make:'day/company',files:words('day/company day/companyFoot day/companyLife day/companyWare day/companyYard day/companyHome day/companyRoute day/companyStay day/companyCloth day/figures day/figuresAssets day/figuresMotion day/figuresSurface'),gives:words('company')},
 joins:{make:'day/joins',files:words('day/joins day/joinsDepth day/joinsFall day/joinsFold day/joinsGrain day/joinsInset day/joinsLarch day/joinsPitch day/joinsSpall day/joinsStock day/joinsTrim day/joinsTurn day/joinsWear'),gives:words('joins')},
 tandem:{make:'day/tandem',files:words('day/tandem day/tandemInput day/tandemWalk day/tandemBody day/tandemCloth day/tandemHands day/tandemLift day/tandemView'),gives:words('tandem')},
 night:{make:'night',files:words('night store journey'),gives:[]}
}
// What world.js hands to the page and to nobody else.
export const page={tick:'fn',open:'fn',render:'fn',resize:'fn',dispose:'fn',print:'fn',hostPane:'bag?'}
// The pointer events that the page hands on to the hands before it turns the
// head. down answers true when the hand has taken it, move 'look' when the
// pull is to turn the head after all. All may be missing.
export const pointer=words('down move up wheel')

// ── The object called game ────────────────────────────────────────────
// [form, maker, files of A and B that read it]. A form is one of the words in
// `is` below, or an object of them. A question mark says that the member may
// be missing until its maker has run, and every reader has to ask first.
export const game={
 scene:['scene','world','reach and 42 others'],
 camera:['camera','world','reach and 21 others'],
 renderer:['renderer','world','elements grasp irrigation micio notebook orto photo reach seedling sward table together touchFire touchTrail touchWild'],
 state:['bag','main','keepsake'],
 weather:['fn','world','elements orto rainbutt reach table together touchBarrow touchCat touchFire touchGarden touchYard yardKit'],
 // Room to walk
 block:['fn','world','herbRail northside roomKit touchFire touchTrail'],
 blocked:['fn','world','insects roe roomDesk songbirds touchAnimals touchBarrow touchBoughs touchCat touchForage touchGarden touchTrail utilities'],
 crowded:['fn','world','songbirds'],
 solids:['list','world','roomKit touchBarrow touchCat touchFire'],
 obstacles:['list','world','touchBarrow'],
 spots:['list','world main','byHand solarGlass sward touchCat utilities'],
 // Pieces with a maker of their own
 props:['bag','world camp utilities rig','see props'],
 places:[{bed:'node',rows:'bag',plot:{basket:'any',bees:'any',cover:'any',plants:'any',pots:'any',soil:'any',update:'fn'},
  fire:{root:'node',lit:'node',pot:'node',soup:'node',serve:'node',second:'node',update:'fn',tick:'fn'}},'world orto',
  'bedwork bread elements orto supperGuest touchFire touchGarden'],
 washstand:[{base:'node',tub:'node',tap:'node',wheel:'node',basket:'node',hidePortion:'fn',update:'fn'},'basin','basin conserva touchWater'],
 conserva:[{base:'node',clear:'fn',update:'fn'},'conserva','conserva touchStores'],
 micio:[{root:'node',cat:'node',hand:'node',act:'bag',update:'fn',tick:'fn'},'micio','byHand micio touchCat'],
 cask:[{root:'node',handle:'node',bounds:'list',position:'list',sync:'fn',tick:'fn'},'rainbutt','barrel touchWater'],
 solar:[{sweep:'fn',brush:'fn',refresh:'fn',commit:'fn',dirtyGlass:'fn',sync:'fn'},'solarGlass','byHand solarGlass touchStores'],
 woodlot:[{apply:'fn',start:'fn'},'firewood','touchWood'],
 birds:[{report:'fn',sing:'fn',tick:'fn'},'songbirds','roomDesk touchAnimals'],
 workLights:['list','world','elements'],
 basketCenter:['vector','world','utilities'],
 dress:['fn','world exposure','touchWater yardKit'],
 // The whole picture. Only together.js, which draws a second one.
 apply:['fn','world','touchStores'],resize:['fn','world','together'],render:['fn','world','together'],setClayMode:['fn','world','together'],
 // Left on game by one part for another
 brook:['bag?','touchWild','walk'],
 haul:['number?','touchBarrow','walk'],
 still:['number?','touchAnimals','roe songbirds'],
 startled:['fn?','touchAnimals','roe songbirds'],
 heardAt:['bag?','touchAnimals','roe'],
 lures:['bag?','touchAnimals','insects roe songbirds'],
 lick:['bag?','northside','roe'],
 ground:['fn?','','campTent']
}
// Asked for with ?. and made by nobody, so nothing happens and nobody hears of
// it. The flour from the tent lands at height 0, no bird answers the mouth
// organ. A name leaves this list when it is made, or when its reader goes.
export const silent={'game.ground':'campTent','game.birds.answer':'roomDesk','hands.emit':'roomDesk','hands.save':'settled'}
// Entries of game.spots that kept files look for: {id,pos,label,verb}.
export const spotIds={solar:'solarGlass',cat:'touchCat'}
// Members that a new part finds on game, because make(game,plan) hands it
// nothing else. lanes says who puts them there.
export const shared={
 tandem:{camera:'camera?',toggle:'fn',event:'fn',stop:'fn',before:'fn',after:'fn',report:'fn'},
 joins:{report:'fn',fall:'fn',hand:'fn'},
 company:{report:'fn',cooperate:'fn',present:'fn',offering:'fn'},
 table:{report:'fn',intent:'fn',use:'fn',cooperate:'fn',rainTop:'fn'},
 path:{report:'fn',fieldCall:'fn'},
 dwelling:{report:'fn',cooperate:'fn'},
 winter:{report:'fn',heatAt:'fn',source:'fn',fillAt:'fn',waterLine:'fn'},
 road:{arrive:'fn',report:'fn'},
 name:'fn',find:'fn',hands:'bag',world:'bag',walk:'bag',sound:'fn',store:{deed:'fn',thing:'fn',put:'fn',drop:'fn',tick:'fn',write:'fn'},
 daily:{book:'fn',bag:'bag',give:'fn',take:'fn',count:'fn',spend:'fn',on:'fn',emit:'fn',guide:'fn',hints:'fn',save:'fn'},
 journey:{worked:'fn',wait:'fn',now:'bag',tick:'fn',keep:'fn'},
 weather:'fn',shadow:{ask:'fn'},lamps:{claim:'fn'},daylight:{mix:'fn',wick:'fn',rainTop:'fn?'}
}
// game.props is a drawer for single pieces. Five of its makers are kept, but
// camp.js is not, and it makes eighteen of these twenty-five.
export const props={
 bellTent:[{canvas:'node',tieDowns:'list'},'camp'],sleepKit:[{floorLamp:'node',blanket:'node',insert:'list',flame:'list',glass:'node'},'camp'],
 campKit:[{lamps:'list',range:'node',tray:'node',flue:'node',pot:'bag',espresso:'bag',serving:'node',tableTools:'node',tart:'node',tea:'node',
  notebook:'node',timberPile:'node',horses:'node',scaffold:'node',bedding:'node',snowCap:'node',shadow:'material',led:'material',linen:'material',valance:'material'},'camp'],
 shop:[{kit:'fn',mats:'bag'},'camp'],espressoBody:['node','camp'],stoveBody:['node','camp'],door:['node','camp'],snowCap:['node','camp'],
 stream:['node','camp'],bucket:['node','camp'],valve:['node','camp'],cart:['node','camp'],patches:['list','camp'],reading:['node','camp'],
 panel:['node','camp'],stand:['node','camp'],crank:['node','camp'],pin:['node','camp'],
 halos:['list','world'],clearTable:['yes','world'],visitorAtTable:['yes?','world'],
 spring:[{pail:'node',wheel:'node',uniforms:'bag',active:'yes',splash:'yes'},'utilities'],
 breadBoard:['yes?','campTable'],sharing:['yes?','table supperGuest'],tableInUse:['yes?','rig together']
}

// ── What a part is handed ─────────────────────────────────────────────
// Today handiwork.js calls every part once with this bag.
export const kit=words('game state save sound walk toast visitor busy hands world adopt carve lift')
// The works of a pair of hands, works/, are made with a bag of their own where
// other parts have game: scene, camera and these. eye and yaw say where the
// body stands and which way it looks, puff(x,y,z,strength) raises dust, there()
// is true when the drawn hand has arrived, and loose is whatever makes things
// fall. tests/toys/room.js fills such a bag.
export const bench={eye:'vector',yaw:'number',puff:'fn?',there:'fn?',loose:{fix:'fn',free:'fn',leave:'fn'}}
// Members of hands that files outside reach.js count on. task, lay and pushed
// are set by others, and may be missing until then.
export const hands=words(`active add aim axis belongs camera camp cast elements frame making get grip hang held hinge hover knock lame lay limbs look
 loose near on pan peg pegs physics pointer press pushed ready release remove reveal rooms scene scrape setDown shadow sit
 slide spawn spin state store sward swing sync take tap task taste things tick time unhang unsnowed vanish walk wild`)
// `world` means two things. The file world.js exports a function that builds
// everything and returns game. In a part it is the object made by elements.js:
// wind, wet, fire and marks. These are the members of the second one.
export const world=words(`add drinks emit exposed fires flame flameAt flames food heat inside lend mark now open perch pools rules sky
 taps vessel vessels wind`)
// What kept files ask of walk. main.js needs a few more, and goes with it.
export const walk=words('aim data keys moving place seat shove sit stand stop stride')
// What the parts of the new page give beyond that. New files may count on it,
// kept files do not know it. ways is walk.ways, and heap what hands.stack gives.
export const more={
 hands:words('put fix lend giveBack likeness stack heaps refile away preview down move up wheel use unuse'),
 walk:words('ways wish against eye joy lean down move up lie'),
 ways:words('follow look stuck free stand add blocked press pass lid brow room sole seek hit roof walls lids'),
 daylight:words('mix roof rainTop fill eye rooms find hour seen warm')
}
// Where the player is. y is the height of the feet. level is 0 below and 1
// above, and outside it is 1. room is '' in the open, or S.hill as in the plan. vx, vz and route stay,
// because twelve kept files read the speed. location is the old name of room.
export const walkData={x:'number',y:'number',z:'number',yaw:'number',pitch:'number',level:'number',room:'text',vx:'number',vz:'number',route:'any',location:'text'}
export const walkDataToday=words('x z yaw pitch vx vz route location')

// ── Names in the scene ────────────────────────────────────────────────
// Kept files that find a thing by its name: [maker, readers]. With
// game.find(name) the maker writes the name down and the reader asks once.
export const names={
 'Bocchetta · Upper pasture':['landscape','brook touchGround'],
 'Larches · Beech · Split rails':['landscape','touchTrail touchWild'],
 'Piedmont pasture':['landscape','brook sward utilities'],
 'Meadow · Canopy':['landscape','brook sward touchBoughs touchGround'],
 'Beech leaf windrows':['landscape','brook touchGround'],
 'Lichened gneiss':['landscape','brook touchGround touchTrail touchWild'],
 'Brook gravel':['landscape','brook touchForage touchGround'],
 'Hand-set schist':['landscape','brook solarGlass touchGround'],
 'Prato · Wildflowers':['meadow','insects'],
 'Sentiero dei Faggi':['waymarks','touchTrail'],
 'Baita A':['houses','herbRail kitchen'],
 'A/larch':['houses','settled'],
 'Range utensils':['camp','kitchen melt'],
 'Moka and saucer':['camp','kitchen'],
 'Old notebook':['camp','notebook supperGuest table together'],
 'Old waymark':['arrivalArt','arrivalBrambles'],
 'Windthrown larch':['arrivalArt','arrivalBrambles'],'Windthrown top':['arrivalArt','arrivalBrambles'],
 'Pack delivery · schist and larch':['arrivalArt','touchArrival'],
 'Final box · kitchen tools':['arrivalArt','touchArrival'],
 'Spring · brass valve and galvanized pail':['utilities','touchBasics touchWater'],
 'Spring water':['utilities','touchBasics utilities'],
 'Folding bail':['utilities','touchBasics utilities'],
 'Larch herb rail':['herbRail','touchStores'],
 'Mountain herbs':['herbRail','touchStores'],
 'Painted spice cupboard':['herbRail','roomShelves touchStores'],
 'Beech trail · Splitting block':['firewood','touchWood'],
 'Larch round':['firewood','touchWood'],'Ash and steel':['firewood','touchWood'],'Chopping block and drying rack':['firewood','touchWood'],
 'Collected rain':['rainbutt','touchWater'],'Water in gauge':['rainbutt','touchWater'],
 'Supper on the meadow':['orto','bodies'],
 'Bed frame':['campTent','campTent'],
 'Enamel mug grip':['toolHands','toolHands'],
 'Micio · ':['micio','touchCat'],
 'Neighbor · boots and satchel':['neighbors','reach'],
 liquid:['elements','clasp roomKit utilities'],
 // The name of a material: straps that can be undone are cut out by it.
 strap:['camp','touchStores'],
 // Asked for, but no file gives this name. settled.js goes on to A/larch.
 'AA/larch':['','settled']
}
// Names put together while the game runs, by file. A star stands for the part
// that changes: a cabin, a stuff, or a name from the table above.
export const builtNames={
 keepsake:['Baita *'],roomKit:['Baita *','**'],touchOpenings:['Baita *','*/larch','*/glass','*/*'],touchDrapes:['*/ticking'],
 settled:['*'],arrivalBrambles:['*'],touchForage:['*'],touchGround:['*'],touchWater:['*'],touchWood:['*']
}
// Names that a file gives to its own pieces, or to a dish, and asks for
// itself. They are nobody else's business.
export const ownNames={arrivalBrambles:['fruit'],arrivalCrates:['Straw'],roomBench:['twine'],
 utilities:['Genepì','Dried porcini','Caraway','Summer truffle']}
// Files that try a whole pattern on names, and who makes the things meant.
// houses.js hides, cuts and lifts by such names. No new file does this.
export const nameTests={bodies:'everybody',carve:'houses camp',kitchen:'houses',roomKit:'houses',settled:'houses',touchOpenings:'houses',
 touchGround:'landscape',yardKit:'landscape',touchCat:'micio',touchAnimals:'its own',arrivalBrambles:'its own'}

// ── Solid, sound ──────────────────────────────────────────────────────
// The maker says it: userData.solid, true or false, and userData.surface,
// one of the words that knock.js has a sound for. Both count for everything
// below the object.
export const surfaces=words('wood bark stone slate iron brass tin ceramic glass bone wax wicker fruit bread cloth wool paper snow gravel turf water')
// standing() knows two more. knock.js plays wood for a word that it does not
// know, so these are handed on as something else.
export const heardAs={soil:'turf',wall:'stone'}
// Where nobody has said it, the name still decides, as it always did. These
// are the expressions of bodies.js. They go when the last maker has spoken.
export const airy=/Canopy|leaflet|flowers|Songbird|botany|^Meadow|Prato|windrow|Valle Maira|Larice|Wildflower|glow|glass|Rosa|Storm cover|tabby|Micio|plumed|contact|haze|roe|Capriolo|insect|Pollinator|butterfl|Neighbor|liquid|cloud|shade/i
export const stuff=[[/larch|deck|platform|bench|table|board|wood|stave|ladder|scaffold|beech|rail|trunk|bark/i,'wood'],[/iron|hoop|stove|range|hearth\//i,'iron'],[/pasture|turf|loam|kitchen garden|ground|slope/i,'turf'],[/schist|gneiss|stone|lime|slate|ring|rock|causeway|plaster/i,'stone'],[/canvas|linen|cloth|quilt|rug|ticking|wool/i,'cloth'],[/gravel|aggregate/i,'gravel']]
const first=m=>Array.isArray(m)?m[0]:m
// Both answers come with the reason, so that a list of what is still guessed
// can be printed: said, thing, old, name, look.
export function solidOf(mesh){
 if(!mesh.isMesh||!mesh.geometry?.attributes.position||mesh.isSkinnedMesh)return {is:false,by:'look'}
 for(let q=mesh;q;q=q.parent)if(typeof q.userData.solid==='boolean')return {is:q.userData.solid,by:'said'}
 const m=first(mesh.material)
 if(m?.transparent||m?.isShaderMaterial||m?.isMeshBasicMaterial)return {is:false,by:'look'}
 for(let q=mesh;q;q=q.parent){
  if(q.userData.touch)return {is:false,by:'thing'}
  if(q.userData.soft)return {is:false,by:'old'}
  if(q.userData.hard)return {is:true,by:'old'}
  if(q.name==='Supper on the meadow')return {is:true,by:'name'}
  if(airy.test(q.name))return {is:false,by:'name'}
 }
 return {is:true,by:'look'}
}
export function surfaceOf(mesh){
 for(let q=mesh;q;q=q.parent)if(q.userData.surface)return {is:q.userData.surface,by:'said'}
 const named=stuff.find(([re])=>re.test(mesh.name))
 if(named)return {is:named[1],by:'name'}
 const m=mesh.material
 return {is:m?.metalness>.3?'iron':m?.side===2?'cloth':'wood',by:'look'}
}

// ── Height and free ground ────────────────────────────────────────────
// ground(x,z)      top of whatever one walks on outside, always a number
// earth(x,z)       the same slope with the cabins cut out, below every floor
// standing(x,y,z)  {y,id,surface}, the highest surface under a foot at y
// blocked(x,y,z,r) true when a round body of radius r has no room there
export const BODY={up:.42,down:.6,slope:42,radius:.245,tall:1.7}
// Today's callers give x and z, or x, z and r. They mean the upper level.
// Only these files may still ask in that way.
export const shortBlocked=words('insects roe roomDesk songbirds touchAnimals touchBarrow touchBoughs touchCat touchForage touchGarden touchTrail utilities')
export function asked(a){
 return a.length<4?{x:a[0],y:null,z:a[1],r:a[2]??BODY.radius,old:true}:{x:a[0],y:a[1],z:a[2],r:a[3],old:false}
}

// ── Shaders and shadows ───────────────────────────────────────────────
// Files that change a material with onBeforeCompile. The list may get
// shorter, and so may the number of places below it, but not longer. It was
// counted again when the last rounds of the running game came in. A new effect
// is a piece of GLSL for one of the hooks, handed to
// game.dress(material,{color:'...'}), which makes the only patch.
export const patches=words(`alberi brook camp campFire campTable campTent contacts crema elements espresso exposure herbRail houses joinery landscape
 meadow micio new-texture northside patina restoration roomKit roomlight solarGlass sward touchAnimals touchBarrow touchCandles
 touchDrapes touchForage touchGarden touchHides touchOpenings touchYard utilities ware waymarks wildModels yardKit`)
export const hooks={
 shape:'begin_vertex',lean:'beginnormal_vertex',place:'project_vertex',color:'color_fragment',rough:'roughnessmap_fragment',metal:'metalnessmap_fragment',
 relief:'normal_fragment_maps',glow:'emissivemap_fragment',light:'lights_fragment_end',last:'opaque_fragment'
}
// Files that redraw the shadows themselves. New files say shadow.ask(place,r).
export const redraws=words(`brook canopy irrigation main maquette meadow micio notebook orto pane reach rig salvage seedling sward table together
 touchFire world`)
// The early title draws one shadow pass before the last movable pieces,
// and requests the completed pass after they return to the scene.
export const most={patches:57,redraws:41}

// ── Parts, things and deeds ───────────────────────────────────────────
// make(game,plan) returns these three and nothing that others depend on:
// tick(dt), refresh(deed,plan) with the plan as it is after the deed, dispose().
export const part={tick:'fn',refresh:'fn',dispose:'fn'}
export const holds=words('held leaning lying fixed'),fixings=words('wedge peg stone lime')
// As it is kept. held is the number of the player who has it in hand, by is
// what fixes it, on the thing it lies on, keep its own small state.
export const thing={kind:'text',at:'list',turn:'list',state:'text',held:'number?',by:'text?',on:'text?',keep:'any?'}
export const place={x:'number',y:'number',z:'number',yaw:'number?',eye:'number?',exit:'list?'}
export const deedKinds=words(`open close leaf lime strip frame prop beam upper skin flue floor levels front join fire water path bed plant
 meadow put`)
export const deed={n:'number',day:'number',by:'number',do:'text'}
// What apply(found,deeds) gives back. Every part gets it as plan and reads it
// only. All records have the same fields, in metres and in the axes of the site.
const cabin={box:'list',wall:'number',ridge:'text',pitch:'number',eave:'number',floors:'list',deck:'number',over:'bag',rooms:'bag',open:'bag',niche:'bag',
 flue:'bag',holes:'bag',roof:'bag',stove2:'list',firm:'bag',walls:'bag',upper:'bag',fires:'list',levels:'list',winter:'bag?',beds:'list',fill:'bag?'}
export const plan={faggio:{...cabin,terrace:'bag'},sole:{...cabin,cross:'bag',bench:'bag'},site:'bag'}

// ── Checks ────────────────────────────────────────────────────────────
export const is={
 any:()=>true,fn:v=>typeof v==='function',number:Number.isFinite,text:v=>typeof v==='string',yes:v=>typeof v==='boolean',
 list:v=>Array.isArray(v)||v?.length>=0&&typeof v!=='string'&&typeof v!=='function',bag:v=>!!v&&typeof v==='object',
 node:v=>!!v?.isObject3D,scene:v=>!!v?.isScene,camera:v=>!!v?.isPerspectiveCamera,vector:v=>!!v?.isVector3,material:v=>!!v?.isMaterial,
 renderer:v=>typeof v?.render==='function'&&!!v.shadowMap
}
// Says what is wrong with a value in plain words, or gives an empty list.
export function faults(v,form,at='it'){
 if(typeof form==='object'){
  if(v==null||typeof v!=='object'&&typeof v!=='function')return [at+' is missing']
  return Object.entries(form).flatMap(([k,f])=>faults(v[k],f,at+'.'+k))
 }
 const open=form.endsWith('?'),word=open?form.slice(0,-1):form
 if(v==null)return open?[]:[at+' is missing']
 return is[word](v)?[]:[at+' is not a '+word]
}
export function thingFaults(t){
 const out=faults(t,thing,'the thing')
 if(t&&!holds.includes(t.state))out.push('the thing is '+t.state+', which is none of '+holds.join(', '))
 if(t?.state==='fixed'&&!fixings.includes(t.by))out.push('the thing is fixed by '+t.by)
 return out
}
const every=(o,table,at)=>Object.entries(table).flatMap(([k,[form]])=>faults(o?.[k],form,at+'.'+k))
export const gameFaults=g=>[...every(g,game,'game'),...every(g?.props,props,'game.props')]
export const planFaults=p=>faults(p,plan,'plan')
export const partFaults=p=>faults(p,part,'the part')
export function deedFaults(d){
 const out=faults(d,deed,'the deed')
 if(d&&!deedKinds.includes(d.do))out.push('the deed does '+d.do+', which is not in the list')
 return out
}
// What a loose thing has to say about itself before it is handed over.
export function looseFaults(o,materials){
 const out=[]
 if(!(o?.mass>0))out.push('mass is not written, in kilograms')
 if(!materials?.[o?.material])out.push('material '+o?.material+' is not known')
 return out
}
// Wraps game for a trial. Any member outside the contract is an error at the
// line that asked for it.
export function guard(g,extra=[]){
 const ok=k=>typeof k==='symbol'||k in game||k in shared||extra.includes(k)
 return new Proxy(g,{
  get(o,k){if(!ok(k))throw new Error('game.'+k+' is not in the contract');return o[k]},
  set(o,k,v){if(!ok(k))throw new Error('game.'+k+' is not in the contract');o[k]=v;return true}
 })
}
