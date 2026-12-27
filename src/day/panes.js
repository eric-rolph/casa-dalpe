// CSS pixels go to the input layer. The two scissors share the same
// boundary in device pixels, including odd extents and fractional scaling.
export function panes(width,height,ratio,second){
 const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio))
 const side=(w/h>=1.24||h<2)&&w>=2,x=side?Math.ceil(w/2):w,y=side?h:Math.ceil(h/2)
 const rect=(l,t,a,b)=>({x:l/ratio,y:t/ratio,w:a/ratio,h:b/ratio,px:a,py:b})
 if(!second)return [rect(0,0,w,h)]
 if(w===1&&h===1)return [rect(0,0,1,1),rect(0,0,1,1)]
 return [rect(0,h-y,x,y),side?rect(x,0,w-x,h):rect(0,0,w,h-y)]
}
export function pointerAt(evt,first,width,height,caught=false){
 if(!first)return evt
 const x=evt.clientX,y=evt.clientY
 if(!caught&&(x<0||y<0||x>=first.w||y>=first.h))return null
 return {pointerId:evt.pointerId,pointerType:evt.pointerType,button:evt.button,buttons:evt.buttons,
  timeStamp:evt.timeStamp,deltaY:evt.deltaY,shiftKey:evt.shiftKey,altKey:evt.altKey,ctrlKey:evt.ctrlKey,
  clientX:x*width/first.w,clientY:y*height/first.h}
}
