// Procedural painting media, seasonal palettes, plein-air underdrawings,
// carved woodblock stamps, gallery frames, prompts and neighbor critique.
// Kept strictly in contract class A with zero external dependencies.

export const PALETTES=[
 {id:'autumn',name:'Autumn Ochre',colors:['#255963','#628554','#357ca9','#9b4633','#cc832c','#5b3240','#f9e7bc','#363738']},
 {id:'winter',name:'Winter Glacier',colors:['#1e3a5f','#4a7c9b','#8eb8d1','#c9532b','#e69f42','#6b4f6e','#f4f7fa','#2a3038']},
 {id:'spring',name:'Spring Meadow',colors:['#3c6e47','#7ba858','#4d8ec9','#c85a72','#e3b93b','#7c5295','#fbf3dc','#3b3932']},
 {id:'summer',name:'Summer Sun',colors:['#1d6b6e','#4c8c4a','#2d63b8','#c83e2b','#e59a24','#8c63a6','#fdf6df','#47352a']}
]
export const PALETTE_MAP=Object.fromEntries(PALETTES.map(p=>[p.id,p]))

export const TOOLS=[
 {id:'brush',name:'Bristle',key:'1',tip:'Hog-bristle oil brush'},
 {id:'wash',name:'Wash',key:'2',tip:'Translucent watercolor glaze'},
 {id:'knife',name:'Knife',key:'3',tip:'Impasto palette knife'},
 {id:'charcoal',name:'Charcoal',key:'4',tip:'Dry toothy alpine charcoal'},
 {id:'blend',name:'Sponge',key:'5',tip:'Wet blending sponge'}
]

export const PAPERS=[
 {id:'hills',name:'Valley peaks'},
 {id:'plain',name:'Plain rag'},
 {id:'houses',name:'Stone houses'},
 {id:'dusk',name:'Camp at dusk'},
 {id:'meadow',name:'Wildflower meadow'}
]

export const STAMPS=[
 {id:'pine',name:'Pine'},
 {id:'baita',name:'Baita'},
 {id:'sun',name:'Sun'},
 {id:'lantern',name:'Lantern'},
 {id:'bird',name:'Bird'},
 {id:'flower',name:'Flower'}
]

export const FRAMES=[
 {id:'larch',name:'Larch',wood:0x986242,dark:0x58331e,trim:0xdba659,railWood:0x85533b,railDark:0x4c3428,mat:false},
 {id:'chestnut',name:'Chestnut',wood:0x6e3b27,dark:0x321a12,trim:0xc47b47,railWood:0x5a3122,railDark:0x321a12,mat:false},
 {id:'gilded',name:'Gilded',wood:0xc89a45,dark:0x5e431a,trim:0xf5d68a,railWood:0xb88936,railDark:0x5e431a,mat:false},
 {id:'linen',name:'Linen mat',wood:0x4f3224,dark:0x321f16,trim:0xd7b980,railWood:0x3e271c,railDark:0x271710,mat:true}
]
export const FRAME_MAP=Object.fromEntries(FRAMES.map(f=>[f.id,f]))

export const PROMPTS=[
 'First snow on the larch ridge',
 'Lantern light in an open doorway',
 'Two cups of espresso at dawn',
 'Micio curled in a patch of autumn sun',
 'Wildflowers along the brook after rain',
 'Smoke rising from the stone chimney',
 'Evening mist between the old houses',
 'A trail through the golden larches',
 'Moonlight on the slate roof',
 'Supper table under the awning'
]

export const TONES=[
 {id:'light',name:'Light',k:1.24},
 {id:'pure',name:'Pure',k:1.0},
 {id:'deep',name:'Deep',k:.72}
]
export const MOODS=[
 {id:'morning',name:'Morning',hour:0,lamp:.20},
 {id:'dusk',name:'Golden dusk',hour:2,lamp:.40},
 {id:'night',name:'Lantern night',hour:3,lamp:.92}
]

// ── Color helpers & subtractive pigment mixing ──────────────────────
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
export function hexToRgb(hex){
 const s=String(hex||'#363738').replace('#','')
 const n=parseInt(s.length===3?s.split('').map(c=>c+c).join(''):s.padEnd(6,'0'),16)
 return [(n>>16)&255,(n>>8)&255,n&255]
}
export function rgbToHex(r,g,b){
 const h=v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')
 return '#'+h(r)+h(g)+h(b)
}
export function shadeHex(hex,factor){
 const [r,g,b]=hexToRgb(hex)
 return rgbToHex(r*factor,g*factor,b*factor)
}
export function toneHex(hex,toneId='pure'){
 if(toneId==='light'){
  const [r,g,b]=hexToRgb(hex)
  return rgbToHex(r+(255-r)*.32,g+(255-g)*.32,b+(255-b)*.32)
 }
 if(toneId==='deep')return shadeHex(hex,.70)
 return hex
}
// Subtractive/Kubelka-Munk-inspired blend so blue + ochre yields alpine green.
function srgbToLin(c){const v=clamp(c/255,.003,1);return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
function linToSrgb(c){const v=clamp(c,0,1);return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)}
export function mixPigment(hexA,hexB,ratio=.5){
 const a=hexToRgb(hexA),b=hexToRgb(hexB),t=clamp(ratio)
 const la=a.map(srgbToLin),lb=b.map(srgbToLin)
 // Geometric (subtractive absorption) blend blended with linear average.
 const out=[0,1,2].map(i=>{
  const geo=Math.exp(Math.log(Math.max(.004,la[i]))*(1-t)+Math.log(Math.max(.004,lb[i]))*t)
  const add=la[i]*(1-t)+lb[i]*t
  return linToSrgb(geo*.68+add*.32)
 })
 // Gentle chroma preservation so mixed alpine pigments stay luminous.
 const lum=(out[0]+out[1]+out[2])/3
 for(let i=0;i<3;i++)out[i]=clamp(lum+(out[i]-lum)*1.16,0,255)
 return rgbToHex(out[0],out[1],out[2])
}

