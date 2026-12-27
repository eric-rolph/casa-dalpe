// Kept separate so loading physics never blocks the first view of the hillside.
import RAPIER from '@dimforge/rapier3d-compat'
const quiet=console.warn
console.warn=(...a)=>{if(!String(a[0]).includes('deprecated parameters'))quiet(...a)}
window.CASA_PHYSICS=RAPIER.init().then(()=>RAPIER).finally(()=>{console.warn=quiet})
