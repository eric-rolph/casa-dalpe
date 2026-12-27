// Every lamp is in the loop of its shader once, with nothing left of the long form.
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/haze.js'
import {readFileSync,readdirSync} from 'node:fs'
const C=T.ShaderChunk.lights_fragment_begin,a=C.indexOf('NUM_POINT_LIGHTS > 0'),b=C.indexOf('NUM_SPOT_LIGHTS > 0'),part=C.slice(a,b)
assert(!/unroll|UNROLLED|ShadowMap\[/.test(part),part)
assert.match(part,/for \( int i = 0; i < NUM_POINT_LIGHTS; i \+\+ \) \{\s+pointLight = pointLights\[ i \];\s+getPointLightInfo\( pointLight, geometryPosition, directLight \);\s+RE_Direct\([^\n]*\s+\}\s+#endif/)
assert.match(C.slice(b),/unroll_loop_start/)
// The short form has no place for a lamp with a shadow map.
const src=new URL('../src/',import.meta.url)
for(const f of readdirSync(src,{recursive:true}).filter(f=>f.endsWith('.js')))for(const m of readFileSync(new URL(f,src),'utf8').matchAll(/(\w+)=new T\.PointLight\(/g))
 assert(!new RegExp('\\b'+m[1]+'\\.castShadow=true').test(readFileSync(new URL(f,src),'utf8')),f+': '+m[1])
console.log('PASS lamps in one loop')
