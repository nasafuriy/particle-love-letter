// A rose in cylindrical coordinates, projected after rotation in particles.js.
(function(){
  'use strict';
  const {TAU,mulberry32}=LOVE_GEO;
  window.roseCloud=function(count){
    const rnd=mulberry32(817);
    const points=[];
    // Each whorl has its own number of petals, height, lip radius and twist.
    const rings=[[7,181,103,0],[6,148,140,0.39],[5,110,169,1.1],
      [5,77,188,1.8],[4,49,195,0.6],[3,25,199,2.1]];
    for(let i=0;i<count;i++){
      const f=rnd(),u=rnd(),v=2*rnd()-1;
      let a,r,y,color,size,alpha,part;
      if(f<0.76){
        part='petal';
        const layer=Math.floor(6*rnd()**1.64);
        const [num,radius,height,offset]=rings[layer];
        const rim=rnd()<0.48;
        const h=rim?1-rnd()**2*0.036:Math.sqrt(u);
        const curl=layer<2?1:0.36;
        a=offset+TAU*Math.floor(rnd()*num)/num+v*4.1/num+0.54*h;
        r=radius*(0.09+0.91*h**1.55)*(1-0.25*v*v)+rnd()*3;
        y=-142-height*Math.sin(h*1.56)+curl*36*h**6+v*v*h*35+6*Math.sin(4*v+layer)*h;
        size=rim?1.22+rnd()*0.95:0.9+rnd()*1.1;
        alpha=rim?0.72:0.48;
        color=rim?(rnd()<0.22?'blush':'pink'):(rnd()<0.6?'rose':'ruby');
      }else if(f<0.836){
        part='stem';
        r=4*Math.sqrt(u);a=TAU*rnd();y=-159+258*rnd();
        color=rnd()<0.18?'ice':'mint';size=1.29;alpha=0.67;
      }else if(f<0.968){
        part='leaf';
        const right=rnd()<0.53;
        const width=Math.sin(u*Math.PI)**0.84;
        const x=u*(right?132:112);
        const rib=rnd()<0.2;
        const z=(rib?0:v)*40*width;
        r=Math.hypot(x,z);a=(right?-0.96:2.33)+Math.atan2(z,x);
        y=(right?-22:28)-26*width-35*u+z*(right?0.54:-0.54);
        size=1.18+rnd()*0.86;alpha=rib?0.66:0.62;
        color=rib?'ice':rnd()<0.5?'teal':'mint';
      }else{
        part='dust';
        r=150+rnd()*78;a=TAU*u;y=-225+v*145;
        color=rnd()<0.4?'blush':'pink';size=1+rnd();alpha=0.38;
      }
      points.push({a,r,y,color,size,alpha,part});
    }
    return points;
  };
})();
