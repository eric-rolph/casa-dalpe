// A tiny illustrated cook's notebook. Keep all pigments local to the page:
// two cards for the same dish may have different fruit or broth.
let serial=0
const ink='#603926',ivory='#fff1c7',glint='#fffbe3',ochre='#d89439',crust='#ad5521'
const pine='#1b5956',fern='#4c762e',lime='#99b53e',wine='#882d2a'
const path=(d,c,edge='none',w=1.25)=>`<path d="${d}" fill="${c}" stroke="${edge}" stroke-width="${w}"/>`
const line=(d,c,w)=>path(d,'none',c,w)
const oval=(x,y,w,h,c,edge='none',sw=1)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke="${edge}" stroke-width="${sw}"/>`
const at=(x,y,a,s,art)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${art}</g>`
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const tint=(c,target,k)=>{
 const mix=n=>Math.round(((c>>n)&255)*(1-k)+((target>>n)&255)*k)
 return `rgb(${mix(16)},${mix(8)},${mix(0)})`
}
// Small, broken pen strokes, distributed inside a foreshortened oval.
function flecks(x,y,w,h,n,c,size,seed){
 return line(repeat(n,i=>{
   const a=i*2.4+seed,r=Math.sqrt((i+.5)/n)
   return 'M'+Math.round(x+w*r*Math.cos(a))+' '+Math.round(y+h*r*Math.sin(a))+'l'+(i%2?2:1)+' '+(i%3-1)
 }),c,size)
}
function leaves(x,y,a=0,s=1){
 return at(x,y,a,s,
   path('M0 0Q-12 3-19-8Q-5-11 0 0M-1 0Q-3-15 10-15Q11-4-1 0','#709734','#38532c',1)
   +path('M-2-1Q10-9 16 1Q6 6-2-1',fern)
   +line('M2 3Q-5-2-14-6M-2 0Q2-4 7-11M1 0L11 1','#d3d578',1.15))
}
function berry(x,y,c,s=1){
 return at(x,y,0,s,oval(0,0,5.8,5.4,c,ink,.85)
  +path('M-5 1Q2 5 5-2Q5 6-1 5Q-4 5-5 1','#4e1e3266')
  +line('M-3-2l2-1','#fff2dc',1.6))
}
function cap(x,y,a,s=1){
 return at(x,y,a,s,path('M-3 0L-6 9Q-1 13 5 10L3 0',ivory,ink)
 +path('M-10 0Q-8-11 1-10Q9-9 11 0Q7 5-10 0','#af5828',ink)
 +path('M-8-1Q-5-9 2-8L6-5Q-3-6-8-1','#e8a14e')
 +line('M-5-4l3-2',ivory,1.5)+line('M-5 1Q2-1 8 2M2 4l1 4','#9f5939',1.35))
}
function citrus(x,y,a,s=1){
 return at(x,y,a,s,path('M-14 0Q-12-14 0-14Q12-14 14 0Z','#ffd243','#aa5523')
 +line('M-11-1A11 11 0 0 1 11-1M0 0L-8-7M0 0V-11M0 0L8-7M-14 0H14',glint,1.55))
}
function slices(x,y,s=1){
 return at(x,y,-13,s,repeat(3,i=>at(i*5-2,0,14*i,1,
   path('M-8-11Q8-7 1 9Q-12 6-8-11',ivory,crust)
   +line('M-8-11Q8-7 1 9','#b23e24',2.5))))
}
function floret(x,y){
 return at(x,y,0,1,repeat(5,i=>at(0,0,72*i,1,oval(0,-5,4,5,i%2?'#622f72':'#8c519f','#54344d',.7)))
   +oval(0,0,2.8,2.6,'#f9cc51'))
}
function toast(x,y,angle){
 return at(x,y,angle,1,path('M-14-6Q-9-16 14-8L15 8Q5 14-15 9Z',crust,ink)
   +path('M-13-7Q-6-12 13-8V5Q4 10-13 6Z','#eaa147')
   +path('M-11-5L9-8L12 2L-8 7Z',ivory)+flecks(0,-1,8,4,5,ochre,1.6,0))
}
function steam(){
 return path('M63 31C48 21 71 16 60 5C79 15 54 22 63 31M80 28C74 20 88 15 78 10C94 16 80 21 80 28','#94622f55')
 +line('M57 30C44 19 68 18 56 5M76 28Q71 23 79 16','#ffffffbb',1.9)
}

