import {ground,standing} from './site.js'
import {found} from './foundState.js'

// Every named spot of the place, so that no other file types a coordinate.
// Two numbers lie on the slope, a third is the height to look for a floor at:
// indoors, on the terrace, on the bench. Things that move are not in here.
const {hypot,max,min}=Math
export const spots={
 car:[26,50],brow:[24,44],
 // Where a picture is taken: the flat stone, the second one below the houses,
 // and the corner from which the lit doorway is seen, one for each cabin.
 flatStone:[22,41],secondStone:[18,-22],cornerSole:[-2.2,2.4],cornerFaggio:[-.6,-1],
 bendWood:[4,31.5],bendMeadow:[23,15.5],
 slabHeap:[7,4.5],slabHeapFar:[14,6],
 passageHead:[-1.3,1.2],passageFoot:[-1.2,-9.4],
 terrace:[-1.98,-4.1,-.78],bench:[2.25,.22,.36],
 tub:[9,-8],spring:[-16.5,13],deadTap:[5.6,2.4],roundTent:[41,10],sheetPole:[-8.4,-8],
 // Where a path leaves the clearing.
 farPath:[-30,30],
 faggioUp:[-5.25,-4.7,-.75],faggioDown:[-5.25,-4.7,-2.8],soleHill:[2.25,-2.9,0],soleView:[2.25,-7,0],soleDeep:[2.25,-2.9,-2.35],soleLow:[2.25,-7,-2.35],
 limeFaggio:[-3.75,-5.15,-2.8],limeSole:[1.1,-6.4,-2.35]}
export function place(name,out={x:0,y:0,z:0}){
 const [x,z,y]=spots[name]
 out.x=x;out.z=z;out.y=y===undefined?ground(x,z):standing(x,y,z,.05).y
 return out
}
export const corner=home=>home==='faggio'?'cornerFaggio':'cornerSole'

// ── What lies about on the first day ─────────────────────────────────
// Where each thing is found: x, z, a height to look for a floor at if it is not
// the ground, how it is turned, and the way out of a wall that it leans on. The hands
// find its place there for themselves; pose is where that was, for the pictures
// before they have come so far. The
// flat stone and the bench are left free, and so are both chests.
export const first={
 // The place where something hangs, and the way out of the wall. The lantern has
 // the first one, beside the door in the passage, and the bell the second.
 nails:[['nail passage',[-2.58,.83,-4.45],[1,0]],['nail stable',[-5.25,-1.35,-6.58],[0,1]],['nail bed',[-5.95,.80,-2.865],[0,-1]],['nail field',[3.835,1.48,-2.92],[-1,0]],['nail sole',[-.115,1.42,-.90],[-1,0]],['nail low',[-3.365,-1.25,-5.30],[-1,0]]],
 broom:{x:-2.40,z:-4.93,y:-.7,wall:[1,0],pose:[-2.324,-.780,-4.930,-.088,.702,.085,.702]},
 // Middle, size, and which way round.
 slabs:[[{x:6.05,z:3.86,yaw:.5},[.50,.36,.036]],[{x:6.18,z:5.05,yaw:2.1},[.44,.33,.030]],[{x:7.62,z:3.42,yaw:-.4},[.56,.38,.040]],[{x:5.35,z:4.55,yaw:1.2},[.40,.31,.028]],[{x:4.78,z:-.62,y:.3,yaw:.15,wall:[1,0],pose:[4.546,.115,-.619,.633,.763,.087,-.101]},[.52,.36,.034]]],
 boards:[[{x:4.93,z:-1.55,wall:[1,0],pose:[4.772,.805,-1.552,.601,.799,-.006,-.025]},[1.92,.19,.027]],[{x:2.62,z:-1.42,y:.1,yaw:.42},[1.46,.21,.026]]],
 bucket:{x:5.71,z:2.41,yaw:.4},stool:{x:1.42,z:-2.75,y:.1,yaw:.6},
 pail:{x:-3.75,z:-4.75,y:-2.7,yaw:2.2},fork:{x:-4.30,z:-6.37,y:-2.7,wall:[0,1],pose:[-4.301,-1.226,-6.634,.003,.086,.996,0]},
 // Straight opposite the door, in the corner between the slope and the wood.
 bed:{box:[-7.25,-4.86,-6.12,-2.75],y:-.75,lie:{x:-6.72,z:-3.30,y:-.6,yaw:-.12,eye:.42},up:[-5.75,-4.0,-.75]},
 sack:{x:-6.70,z:-3.06,y:-.45,yaw:.12},
 // The two floors that can be swept, with the opening that the leaves came by.
 floors:[
  {id:'F.up',box:[-7.25,-6.65,-3.25,-2.75],y:-.75,door:{side:1,z0:-4.18,z1:-3.32,out:-2.7,sill:-.73},leaves:230,but:[-7.25,-4.86,-6.16,-2.75],hinge:'F.pass.door',arc:{x:-3.25,z:-3.32,dx:0,dz:-1,ix:-1,iz:0,long:.86}},
  {id:'S.hill',box:[.55,-5.2,3.95,-.55],y:0,door:{side:-1,z0:-1.99,z1:-1.11,out:0,sill:.02},leaves:170}]}