// ── Deterministic PRNG ──────────────────────────────────────────────
function makeRnd(seed=51){
 let s=(seed|0)||51
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

// ── 5 Procedural 1280x800 Cold-Pressed Rag Paper Underdrawings ──────
function applyTooth(c,rnd,light=true){
 const n=light?39000:28000
 for(let i=0;i<n;i++){
  c.fillStyle=i%2?(light?'rgba(255,249,232,.12)':'rgba(255,245,220,.055)'):(light?'rgba(91,65,42,.07)':'rgba(18,16,24,.10)')
  c.fillRect(rnd()*1280,rnd()*800,rnd()*5+1,rnd()*1.2+.6)
 }
 for(let j=0;j<800;j+=4){
  c.fillStyle=light?'#fdf4e811':'#fff6e208'
  c.fillRect(0,j,1280,1)
 }
 // Soft cold-pressed deckle vignette
 const v=c.createRadialGradient(640,400,420,640,400,780)
 v.addColorStop(0,'rgba(0,0,0,0)')
 v.addColorStop(1,light?'rgba(96,68,42,.10)':'rgba(8,10,18,.22)')
 c.fillStyle=v;c.fillRect(0,0,1280,800)
}
function drawHill(c,rnd,points,col,bottom=800,jitter=9){
 c.beginPath();c.moveTo(0,bottom)
 for(let i=0;i<points.length-1;i++){
  const [x,y]=points[i],[X,Y]=points[i+1]
  for(let j=0;j<25;j++)c.lineTo(x+(X-x)*j/25,y+(Y-y)*j/25+(rnd()-.5)*jitter)
 }
 c.lineTo(...points.at(-1));c.lineTo(points.at(-1)[0],bottom);c.closePath()
 c.fillStyle=col;c.fill()
}
function facet(c,p,a,b,color){
 c.beginPath();c.moveTo(...p);c.lineTo(...a);c.lineTo(...b);c.closePath();c.fillStyle=color;c.fill()
}
export function washPaper(c,paperId='hills'){
 const rnd=makeRnd(51)
 c.save();c.globalAlpha=1;c.fillStyle='#f5e6c5';c.fillRect(0,0,1280,800)
 if(paperId==='hills'){
  const fade=c.createLinearGradient(0,0,0,480)
  fade.addColorStop(0,'#97bcc2');fade.addColorStop(.7,'#f6d5a0');fade.addColorStop(1,'#f6deb3')
  c.fillStyle=fade;c.fillRect(0,0,1280,520)
  c.fillStyle='#ffefa6';c.beginPath();c.arc(864,184,68,0,Math.PI*2);c.fill()
  for(let i=0;i<360;i++){
   c.fillStyle='rgba(255,243,212,.12)'
   c.fillRect(rnd()*1280,rnd()*412,25+170*rnd(),1+rnd()*3)
  }
  drawHill(c,rnd,[[0,262],[140,341],[244,270],[318,305],[507,133],[584,214],[619,202],[840,360],[982,245],[1038,267],[1180,162],[1280,249]],'#a59991')
  drawHill(c,rnd,[[0,217],[138,269],[241,186],[309,251],[401,339],[514,250],[621,351],[780,412],[970,318],[1070,337],[1280,236]],'#7c8582')
  for(const [x,y,w] of [[507,133,79],[241,186,117],[1180,162,90],[514,250,92]]){
   facet(c,[x,y],[x+w*.43,y+w*.5],[x+w*.94,y+w*1.26],'#f9d7a0')
   facet(c,[x,y],[x-39,y+42],[x-8,y+21],'#ead8bb')
   facet(c,[x,y],[x-8,y+43],[x+14,y+21],'#fff0cd')
  }
  drawHill(c,rnd,[[0,286],[117,329],[314,389],[473,488],[598,527],[780,479],[942,418],[1127,401],[1280,339]],'#506e6b')
  drawHill(c,rnd,[[0,454],[205,480],[491,566],[790,554],[993,482],[1280,450]],'#bf9e6d')
  drawHill(c,rnd,[[0,520],[270,558],[473,594],[732,603],[964,554],[1280,515]],'#e3c88c')
  for(let i=0;i<70;i++){
   const x=rnd()*1280,k=Math.abs(x-655)/635
   if(k<.59)continue
   const y=720-170*k+rnd()*55,h=(40+120*rnd())*k
   c.fillStyle='#725844';c.fillRect(x-1,y-h,3,h)
   for(let j=0;j<18;j++){
    const a=(.13+j/24)*h
    facet(c,[x,y-h+a*.71],[x+a*(rnd()*.09+.13),y-h+a],[x-a*(rnd()*.1+.12),y-h+.945*a],['#405e54','#be792c','#8f5637'][i%3])
   }
  }
  applyTooth(c,rnd,true)
 }else if(paperId==='houses'){
  // Plein-air sepia & graphite architectural study of Casa del Faggio & Casa del Sole
  const sky=c.createLinearGradient(0,0,0,500)
  sky.addColorStop(0,'#eadfc9');sky.addColorStop(1,'#f6ebd2')
  c.fillStyle=sky;c.fillRect(0,0,1280,800)
  c.strokeStyle='rgba(88,69,54,.26)';c.lineWidth=1.8;c.lineCap='round';c.lineJoin='round'
  // Distant ridge line in light pencil
  c.beginPath();c.moveTo(0,260);c.lineTo(190,198);c.lineTo(360,248);c.lineTo(540,145);c.lineTo(740,256);c.lineTo(950,180);c.lineTo(1160,152);c.lineTo(1280,225);c.stroke()
  // Soft graphite hatch under rear slope
  drawHill(c,rnd,[[0,340],[260,362],[640,392],[1020,356],[1280,320]],'rgba(128,118,104,.12)',800,4)
  drawHill(c,rnd,[[0,510],[320,528],[660,552],[1000,520],[1280,492]],'rgba(164,138,104,.16)',800,3)
  // Soft helper for hand-drawn doubled pencil lines
  const sketchLine=(x1,y1,x2,y2,a=.42)=>{
   c.strokeStyle=`rgba(72,54,40,${a})`;c.lineWidth=2.1
   c.beginPath();c.moveTo(x1,y1);c.quadraticCurveTo((x1+x2)/2+(rnd()-.5)*4,(y1+y2)/2+(rnd()-.5)*4,x2,y2);c.stroke()
   c.lineWidth=1;c.beginPath();c.moveTo(x1+(rnd()-.5)*2,y1+(rnd()-.5)*2);c.lineTo(x2+(rnd()-.5)*2,y2+(rnd()-.5)*2);c.stroke()
  }
  const sketchRect=(x,y,w,h,fill='rgba(125,108,88,.10)')=>{
   c.fillStyle=fill;c.fillRect(x,y,w,h)
   sketchLine(x,y,x+w,y);sketchLine(x+w,y,x+w,y+h);sketchLine(x+w,y+h,x,y+h);sketchLine(x,y+h,x,y)
  }
  // Casa del Faggio (left stone house)
  c.fillStyle='rgba(92,86,80,.14)'
  c.beginPath();c.moveTo(212,356);c.lineTo(395,246);c.lineTo(578,356);c.lineTo(562,366);c.lineTo(395,264);c.lineTo(228,366);c.closePath();c.fill()
  sketchRect(245,358,300,210,'rgba(176,158,132,.14)')
  sketchLine(212,356,395,246,.52);sketchLine(395,246,578,356,.52);sketchLine(212,356,578,356,.34)
  // Chimney
  sketchRect(468,214,34,76,'rgba(110,96,82,.15)')
  // Arched doorway & window
  c.strokeStyle='rgba(66,48,36,.46)';c.lineWidth=2.2
  c.beginPath();c.moveTo(355,568);c.lineTo(355,478);c.arc(388,478,33,Math.PI,0);c.lineTo(421,568);c.stroke()
  sketchRect(282,422,52,60,'rgba(64,52,44,.16)')
  sketchRect(452,422,52,60,'rgba(64,52,44,.16)')
  // Stone wall course hints
  for(let i=0;i<38;i++){
   const bx=252+rnd()*275,by=368+rnd()*190
   if(bx>348&&bx<428&&by>452)continue
   sketchLine(bx,by,bx+14+rnd()*18,by,.16)
  }
  // Casa del Sole (right stone house)
  c.fillStyle='rgba(92,86,80,.14)'
  c.beginPath();c.moveTo(695,382);c.lineTo(862,286);c.lineTo(1038,382);c.lineTo(1022,392);c.lineTo(862,304);c.lineTo(710,392);c.closePath();c.fill()
  sketchRect(722,384,284,186,'rgba(176,158,132,.12)')
  sketchLine(695,382,862,286,.5);sketchLine(862,286,1038,382,.5);sketchLine(695,382,1038,382,.32)
  sketchRect(768,266,28,64,'rgba(110,96,82,.14)')
  sketchRect(834,474,56,96,'rgba(68,50,36,.16)')
  sketchRect(752,426,48,54,'rgba(64,52,44,.14)')
  sketchRect(928,426,48,54,'rgba(64,52,44,.14)')
  // Stepping path curve leading from bottom foreground
  c.strokeStyle='rgba(118,92,62,.30)';c.lineWidth=2.5
  c.beginPath();c.moveTo(490,800);c.bezierCurveTo(540,680,660,645,638,572);c.stroke()
  c.beginPath();c.moveTo(585,800);c.bezierCurveTo(630,685,720,650,680,572);c.stroke()
  // Soft graphite larch flanking strokes with drooping angled boughs
  for(const tx of [120,165,1120,1175]){
   sketchLine(tx,560,tx,305,.38)
   for(let j=0;j<10;j++){
    const by=328+j*20,span=10+j*3.8
    sketchLine(tx,by,tx-span,by+12+j*.6,.24)
    sketchLine(tx,by,tx+span,by+12+j*.6,.24)
   }
  }
  applyTooth(c,rnd,true)
 }else if(paperId==='dusk'){
  // Twilight alpine sky, silhouetted larch ridge, bell tent & warm ember glow
  const sky=c.createLinearGradient(0,0,0,580)
  sky.addColorStop(0,'#23334b');sky.addColorStop(.45,'#485872');sky.addColorStop(.78,'#a37668');sky.addColorStop(1,'#dc9e69')
  c.fillStyle=sky;c.fillRect(0,0,1280,800)
  // Soft alpine stars
  for(let i=0;i<72;i++){
   const sx=rnd()*1280,sy=rnd()*310,sr=.8+rnd()*1.6
   c.fillStyle=`rgba(255,244,212,${.18+rnd()*.52})`
   c.beginPath();c.arc(sx,sy,sr,0,Math.PI*2);c.fill()
  }
  // Thin crescent moon
  c.save();c.fillStyle='#f8e8c1';c.beginPath();c.arc(285,152,32,0,Math.PI*2);c.fill()
  c.fillStyle='#2c3e58';c.beginPath();c.arc(298,144,28,0,Math.PI*2);c.fill();c.restore()
  drawHill(c,rnd,[[0,340],[180,290],[360,335],[570,220],[760,340],[980,260],[1140,225],[1280,295]],'#3d485d')
  drawHill(c,rnd,[[0,430],[220,388],[490,465],[780,418],[1050,432],[1280,375]],'#2a3644')
  drawHill(c,rnd,[[0,530],[310,515],[650,562],[980,520],[1280,505]],'#1d272f')
  // Silhouetted larch flanks
  for(let i=0;i<38;i++){
   const x=rnd()*1280
   if(x>360&&x<920)continue
   const y=610+rnd()*80,h=80+rnd()*140
   c.fillStyle='#161e24';c.fillRect(x-2,y-h,4,h)
   for(let j=0;j<12;j++){
    const a=(.16+j/14)*h
    facet(c,[x,y-h+a*.65],[x+a*.26,y-h+a],[x-a*.26,y-h+a],'#1c282e')
   }
  }
  // Faint warm lantern glow & bell tent silhouette
  const glow=c.createRadialGradient(675,555,8,675,555,155)
  glow.addColorStop(0,'rgba(255,200,115,.52)');glow.addColorStop(.4,'rgba(235,132,62,.18)');glow.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=glow;c.fillRect(480,380,390,340)
  facet(c,[540,460],[445,565],[635,565],'#c7a882')
  facet(c,[540,460],[510,565],[570,565],'#472c20')
  facet(c,[540,492],[520,565],[560,565],'#f0aa55')
  // Tiny stone fire ring & embers
  c.fillStyle='#ffcb6e';c.beginPath();c.ellipse(675,578,18,7,0,0,Math.PI*2);c.fill()
  c.fillStyle='#ff9a3b';c.beginPath();c.moveTo(663,576);c.lineTo(675,546);c.lineTo(687,576);c.closePath();c.fill()
  applyTooth(c,rnd,false)
 }else if(paperId==='meadow'){
  // Luminous morning alpine pasture wash with subtle wildflowers & graphite horizon
  const sky=c.createLinearGradient(0,0,0,410)
  sky.addColorStop(0,'#a7ccdb');sky.addColorStop(.68,'#e5eff0');sky.addColorStop(1,'#f8ecd2')
  c.fillStyle=sky;c.fillRect(0,0,1280,440)
  for(let i=0;i<16;i++){
   c.fillStyle='rgba(255,250,238,.28)'
   c.beginPath();c.ellipse(120+rnd()*1040,110+rnd()*160,65+rnd()*110,16+rnd()*24,0,0,Math.PI*2);c.fill()
  }
  drawHill(c,rnd,[[0,355],[240,322],[520,362],[790,305],[1040,336],[1280,312]],'#b5c4b8',800,5)
  const field=c.createLinearGradient(0,360,0,800)
  field.addColorStop(0,'#98b07b');field.addColorStop(.55,'#b9be84');field.addColorStop(1,'#e0d7a2')
  c.fillStyle=field;c.fillRect(0,370,1280,430)
  drawHill(c,rnd,[[0,415],[340,392],[740,428],[1280,384]],'rgba(116,144,92,.48)',800,4)
  // Soft graphite horizon hint
  c.strokeStyle='rgba(66,78,56,.24)';c.lineWidth=1.4
  c.beginPath();c.moveTo(0,412);c.quadraticCurveTo(640,376,1280,404);c.stroke()
  // Sparse delicate wildflowers across the lower slope
  for(let i=0;i<95;i++){
   const fx=rnd()*1280,fy=455+rnd()*320,r=1.8+rnd()*3.6
   c.fillStyle='rgba(84,114,68,.28)';c.fillRect(fx,fy,1.5,10+rnd()*18)
   c.fillStyle=['rgba(252,244,210,.72)','rgba(235,194,76,.62)','rgba(218,128,136,.52)','rgba(130,162,216,.55)'][i%4]
   c.beginPath();c.arc(fx+1,fy,r,0,Math.PI*2);c.fill()
  }
  applyTooth(c,rnd,true)
 }else{
  // 'plain' warm ivory cold-pressed rag paper
  const g=c.createLinearGradient(0,0,1280,800)
  g.addColorStop(0,'#f7ebd1');g.addColorStop(1,'#efe0be')
  c.fillStyle=g;c.fillRect(0,0,1280,800)
  applyTooth(c,rnd,true)
 }
 c.restore()
}

// ── 6 Carved Alpine Woodblock Stamps ────────────────────────────────
export function renderStamp(c,s){
 const sz=s.size||56,col=s.color||'#363738'
 c.save();c.translate(s.x,s.y);c.rotate(s.angle||0)
 c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round'
 c.globalAlpha=.88
 const sc=sz/64
 c.scale(sc,sc)
 if(s.stamp==='pine'){
  c.fillRect(-3.5,10,7,20)
  for(let j=0;j<3;j++){
   const y=-30+j*13,w=14+j*9
   c.beginPath();c.moveTo(0,y);c.lineTo(w,y+21);c.lineTo(-w,y+21);c.closePath();c.fill()
  }
 }else if(s.stamp==='baita'){
  c.beginPath();c.moveTo(-30,-4);c.lineTo(0,-27);c.lineTo(30,-4);c.lineTo(25,2);c.lineTo(0,-17);c.lineTo(-25,2);c.closePath();c.fill()
  c.fillRect(10,-24,7,14)
  c.beginPath();c.rect(-21,2,42,26);c.fill()
  // Carved cream doorway/windows inside woodblock
  c.globalCompositeOperation='destination-out'
  c.globalCompositeOperation='source-over'
  c.fillStyle='#f5e6c5'
  c.fillRect(-6,12,12,16);c.fillRect(-15,8,7,7);c.fillRect(8,8,7,7)
 }else if(s.stamp==='sun'){
  c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill()
  c.lineWidth=3.6
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5
   c.beginPath();c.moveTo(Math.cos(a)*20,Math.sin(a)*20);c.lineTo(Math.cos(a)*30,Math.sin(a)*30);c.stroke()
  }
 }else if(s.stamp==='lantern'){
  c.lineWidth=3.2
  c.beginPath();c.arc(0,-20,9,Math.PI,0);c.stroke()
  c.fillRect(-12,-14,24,6);c.fillRect(-14,17,28,6)
  c.strokeRect(-11,-8,22,25)
  c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(6,4,0,12);c.quadraticCurveTo(-6,4,0,-3);c.fill()
 }else if(s.stamp==='bird'){
  c.lineWidth=5
  c.beginPath();c.moveTo(-26,-2);c.quadraticCurveTo(-12,-16,0,2);c.quadraticCurveTo(12,-16,26,-2);c.stroke()
  c.lineWidth=3.2
  c.beginPath();c.moveTo(-14,12);c.quadraticCurveTo(-6,6,0,14);c.quadraticCurveTo(6,6,14,12);c.stroke()
 }else if(s.stamp==='flower'){
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   c.beginPath();c.ellipse(Math.cos(a)*14,Math.sin(a)*14,11,7,a,0,Math.PI*2);c.fill()
  }
  c.fillStyle='#f9e7bc';c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill()
 }
 // Subtle woodblock ink grain break
 c.fillStyle='rgba(245,230,197,.18)'
 for(let i=0;i<14;i++){
  const gx=Math.sin(i*19.3+(s.x||1))*.44*64
  const gy=Math.cos(i*11.7+(s.y||1))*.44*64
  c.fillRect(gx,gy,4,1.5)
 }
 c.restore()
}

