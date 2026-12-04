(function(root,build){
 if(typeof module==='object'&&module.exports)module.exports=build();
 else root.CircuitTracks=build();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 function lane(from,to,reciprocal){
  const center=mix(from,to,.5), dx=to.x-from.x,dy=to.y-from.y;
  const distance=Math.hypot(dx,dy);
  if(!reciprocal||!distance)return center;
  const bow=Math.min(18,distance*.25);
  return {x:center.x-dy/distance*bow,y:center.y+dx/distance*bow};
 }
 function sample(from,mid,to,t){
  const a=mix(from,mid,t),b=mix(mid,to,t);
  return {point:mix(a,b,t),control:a,angle:Math.atan2(b.y-a.y,b.x-a.x)};
 }
 return {lane,sample};
});
