// The companion and the offline rehearsal use the same transparent sprite sheet.
(() => {
  const sheet = new Image();
  sheet.src = new URL('frames.png', document.currentScript.src).href;
  const rows = ['idle','wave','food','sleep','think','worry','happy','gentle','cat','scarf',null,'read','write','computer'];
  const delays = [700,320,410,800,600,480,400,580,460,520,0,850,350,430];
  // Portrait and speech icon, both cut from the supplied sheet.
  const reactions = {heart:[7,0],silent:[7,1],alert:[5,2],question:[7,3],
    music:[6,4],spark:[7,5],sigh:[5,6],curious:[5,3]};
  window.petSprite = canvas => {
    const ctx = canvas.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
    canvas.width = 128;
    canvas.height = 176;
    ctx.imageSmoothingEnabled = false;
    let row = -1, timer, icon;
    function restart() {
      clearInterval(timer);
      if (row < 0 || document.hidden || !sheet.naturalWidth) return;
      let frame = reduced.matches && row === 4 ? 3 : 0;
      function paint() {
        ctx.clearRect(0,0,128,176);
        ctx.drawImage(sheet,frame*128,row*176,128,176,0,0,128,176);
        if (icon !== undefined) ctx.drawImage(sheet,60*icon,1760,52,50,82,14-frame%2*2,44,42);
        frame = (frame+1)%4;
      }
      paint();
      if (!reduced.matches) timer=setInterval(paint,delays[row]);
    }
    sheet.addEventListener('load',restart);
    document.addEventListener('visibilitychange',restart);
    reduced.addEventListener('change',restart);
    return name => { [row,icon]=reactions[name] || [rows.indexOf(name)]; restart(); };
  };
})();
