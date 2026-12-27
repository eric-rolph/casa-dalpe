import {roomKit} from './roomKit.js'
import {stoves,warmth} from './roomStove.js'
import {desks} from './roomDesk.js'
import {shelves} from './roomShelves.js'
import {rest} from './roomRest.js'
import {hangs} from './roomHangs.js'
import {bench} from './roomBench.js'

// Everything to handle inside the two cabins, room by room.
export function* rooms(parts){
 const kit=roomKit(parts)
 for(const part of [stoves,desks,shelves,rest,hangs,bench,warmth]){part(kit);yield}
 kit.settle()
}
