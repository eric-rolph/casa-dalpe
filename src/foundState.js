// What stands on the slope on the first day: two cabins and what lies round
// them. Metres, site axes: x from the wood to the meadow, y up, z uphill, and
// y = 0 is the upper floor of the long cabin. An opening has its middle along
// the wall, its size, and the height of its sill. This never changes and is
// never saved: a save holds what was done to it.
export const found={
 name:'found',
 faggio:{
  box:[-7.8,-7.2,-2.7,-2.2],wall:.55,ridge:'x',pitch:22,eave:.95,floors:[-2.8,-.75],deck:.2,over:{side:.2,gable:.25},
  rooms:{
   down:{level:0,box:[-7.25,-6.65,-3.25,-2.75],floor:'edge',inside:'soot',ceiling:'found',use:['store']},
   up:{level:1,box:[-7.25,-6.65,-3.25,-2.75],floor:'planks',inside:'dry',ceiling:'open',use:[]}},
  open:{
   'F.pass.door':{at:-3.75,size:[.86,1.72],sill:-.73,room:'up',leaf:'old',max:[.95,1.76],outer:'none',frame:'none',lintel:'old'},
   'F.pass.stable':{at:-5.95,size:[.78,1.5],sill:-2.5,room:'down',leaf:'hole',max:[.9,1.7],outer:'none',frame:'none',lintel:'old'},
   'F.pass.gable':{at:-4.62,size:[.4,.36],sill:1.24,room:'up',leaf:'filled',max:[.45,.38],outer:'none',frame:'none',lintel:'old'},
   'F.valley.eye':{at:-5.05,size:[.34,.38],sill:.28,room:'up',leaf:'hole',max:[.6,.75],outer:'none',frame:'none',lintel:'old'},
   'F.valley.low':{at:-6.35,size:[.6,.5],sill:-1.75,room:'down',leaf:'bar',max:[.9,.7],outer:'none',frame:'none',lintel:'old'},
   'F.hill.hatch':{at:-5.6,size:[.7,.55],sill:.2,room:'up',leaf:'filled',max:[.8,.7],outer:'none',frame:'none',lintel:'old'},
   'F.wood.light':{at:-3.95,size:[.45,.5],sill:.15,room:'up',leaf:'filled',max:[.55,.65],outer:'none',frame:'none',lintel:'old'},
   'F.sky.hill':{at:[-5.9,-3.4],size:[.7,1.1],room:'up',leaf:'shut',max:[.7,1.1],outer:'none',frame:'none',lintel:'old'},
   'F.sky.valley':{at:[-5.6,-6],size:[.7,1.1],room:'up',leaf:'shut',max:[.7,1.1],outer:'none',frame:'none',lintel:'old'}},
  niche:{wall:'pass',room:'up',at:-5.05,y:.75,void:[.56,.42,.21],front:.088,free:.4},flue:{box:[-3.8,-6.65,-3.25,-6.1],state:'none',top:null,from:null},
  holes:{'F.pass':{y:1,at:[-2.95,-5.6]}},terrace:{box:[-2.7,-5.35,-1.25,-2.9],top:-.78,hutch:true},
  roof:{state:'found',under:'poles',purlins:3,skin:{seed:8,course:[.2,.29],wide:[.26,.6],gone:.05},cloth:[-7.8,-4.7,-4.6,-2],look:'mixed',moss:'kept',edge:'deep',ridge:'stand',rain:'drip',props:[]},
  stove2:[-7.2,-6.6,-6.65,-6.05],firm:{y:.2,faces:['F.hill','F.wood','F.valley']},walls:{'F.pass':'dry','F.hill':'dry','F.wood':'dry','F.valley':'dry'},
  upper:{kind:'found',faces:[],y:.2,pane:null},fires:[],levels:[{kind:'slope',at:null}],winter:null,beds:[],fill:null},
 sole:{
  box:[0,-9,4.5,0],wall:.55,ridge:'z',pitch:20,eave:2.05,floors:[-2.35,0],deck:.22,over:{side:.22,hill:1,valley:.3},
  cross:{z:[-5.65,-5.2],open:{'S.in.door':{at:1.15,size:[.8,1.7],sill:0,leaf:'plank',room:'view'}}},
  rooms:{
   deep:{level:0,box:[.55,-5.2,3.95,-.55],floor:'earth',inside:'dry',ceiling:'found',use:['store']},
   low:{level:0,box:[.55,-8.45,3.95,-5.65],floor:'edge',inside:'dry',ceiling:'found',use:['store']},
   hill:{level:1,box:[.55,-5.2,3.95,-.55],floor:'planks',inside:'dry',ceiling:'open',use:[]},
   view:{level:1,box:[.55,-8.45,3.95,-5.65],floor:'planks',inside:'dry',ceiling:'open',use:[]}},
  open:{
   'S.pass.door':{at:-1.55,size:[.88,1.76],sill:.02,room:'hill',leaf:'hole',max:[.95,1.8],outer:'none',frame:'none',lintel:'old'},
   'S.pass.slit':{at:-2.45,size:[.16,.55],sill:.62,room:'hill',leaf:'hole',max:[.45,.6],outer:'none',frame:'none',lintel:'old'},
   'S.pass.stable-1':{at:-4.45,size:[.8,1.4],sill:-1.75,room:'deep',leaf:'hole',max:[.9,1.65],outer:'none',frame:'none',lintel:'old'},
   'S.pass.stable-2':{at:-7.15,size:[.8,1.4],sill:-2.2,room:'low',leaf:'hole',max:[.9,1.65],outer:'none',frame:'none',lintel:'old'},
   'S.field.door':{at:-3.65,size:[.84,1.7],sill:.02,room:'hill',leaf:'plank',max:[.95,1.8],outer:'none',frame:'none',lintel:'old'},
   'S.field.eye':{at:-7.45,size:[.45,.45],sill:.55,room:'view',leaf:'hole',max:[.8,1],outer:'none',frame:'none',lintel:'old'},
   'S.valley.eye':{at:2.25,size:[.3,.35],sill:1.5,room:'view',leaf:'hole',max:[.45,.45],outer:'none',frame:'none',lintel:'old'},
   'S.valley.hay':{at:2.25,size:[.8,1],sill:.05,room:'view',leaf:'filled',max:[1,1.75],outer:'none',frame:'none',lintel:'old'},
   'S.valley.low':{at:1.35,size:[.9,1.55],sill:-2.2,room:'low',leaf:'filled',max:[1,1.7],outer:'none',frame:'none',lintel:'old'},
   'S.hill.hay':{at:2.25,size:[1.1,1.62],sill:.48,room:'hill',leaf:'filled',max:[1.5,1.7],outer:'none',frame:'none',lintel:'old'},
   'S.sky.pass':{at:[1,-6.9],size:[.7,1.1],room:'view',leaf:'shut',max:[.7,1.1],outer:'none',frame:'none',lintel:'old'},
   'S.sky.field':{at:[3.5,-2.1],size:[.7,1.1],room:'hill',leaf:'shut',max:[.7,1.1],outer:'none',frame:'none',lintel:'old'}},
  niche:{wall:'cross',room:'hill',at:2.13,y:1.5,void:[.56,.42,.21],front:.088,free:.4},flue:{box:[2.8,-5.2,3.3,-4.7],state:'none',top:null,from:null},
  bench:{box:[.6,0,3.9,.45],top:.36},
  holes:{'S.valley':{y:-.25,at:[.75,2.25,3.75]},'S.field':{y:-.25,at:[-6.6,-7.6,-8.6]},'S.pass':{y:1,at:[-2.95,-5.6]}},
  roof:{state:'found',under:'poles',purlins:3,skin:{seed:3,course:[.3,.4],wide:[.42,.95],gone:.012},look:'mixed',moss:'kept',edge:'deep',ridge:'stand',rain:'drip',props:[]},
  stove2:[2.8,-6.2,3.3,-5.65],firm:{y:1.05,faces:['S.pass','S.field','S.valley'],triangle:['S.hill']},
  walls:{'S.hill':'islands','S.field':'dry','S.pass':'dry','S.valley':'dry'},upper:{kind:'found',faces:[],y:1.05,pane:null},fires:[],
  levels:[{kind:'slope',at:null}],winter:null,beds:[],fill:null},
 site:{
  home:null,other:'left',begin:null,front:{kind:'bench',floor:null,column:null,pier:null,beam:null},gallery:null,
  passage:{kind:'sky',beams:null,edge:null,paved:'steps'},water:{box:[-16.5,13],drain:false,ends:[{kind:'old-tap',at:[5.6,2.4],runs:false}]},wash:null,
  privy:null,june:null,kitchen:null,table:null,meadow:'left',birches:'kept',tree:null,climber:null,garden:null,yard:'grass',paths:'trodden',wood:null,
  look:{earth:'own',wood:'silver',paint:'none',cloth:null},lights:[],mark:'none',notches:'none',
  things:[
   {thing:'paintedDoor',at:[-3.6,-6.3],rule:3,y:null},
   {thing:'greyDoor',at:[1,-1.2],rule:3,y:null},
   {thing:'tub',at:[9,-8],rule:5,y:-1.3},
   {thing:'manger',at:[-6.9,-4.6],rule:5,y:-2},
   {thing:'limePit',at:[-3.75,-5.15],rule:5,y:-2.8},
   {thing:'chest',at:[-4,-5.5],rule:5,y:-.75},
   {thing:'slabHeap',at:[7,4.5],rule:8,y:.9}]}}
