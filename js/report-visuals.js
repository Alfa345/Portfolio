/* Report graphics: all observations come from the research register or calculator. */
(() => {
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), {className:cls || '', textContent:text ?? ''});
  const svgEl = (tag, attrs, text) => {const n=document.createElementNS('http://www.w3.org/2000/svg',tag); for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v); if(text!=null)n.textContent=text; return n;};
  const num = new Intl.NumberFormat('en',{maximumFractionDigits:0});
  const euro = v => '€'+num.format(v);
  function plot(host, spec){
    host.replaceChildren(); host.classList.add('rv-panel');
    const head=el('div','rv-head'), title=el('h3','rv-title',spec.title), desc=el('p','rv-desc',spec.desc), legend=el('div','rv-legend',spec.legend);head.append(title,desc,legend);host.append(head);
    const frame=el('div','rv-frame'), tip=el('div','rv-tip');tip.setAttribute('role','tooltip');tip.setAttribute('aria-live','polite');tip.hidden=true;frame.tabIndex=0;frame.setAttribute('aria-label',spec.title+'. Use left and right arrows to inspect each observation.');host.append(frame);frame.append(tip);
    let lastWidth=0;
    function draw(){const w=Math.round(frame.clientWidth);if(w<80 || w===lastWidth)return;lastWidth=w;frame.querySelector('svg')?.remove(); tip.hidden=true;
      const rows=spec.rows, horizontal=!spec.line, h=horizontal?rows.length*44+68:258, l=horizontal?Math.min(140,Math.max(108,w*.32)):64,r=w-18,t=10,b=h-58;
      const svg=svgEl('svg',{viewBox:`0 0 ${w} ${h}`,width:'100%',height:h,role:'img','aria-label':spec.title}); frame.prepend(svg);
      const add=(tag,attrs,text)=>svg.appendChild(svgEl(tag,attrs,text));const line=(x1,y1,x2,y2,cls)=>add('line',{x1,y1,x2,y2,class:cls}); const label=(x,y,text,anchor='middle')=>add('text',{x,y,'text-anchor':anchor},text);
      let max=Math.max(1,...rows.map(o=>o.v)),step=horizontal?Math.max(1,Math.ceil(max/4)):Math.pow(10,Math.floor(Math.log10(max/4)));if(!horizontal){while(max/step>6)step*=2;}max=Math.ceil(max/step)*step;
      // One bar: a strip of paper whose end is turned over.
      const strips=[], strip=(i,x0,x1,yy)=>{const g=svg.appendChild(svgEl('g',{class:'rv-row',style:`--i:${i}`})),k=11,f=Math.min(20,Math.max(0,x1-x0)),put=(points,cls)=>g.append(svgEl('polygon',{points:points.map(p=>p.join()).join(' '),class:cls}));strips[i]=g;if(x1-x0<1)return;put([[x0,yy-k+4],[x1-f+3,yy-k+4],[x1+3,yy+k+4],[x0,yy+k+4]],'rv-shade');put([[x0,yy-k],[x1-f,yy-k],[x1,yy-k+f*1.1],[x1,yy+k],[x0,yy+k]],'rv-strip');put([[x1-f,yy-k],[x1,yy-k+f*1.1],[x1-f,yy-k+f*1.1]],'rv-turn');};
      const x=i=>horizontal?l+(r-l)*rows[i].v/max:l+(r-l)*i/Math.max(1,rows.length-1),y=i=>horizontal?t+(i+.5)*(b-t)/rows.length:b-(b-t)*rows[i].v/max;
      for(let v=0;v<=max;v+=step){if(horizontal){let xx=l+(r-l)*v/max;line(xx,t,xx,b,'rv-grid');label(xx,b+17,v);}else{let yy=b-(b-t)*v/max;line(l,yy,r,yy,'rv-grid');label(l-8,yy+4,'€'+Intl.NumberFormat('en',{notation:'compact'}).format(v),'end');}}
      label(w/2,h-6,spec.axis).classList.add('rv-axis');if(horizontal){rows.forEach((o,i)=>{label(l-12,y(i)+4,o.name,'end').classList.add('rv-name');strip(i,l,x(i),y(i));});}else{for(let i=0;i<rows.length;i+=6)label(x(i),b+17,i);for(let i=1;i<rows.length;i++)add('polygon',{points:`${x(i-1)},${b} ${x(i)},${b} ${x(i)},${y(i)} ${x(i-1)},${y(i-1)}`,class:'rv-under'});add('polyline',{points:rows.map((_,i)=>`${x(i)},${y(i)}`).join(' '),class:'rv-series'});}
      const vx=line(l,t,l,b,'rv-guide'),hy=line(l,t,r,t,'rv-guide'),dot=add('circle',{r:5,class:'rv-dot'});let selected=0;function hide(){[vx,hy,dot].forEach(n=>n.setAttribute('visibility','hidden'));strips.forEach(g=>g.classList.remove('on'));tip.hidden=true;}hide();
      function show(i){selected=Math.max(0,Math.min(rows.length-1,i));const o=rows[selected],xx=x(selected),yy=y(selected);vx.setAttribute('x1',xx);vx.setAttribute('x2',xx);hy.setAttribute('y1',yy);hy.setAttribute('y2',yy);dot.setAttribute('cx',xx);dot.setAttribute('cy',yy);if(horizontal)strips.forEach((g,j)=>g.classList.toggle('on',j===selected));else [vx,hy,dot].forEach(n=>n.setAttribute('visibility','visible'));tip.replaceChildren(el('strong','',o.name+' · '+spec.format(o.v)),el('span','',o.detail));tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,xx+12))+'px';tip.style.top=(yy>tip.offsetHeight+12?yy-tip.offsetHeight-7:yy+9)+'px';}
      function inspect(e) {
        const rect=svg.getBoundingClientRect();
        show(horizontal ? Math.floor((e.clientY-rect.top-t)/(b-t)*rows.length)
          : Math.round((e.clientX-rect.left-l)/(r-l)*(rows.length-1)));
      }
      frame.onpointermove=inspect;
      frame.onpointerdown=e=>{frame.focus({preventScroll:true});inspect(e);};
      frame.onpointerleave=e=>{if(e.pointerType!=='touch')hide();};
      frame.onpointercancel=frame.onblur=hide;
      frame.onfocus=()=>show(selected);
      frame.onkeydown=e=>{if(e.key==='Escape')hide();if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();show(selected+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1));}};
    }
    host._rvObserver?.disconnect();host._rvObserver=new ResizeObserver(draw);host._rvObserver.observe(frame);draw();
  }
  function start(){const report=document.querySelector('#index-report-chart'),stats=document.querySelector('#index-report-stats');const data=typeof HEALTH_RESEARCH==='undefined'?window.HEALTH_RESEARCH:HEALTH_RESEARCH;
    if(report&&data){const {brief,leads,memos,sources}=data;stats.classList.add('rv-stats');stats.replaceChildren(...[[brief.length,'Field notes'],[leads.length,'Sourcing watchlist'],[Object.keys(memos).length,'Financial memos']].map(([n,s])=>{const card=el('div','rv-stat');card.style.setProperty('--n',n);card.append(el('strong','',n),el('span','',s));return card;}));
      const countries=[['France',/\b(France|French|Paris)\b/i],['Germany',/\b(Germany|German|Berlin)\b/i],['United States',/\b(US|USA|United States|American)\b/],['Singapore',/\bSingapore\b/i],['India',/\bIndia(n)?\b/i]];
      const markets=countries.map(([name,re])=>{const notes=brief.filter(n=>re.test(n.slice(0,2).join(' ')));return {name,v:notes.length,detail:notes.map(n=>n[0]).join(' · ')||'No explicit mention'};}).sort((a,b)=>b.v-a.v);
      const companies=leads.map(([name,category,,body,refs])=>{const keys=[...new Set(refs||[])];return {name,v:keys.length,detail:[category,...keys.map(k=>sources[k]?.[0]||k)].join(' · ')};}).sort((a,b)=>b.v-a.v);
      const tabs=el('div','rv-tabs'),canvas=el('div');report.replaceChildren(tabs,canvas);const specs=[{title:'Geographic coverage',desc:'Field notes naming each selected market. A note can cover more than one market.',legend:'Field notes',axis:'Number of field notes',rows:markets,format:v=>v+' notes'},{title:'Watchlist source coverage',desc:'Distinct citations attached to each sourcing entry. Counts describe documentation, not investment quality.',legend:'Cited sources',axis:'Distinct sources per entry',rows:companies,format:v=>v+' sources'}];['Markets','Companies'].forEach((name,i)=>{let btn=el('button','rv-tab',name);btn.type='button';tabs.append(btn);btn.onclick=()=>{[...tabs.children].forEach(n=>n.setAttribute('aria-pressed',String(n===btn)));plot(canvas,specs[i]);};});tabs.firstChild.click();}
    const host=document.querySelector('#ue-visual-chart'),arr=document.querySelector('#ue-arr'),growth=document.querySelector('#ue-growth');if(host&&arr&&growth){const update=()=>{const a=Math.max(0,+arr.value||0),g=+growth.value||0;const rows=Array.from({length:25},(_,i)=>({name:'Month '+i,v:a*Math.pow(Math.max(0,1+g/100),i),detail:g+'% monthly growth'}));plot(host,{title:'ARR projection',desc:'Starting ARR compounded at the selected monthly growth rate.',axis:'Month',legend:'Annual recurring revenue (€)',line:true,rows,format:euro});};arr.addEventListener('input',update);growth.addEventListener('input',update);update();}
  }if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();