// ── Shared Smooth Path Sampler ──────────────────────────────────────
function buildSmoothPath(p,w,taper=true){
 const path=[];let length=0
 const add=(x,y,pressure)=>{
  const prev=path.at(-1)
  if(prev){const d=Math.hypot(x-prev.x,y-prev.y);if(d<.1)return;length+=d}
  path.push({x,y,pressure,d:length})
 }
 add(...p[0])
 for(let j=0;j<p.length;j++){
  const a=p[j-1]||p[j],b=p[j],e=p[j+1]||p[j]
  const steps=Math.max(2,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])/11))
  for(let i=1;i<=steps;i++){
   const t=i/steps,u=(1-t)**2*.5,v=t*t*.5,m=1-u-v
   add(u*a[0]+m*b[0]+v*e[0],u*a[1]+m*b[1]+v*e[1],u*a[2]+m*b[2]+v*e[2])
  }
 }
 const phase=p[0][0]*.31+p[0][1]*.17
 for(let i=0;i<path.length;i++){
  const q=path[i],a=path[i-1]||q,b=path[i+1]||q
  const dx=b.x-a.x,dy=b.y-a.y,k=Math.hypot(dx,dy)||1
  const start=taper?Math.min(1,q.d/(w*.72)):1
  const end=taper?Math.min(1,(length-q.d)/(w*1.12)):1
  const spread=.31+.69*Math.sqrt(start*(2-start))
  const lift=.08+.92*Math.sqrt(end)
  q.r=w*(.135+.55*q.pressure)*spread*lift
  q.tx=dx/k;q.ty=dy/k
  q.nx=-dy/k*q.r;q.ny=dx/k*q.r
  q.flex=Math.sin(phase+q.d*.12)*.025+Math.sin(phase+q.d*.31)*.015
 }
 return {path,length}
}
function fillRibbon(c,path,lo,hi,opacity){
 c.globalAlpha=opacity;c.beginPath()
 for(const q of path){const a=lo+q.flex;c.lineTo(q.x+a*q.nx,q.y+a*q.ny)}
 for(let i=path.length-1;i>=0;i--){const q=path[i],a=hi-q.flex;c.lineTo(q.x+a*q.nx,q.y+a*q.ny)}
 c.closePath();c.fill()
}

