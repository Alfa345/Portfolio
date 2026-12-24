/* What makes the pages move: scenes, unfolding sheets and the small paper details. Every word is in the page without it. */
(() => {
  const all = (q, at = document) => [...at.querySelectorAll(q)],
    one = q => document.querySelector(q);
  document.documentElement.classList.add('js');

  /* A sheet opens once, when it comes into view. */
  const opening = new IntersectionObserver(
    list => {
      for (const e of list)
        if (e.isIntersecting) {
          e.target.classList.add('open');
          opening.unobserve(e.target);
        }
    },
    { rootMargin: '0px 0px -12% 0px' }
  );
  const open = (at = document) => all('.opens:not(.open)', at).forEach(n => opening.observe(n));

  /** Put another object in the same place. */
  function show(host, name, state) {
    if (!host || !name) return null;
    if (host.dataset.paper === name && host._paper) return host._paper;
    Paper.unmount(host);
    host.dataset.paper = name;
    return Paper.mount(host, name, state);
  }

  /* The object that belongs to the memo, the note or the dashboard page that is open. */
  const MEMOS = { owkin: 'twins', waiv: 'microscope', nabla: 'laptop', resilience: 'alert' };
  const NOTES = {
    'who-reads-the-alert': 'alert',
    'conversations-alumni-founders': 'talk',
    'risks-building-in-france': 'plane',
    'on-building-something': 'tower',
    'success-and-self-accomplishment': 'summit',
    'education-and-ai-era': 'cap',
    'a-personal-habit': 'people',
    'learning-to-ask-the-right-questions': 'question',
    'perspective-biotechnology-innovation': 'valley',
    'learning-space': 'reading',
    'languages-space': 'tongues'
  };
  const TABS = {
    briefing: 'laptop',
    overview: 'scale',
    europe: 'globe',
    france: 'map',
    healthcare: 'cross',
    deals: 'coins',
    opportunities: 'keys',
    investors: 'people',
    portfolio: 'briefcase',
    risks: 'alert'
  };
  const wanted = {};
  const memo = id => {
    wanted.memo = id;
    show(one('#memo-scene'), MEMOS[id]);
  };
  const note = id => {
    wanted.note = id;
    show(one('#note-scene'), NOTES[id]);
  };
  const market = id => {
    wanted.market = id;
    show(one('#mkt-scene'), TABS[id]);
  };

  /* The cup turns into a phone, and the request flies off when it is sent. */
  const talk = { type: 'Coffee' };
  const contact = change => {
    Object.assign(talk, change);
    one('#contact-scene')?._paper?.wake();
  };

  /** The object next to a calculator follows its numbers. */
  const goals = {};
  function set(name, state) {
    goals[name] = state;
    const s = one(`[data-paper="${name}"]`)?._paper;
    if (s) {
      Object.assign(s.state, state);
      s.wake();
    }
  }

  /** Turn the globe by hand. */
  function spin(host) {
    if (!host) return;
    let from = null;
    const state = host._paper?.state;
    if (!state) return;
    host.addEventListener('pointerdown', e => {
      from = { x: e.clientX, spin: state.spin || 0 };
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove', e => {
      if (from) {
        state.spin = from.spin + (e.clientX - from.x) * 0.45;
        host._paper?.wake();
      }
    });
    for (const type of ['pointerup', 'pointercancel'])
      host.addEventListener(type, () => {
        from = null;
      });
  }

  /** Each conviction is one sheet of the star. Pointing at its tab lifts that sheet. */
  function star() {
    const host = one('.beliefs-star'),
      s = host?._paper;
    if (!s) return;
    all('#beliefs-toc button').forEach((b, i) => {
      const on = v => () => {
        s.state.on = v ? i : null;
        s.wake();
      };
      b.addEventListener('pointerenter', on(true));
      b.addEventListener('focus', on(true));
      b.addEventListener('pointerleave', on(false));
      b.addEventListener('blur', on(false));
    });
  }

  /** The corner of a logo sticker stays folded after a click. */
  function stickers() {
    for (const s of all('.cv-sticker')) {
      s.setAttribute('aria-pressed', 'false');
      s.addEventListener('click', () => s.setAttribute('aria-pressed', String(s.getAttribute('aria-pressed') !== 'true')));
    }
  }

  /** Tells the CV tabs when they hang from the header. */
  function hang() {
    const nav = one('.cv-index');
    if (!nav) return;
    let eye;
    const watch = () => {
      eye?.disconnect();
      const h = one('header').offsetHeight;
      eye = new IntersectionObserver(([e]) => nav.classList.toggle('hangs', e.boundingClientRect.top < h + 1), {
        threshold: [0, 1],
        rootMargin: `${-h - 1}px 0px 0px`
      });
      eye.observe(nav);
    };
    watch();
    matchMedia('(max-width: 640px)').addEventListener('change', watch);
  }

  /** In a report, the crane sits in the contents next to the chapter being read. */
  function reading() {
    const list = one('.contents');
    if (!list) return;
    const bird = document.createElement('i');
    bird.className = 'reader';
    bird.setAttribute('aria-hidden', 'true');
    list.prepend(bird);
    const land = () => {
      const a = one('.contents [aria-current]');
      if (a) list.style.setProperty('--y', a.offsetTop + a.offsetHeight / 2 + 'px');
    };
    new MutationObserver(land).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    addEventListener('resize', land);
    document.fonts?.ready.then(land);
    land();
  }

  function start() {
    const sea = one('footer .ascii-ocean');
    if (sea) sea.dataset.paper = 'sea';
    Paper.scan();
    for (const name in goals) set(name, goals[name]);
    open();
    stickers();
    star();
    hang();
    reading();
    spin(one('.market-globe'));
    const form = one('#contact-scene');
    if (form) {
      form.dataset.paper = 'contact';
      Paper.mount(form, 'contact', talk);
    }
    if (wanted.memo) memo(wanted.memo);
    if (wanted.note) note(wanted.note);
    if (wanted.market) market(wanted.market);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') window.MarketDashboard?.closeModal();
    });
  }
  window.Site = {
    show,
    open,
    memo,
    note,
    market,
    contact,
    set,
    scan: at => {
      Paper.scan(at);
      open(at);
    }
  };
  // After the page scripts have written their part.
  if (document.readyState === 'complete') start();
  else document.addEventListener('DOMContentLoaded', start);
})();
