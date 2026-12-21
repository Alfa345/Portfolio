// Progressive enhancement: the static site remains the source of all copy and values.
(() => {
  const urls = {
    "dots": "../vendor/framer/dots.source.js",

    "globe": "../vendor/framer/globe.source.js"
};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cyan = '#66c2cd', gold = '#ffe580', navy = '#000c18', blue = '#3b82f6';
  const style = {width:'100%', height:'100%'};
  const all = selector => [...document.querySelectorAll(selector)];
  const one = selector => document.querySelector(selector);

  // Reveal graphemes without splitting or replacing heading text nodes.
  let frame, lastTitle;
  function typeTitle() {
    if (!CSS.highlights || !window.Highlight || !Intl.Segmenter) return;
    const title = all('h1, #cv-education h2').find(el => el.getClientRects().length);
    if (!reduced.matches && title === lastTitle) return;
    lastTitle = title;
    cancelAnimationFrame(frame);
    CSS.highlights.delete('abyss-hidden');
    if (!title || reduced.matches || title.childNodes.length !== 1) return;
    const node = title.firstChild;
    if (!node?.data) return;
    const offsets = Array.from(new Intl.Segmenter().segment(node.data), s => s.index);
    const range = document.createRange();
    range.selectNodeContents(node);
    const start = performance.now();
    const interval = Math.min(34, 660 / offsets.length);
    function tick(now) {
      const pos = 1 + Math.floor(Math.max(0, now - start) / interval);
      if (pos >= offsets.length) return CSS.highlights.delete('abyss-hidden');
      range.setStart(node, offsets[Math.max(0,pos)]);
      CSS.highlights.set('abyss-hidden', new Highlight(range));
      frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  addEventListener('hashchange', () => requestAnimationFrame(typeTitle));
  reduced.addEventListener('change', typeTitle);
  document.addEventListener('DOMContentLoaded', typeTitle);
  if (!HTMLScriptElement.supports?.('importmap')) return;

  const blob = source => URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
  const map = document.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify({imports:{
    react:'https://esm.sh/react@18.3.1',
    'react/jsx-runtime':'https://esm.sh/react@18.3.1/jsx-runtime',
    'react-dom':'https://esm.sh/react-dom@18.3.1?external=react',
    'react-dom/client':'https://esm.sh/react-dom@18.3.1/client?external=react',
    three:'https://esm.sh/three@0.180.0',
    framer:blob(`
      export const ControlType={}, addPropertyControls=()=>{}, useIsStaticRenderer=()=>false;
      export const RenderTarget={current:()=> 'preview', canvas:'canvas'};
    `)
  }});
  document.head.append(map);
  const warn = err => console.warn('Abyss:',err.message);
  async function start() {
    const [React, {createRoot}] = await Promise.all([import('react'),import('react-dom/client')]);
    class Guard extends React.Component {
      static getDerivedStateFromError() { return {failed:true}; }
      componentDidCatch(error) { warn(error); }
      render() { return this.state?.failed ? null : this.props.children; }
    }
    function mount(key, parent, props) {
      if (!parent) return;
      const host = document.createElement('div');
      host.dataset.abyss = key;
      if (key === 'dots') host.setAttribute('aria-hidden','true');
      parent.append(host);
      import(urls[key]).then(({default:Component}) => {
        const root = createRoot(host);
        function render() {
          const light = document.documentElement.dataset.theme === 'light';
          const palette = key === 'globe' && light ? {
            backdrop:'#f8fafc', ink:'#1e40af', tint:'#0891b2', accent:'#1e40af',
            labelFill:'#fff', labelInk:'#0f172a', accentInk:'#fff'
          } : {};
          root.render(React.createElement(Guard,null,React.createElement(Component,{style,...props,...palette})));
        }
        render();
        if (key === 'globe') addEventListener('site-theme-change', render);
      }).catch(warn);
    }
    if (!reduced.matches) mount('dots',document.body,{dotColor:cyan,gridType:'dots-lines',dotSize:4,spacing:60,proximityRadius:150,backgroundOpacity:.15,maxOpacity:1,showBackground:false});

    const places = [['FR',46.6,2.2],['DE',51.2,10.4]].map(([label,lat,lng])=>({label,lat,lng}));
    mount('globe',one('#view-market > div:first-child'),{theme:'custom',backdrop:navy,ink:cyan,tint:blue,accent:gold,labelFill:navy,labelInk:cyan,accentInk:navy,places,routesOn:false,routes:[],spin:0,allowTiltDrag:true,tilt:47,startLng:7,
      density:'balanced',entranceSeconds:.65,replayOnScroll:false});
  }
  start().catch(warn);
})();
