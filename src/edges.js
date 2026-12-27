import * as T from 'three'

// Where the rim of a thin leaf is smoothed, the card guesses the colour a
// little way outside the leaf. On a petal of two millimetres the guess can fall
// below nothing, and the point turns black, or white. Asked for the middle of
// what is really covered, it stays inside.
for(const k of ['color_pars_vertex','color_pars_fragment'])T.ShaderChunk[k]=T.ShaderChunk[k].replace(/varying (vec[34]) vColor/g,'centroid varying $1 vColor')