// ── Legacy pixel-compatible renderer ────────────────────────────────
function legacyMark(c,stroke,i,colors){
 const [x,y]=stroke.p[i],[u,v]=stroke.p[Math.max(0,i-1)],w=stroke.width
 const push=j=>Math.max(.27,Math.min(1,.49+(stroke.p[j][2]??.5)*.94))*(.63+.37*Math.min(1,j*.45))*(.91+.09*Math.cos(j*.56))
 const pressure=push(i),last=push(Math.max(0,i-1))
 c.globalAlpha=.51;c.fillStyle=c.strokeStyle=stroke.color||colors[stroke.ink]
 c.lineWidth=w*pressure*.83;c.lineCap='round';c.lineJoin='round'
 if(i===0){c.beginPath();c.arc(x,y,w*.27,0,2*Math.PI);c.fill()}
 else{
  c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke()
  for(let j=0;j<24;j++){
   const a=Math.sin(17*j)*w*.54,b=Math.cos(23*j)*w*.48
   c.globalAlpha=.15+.12*Math.sin(j*8+i*.4)
   c.lineWidth=.6+w*(.046+.024*Math.cos(j))
   c.beginPath();c.moveTo(u+a*last,v+b*last);c.lineTo(x+a*pressure,y+b*pressure);c.stroke()
  }
 }
 c.globalAlpha=1
}