// ── Lines ────────────────────────────────────────────────────────────
// The way down with its two bends, from the car to the foot of the passage.
// Between the cabins it keeps to the long one, because the terrace takes up the
// other half and ends in a drop of a good metre.
export const path=[[26,50],[22,41.5],[10,34.5],[4,31.5],[9,26],[20,19],[23,15.5],[17,11],[9,6.5],[3,2],[-.9,1.2],[-.75,-1.2],[-.72,-3.6],[-.75,-6.4],[-1.2,-9.4]]
// It begins at the overflow of the spring box and stays in its gully.
export const brook=[[-18,12],[-18,-34]]
// Water comes by a hose laid through the wood, falling all the way.
export const coil=40
const mouth=spots.spring,knee=[-9,6]
export const hoses={passage:[mouth,knee,[-3,2.6],[-1.3,1.8]],gable:[mouth,knee,[-3,2.6],[0,1.2],[3.6,.4]],tub:[mouth,knee,[-1,4],[5.6,1.2],[9,-8]]}
export const hose=(x,z)=>[mouth,knee,[-3,2.6],[x,z]]
export const length=line=>{let l=0;for(let i=1;i<line.length;i++)l+=hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]);return l}
export function along(line,s,out=[0,0]){
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[c,d]=line[i],l=hypot(c-a,d-b)
  if(s<=l||i===line.length-1){const t=max(0,min(1,s/l));out[0]=a+(c-a)*t;out[1]=b+(d-b)*t;return out}
  s-=l
 }
 return out
}

// ── The houses from outside ──────────────────────────────────────────
// An eye in the yard, before the bench. What lies across the valley is drawn as
// it is seen from there. It is a height, not one above the ground.
export const yard=[2.2,1.6,.4]
// How far it is to the nearer wall. A lantern is at the houses within twelve.
export const NEAR=12
export function toHouses(x,z){
 let d=Infinity
 for(const {box:[a,b,c,e]} of [found.faggio,found.sole])d=min(d,hypot(max(a-x,x-c,0),max(b-z,z-e,0)))
 return d
}
// Where the eye looks from each of the picture places, and how wide. The
// widths are a first guess until somebody has stood there.
export const pictures={flatStone:{to:[-1.6,1.2,-4.7],lens:34},secondStone:{to:[-1.4,-.4,-8.4],lens:34},cornerSole:{to:[.7,.9,-.6],lens:50},cornerFaggio:{to:[-2.7,.4,-4.1],lens:50}}

// ── Trees ────────────────────────────────────────────────────────────
// The beeches keep the afternoon from the houses. A clearing at their edge
// lets the October sun reach the bench until ten to four.
export const clearing=[-30,20,-19,34]
export const wood=[-Infinity,-14,-19,34]
const bay=(b,x,z)=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]
export const wooded=(x,z)=>bay(wood,x,z)&&!bay(clearing,x,z)
// Trees that stand by themselves: the old beech behind the small cabin, the
// birch beside the car, and groups of birches [x, z, how many] at the edges of
// the meadows.
export const oldBeech=[-9.9,-.9],carBirch=[27.7,51.3],birches=[[36,24,5],[45,30,4],[47,-3,6],[33,-15,4],[25,-31,4],[52,14,4],[-4,-29,4],[8,-31,3]]
// The slim one that one sees first, below the brow, and where the meadow ends
// some larches and a spruce against the sky [x, z, whether it turns gold]. The
// first stands below the sun of the bench until November and is bare then.
export const firstBirch=[20.15,35.75],lone=[[46.5,40.5,1],[50.5,37.2,1],[53.8,43.5,0],[55.5,-8,1]]
// Nothing tall grows where it would stand in the sun of the bench: not on the
// brow in the south, not in the clearing, not between that and the bench.
export function tall(x,z){
 if(x>5&&x<32&&z>30)return false
 if(bay(clearing,x,z))return false
 const [a,b]=spots.bench,t=(x-a)/(clearing[2]-a)
 return !(t>0&&t<=1&&z>b+(clearing[1]-b)*t-1&&z<b+(clearing[3]-b)*t+1)
}
