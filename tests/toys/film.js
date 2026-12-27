import * as T from 'three'
import {looseWorld} from './loose.js'
import {room} from './room.js'
import {person} from './person.js'
import {films} from './films.js'
import {dusty} from './dust.js'
// /film?name: one scene of films.js as the graphics card draws it, 60 steps a
// second whatever the clock says. The pictures wait in window.film.
const canvas=document.querySelector('canvas'),w=innerWidth,h=innerHeight,touch=h>w,name=location.search.slice(1)
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(w,h,false)
try{
 const R=room({loose:await looseWorld(),renderer,aspect:w/h,seed:3}),P=person(R,{touch,seed:3}),dust=dusty(R),list=[];let every=0,n=0
 const snap=()=>{dust();renderer.render(R.scene,R.camera);list.push(canvas.toDataURL('image/jpeg',.88))}
 P.wait(.3);P.watch(()=>{if(every&&n++%every===0)snap()})
 films[name](P,snap,k=>{every=k;n=0});window.film=list
}catch(e){window.film=[];window.wrong=String(e?.stack||e)}
