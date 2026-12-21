import * as T from 'three'

export function pointingTool(r,parent,handle,metal,brass,map,pasteSurface){
 // A tapered pointing trowel with an offset shank. Its point follows the
 // joint while the hand grip clears the protruding faces of the schist.
 const trowel=r.group([0,0,0],parent)
 const blade=new T.Shape()
 blade.moveTo(0,0);blade.lineTo(-.067,.144);blade.lineTo(-.055,.194)
 blade.lineTo(.054,.194);blade.lineTo(.067,.144);blade.closePath()
 const foil=new T.ExtrudeGeometry(blade,{depth:.006,bevelEnabled:true,bevelSize:.002,bevelThickness:.001,bevelSegments:1})
 foil.rotateX(Math.PI/2)
 // Brush scratches run along the blade, finer than the grit on its face.
 const uv=foil.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*17,uv.getY(i)*1.9)
 const steel=r.mat(0xb6b8b8,{metalness:.57,roughness:.42,map,bumpMap:map,bumpScale:.00023})
 r.mesh(foil,steel,[0,0,0],trowel)
 const edge=r.metal(0xe5dfcd)
 for(const k of [-1,1])r.rod(edge,[0,-.002,0],[k*.068,-.002,.144],.0013,.0015,trowel,6)
 r.rod(metal,[0,0,.175],[0,.052,.21],.011,.013,trowel)
 r.rod(brass,[0,.052,.21],[0,.052,.246],.019,.027,trowel)
 r.rod(handle,[0,.052,.242],[0,.052,.376],.026,.033,trowel)
 r.rod(brass,[0,.052,.37],[0,.052,.389],.034,.031,trowel)
 const wet=r.sphere(r.mat(0xd8c6a5,{...pasteSurface,roughness:.54}),[0,.015,.097],[.039,.023,.078],trowel)
 // The return between door and shutter needs a tuck pointer. A regular
 // blade is wider than the available space once the handle is turned.
 if(r.level===1)trowel.scale.set(.63,.92,.87)
 return {trowel,wet}
}

export function pointLime(trowel,wet,at,p,dir,level,back){
 const u=back?1-p:p
 trowel.position.copy(at(u,back?.022:.027))
 // On the narrow return keep the grip toward the middle of the exposed
 // stone, reversing the yaw at mid-stroke with no jump on the return.
 const yaw=level===1?dir*(.5-u)*.98:dir*(back?.56:-.54)
 trowel.rotation.set(back?.21:.47,yaw,dir*(back?1.12:-.18))
 wet.scale.y=.023*(1-.83*p)
}
