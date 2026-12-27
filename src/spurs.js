// The spurs across the gorge. valley.js draws them. The forest asks for them too,
// because the nearest one begins inside its own far edge.
const {sin,cos,max,min,atan2,hypot}=Math
export const sat=x=>max(0,min(1,x))
export const xyz=(a,r,y)=>[-2.78+r*sin(a),y,18.48-r*cos(a)]
function contour(curve,a){
 let i=2
 while(i<curve.length-2&&a>curve[i])i+=2
 const f=sat((a-curve[i-2])/(curve[i]-curve[i-2]))
 return curve[i-1]+f*(curve[i+1]-curve[i-1])
}
export const spurs=[
 [173,.51,[-1.12,.194,-.64,.113,-.48,.127,-.24,.081,-.05,.063,.07,.036,.18,.002,.26,-.01,.37,-.057,.47,-.095,.66,-.224,1.42,-.42]],
 [131,.355,[-.32,-.48,.24,-.25,.392,-.149,.46,-.089,.53,-.041,.6,.006,.76,.062,.87,.09,1.1,.138,1.84,.11]],
 [97,.27,[-1.23,.22,-.6,.075,-.47,.06,-.32,.028,-.14,-.018,.04,-.017,.2,-.084,.29,-.133,.44,-.208,.86,-.5]],
 [70,.19,[-.29,-.63,.31,-.33,.46,-.22,.56,-.141,.69,-.066,.81,-.052,.96,.035,1.28,.118,
   1.45,.12,1.52,.107,1.575,.139,1.65,.159,1.676,.153,1.72,.17,1.84,.117,1.9,.09]]
]
// Alpine meadow on the back slope, crossed by a pale farm track.
export function slope(k,a,t){
 const [depth,haze,line]=spurs[k]
 const u=a+(k%2?-.098:.108)*t+.016*sin(a*26+2*t)
 const ridge=sin(37*u+k)*.005+cos(64*u-4*t)*.003+sin(128*u+2*t)*.0018
 const r=depth*(1-.29*t+.045*sin(12*a+k)+.019*sin(25*u))
 const dip=contour(line,a)+ridge+.005*sin(17*a+5*t+k)-t*(.305+.016*sin(23*a))
 const lane=.146+.053*sin(17*a)+.023*cos(a*51)
 const clearing=k?0:sat(1.52-((a-.367)/.122)**2-((t-lane)/.1)**2+.12*sin(a*244+t*93))
 const sun=.86+.095*sin(u*37+k)+.09*cos(u*67-t*2)+.05*sin(a*145+t*24)
 return {p:xyz(a,r,6+dip*r),air:haze+.23*t,r,clearing,sun,lane}
}
// How high the nearest spur stands between the camp and a place behind its foot.
export function foothill(x,z){
 const a=atan2(x+2.78,18.48-z),r=hypot(x+2.78,18.48-z),line=spurs[3][2]
 if(a<line[0]||a>line.at(-2)||r<slope(3,a,1).r)return -Infinity
 for(let t=.95;t>0;t-=.05){const q=slope(3,a,t);if(q.r>=r)return q.p[1]}
 // Behind the crest it covers whatever lies under the line of sight.
 const q=slope(3,a,0);return 3+(q.p[1]-3)*r/q.r
}
