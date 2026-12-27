import * as T from 'three'

// The offline book contains the same art under each relative path. Set the
// loader before any material or figure asks for its first image.
export const art=path=>globalThis.CASA_ART?.[path]??path
if(globalThis.CASA_ART)T.DefaultLoadingManager.setURLModifier(art)