// ── 5 Distinct Physical Painting Media (nib === 3) ──────────────────
function drawBristle(c,s,color,addHighlight=false){
 const p=s.p,w=s.width
 if(!p.length)return
 c.save();c.fillStyle=color
 if(p.length===1){
  const [x,y,force]=p[0],r=w*(.18+.31*force)
  c.globalAlpha=.72;c.beginPath();c.ellipse(x,y,r,r*.79,-.45,0,Math.PI*2);c.fill()
  if(addHighlight){
   c.fillStyle=shadeHex(color,1.16);c.globalAlpha=.24
   c.beginPath();c.ellipse(x-r*.16,y-r*.16,r*.45,r*.3,-.45,0,Math.PI*2);c.fill()
  }
  c.restore();return
 }
 const {path}=buildSmoothPath(p,w,true)
 fillRibbon(c,path,-.91,.86,.62)
 fillRibbon(c,path,-.76,.31,.18)
 fillRibbon(c,path,.43,.96,.31)
 fillRibbon(c,path,-1.01,-.88,.37)
 fillRibbon(c,path,-1.12,-1.06,.25)
 fillRibbon(c,path,.99,1.08,.32)
 fillRibbon(c,path,-.52,-.43,.23)
 fillRibbon(c,path,.12,.23,.27)
 if(addHighlight){
  // Subtle directional paint ridge catching studio skylight
  c.fillStyle=shadeHex(color,1.18)
  fillRibbon(c,path,-.62,-.28,.16)
  c.fillStyle=shadeHex(color,.82)
  fillRibbon(c,path,.76,.98,.18)
 }
 c.restore()
}

