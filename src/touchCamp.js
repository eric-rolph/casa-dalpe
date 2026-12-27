import {riders} from './riders.js'
import {campRange} from './campRange.js'
import {campTable} from './campTable.js'
import {campNotebook} from './campNotebook.js'
import {campTent} from './campTent.js'
import {campWork} from './campWork.js'
import {campGround} from './campGround.js'

// The camp: range, table, tent, woodpile and the carpenter's bench. Each has
// a file of its own. What they share is set up here.
export function* camp(kit){
 const seats=riders(kit.hands,kit.world),k={...kit,seats}
 k.range=campRange(k);yield
 k.table=campTable(k);yield
 k.book=campNotebook(k);yield
 k.tent=campTent(k);yield
 k.work=campWork(k);yield
 k.ground=campGround(k)
 kit.hands.camp=k
}
