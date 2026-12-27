import * as T from 'three'

// The valley is made anew at every visit, out of some three million corners.
// These few loops of three.js pass each corner through small objects. Written
// out over the plain numbers they take a fifth of the time, and every result
// is the same to the last bit (tests/swift.mjs).
const plain=(a,n)=>a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute&&!a.normalized&&a.itemSize>=n
const boxOf=T.Box3.prototype.setFromBufferAttribute
T.Box3.prototype.setFromBufferAttribute=function(at){
 if(!plain(at,3))return boxOf.call(this,at)
 const p=at.array,n=at.itemSize,to=at.count*n;let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity,x,y,z
 for(let i=0;i<to;i+=n){x=p[i];y=p[i+1];z=p[i+2]
  if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z
  if(x!==x||y!==y||z!==z)return boxOf.call(this,at)}
 this.min.set(a,b,c);this.max.set(d,e,f);return this
}
const normalsOf=T.BufferGeometry.prototype.computeVertexNormals
T.BufferGeometry.prototype.computeVertexNormals=function(){
 const at=this.getAttribute('position');let nt=this.getAttribute('normal')
 if(!at||!plain(at,3)||nt&&(!plain(nt,3)||nt.itemSize!==3))return normalsOf.call(this)
 if(!nt)this.setAttribute('normal',nt=new T.BufferAttribute(new Float32Array(at.count*3),3));else nt.array.fill(0,0,nt.count*3)
 const p=at.array,s=at.itemSize,n=nt.array,ix=this.index&&this.index.array
 for(let t=0,to=ix?this.index.count:at.count;t<to;t+=3){
  const i=ix?ix[t]:t,j=ix?ix[t+1]:t+1,k=ix?ix[t+2]:t+2,A=i*s,B=j*s,C=k*s
  const bx=p[B],by=p[B+1],bz=p[B+2],cx=p[C]-bx,cy=p[C+1]-by,cz=p[C+2]-bz,ax=p[A]-bx,ay=p[A+1]-by,az=p[A+2]-bz
  const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax,a=i*3,b=j*3,c=k*3
  if(ix){
   // Read all three before writing. Two corners may be one and the same.
   const a0=n[a]+x,a1=n[a+1]+y,a2=n[a+2]+z,b0=n[b]+x,b1=n[b+1]+y,b2=n[b+2]+z,c0=n[c]+x,c1=n[c+1]+y,c2=n[c+2]+z
   n[a]=a0;n[a+1]=a1;n[a+2]=a2;n[b]=b0;n[b+1]=b1;n[b+2]=b2;n[c]=c0;n[c+1]=c1;n[c+2]=c2
  }else{n[a]=n[b]=n[c]=x;n[a+1]=n[b+1]=n[c+1]=y;n[a+2]=n[b+2]=n[c+2]=z}
 }
 this.normalizeNormals();nt.needsUpdate=true
}
const evenOf=T.BufferGeometry.prototype.normalizeNormals
T.BufferGeometry.prototype.normalizeNormals=function(){
 const nt=this.attributes.normal;if(!plain(nt,3)||nt.itemSize!==3)return evenOf.call(this)
 const n=nt.array
 for(let i=0,to=nt.count*3;i<to;i+=3){const x=n[i],y=n[i+1],z=n[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k}
}
// A finish that is copied writes down its notes. A picture among them would be
// packed as a file of its own, which nobody ever opens.
T.Texture.prototype.toJSON=()=>({})
