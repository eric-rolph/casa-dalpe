import * as T from 'three'
const {min,max}=Math
// The dust that a stone, the broom and the door raise: soft pale clouds that
// grow and fade.
const soft=(()=>{const n=32,d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){const x=(i%n+.5)/n*2-1,y=((i/n|0)+.5)/n*2-1,a=max(0,1-x*x-y*y)**1.6;d.set([255,255,255,a*255],4*i)}const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t})()
export function dusty(R){
 const clouds=Array.from({length:60},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xb4b0a8,transparent:true,depthWrite:false,opacity:0}));s.visible=false;R.scene.add(s);return s})
 return ()=>{
  clouds.forEach((s,i)=>{const p=R.puffs[i];s.visible=!!p;if(!p)return;const u=p.t/1.6;s.position.set(p.x+.05*Math.sin(p.x*91)*u,p.y+.02+.09*p.v**.5*u**.6,p.z+.04*u);s.scale.setScalar((.05+.16*p.v)*(.5+1.5*u**.5));s.material.opacity=.30*min(1,p.v*1.6)*(1-u)**1.7})
 }
}
