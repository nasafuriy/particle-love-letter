(function(){
  'use strict';
  const {TAU,lerp,heartPoint,mulberry32}=LOVE_GEO;
  window.letterCloud=function(count,label){
    const rng=mulberry32(371),points=[];
    const add=(x,y,color,size,alpha,part='body')=>points.push({x,y,color,size,alpha,part});
    const title=lettering(label,Math.floor(count*0.32),277,true);
    for(const p of title)add(p.x,p.y+90,'cream',1.4,0.59,'title');
    // A broken gold edge with a second, finer thread along the folds.
    function edge(x,y,X,Y,part='body',fine=false){
      const n=Math.round(Math.hypot(X-x,Y-y)*count/(fine?23400:8700));
      for(let i=0;i<n;i++){
        const u=(i+rng()*0.6)/n;
        const dust=rng()<0.12?10:1.6;
        add(lerp(x,X,u)+(rng()-0.5)*dust,lerp(y,Y,u)+(rng()-0.5)*dust,
          rng()<0.55?'gold':'cream',fine?1.1:1.15+rng()*0.87,fine?0.52:0.78,part);
      }
    }
    edge(-280,-188,280,-188);edge(-280,172,280,172);
    for(const s of [-1,1]){
      edge(280*s,-188,280*s,172);
      edge(280*s,172,60*s,4);
      edge(280*s,-188,29*s,-7,'flap');
      edge(256*s,-188,30*s,-23,'flap',true);
      edge(270*s,162,177*s,162,'body',true);
      edge(270*s,162,270*s,69,'body',true);
      for(let i=0;i<count*0.012;i++){
        const a=i/(count*0.012)*TAU;
        add(s*(202+25*Math.cos(a)),133+6*Math.sin(a)*Math.sin(2*a),'gold',1.16,0.72);
      }
    }
    for(let i=0;i<count*0.066;i++){
      const [x,y]=heartPoint(rng()),rim=rng()<0.32;
      const r=rim?39:36*Math.sqrt(rng());
      add(x*r,y*r-2,rim?'blush':'pink',rim?1.55:1.94,rim?0.72:0.51,'heart');
    }
    while(points.length<count){
      const x=(2*rng()-1)*272,y=rng()*345-180;
      if(Math.abs(x)<154 && Math.abs(y-90)<37 || Math.hypot(x,y)<48)continue;
      add(x,y,rng()<0.5?'gold':'blush',0.8+rng()*1.26,0.1+rng()*0.39,'dust');
    }
    return points;
  };
})();
