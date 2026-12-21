// Render the sea surface as lit glyphs rather than the aquarium module's opaque tile sprites.
(() => {
  const host=document.querySelector('footer .ascii-ocean');
  if (!host) return;
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
  if (!ctx) return;
  host.append(canvas);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'), ramp='  ..,:;t%SX8#@';
  let phase=1.6, visible=false, frame=0, last=0;
  function draw() {
    const w=host.clientWidth,h=host.clientHeight,d=Math.min(devicePixelRatio,2);
    if (!w||!h) return;
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
    ctx.fillStyle=getComputedStyle(host).color;ctx.font='11px ui-monospace, monospace';ctx.textBaseline='middle';
    // Depth is bunched at the horizon, opening out towards the viewer. Layer oblique
    // swells with a shorter capillary wave; shade the facets facing the light.
    for(let row=0;row<20;row++){
      const z=row/19, depth=z*z, y=h*(.19+.65*depth), amp=h*(.022+.063*z);
      for(let x=0;x<w;x+=8){
        const a=x/(112+65*z)+row*.23-phase*.57, b=x/76-row*.37+phase*.31;
        const ripple=Math.sin(x/34+row*.43-phase*.78);
        const wave=.68*Math.sin(a)+.32*Math.sin(b)+.10*ripple;
        const light=Math.max(0,.52+.34*Math.cos(a)+.20*Math.cos(b)+.12*ripple);
        const glyph=ramp[Math.min(ramp.length-1,Math.floor(light*(8+3*z)))];
        if(glyph===' ')continue;
        ctx.globalAlpha=(.16+.63*z)*(.48+.52*light);ctx.fillText(glyph,x,y+amp*wave);
      }
    }
    ctx.globalAlpha=1;
  }
  function tick(now){if(now-last>=45){phase+=Math.min(.1,(now-last)/1000);last=now;draw()}frame=requestAnimationFrame(tick)}
  function sync(){cancelAnimationFrame(frame);draw();if(visible&&!reduced.matches&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}}
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(host);
  new ResizeObserver(sync).observe(host);reduced.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);addEventListener('site-theme-change',draw);draw();
})();
