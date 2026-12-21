// The timber legs seat on the deck, behind the gathered entrance curtains.
export const legRadius=.046
export const doorLeg=s=>[[6+s*.047,2.182,3.158],[6+s*.791,.185,3.171]]
export const yoke=[6,2.189,3.158,.188,.092,.121]
export const canopy=s=>[[6,2.36,3.34],[6+s*2.36*Math.sin(Math.PI/8),1.22,1+2.36*Math.cos(Math.PI/8)],[6,3.73,1]]
export function doorFold(s,u,t){
 const spread=.008+.992*Math.min(1,t/.31)
 const gather=.45+Math.abs(t-.5)*1.64,pleat=Math.sin(6*Math.PI*u+.67*t)
 const x=.021+.937*t+gather*(u-.5)*.35*spread+.052*Math.sin(Math.PI*t)
 const y=2.352-2.195*t-.033*u*t-.046*Math.sin(Math.PI*u)*t*t
 const z=3.354+spread*(gather*(.058*pleat+.081*Math.sin(Math.PI*u))+.052*Math.sin(t*2*Math.PI))
 return [6+s*x,y,z]
}
export function sideCloth(s){
 const edge=(r,y)=>[6+s*r*Math.sin(Math.PI/8),y,1+r*Math.cos(Math.PI/8)]
 const face=[[6,2.36,3.34],edge(2.36,1.22),edge(2.45,.136),[6+s*.95,.15,3.35]]
 return s>0?face.reverse():face
}
