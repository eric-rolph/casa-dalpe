import {hasPoles} from './highRoof.js'
// A cut is a list of intervals [axis, low, high] in metres. Keep the
// fragments *outside* the cut. In particular two overlapping lights make
// one void, even when one is in the infill of an older window.
const value=(p,i)=>p[i]
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
export const prism=([a,b,x,y],u=0,v=1)=>[[u,a,x],[v,b,y]]
export const meets=([a,b,x,y],[l,s,r,t],e=0)=>a<r+e&&x>l-e&&b<t+e&&y>s-e
export function subtract([a,b,x,y],rect){
 if(!meets([a,b,x,y],rect))return [[a,b,x,y]]
 const [l,s,r,t]=rect,L=Math.max(a,l),R=Math.min(x,r),parts=[]
 if(l>a)parts.push([a,b,l,y])
 if(r<x)parts.push([r,b,x,y])
 if(s>b)parts.push([L,b,R,s])
 if(t<y)parts.push([L,t,R,y])
 return parts
}
// Convex faces only. Share each edge intersection between the two pieces.
// The indexed stone builder passes vertex numbers and interpolates its own
// packed grain, colour and normals.
export function outside(poly,cut,get=value,blend=mix){
 let whole=true
 for(const [i,l,h] of cut){
  let low=Infinity,high=-Infinity
  for(const p of poly){const x=get(p,i);if(x<low)low=x;if(x>high)high=x}
  if(high<=l||low>=h)return [poly]
  if(low<l||high>h)whole=false
 }
 if(whole)return []
 const out=[]
 let rest=poly
 for(const [i,l,h] of cut)for(const sign of [1,-1]){
  const plane=sign===1?l:h,keep=[],next=[]
  let a=rest.at(-1),x=(get(a,i)-plane)*sign
  for(const b of rest){
   const y=(get(b,i)-plane)*sign
   if(x*y<0){
    const p=blend(a,b,x/(x-y))
    keep.push(p);next.push(p)
   }
   if(y<=0)keep.push(b)
   if(y>=0)next.push(b)
   a=b;x=y
  }
  if(keep.length>=3)out.push(keep)
  if(next.length<3)return out
  rest=next
 }
 return out
}

export function upperCut(c,id){
 const top=c.upper
 if(!top||top.kind==='found'||!c.firm?.faces.includes(id))return null
 const g=top.pane,kind=g?.face===id?'glass':top.faces.includes(id)?top.mix?.[id]||top.kind:'none'
 if(kind==='stone')return null
 const rect=kind==='glass'?[g.at[0],g.y[0],g.at[1],g.y[1]]:[-Infinity,c.firm.y,Infinity,Infinity]
 return {kind,rect,cut:prism(rect,/\.(hill|valley)$/.test(id)?0:2)}
}

// At a low light the normal to the glass can just graze the inside of
// the wall head. Reserve a small seat and fit a sloping back to it. The
// outer face and the courses below it still carry the undisturbed roof.
export function eaveSeat(c,id){
 const x=c.ridge==='x',i=x?0:1,j=1-i
 const side=(x?['valley','hill']:['pass','field']).indexOf(id.split('.')[1])
 if(side<0||!hasPoles(c)||upperCut(c,id)?.kind==='none')return null
 const a=c.pitch*Math.PI/180,C=Math.cos(a),S=Math.sin(a),s=side?-1:1
 const edge=c.box[j+side*2],w=c.wall,y=c.eave-c.over.side*Math.tan(a)
 for(const o of Object.values(c.open)){
  if(o.leaf!=='sky'||!Array.isArray(o.at))continue
  const v=(s*(o.at[j]-edge)+c.over.side)/C-o.size[1]/2-.032
  const from=v*C-c.over.side
  if(from>=w||from<0)continue
  const r=o.size[0]/2+.023,u=o.at[i],top=c.eave+from*Math.tan(a)
  const low=y+(v-(w+.01+c.over.side)*C)/S-.006
  const rect=[u-r,low,u+r,Infinity],cut=prism(rect,i*2),d=edge+s*from
  cut.push(side?[j*2,-Infinity,d]:[j*2,d,Infinity])
  return {rect,cut,from,top,low}
 }
 return null
}

// The round stone is off centre. joinsStock puts its origin 45 mm from
// the left cheek and 260 mm above the bottom. The front sits 52 mm proud
// of the room and the liner begins 46 mm behind that datum.
export function recess(c,id){
 const n=c.niche
 if(!n||id.split('.')[1]!==n.wall)return null
 const [W,H,D]=n.void,b=c.rooms[n.room].box,pass=n.wall==='pass'
 const u=n.at-.045,y=n.y-.260,rect=[u,y,u+W,y+H],depth=D+.004
 const at=pass?b[2]:b[1],cut=prism(rect,pass?2:0)
 cut.push(pass?[0,-Infinity,at+depth]:[2,at-depth,Infinity])
 return {rect,cut,depth,at,pass}
}
