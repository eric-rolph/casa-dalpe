// Saves from the time when the range gave way under its pots. The first four
// were kept by that build itself. Nothing that a hand put down is touched.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../src/reach.js',import.meta.url),'utf8')
const a=src.indexOf('const RANGE='),b=src.indexOf('export function reach(')
const mend=new Function(src.slice(a,b).replace('export ','')+';return mend')()
const left=(things,farm)=>{const s={things:structuredClone(things),farm};mend(s);const once=JSON.stringify(s);mend(s);assert.equal(JSON.stringify(s),once);return Object.keys(s.things).sort()}
const up=[0,0,0,1],over=[-.7,0,0,.71],at=(x,y,z,r=up)=>[x,y,z,...r]

// Under the iron and out at the side.
assert.deepEqual(left({'espresso cup':[1.91,0,3.16,0,.08,0,-1,[0,'coffee']],saucer:[2.37,.04,3.17,-.08,0,-1,0],'pot lid':[3.27,.39,2.63,-.64,.35,-.28,.62],stockpot:[3.08,.17,2.87,-.46,.26,-.23,.82],moka:[2.69,.12,2.53,-.71,.12,-.02,-.69],'moka top':[2.68,.14,3.05,-.7,-.45,-.06,.55],trivet:[2.65,.04,2.99,-1,0,.02,.01]}),[])
assert.deepEqual(left({'espresso cup':[2.39,.08,3.19,.11,-.1,.7,.7],saucer:[2.5,.04,3.17,-.06,0,-1,0],'pot lid':[3.47,.2,2.57,-.62,-.32,-.67,.23],stockpot:[3.05,.08,3,-.02,.05,-.14,.99],moka:[2.6,.16,2.41,-.9,0,-.15,-.41],'moka top':[3.64,.14,2.55,.76,.31,-.11,.56],trivet:[2.66,.05,3,-1,.04,-.01,-.01]}),[])
// The upper half still sits in the pot and goes where the pot goes.
assert.deepEqual(left({'espresso cup':[2.29,.04,3.18,0,-.02,0,1],saucer:[2.36,.04,3.18,-.1,0,-.99,0],moka:[2.65,.12,2.58,-.71,.04,.04,-.7],'moka top':[2.65,.12,2.71,-.71,.04,.04,-.7,[0],'seat moka'],trivet:[2.65,.04,2.98,-1,0,.03,.01]}),['moka top'])
// Sunk by a hand's breadth and caught.
assert.deepEqual(left({trivet:[2.65,.82,3.09,...up],moka:[2.65,.89,3.09,...up],saucer:[2.31,.85,3.19,...up],stockpot:at(3.02,.89,2.91)}),['stockpot'])

const kept=(things,farm)=>assert.deepEqual(left(things,farm),Object.keys(things).sort())
kept({trivet:at(2,.03,4),moka:at(3.7,.03,3.9),'espresso cup':at(3,.06,4.2),saucer:at(2.9,.02,4.1)})
kept({trivet:at(2.5,.03,3.45),moka:at(2.8,.03,3.5),stockpot:at(3.4,.1,3.2)})
kept({moka:at(2.7,.1,4.1,over),'moka top':at(2.9,.1,4,over),stockpot:at(3.9,.1,3.9,over)})
kept({moka:at(2.7,.1,3,over),trivet:at(2,.03,4)})
kept({'left boot':at(2.6,.03,3.1),'split 2':at(2.9,.05,3,over),'green mug':at(2.4,.89,2.8)})
kept({'green mug':at(2.7,.4,3)},{heat:1})
// With the range, a mug on the grass stays while the pots go back.
assert.deepEqual(left({trivet:at(2.6,.03,3,over),moka:at(2.7,.09,3,over),'green mug':at(2.6,.03,3.5),'left boot':at(3.4,.03,3.5)}),['green mug','left boot'])
console.log('PASS range things in older saves')
