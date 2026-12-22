(function(){
  'use strict';
  const {TAU,lerp,smooth,mulberry32,shuffle}=LOVE_GEO;
  const palette={white:'#fff5ff',cream:'#ffe4c4',gold:'#ffaf64',pink:'#ff267a',rose:'#e91456',
    ruby:'#b90942',blush:'#ff98c4',mint:'#32efad',teal:'#16bc95',ice:'#c1ffe4'};
  function sprite(color){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=32;
    const c=canvas.getContext('2d'),g=c.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0,color);
    g.addColorStop(.21,color+'ed');
    g.addColorStop(.32,color+'55');
    g.addColorStop(.55,color+'1c');
    g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(0,0,32,32);
    return canvas;
  }
  function fragment(angle){
    const tile=document.createElement('canvas');
    tile.width=tile.height=32;
    const ctx=tile.getContext('2d');
    ctx.translate(16,16);
    ctx.rotate(angle);
    ctx.fillStyle='#ffe4d8';
    ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(3,-5);
    ctx.lineTo(14,0);ctx.lineTo(0,4);ctx.fill();
    return tile;
  }
  const wave=k=>4*k*(1-k);
  // Positions and appearance are carried across every transition and replay.
  function place(p,x,y,size,alpha,color){
    p.x=x;p.y=y;p.size=size;p.alpha=alpha;p.color=color;
  }
  function travel(p,k,x,y,size,alpha,color,arcX,arcY){
    const lift=wave(k);
    place(p,lerp(p.x,x,k)+lift*arcX,lerp(p.y,y,k)+lift*arcY,
      lerp(p.size,size,k),lerp(p.alpha,alpha,k),k>p.delay?color:p.color);
  }
  class LoveParticles{
    constructor(canvas){
      this.canvas=canvas;this.c=canvas.getContext('2d');
      this.ink=Object.fromEntries(Object.entries(palette).map(([key,value])=>[key,sprite(value)]));
      this.fragments=Array.from({length:12},(_,i)=>fragment(Math.PI*i/12));
      const rng=mulberry32(900);
      this.stars=Array.from({length:480},()=>({
        x:rng(),y:rng(),size:0.3+rng()**4*1.1,phase:rng()*TAU
      }));
    }
    init(name,config){
      const rng=mulberry32(198);
      const n=innerWidth<600 || navigator.hardwareConcurrency<=2?5800:8700;
      this.density=Math.sqrt(8700/n);
      const letter=letterCloud(n,config.forYou),namePoints=lettering(name,n,839);
      const nSign=Math.floor(n*0.235),nLabel=config.finaleSmall?Math.floor(n*0.073):0;
      const signature=lettering(config.finaleName||name,nSign,839);
      const label=nLabel?lettering(config.finaleSmall,nLabel,290,false,true):[];
      const vortex=vortexCloud(n),flower=roseCloud(n-nSign-nLabel);
      const toName=shuffle(n,rng),toRose=shuffle(n,rng);
      this.particles=Array.from({length:n},(_,i)=>{
        const j=toRose[i],end=j<nSign?signature[j]:label[j-nSign];
        const final=end?{part:j<nSign?'signature':'label',...end}:flower[j-nSign-nLabel];
        const phase=rng()*TAU;
        return {
          letter:letter[i],ring:vortex[i],name:namePoints[toName[i]],final,
          delay:rng(),phase,dx:(rng()+rng()-1)*237,dy:(rng()+rng()-1)*208,
          glint:i%83===0,shard:i%7===0,direction:i%2?1:-1,
          x:0,y:0,size:0,alpha:0,color:'gold',origin:null
        };
      });
    }
    resize(w,h,dpr,scale){
      this.w=w;this.h=h;this.scale=scale;this.dpr=dpr;
      this.canvas.width=Math.round(w*dpr);this.canvas.height=Math.round(h*dpr);
    }
    dot(x,y,size,alpha,color){
      if(alpha<0.008)return;
      const r=size*3.55;
      this.c.globalAlpha=Math.min(1,alpha);
      this.c.drawImage(this.ink[color],x-r,y-r,2*r,2*r);
    }
    starsAt(t){
      const c=this.c;
      c.setTransform(this.dpr,0,0,this.dpr,0,0);
      c.clearRect(0,0,this.w,this.h);
      c.globalCompositeOperation='lighter';
      for(const p of this.stars){
        const x=((p.x+t*0.0012)%1)*this.w,y=p.y*this.h;
        this.dot(x,y,p.size,0.36+0.3*Math.sin(t*0.9+p.phase),'white');
      }
      const k=this.scale*this.dpr;
      c.setTransform(k,0,0,k,this.canvas.width/2,this.canvas.height/2);
    }
    snapshot(){
      for(const p of this.particles){
        const {x,y,size,alpha,color}=p;
        p.origin={x,y,size,alpha,color};
      }
    }
    envelope(p,t,age){
      const b=p.letter;
      let x=b.x,y=b.y-39;
      if(b.part==='flap')y-=smooth(age/0.48)*(b.y+188)*1.87;
      if(b.part==='heart'){
        const lift=smooth((age-0.07)/0.59);
        const pulse=1+0.07*Math.sin(4*t);
        x*=pulse*(1-0.64*lift);
        y=b.y*pulse-39-lift*(481-214*p.delay);
      }
      if(b.part==='dust'){
        x+=3*Math.sin(t+p.phase);y+=3*Math.cos(t+p.phase);
      }
      place(p,x,y,b.size,b.alpha,b.color);
    }
    assemble(p,t,progress,replay){
      const b=p.letter;
      const lag=0.19*p.delay+0.13*(b.x/560+0.5)+(b.part==='heart'?0.1:0);
      const k=smooth((progress-lag)/0.58);
      const a=p.phase+(1-progress)*p.direction*2.8;
      const r=351+p.dx*0.68;
      const x=Math.cos(a)*r,y=Math.sin(a)*r*0.76-41;
      const from=p.origin;
      if(replay && from){
        const e=smooth((progress-p.delay*0.14)/0.46);
        place(p,from.x,from.y,from.size,from.alpha,from.color);
        travel(p,e,x,y,1.75,0.5,p.delay<0.5?'gold':'pink',p.dx,p.dy);
      }else{
        place(p,x,y,1.8,0.5*smooth(progress/0.17),p.delay<0.5?'gold':'blush');
      }
      const settle=replay?smooth((progress-0.41-lag*0.5)/0.38):k;
      const tx=p.x,ty=p.y,size=p.size,alpha=p.alpha,color=p.color;
      this.envelope(p,t,0);
      travel(p,1-settle,tx,ty,size,alpha,color,p.dx*0.75,-95+p.dy);
    }
    ring(p,age){
      const b=p.letter,r=p.ring;
      const a=r.angle+age*r.speed;
      const k=smooth((age-0.44-p.delay*0.31)/0.88);
      const drift=p.direction*(b.part==='flap'?70:117);
      travel(p,k,Math.cos(a)*r.radius,-43+Math.sin(a)*r.radius*0.37+r.z,
        r.size,0.5,r.color,p.dx+drift,p.dy*0.89);
    }
    write(p,age){
      const n=p.name;
      const k=smooth((age-2.43-n.u*1.38-p.delay*0.19)/0.59);
      const settle=smooth((age-2.91-n.u*1.38-p.delay*0.19)/0.53);
      const color=settle<0.18?'white':p.delay<0.23?'blush':p.delay<0.64?'pink':'rose';
      travel(p,k,n.x,n.y-42,1.53,0.7-0.16*settle,color,87+p.dx*0.42,p.dy*0.45);
    }
    bloom(p,elapsed,turn){
      const n=p.name,b=p.final;
      const sign=b.part==='signature',label=b.part==='label';
      const start=0.28*(1-n.u)+0.22*p.delay;
      const lag=label?0.85:sign?0.25:b.part==='stem'?0.09:0;
      const k=smooth((elapsed-start-lag)/(sign?1.35:1.14));
      if(sign || label){
        const scale=sign?0.51:0.75;
        travel(p,k,b.x*scale,b.y*scale+(sign?264:170),sign?1.47:1.17,
          sign?0.69:0.48,sign?(p.delay<0.6?'pink':'blush'):'cream',p.dx*0.87,104+p.dy*0.62);
        return;
      }
      const theta=b.a+turn;
      const depth=Math.sin(theta)*b.r;
      const bloom=smooth((elapsed-0.55)/1.8);
      const petal=b.part==='petal';
      const wide=petal?0.55+0.45*bloom:1;
      const x=Math.cos(theta)*b.r*wide;
      const y=b.y+depth*0.34*wide-(petal?0.25*b.r*(1-bloom):0);
      const light=petal?0.8+0.42*depth/180:1;
      travel(p,k,x,y,b.size,b.alpha*light,b.color,p.dx*0.69+77*Math.cos(theta),p.dy*0.72-52);
    }
    paint(p,t,streak){
      const tw=0.79+0.21*Math.sin(t*2.8+p.phase);
      const alpha=p.alpha*tw;
      const size=p.size*this.density;
      this.dot(p.x,p.y,size,alpha,p.color);
      if(streak && p.shard){
        const x=p.x-p.lastX,y=p.y-p.lastY;
        const speed=Math.hypot(x,y);
        const scale=Math.min(1.7,21/(speed+0.1));
        const tile=this.fragments[Math.floor((Math.atan2(y,x)/Math.PI+1)*12+0.5)%12];
        const w=Math.min(10,3+speed*0.48);
        this.c.globalAlpha=alpha*0.86;
        this.c.drawImage(tile,p.x-w/2,p.y-w/2,w,w);
        for(let j=1;j<=2;j++)this.dot(p.x-x*j*scale/3,p.y-y*j*scale/3,
          size*(1-j*0.12),alpha*(0.6-j*0.13),p.color);
      }
      if(p.glint){
        const sparkle=Math.max(0,Math.sin(t*2.45+p.phase))**34*alpha;
        if(sparkle>0.08){
          const c=this.c;
          this.dot(p.x,p.y,6,sparkle,'white');
          c.fillStyle='#fff2ee';c.globalAlpha=sparkle;
          c.fillRect(p.x-11,p.y-0.6,22,1.2);c.fillRect(p.x-0.6,p.y-11,1.2,22);
        }
      }
    }
    draw(t,intro,age,replay=false){
      this.starsAt(t);
      const elapsed=age-7.02;
      const turn=elapsed*0.31+2.85*smooth((elapsed-3.49)/0.95)+
        2.8*smooth((elapsed-5.2)/0.89)+2.8*smooth((elapsed-6.65)/0.98);
      for(const p of this.particles){
        p.lastX=p.x;p.lastY=p.y;
        if(intro<1)this.assemble(p,t,intro,replay);
        else{
          if(age<1.64)this.envelope(p,t,age);
          if(age>0.44 && age<4.6)this.ring(p,age);
          if(age>2.43)this.write(p,age);
          if(elapsed>0)this.bloom(p,elapsed,turn);
        }
        this.paint(p,t,t>0 && (age>0 || intro<1) && Math.abs(p.x-p.lastX)+Math.abs(p.y-p.lastY)>2);
      }
    }
  }
  window.LoveParticles=LoveParticles;
})();