function drawWash(c,s,color){
 const p=s.p,w=s.width*1.42
 if(!p.length)return
 c.save()
 const edgeCol=shadeHex(color,.74)
 if(p.length===1){
  const [x,y,force]=p[0],r=w*(.28+.34*force)
  const g=c.createRadialGradient(x,y,r*.1,x,y,r)
  g.addColorStop(0,color);g.addColorStop(.82,color);g.addColorStop(1,edgeCol)
  c.globalAlpha=.24;c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  c.globalAlpha=.20;c.strokeStyle=edgeCol;c.lineWidth=Math.max(1.2,w*.06);c.stroke()
  c.restore();return
 }
 const {path}=buildSmoothPath(p,w,false)
 // Soft feathered translucent body
 c.fillStyle=color
 fillRibbon(c,path,-1.04,1.04,.16)
 fillRibbon(c,path,-.84,.84,.14)
 // Organic watercolor wet-edge pigment pooling along perimeter
 c.fillStyle=edgeCol
 fillRibbon(c,path,-1.08,-.94,.20)
 fillRibbon(c,path,.94,1.08,.20)
 // Subtle uneven bloom dabs along stroke
 const rnd=makeRnd(Math.round(p[0][0]*31+p[0][1]*17))
 c.fillStyle=color
 for(let i=0;i<path.length;i+=5){
  const q=path[i]
  c.globalAlpha=.06+rnd()*.05
  c.beginPath();c.arc(q.x+(rnd()-.5)*q.r*.7,q.y+(rnd()-.5)*q.r*.7,q.r*(.7+rnd()*.45),0,Math.PI*2);c.fill()
 }
 c.restore()
}

