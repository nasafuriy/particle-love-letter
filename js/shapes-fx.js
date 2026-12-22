// Rasterize only for sampling. All visible strokes are separate moving grains.
(function(){
  'use strict';
  const {mulberry32}=LOVE_GEO;
  window.lettering=function(text,count,width,caption=false,small=false){
    const canvas=document.createElement('canvas');
    canvas.width=1100; canvas.height=500;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const font=small?'Georgia':caption?'"Rubik"':/[\u0400-\u04ff]/.test(text)?'"Marck Script"':'"Great Vibes"';
    const weight=caption?'900 ':'400 ';
    const max=small?45:caption?66:270;
    c.font=weight+max+'px '+font;
    c.font=weight+max*Math.min(1,width/c.measureText(text).width)+'px '+font;
    c.textAlign='center'; c.textBaseline='middle';
    c.fillText(text,550,250);
    const data=c.getImageData(0,0,1100,500).data;
    const pixels=[];
    let x0=1100,y0=500,x1=0,y1=0;
    for(let y=0;y<500;y++)for(let x=0;x<1100;x++){
      if(data[(y*1100+x)*4+3]<105)continue;
      pixels.push([x,y]);
      x0=Math.min(x0,x);x1=Math.max(x1,x);
      y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    if(!pixels.length)return lettering('For You',count,width,caption);
    const cx=(x0+x1)/2,cy=(y0+y1)/2;
    const rng=mulberry32(790);
    // Stratify across the ink to keep fine flourishes from disappearing.
    return Array.from({length:count},(_,i)=>{
      const [x,y]=pixels[Math.floor((i+rng())*pixels.length/count)];
      return {x:x-cx,y:y-cy,u:(x-x0)/Math.max(1,x1-x0)};
    });
  };
})();