export function dishArt(form,color,items=[]){
 const key='dish'+(++serial)+'-',names=items.join(' ')
 const darkFruit=/blackberr|bilberr|blueberr|plum|elderberr|currant|violet|sloe|grape/i.test(names)
 const honey=/quince|apricot|pear|apple|medlar|persimmon/i.test(names)
 const blossom=/violet|primrose|elderflower/i.test(names)
 const berryFruit=/berr|currant|hips|cherr|sloe/i.test(names)
 const fungi=/mushroom|porcini|bolet|truff|morel|chanterelle|shanks|dryad/i.test(names)
 const fruit=darkFruit?'#62406d':honey?'#e99024':'#cb3737'
 const base=form==='jam'&&honey?(/persimmon/i.test(names)?0xd95423:/quince/i.test(names)?0xd78822:0xbb6734)
   :form==='tea'&&/mint/i.test(names)?0x87a03e:Number.isFinite(color)?color:0xd0772f
 const hue=tint(base,0xf9b541,.06),light=tint(base,0xffedbb,.42),deep=tint(base,0x612218,.47)
 let defs=''
 function wash(id,lit,body,shade){
   defs+=`<linearGradient id="${key+id}" x1=".22" y1="0" x2=".68" y2="1"><stop stop-color="${lit}"/><stop offset=".52" stop-color="${body}"/><stop offset="1" stop-color="${shade}"/></linearGradient>`
   return 'url(#'+key+id+')'
 }
 const sauce=wash('food',light,hue,deep)
 const glaze=wash('clay','#68aaa0','#287071','#153d42')
 const golden=wash('gold','#ffe89b','#edaf48','#b15722')
 const china=wash('china','#fffbdb','#f8e5bb','#bf9062')
 const shadow=oval(71,85,48,7,'#6c3c2220')+oval(72,83,39,5,'#48261836')
 function plate(){
   return path('M13 63Q16 88 70 90Q119 89 127 63',china,ink,1.5)
    +oval(70,62,57,24,china,ink,1.55)+oval(70,62,52,20,ivory,pine,2)
    +line('M29 72Q64 89 110 72','#c89b50',1.2)
    +line('M22 69l3 2M32 75l5 2M48 80l6 1M63 82h8M82 81l7-1M99 78l6-2M115 71l3-2',glint,2.5)
    +oval(71,64,42,13,'#99451b44')
 }
 function bowl(body,decoration){
   return oval(70,84,25,6,pine,ink)
    +path('M20 46C22 70 39 86 70 86Q115 85 120 46Z',body,ink,1.7)
    +path('M23 52Q40 71 90 68Q105 68 116 57Q92 88 49 79Q30 75 23 52','#48282238')
    +line('M27 61Q66 82 113 61M37 73Q71 89 103 73',decoration,1.5)
    +path('M45 72l5-1 4 4-5 1zM64 76l6-3 6 3-6 4zM86 75l4-4 5 1-4 4z',decoration)
    +oval(70,45,50,20,china,ink,1.55)+oval(70,45,45,16,'#bf936d','#94613d')
    +line('M29 37Q51 24 87 29',glint,2.3)
 }
 function berries(x,y){
   if(/apple|pear|quince/i.test(names)&&!berryFruit&&!/persimmon/i.test(names))return leaves(x,y,10,.82)+slices(x,y+3,.89)
   if(/nut/i.test(names))return leaves(x,y,8,.71)+berry(x+5,y,'#a25724',1.28)+berry(x-7,y+4,'#ba6426',1.1)
   if(!honey&&!berryFruit&&!darkFruit)return leaves(x,y,9,.96)
   return leaves(x,y,-12,.85)+berry(x+6,y+1,fruit,1.14)+berry(x-6,y+3,fruit)+berry(x,y+6,darkFruit?'#372949':honey?'#cd6426':wine,.9)
 }
 function garnish(){
   return fungi?cap(53,40,-31,.92)+cap(75,48,18,.72):leaves(61,46,-12,.8)
 }
 let art=''
 switch(form){
 case 'tea':
   art=at(10,9,0,.85,plate())
    +path('M93 38C132 19 132 68 97 68L96 61C121 60 120 35 96 46Z',glaze,ink,2)
    +path('M30 35Q33 73 49 77Q65 83 85 77Q103 72 103 35Z',glaze,ink,1.7)
    +line('M35 50Q67 66 99 50M44 70Q66 81 91 70','#edb15b',2)
    +path('M65 63l2-5 2 5 5-2-3 5 4 3-6-1-2 5-2-5-6 1 4-4-3-4Z',glint)
    +oval(67,35,37,13,ivory,ink,1.5)+oval(67,36,32,9,sauce,crust)
    +line('M40 36Q48 31 61 31M38 52L41 61',ivory,2.3)
    +leaves(64,38,2,.56)+(/lemon/i.test(names)?citrus(92,33,17,.89):berries(87,33))
    +(blossom?floret(73,35):'')+at(-4,-3,0,1,steam())
   break
 case 'jam':
   art=path('M34 28H91V38Q101 41 101 49V78Q96 91 63 90Q25 90 25 78V48Q26 41 34 38Z',china,ink,1.6)
    +path('M29 48Q62 39 97 47V77Q89 87 62 86Q31 86 29 77Z',sauce,wine)
    +oval(63,48,34,6,hue,deep)
    +line('M35 53v18M43 57v5M37 79q8 4 20 4','#ffefd491',3.8)
    +path('M26 22Q26 7 64 7Q95 7 99 22L104 41L92 38L84 44L74 39L58 45L44 39L34 44L21 39Z',china,ink)
    +line('M31 19L28 39M46 13L42 39M61 11V43M77 12L83 41M91 16L98 39M24 32Q63 43 101 30M31 18Q64 27 93 18','#b34430b5',3.1)
    +line('M29 26Q62 36 96 26M30 29Q63 39 96 29',ink,1.7)
    +line('M79 31C95 4 107 30 79 31C52 13 60 39 79 31L71 49M79 31L94 45',ochre,2.7)
    +oval(67,66,18,12,china,ink)+at(67,70,0,.56,leaves(0,0))
    +berries(100,81)
   break
 case 'pancake':
   art=plate()+repeat(3,i=>{
     const y=62-i*12,x=70+(i%2?3:-2)
     return oval(x,y,42,14,crust,ink)+oval(x,y-4,42,14,golden,crust,1.6)
       +line('M'+(x-38)+' '+(y+1)+'q14 9 46 7','#ffdd83',2.3)
   })
    +path('M46 36Q56 19 89 27Q111 34 92 42C84 46 96 58 88 58C81 57 88 44 78 45Q67 44 68 61Q65 70 62 58L61 48Q60 44 50 44Z',sauce,deep,1)
    +path('M53 30L71 25L86 31V37L64 42L53 37Z','#f1af42',crust)
    +path('M53 30L71 25L86 31L65 36Z',glint)+berries(93,26)
   break
 case 'tart':
   art=plate()+oval(70,58,45,20,crust,ink,2)+oval(70,50,44,22,golden,ink)
    +oval(70,50,39,18,sauce,crust)
    +line('M33 49L60 34M38 57L76 35M51 64L92 38M66 67L105 44M87 65L107 53M37 42L75 66M48 37L93 64M69 34L104 56M33 50L53 63M87 36L106 48','#ffcd77',4.1)
    +oval(70,50,43,21,'none','#e49b3a',5)
    +'<ellipse cx="70" cy="50" rx="44" ry="22" stroke="#ffdb82" stroke-width="4" stroke-dasharray="2 7" fill="none"/>'
    +berries(89,30)
   break
 case 'cake':
   art=plate()+path('M31 47L77 20Q104 22 112 39L111 66Q85 76 31 69Z',golden,ink,1.8)
    +path('M31 54Q83 61 112 50L111 57Q88 66 31 60Z',sauce,deep)
    +flecks(69,67,32,3,12,crust,1.7,3)
    +path('M31 46L77 17Q105 18 112 38L111 46Q110 54 105 49C104 40 95 50 95 54Q93 60 90 55C92 42 78 58 69 51Q54 53 30 48Z',china,ink)
    +path('M38 45L78 20Q100 21 107 37Q94 47 38 45',sauce)
    +line('M54 41L83 24M68 43L94 28M88 42L101 34',ivory,2.5)
    +berries(84,21)
   break
 case 'skillet':
   art=path('M89 42L126 14Q132 11 135 18L102 51Z',crust,ink,2)
    +line('M107 34L128 18','#f7bd67',2)
    +path('M8 52L11 65C24 94 101 95 110 63L112 52','#273538',ink,1.8)
    +oval(60,52,52,25,'#62625a','#252e2e',2)+oval(60,52,47,21,'#273231')
    +oval(60,53,42,17,sauce)
    +(/egg/i.test(names)?path('M24 49Q25 40 42 40C65 36 62 57 48 58C35 66 17 56 24 49M62 61C58 50 75 43 82 46Q105 47 91 60Q85 67 65 65Z',ivory,ochre)
    +oval(41,50,10,7,golden,crust)+oval(76,56,9,6,golden,crust)
    +line('M35 49l4-3M72 55l3-2',glint,2)
    :/bread/i.test(names)?toast(43,49,-8)+toast(75,55,12)
    :repeat(9,i=>at(32+i%5*14+(i>4?8:0),i>4?59:45,i*44,1,
      oval(0,0,9,7,/potato/i.test(names)?golden:['#ce4723','#64913b','#84495c','#f1ad34'][i%4],ink)
      +line('M-6 1l4-6M0 4l5-7',/potato/i.test(names)?crust:glint,1.3))))
    +flecks(59,52,39,15,25,ink,1.3,4)+leaves(71,41,8,.78)
    +(fungi?cap(55,60,-12,.67):berry(50,64,'#d8411f',.84))
   break
 case 'salad':
   art=bowl(china,pine)
    +repeat(12,i=>{
      const x=37+(i%6)*12,y=39+(i>5?12:0)+Math.round(Math.cos(i)*4)
      return at(x,y,(i%6-2)*23,1,path('M0 3Q-15-7-10-16Q-9-22-3-18Q5-28 9-16Q15-16 11-7Q10 2 0 3',[fern,lime,'#a24957',hue,'#6f9634'][i%5],ink,.9)
        +line('M0 2L-2-15M0-5L6-10M-1-9L-6-12','#ffe49fba',1.3))
    })
    +(/egg/i.test(names)?oval(47,43,10,8,ivory,ink)+oval(48,42,6,5,golden)
      :berry(41,41,'#eb5624',1.15)+berry(84,31,'#e5481b',1.1)+berry(68,51,'#c93219'))
    +(/apple/i.test(names)?slices(78,36):/bread/i.test(names)?at(90,45,0,.6,toast(0,0,-12)):citrus(94,46,28,.84))
    +flecks(68,41,35,13,21,glint,2,3)
   break
 case 'polenta':
   art=path('M11 53L62 33L127 50V64L77 91L11 70Z','#b36f37',ink,1.7)
    +path('M11 53L62 29L127 50L78 83L11 63Z','#dfa261',ink,1.3)
    +line('M16 56L44 43M48 70L69 58M85 71L121 49M73 88L17 68',crust,1.5)
    +path('M28 46L64 28L112 45V61L75 75L28 61Z',golden,ink,1.6)
    +path('M28 45L61 26L112 45L75 58Z',sauce,crust)
    +path('M33 44Q43 40 49 36L65 31L103 45Q91 50 84 50Q78 68 71 56Q57 48 52 56Q42 59 45 48Z',ivory)
    +flecks(64,61,29,5,14,crust,1.4,4)+leaves(80,42,8,.83)+garnish()
   break
 case 'pasta':
   art=plate()+oval(69,53,39,18,sauce,ink)
    +repeat(10,i=>{
      const a=(i%5-2)*14
      return at(69+Math.round(3*Math.sin(i)),57-i*2,a,1,
       line('M-33 2C-24-16 27-9 30 0C31 7 10 10-10 8Q-33 7-17-1',crust,6)
       +line('M-33 2C-24-16 27-9 30 0C31 7 10 10-10 8Q-33 7-17-1',/wild garlic/i.test(names)?lime:'#f7c662',4.1)
       +line('M-30 0Q-22-9-4-8M-20 4Q-12 10 9 7',ivory,1.5))
    })
    +path('M39 40Q57 23 89 34Q108 41 85 43Q81 54 71 46Q61 51 55 44Q40 46 39 40',sauce)
    +flecks(68,48,31,17,28,ivory,2,5)+garnish()+leaves(76,35,13,.92)
   break
 case 'gnocchi':
   art=bowl('#bc5532',ivory)+oval(70,46,43,15,sauce)
    +repeat(12,i=>at(40+20*(i%4)+Math.round(4*Math.sin(i)),34+Math.floor(i/4)*10+Math.round(3*Math.cos(i)),(i*29)%60-31,1,
      path('M-10-3Q-8-9 6-7Q15-5 10 3Q9 8-4 7Q-14 6-10-3',/beet|pumpkin/i.test(names)?light:china,ink,.95)
      +line('M-5-5l-1 6M0-6l-1 9M5-5l-1 8',/beet/i.test(names)?wine:'#bd8446',1.7)))
    +(fungi?cap(74,36,-19,.9):leaves(70,39,-14,.83))+leaves(96,55,-36,.5)
   break
 case 'risotto':
   art=plate()+path('M28 56C31 45 42 43 48 39Q59 32 68 35Q88 29 101 45Q121 56 106 64Q64 84 30 64Z',sauce,ink)
    +flecks(70,54,38,16,43,deep,3.2,4)+flecks(70,52,37,16,42,ivory,2.7,4)
    +flecks(70,53,38,14,24,light,2.1,5)
    +(/truffle/i.test(names)?repeat(5,i=>at(49+i*10,49+5*(i%2),13*i,1,
       oval(0,0,9,5,'#4d3028',ink)+line('M-5 1Q-3-3 0-1T6-1','#c89b68',1)))
      :fungi?cap(64,43,-33,.94)+cap(83,44,25,.85)
      :/beans/i.test(names)?flecks(70,53,31,13,13,wine,5,6)
      :line('M44 54Q78 31 95 50Q106 64 61 61Q42 54 73 49',/honey/i.test(names)?ochre:glint,3))
    +leaves(86,36,23,.74)+flecks(69,54,36,14,18,fern,1.7,1)
   break
 default:
   art=bowl(glaze,ivory)+oval(70,46,44,15,sauce,deep)
    +line('M32 44Q46 33 78 34',light,2.3)
    +line('M40 48C50 34 103 40 96 48C87 57 53 54 57 48Q60 44 76 46',ivory,2.4)
    +path('M41 43l7-2 5 3-6 4ZM74 54l7-2 5 4-7 2ZM89 38l6 3-6 3-4-3Z','#eb802e',ink,.7)
    +flecks(70,46,35,11,16,fern,2,4)+garnish()+leaves(76,44,15,.67)+steam()
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" class="dishArt" viewBox="0 0 140 104" aria-hidden="true"><defs>${defs}</defs><g stroke="none" fill="none" stroke-linecap="round" stroke-linejoin="round">${shadow+art}</g></svg>`
}
