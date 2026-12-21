// Reserve a single batch of workshop runoff. One rainy day can fill a
// barrel or soak the kitchen garden, even if several jobs end that day.
export function catchRain(s,sky){
 const a=s.build.Agutter,b=s.build.Bgutter
 if(!sky.rain||!(a+b)||s.caughtDay===s.day)return false
 const soaking=b>0&&s.runoff==='garden'
 s.rainJar=Math.min(3,(s.rainJar??0)+Math.ceil((a+(soaking?0:b))/4))
 if(soaking){
   s.soakedDay=s.day
   irrigate(s)
 }
 s.caughtDay=s.day
 return true
}

export function irrigate(s){
 const bed=s.patch
 if(s.soakedDay!==s.day||bed?.sown==null)return false
 bed.sheltered=true
 return true
}
