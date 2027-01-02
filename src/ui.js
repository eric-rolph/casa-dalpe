const drawings={
 camera:'M2 7h5l2-3h6l2 3h5v13H2zm15 6a5 5 0 1 1-10 0 5 5 0 0 1 10 0M19 9v1',
 book:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15M5 9q2-1 4 0M5 13q2-1 4 0',
 audio:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
 muted:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3.1 3.1 0 1 1 5 2.6Q12 13 12 14.3M12 17.3v.3',
 arrow:'M3 12h18m-7-7 7 7-7 7',close:'M5 5l14 14M5 19 19 5',
 sun:'M7 12a5 5 0 1 1 10 0 5 5 0 1 1-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 dawn:'M6 15a6 6 0 0 1 12 0M12 2v3M2 14h1m18 0h1M4 7l2 2m12 0 2-2M2 16h20M5 19h14M9 22h6',
 moon:'M20 15A9 9 0 0 1 9 3a9.4 9.4 0 1 0 11 12ZM17 2v6m-3-3h6',
 snow:'M12 2v20M3 7l18 10M21 7 3 17M9 4l3 3 3-3M9 20l3-3 3 3M4 10l3-1-1-4m12 14-1-4 3-1M4 14l3 1-1 4M18 5l-1 4 3 1',
 cloud:'M5 16a4.5 4.5 0 1 1 1-9A6 6 0 0 1 18 9a3.5 3.5 0 0 1 0 7ZM8 19l-1 2m6-2-1 2m6-2-1 2',
 mist:'M3 7q3-3 6 0t6 0 6 0M2 12h13m3 0h4M5 17q3-3 6 0t6 0M2 21.5h8m3 0h9',
 tent:'M3 20 14 2M21 20 10 2M2 20h20M8 20l4-8 4 8',house:'M2 12 12 3l10 9M5 10v11h14V10M10 21v-7h4v7M16 6V4h2v4',
 leaf:'M4 19C-1 6 16 8 21 2q1 20-16 17M2 22 15 11M8 17v-4',
 fire:'M12 22a8 8 0 0 1-6-13q0 4 3 4A18 18 0 0 0 11 2q15 16 1 20ZM12 22q-4-3 1-7 4 6-1 7Z',
 food:'M2 13h20c-1 12-19 12-20 0ZM7 9c-4-3 4-3 0-6m5 6c-4-3 4-3 0-6m5 6c-4-3 4-3 0-6',
 coffee:'M3 10v4a7 6 0 0 0 14 0v-4ZM17 10c7-2 7 7 0 6M6 6c-3-3 3-2 0-5m5 5c-3-3 3-2 0-5M2 22h17',
 tool:'M2 7l5-5 9 9-5 5ZM7 12l-5 5 4 4 5-5M14 13l8 7-2 2-8-7',
 pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
 feather:'M3 21 17 7M7 17l1-7Q18-3 22 2q1 4-5 11l-5 1 3 1-3 2Z',
 time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 5v7l4 3'
}
export const $=id=>document.getElementById(id),icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${drawings[name]||drawings.pin}"/></svg>`
export const row=(doit,label,text='',symbol='',end='')=>`<button class="row" data-do="${doit}">${symbol?icon(symbol):''}<div><b>${label}</b><span>${text}</span></div>${end?`<em>${end}</em>`:icon('arrow')}</button>`
export const button=(doit,label,sub=false)=>`<button class="action ${sub?'outline':''}" data-do="${doit}">${label}</button>`
const control=(cmd,glyph,label,shortcut)=>`<button data-do="${cmd}" class="${cmd}" aria-label="${label}" title="${label} (${shortcut})" aria-keyshortcuts="${shortcut}">${icon(glyph)}</button>`
export const tools=(title,muted)=>(title?'':control('journal','book','Journal','J')+control('camera','camera','Field camera','V').replace('class="camera"','class="camera wide"')+control('map','pin','Trail map','L').replace('class="map"','class="map wide"')+control('help','help','Controls','P'))+control('mute',muted?'muted':'audio',muted?'Enable sound':'Mute','M')+control('full','full','Full screen','F')
export const weatherGlyph=sky=>sky.night?'moon':sky.flakes?'snow':sky.rain?'cloud':sky.fog?'mist':sky.daylight==1?'sun':'dawn'
const keyList=pairs=>'<dl class="keyList">'+pairs.map(([key,name])=>'<div><dt>'+name+'</dt><dd><kbd>'+key+'</kbd></dd></div>').join('')+'</dl>'
export const guide=`<div class="two controls">
 <div><h3>On foot</h3>${keyList([['W A S D','Walk'],['Drag / ↑ ↓ ← →','Look'],['Shift','Stride'],['C','Crouch'],['E','Use'],['Q','Sip'],['Esc','Stop or go back']])}</div>
 <div><h3>In your pack</h3>${keyList([['J','Journal'],['L','Trail map'],['T','Weather & time'],['R','Recipes'],['O','Garden'],['V','Camera'],['H','Hide controls']])}</div>
 <div><h3>In your hands</h3>${keyList([['Click','Pick up, set down, push'],['Drag','Move, open, turn'],['Hold, let go','Throw'],['Right drag','Look']])}</div>
 <div><h3>While holding</h3>${keyList([['E','Use'],['G','Put down'],['Wheel','Turn']])}</div>
 </div><p class="sub">Choose a place in the journal to walk there. Move to take over.</p>
 <details><summary>Working by hand</summary><p>Start on the ring and follow the tool. Hold Space for help, or press G to hide the marks.</p><p>Keep holding to pick up another slate. Turn it with the wheel. B switches between the batten and a single stone.</p></details>
 <details><summary>Touch controls</summary><p>Walk with the left stick. Swipe to look and tap a point to approach. Tap a thing to pick it up and tap again to set it down. Drag doors, lids and wheels.</p></details>
 <details><summary>Photos and saves</summary><p>Use Space for the shutter. Photos and progress stay in this browser. Each starting point has its own save.</p></details>`