function drawKnife(c,s,color,samplePx){
 const p=s.p,w=s.width*1.38
 if(!p.length)return
 c.save()
 const baseRgb=hexToRgb(color)
 // Load initial smeared color by mixing slightly with canvas underneath
 let load=baseRgb
 if(samplePx){
  const under=samplePx(p[0][0],p[0][1])
  if(under)load=hexToRgb(mixPigment(color,under.hex,.32))
 }
 const rnd=makeRnd(Math.round(p[0][0]*13+p[0][1]*29))
 const {path}=buildSmoothPath(p,w,false)
 // Continuous creamy impasto palette-knife smear with crisp trowel edges
 for(let i=0;i<path.length;i++){
  const q=path[i]
  if(samplePx&&i%4===0){
   const under=samplePx(q.x,q.y)
   if(under){
    const carry=.18
    load=[
     load[0]*(1-carry)+under.rgb[0]*carry,
     load[1]*(1-carry)+under.rgb[1]*carry,
     load[2]*(1-carry)+under.rgb[2]*carry
    ]
   }
  }
  const hex=rgbToHex(load[0],load[1],load[2])
  const hi=shadeHex(hex,1.22),lo=shadeHex(hex,.74)
  const angle=Math.atan2(q.ty,q.tx)
  const bladeLen=Math.max(10,w*(.38+.36*q.pressure))
  const thick=Math.max(10,w*.48)
  c.save();c.translate(q.x,q.y);c.rotate(angle)
  c.globalAlpha=.42+.24*q.pressure
  c.fillStyle=hex
  c.beginPath();c.roundRect(-thick*.5,-bladeLen*.5,thick,bladeLen,3);c.fill()
  // Raised highlight ridge along upper edge of knife sweep
  c.fillStyle=hi;c.globalAlpha=.28
  c.fillRect(-thick*.42,-bladeLen*.5,thick*.84,2.4)
  // Crisp shadow ridge along lower edge
  c.fillStyle=lo;c.globalAlpha=.26
  c.fillRect(-thick*.42,bladeLen*.5-2.6,thick*.84,2.6)
  // Subtle horizontal scrape grain following direction of travel
  if(i%2===0){
   c.fillStyle='rgba(255,248,232,.16)';c.globalAlpha=.24
   const yOff=(rnd()-.5)*bladeLen*.72
   c.fillRect(-thick*.48,yOff,thick*.96,1.2)
  }
  c.restore()
 }
 c.restore()
}

function drawCharcoal(c,s,color){
 const p=s.p,w=s.width*.92
 if(!p.length)return
 c.save();c.fillStyle=color
 const rnd=makeRnd(Math.round(p[0][0]*41+p[0][1]*19))
 if(p.length===1){
  const [x,y,force]=p[0],r=w*(.2+.25*force)
  for(let i=0;i<36;i++){
   const a=rnd()*Math.PI*2,rad=Math.sqrt(rnd())*r
   const gx=x+Math.cos(a)*rad,gy=y+Math.sin(a)*rad
   const tooth=.5+.5*Math.sin(gx*.45)*Math.cos(gy*.41)
   if(tooth<.28)continue
   c.globalAlpha=.22+tooth*.45
   c.fillRect(gx,gy,1.2+rnd()*2.2,1.2+rnd()*2.2)
  }
  c.restore();return
 }
 const {path}=buildSmoothPath(p,w,false)
 for(const q of path){
  const r=Math.max(2.5,q.r*.85)
  const count=Math.min(28,Math.max(8,Math.round(r*1.15)))
  for(let i=0;i<count;i++){
   const off=(rnd()-.5)*2*r
   const along=(rnd()-.5)*6
   const gx=q.x-q.ty*off+q.tx*along
   const gy=q.y+q.tx*off+q.ty*along
   // Cold-pressed paper tooth wave: skips valleys softly so canvas grain shines through
   const tooth=.52+.48*Math.sin(gx*.42+Math.sin(gy*.19))*Math.cos(gy*.39)
   if(tooth<.26+.18*(1-q.pressure))continue
   c.globalAlpha=.16+.46*tooth*q.pressure
   const gs=1.0+rnd()*2.3
   c.fillRect(gx,gy,gs,gs*(.8+rnd()*.4))
  }
 }
 c.restore()
}

function drawBlend(c,s,samplePx){
 const p=s.p,w=s.width*1.45
 if(!p.length)return
 c.save()
 const {path}=buildSmoothPath(p,w,false)
 // Pick initial average color from dry buffer around stroke start
 let carry=[245,230,197]
 const readAvg=(x,y)=>{
  if(!samplePx)return null
  const r=Math.max(6,w*.45)
  const pts=[[x,y],[x-r,y],[x+r,y],[x,y-r],[x,y+r]]
  let sr=0,sg=0,sb=0,n=0
  for(const [px,py] of pts){
   const sp=samplePx(px,py)
   if(sp){sr+=sp.rgb[0];sg+=sp.rgb[1];sb+=sp.rgb[2];n++}
  }
  return n?[sr/n,sg/n,sb/n]:null
 }
 const init=readAvg(p[0][0],p[0][1])
 if(init)carry=init
 for(let i=0;i<path.length;i+=2){
  const q=path[i]
  const under=readAvg(q.x,q.y)
  if(under){
   carry=[
    carry[0]*.72+under[0]*.28,
    carry[1]*.72+under[1]*.28,
    carry[2]*.72+under[2]*.28
   ]
  }
  const rad=Math.max(10,q.r*1.05)
  const g=c.createRadialGradient(q.x,q.y,rad*.08,q.x,q.y,rad)
  const rgb=`${Math.round(carry[0])},${Math.round(carry[1])},${Math.round(carry[2])}`
  g.addColorStop(0,`rgba(${rgb},${(.24+.14*q.pressure).toFixed(2)})`)
  g.addColorStop(.65,`rgba(${rgb},${(.12+.08*q.pressure).toFixed(2)})`)
  g.addColorStop(1,`rgba(${rgb},0)`)
  c.fillStyle=g;c.beginPath();c.arc(q.x,q.y,rad,0,Math.PI*2);c.fill()
 }
 c.restore()
}

