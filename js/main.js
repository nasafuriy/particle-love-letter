(function(){
  'use strict';
  const config=window.SITE_CONFIG;

  const $=id=>document.getElementById(id);
  const engine=new LoveParticles($('fx-canvas'));
  const music=new RomanticMusic(config.music);
  const envUI=$('envelopeUI'), replay=$('accessBtn'), musicBtn=$('musicBtn');
  const name=config.name.trim() || 'Alina';
  document.title=config.forYou+' — '+name;
  $('subtitle').textContent=config.subtitle;
  $('openBtnText').textContent=config.openLabel;
  $('finaleSmall').textContent=config.finaleSmall;
  $('finale').setAttribute('aria-label',config.finaleSmall+' '+(config.finaleName||name));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state='loading', start=0, muted=false;
  const time=()=>performance.now()/1000;
  function resize(){
    const w=innerWidth,h=innerHeight;
    const scale=Math.min(w/945,h/1000);
    document.documentElement.style.setProperty('--s',scale);
    engine.resize(w,h,Math.min(devicePixelRatio,2),scale);
  }
  window.addEventListener('resize',resize);
  function showLetter(on){
    envUI.inert=!on;
    envUI.classList.toggle('show',on);
  }
  function enter(next){
    state=next;
    start=time();
    replay.hidden=['boot','envelope','replay'].includes(next);
    showLetter(next==='envelope');
    $('finale').setAttribute('aria-hidden','true');
  }
  function showMusic(){
    musicBtn.classList.toggle('playing',music.playing);
    musicBtn.setAttribute('aria-pressed',String(music.playing));
  }
  async function play(){
    try {await music.start();} catch {music.playing=false;}
    showMusic();
  }
  musicBtn.onclick=()=>{
    muted=music.playing;
    if(muted){music.stop();showMusic();}
    else play();
  };
  if(config.music.autoplay && config.music.src){
    // Retry inside a user gesture if the browser blocks audible autoplay.
    function tryMusic(event){
      if(muted || music.playing || musicBtn.contains(event.target))return;
      if(event.type==='keydown' && (event.repeat || event.ctrlKey || event.metaKey || event.altKey))return;
      play();
    }
    document.addEventListener('click',tryMusic);
    document.addEventListener('keydown',tryMusic);
    play();
  }
  function open(){
    if(state!=='envelope')return;
    enter(reduced?'name':'opening');
    if(config.music.startOnOpen && !music.playing && !muted)play();
  }
  $('openBtn').onclick=$('letterHit').onclick=open;
  function returnToLetter(){
    if(reduced){enter('envelope');return;}
    engine.snapshot();
    enter('replay');
  }
  replay.onclick=returnToLetter;

  function frame(){
    const now=time(), elapsed=now-start;
    let intro=1,age=0;
    if(state==='boot'||state==='replay'){
      intro=Math.min(1,elapsed/(state==='replay'?2.45:1.65));
      if(intro===1)enter('envelope');
    }else if(state!=='envelope'){
      age=reduced?(elapsed<2.5?5:10):elapsed;
      state=age<0.94?'opening':age<2.55?'heart':age<7.02?'name':'tree';
      if(age>=9.2 && $('finale').getAttribute('aria-hidden')==='true'){
        $('finale').setAttribute('aria-hidden','false');
      }
      if(!reduced && age>=16){
        returnToLetter();
        intro=0;age=0;
      }
    }
    engine.draw(reduced?0:now,intro,age,state==='replay');
    requestAnimationFrame(frame);
  }
  async function begin(){
    resize();
    await Promise.allSettled([
      document.fonts.load('400 90px "Great Vibes"',name+config.forYou),
      document.fonts.load('400 90px "Marck Script"',name),
      document.fonts.load('900 69px "Rubik"'),
      document.fonts.load('600 14px "Montserrat"')
    ]);
    engine.init(name,config);
    enter(reduced?'envelope':'boot');
    requestAnimationFrame(frame);
  }
  window.__foryou={open,replay:replay.onclick,engine,music,dbg:()=>({state}),skipTo(next){
    enter(next);
    start-=({heart:1.5,name:4.5,tree:9.5})[next]||0;
  }};
  begin();
})();
