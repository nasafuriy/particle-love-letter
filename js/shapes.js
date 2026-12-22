(function(){
  'use strict';
  const {TAU,mulberry32}=LOVE_GEO;
  window.vortexCloud=function(count){
    const rnd=mulberry32(719);
    return Array.from({length:count},(_,i)=>{
      const u=rnd(),arm=i%9;
      return {
        // Multiple spiral arms wind around a narrow central opening.
        angle:arm*TAU/9+u*6.9+rnd()*0.67,
        radius:53+u**0.74*290+(rnd()-0.5)*18,
        speed:2.6+1.8*(1-u),z:rnd()*10-5,
        color:rnd()<0.06?'blush':rnd()<0.42?'pink':'rose',
        size:0.85+rnd()*1.1
      };
    });
  };
})();