export function renderStroke(c,s,colors,samplePx){
 if(s.kind==='stamp'){renderStamp(c,s);return}
 const col=s.color||colors[s.ink]||'#363738'
 if(s.nib===3){
  const tool=s.tool||'brush'
  if(tool==='wash')drawWash(c,s,col)
  else if(tool==='knife')drawKnife(c,s,col,samplePx)
  else if(tool==='charcoal')drawCharcoal(c,s,col)
  else if(tool==='blend')drawBlend(c,s,samplePx)
  else drawBristle(c,s,col,true)
 }else if(s.nib===2){
  drawBristle(c,s,col,false)
 }else{
  for(let i=0;i<s.p.length;i++)legacyMark(c,s,i,colors)
 }
}

// ── Passpartout-inspired Neighbor Appreciation Engine ───────────────
let probeCanvas,probeCtx
export function critiquePainting(canvas,art){
 let warm=0,cool=0,dark=0,bright=0,satSum=0
 const buckets={amber:0,teal:0,green:0,terra:0,plum:0,ivory:0}
 try{
  if(!probeCanvas){
   probeCanvas=document.createElement('canvas');probeCanvas.width=64;probeCanvas.height=40
   probeCtx=probeCanvas.getContext('2d',{willReadFrequently:true})
  }
  probeCtx.drawImage(canvas,0,0,64,40)
  const data=probeCtx.getImageData(0,0,64,40).data
  for(let i=0;i<data.length;i+=4){
   const r=data[i],g=data[i+1],b=data[i+2]
   const lum=.299*r+.587*g+.114*b
   const mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0
   satSum+=sat
   if(lum<78)dark++;else if(lum>205)bright++
   if(r-b>24)warm++;else if(b-r>18)cool++
   if(lum>205&&sat<.22)buckets.ivory++
   else if(r>165&&g>115&&b<125)buckets.amber++
   else if(r>135&&g<105&&b<95)buckets.terra++
   else if(g>r+12&&g>b+6)buckets.green++
   else if(b>r+12&&g>=r-10)buckets.teal++
   else if(r>85&&b>85&&g<Math.min(r,b))buckets.plum++
  }
 }catch{}
 const strokes=art?.strokes||[]
 const s0=strokes.filter(s=>s.seat===0).length
 const s1=strokes.filter(s=>s.seat===1).length
 const both=s0>0&&s1>0
 const media=new Set(strokes.map(s=>s.kind==='stamp'?'stamp':(s.tool||'brush')))
 const topColor=Object.entries(buckets).sort((a,b)=>b[1]-a[1])[0]?.[0]||'amber'
 const avgSat=satSum/2560
 // Choose the neighbor whose temperament matches the painting
 let who='Teresa'
 if(media.has('knife')||buckets.terra>280||dark>700)who='Aldo'
 else if(media.has('wash')||media.has('charcoal')||buckets.green>320||cool>warm*1.15)who='Viola'
 else if(both&&Math.abs(s0-s1)<=Math.max(2,Math.round(strokes.length*.35)))who='Teresa'

 const titles={
  amber:['Warm Ridge Study','Golden Larch Light','Amber Over the Pass'],
  teal:['Glacier Mist','Blue Hour at Alpe','High Torrent Study'],
  green:['Meadow Above the Brook','Summer Pasture','Pine & Moss Study'],
  terra:['Hearth & Stone','Terracotta Evening','Old Roofs in Sun'],
  plum:['Twilight Between Houses','Violet Dusk','After Sunset'],
  ivory:['Pale Morning Fog','Quiet Rag Study','Frost on the Slope']
 }
 const titleList=titles[topColor]||titles.amber
 const title=art?.trail?.length?'The Way Home':titleList[(strokes.length+media.size)%titleList.length]

 const openers={
  Aldo:[
   'Good firm hand in the shadows — that looks like stonework built to weather a winter.',
   'I like how bold those ridges sit. Remind me to hang it where the morning sun hits.',
   'Strong balance across the sheet. A carpenter can respect good weight like that.'
  ],
  Teresa:[
   'Oh, that warmth reminds me of bread coming out of the oven on a cold October day.',
   'Put that where everyone can see it. It makes the room feel lived-in straight away.',
   'Such a gentle glow in the corners — it feels just like looking up the valley at suppertime.'
  ],
  Viola:[
   'I love how lightly the colors breathe across the paper. You caught the quiet of the slope.',
   'Those washes feel like mountain air right after the clouds lift off the beech trees.',
   'It belongs in a sketchbook beside pressed gentians — soft, honest, and full of light.'
  ]
 }
 const extras=[]
 if(both)extras.push('You can tell two hands worked on this together.')
 else extras.push('A quiet solo study with plenty of room to add a second voice later.')
 if(media.has('knife'))extras.push('The palette knife texture catches the light beautifully.')
 else if(media.has('wash'))extras.push('Those watercolor edges pooled just like rain on slate.')
 else if(media.has('charcoal'))extras.push('The dry charcoal grabs the paper tooth wonderfully.')
 else if(media.has('stamp'))extras.push('The carved woodblock prints give it a lovely keepsake finish.')
 if(art?.trail?.length)extras.push('And you stamped the trail right across the corner!')
 else if(art?.prompt)extras.push(`It suits “${art.prompt}” very nicely.`)
 else if(avgSat>.38)extras.push('Rich pigments — they’ll sing beside the lantern.')

 const note=openers[who][(strokes.length+(warm>cool?0:1)+(dark>500?1:0))%openers[who].length]+' '+extras[0]
 return {who,title,note,dominant:topColor,both,mediaCount:media.size,coverage:Math.min(100,Math.round((strokes.length*6+media.size*8)))}
}
