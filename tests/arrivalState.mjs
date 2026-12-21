import assert from 'node:assert/strict'
import { fresh } from '../src/life.js'
import { newFarm, chooseRun, currentRun, firstTask, available, roomFor, bookRoom, gatherDried,
  suggested, advanceFarm, needsShelf, goals, complete, legacyKey, chosenSlot, arrivalKey, slotKey } from '../src/settlement.js'

const slots = new Map()
globalThis.localStorage = { getItem: key => slots.get(key) ?? null }
assert.equal(chosenSlot(), arrivalKey)
slots.set(legacyKey, '{}')
assert.equal(chosenSlot(), legacyKey)
slots.set(slotKey, arrivalKey)
assert.equal(chosenSlot(), arrivalKey)
delete globalThis.localStorage

const start = () => ({ ...fresh(), farm: newFarm() })
const allPages = Array.from({length: 40}, (_,i) => i)
for (const heat of [0,1,2,3]) {
  for (let herbs = 0; herbs <= (heat < 2 ? 0 : heat); herbs++) {
    const s = start()
    Object.assign(s.farm, { heat, herbs })
    const known = allPages.filter(i => roomFor(s,i))
    assert.equal(known.length, bookRoom(s))
    for (const i of allPages) assert.equal(!!needsShelf(s,i), !known.includes(i))
    if (heat === 3 && herbs < 2) assert(!roomFor(s, 18))
  }
}
assert.equal(bookRoom(fresh()), 40)
let s = start()
for (const id of ['cook','coffee','bread','note0','note1','note2','rest','modelA','Afire','Bfire','garden']) {
  assert(!available(s,id))
  assert(available(s,firstTask(s,id)))
}
let jobs = 0
while (suggested(s)) {
  const id = suggested(s)
  assert(available(s,id), id)
  if (id === 'kindling') {
    assert(s.farm.rounds > 0)
    s.farm.rounds--
    s.wood = (s.wood ?? 0) + 3
  } else if (id in s.build) {
    s.build[id]++
  } else advanceFarm(s,id)
  s = JSON.parse(JSON.stringify(s))
  assert(++jobs < 122)
}
assert.equal(s.wood, 0)
assert.equal(bookRoom(s), 40)
for (const id of Object.keys(goals)) assert(complete(s.farm,id))
for (const id of ['Awall','Bwall','Abeam','Bbeam','Aroof','Broof']) assert.equal(s.build[id], 8)
s.day += 2
assert(!gatherDried(s))
s.day++
assert(gatherDried(s))
s.day += 10
assert(!gatherDried(s))
assert.equal(s.pantry['Mountain thyme'], 3)
assert.equal(s.pantry['Meadow sage'], 3)
const f=newFarm()
assert(chooseRun(f,5))
assert.equal(currentRun(f),5)
f.path++
assert(!chooseRun(f,5))
assert(chooseRun(f,3))
assert.equal(currentRun(f),3)
assert.deepEqual(f.order,[5,3,0,1,2,4])
console.log('PASS', jobs, 'guided activities, both build orders, kitchen capacity and dried herbs')
