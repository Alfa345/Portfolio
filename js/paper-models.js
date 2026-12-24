/* Paper models: what gets folded, and the scenes on the pages.
   White paper is the world, and the one red crane is the idea being followed through it. */
(() => {
  'use strict';
  const {
    scenes,
    net,
    shape,
    geometry: { clamp, mix, ease, rad, sub, add, dot, cross, unit, mul, put, turn, move, size, at }
  } = window.Paper;
  const PAPER = 0,
    RED = 1,
    BLUE = 2,
    INK = 3,
    GREY = 4,
    SKY = 5,
    ROSE = 6,
    SAND = 7,
    WINE = 8,
    WAVE = 10,
    DEEP = 11;
  const TAU = Math.PI * 2,
    wave = (t, s = 1) => Math.sin((t * TAU) / s);

  /* ---------- The crane ---------- */
  const DATA = window.PAPER_CRANE,
    bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
    short = s => new Int16Array(bytes(s).buffer);
  let baked;
  function crane({ c = RED, b = PAPER } = {}) {
    baked ||= {
      sheet: short(DATA.sheet),
      faces: bytes(DATA.faces),
      layers: short(DATA.layers),
      creases: short(DATA.creases),
      moves: short(DATA.moves)
    };
    const { sheet, faces, layers, creases, moves } = baked,
      n = sheet.length / 2,
      m = faces.length,
      K = DATA.poses,
      segs = [],
      P = new Float32Array(n * 3);
    for (let i = 0; i < creases.length; i += 3) segs.push([creases[i], creases[i + 1], creases[i + 2]]);
    const g = shape(m, [...faces.keys()], Array(m / 3).fill(c), Array(m / 3).fill(b), segs),
      v = (k, i) => moves[k * n * 3 + i];
    for (let i = 0; i < m; i++) {
      g.uv[i * 2] = sheet[faces[i] * 2] / 16000;
      g.uv[i * 2 + 1] = sheet[faces[i] * 2 + 1] / 16000;
    }
    /** p folds the square into the bird; beat, from -1 to 1, moves the wings once it is one. */
    g.pose = (p, beat = 0) => {
      const f = clamp(p) * (K - 1),
        i = Math.min(K - 2, Math.floor(f)),
        u = f - i,
        k = clamp((p - 0.9) * 10),
        w = clamp(beat, -1, 1) * 2 + 2,
        j = Math.min(3, Math.floor(w)),
        q = w - j,
        shut = ease((p - 0.5) / 0.22);
      g.low = 9;
      g.top = -9;
      for (let a = 0; a < n * 3; a++) {
        const p0 = v(Math.max(0, i - 1), a),
          p1 = v(i, a),
          p2 = v(i + 1, a),
          p3 = v(Math.min(K - 1, i + 2), a);
        let x = p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
        if (k > 0) x = mix(x, mix(v(K + j, a), v(K + j + 1, a), q), k);
        P[a] = x / 16000;
      }
      // Folded paper is stacked: each layer sits a hair outside the one below it.
      for (let a = 0; a < m; a++) {
        const o = faces[a] * 3,
          l = ((a / 3) | 0) * 2;
        g.pts[a * 3] = P[o];
        g.pts[a * 3 + 1] = P[o + 1];
        g.pts[a * 3 + 2] = P[o + 2] * mix(1, layers[l] / 100, shut) + (layers[l + 1] / 10000) * shut;
        g.low = Math.min(g.low, P[o + 1]);
        if (Math.abs(P[o]) < 0.14 && Math.abs(P[o + 2]) < 0.08) g.top = Math.max(g.top, P[o + 1]);
      }
      g.fold = p;
      g.tint = ease((p - 0.56) / 0.3);
    };
    g.pose(0);
    return g;
  }

  /** The sheet starts white side up, closes with its red side out, and turns over on the way. */
  scenes.crane = state => {
    const g = crane(),
      part = { g },
      cam = { w: 2.2, h: 1.7, yaw: 34, pitch: 16, fov: 18, look: [0, 0.4, 0] };
    return {
      parts: [part],
      cam,
      ball: { c: [0, 0.5, 0], r: 1.75 },
      time: 5.2,
      pose: s => {
        const p = state.t ?? s.t,
          over = ease((p - 0.3) / 0.4),
          open = ease((p - 0.62) / 0.38),
          up = Math.sin(Math.PI * clamp(p / 0.92)) * 0.16;
        g.pose(p, p >= 1 ? wave(s.time, 3.4) * 0.55 : 0);
        const R = turn([1, 0, 0], Math.PI * (1 - over));
        let low = 9,
          high = -9;
        for (let i = 0; i < g.pts.length; i += 3) {
          const y = R[3] * g.pts[i] + R[4] * g.pts[i + 1] + R[5] * g.pts[i + 2];
          low = Math.min(low, y);
          high = Math.max(high, y);
        }
        part.m = mul(move(0, 0.004 + up - low, 0), R);
        cam.now = {
          w: mix(3, 2.2, open),
          h: mix(3, 1.7, open),
          yaw: mix(45, 34, open),
          pitch: mix(86, 16, ease(p / 0.7)),
          look: [0, mix((high - low) / 2 + up, 0.4, open), 0]
        };
      },
      alive: () => state.t == null
    };
  };

  /* ---------- Shapes: each returns faces for net(), outside colour c, inside colour b ---------- */
  const ccw = P =>
    P.reduce((s, [x, y], i) => {
      const [u, v] = P[(i + 1) % P.length];
      return s + x * v - u * y;
    }, 0) > 0
      ? P
      : [...P].reverse();
  const win = (t, a, b) => clamp((t - a) / (b - a));
  /** A flat outline (x, y) given thickness along z. Its walls hang on the back, the front closes last. */
  function plate(P, z0, z1, { c = PAPER, b = BLUE, wall = c, marks = [], back = [], lid = 0, chain } = {}) {
    P = ccw(P);
    const n = P.length,
      f = [{ p: [...P].reverse().map(([x, y]) => [x, y, z0]), c, b, marks: back }];
    P.forEach((a, i) => {
      const e = P[(i + 1) % n];
      f.push({
        p: [
          [...a, z0],
          [...e, z0],
          [...e, z1],
          [...a, z1]
        ],
        c: wall,
        b,
        up: chain && i ? i : 0
      });
    });
    f.push({ p: P.map(([x, y]) => [x, y, z1]), c, b, up: lid + 1, marks });
    return f;
  }
  /** An outline on the floor (x, z) raised to a height. */
  function block(P, y0, y1, { c = PAPER, b = BLUE, wall = c, top = true, lid = 0, marks = {} } = {}) {
    P = ccw(P.map(([x, z]) => [z, x])).map(([z, x]) => [x, z]);
    const n = P.length,
      f = [{ p: [...P].reverse().map(([x, z]) => [x, y0, z]), c, b, marks: marks.base }];
    P.forEach((a, i) => {
      const e = P[(i + 1) % n];
      f.push({
        p: [
          [a[0], y0, a[1]],
          [e[0], y0, e[1]],
          [e[0], y1, e[1]],
          [a[0], y1, a[1]]
        ],
        c: wall,
        b,
        up: 0,
        marks: marks[i]
      });
    });
    if (top) f.push({ p: P.map(([x, z]) => [x, y1, z]), c, b, up: lid + 1, marks: marks.top });
    return f;
  }
  const box = (w, h, d, o = {}) =>
    block(
      [
        [w / 2, d / 2],
        [w / 2, -d / 2],
        [-w / 2, -d / 2],
        [-w / 2, d / 2]
      ],
      o.y || 0,
      (o.y || 0) + h,
      o
    ); // walls: 0 right, 1 back, 2 left, 3 front
  /** A round body in n flat sides that open like petals from its base. Profile: [radius, height] from the bottom. */
  function turned(R, n = 10, { c = PAPER, b = BLUE, top = false, tint = () => c, phase = 0.5 } = {}) {
    const p = (r, y, i) => {
        const a = ((i + phase) / n) * TAU;
        return [Math.sin(a) * r, y, Math.cos(a) * r];
      },
      f = [{ p: Array.from({ length: n }, (_, i) => p(R[0][0], R[0][1], n - i)), c, b }];
    for (let i = 0; i < n; i++)
      for (let k = 0; k < R.length - 1; k++) {
        const [r0, y0] = R[k],
          [r1, y1] = R[k + 1],
          q = [p(r0, y0, i), p(r0, y0, i + 1), ...(r1 > 0.001 ? [p(r1, y1, i + 1), p(r1, y1, i)] : [[0, y1, 0]])];
        f.push({ p: q, c: tint(k, i), b, up: k ? f.length - 1 : 0 });
      }
    const [r, y] = R.at(-1);
    if (top && r > 0.001) f.push({ p: Array.from({ length: n }, (_, i) => p(r, y, i)), c: tint(R.length - 1, 0), b, up: R.length - 1 });
    return f;
  }
  /** A band of panels that follows a line (x, y), w wide along z. */
  const band = (L, w, { c = PAPER, b = BLUE, from = 0, z = 0 } = {}) =>
    L.slice(1).map((e, i) => {
      const a = L[i];
      return {
        p: [
          [a[0], a[1], z + w / 2],
          [e[0], e[1], z + w / 2],
          [e[0], e[1], z - w / 2],
          [a[0], a[1], z - w / 2]
        ],
        c: Array.isArray(c) ? c[i % c.length] : c,
        b,
        up: i === from ? null : i < from ? i + 1 : i - 1
      };
    });
  /** Pictures printed on a face, in the plane of the face. */
  const rect = (x, y, w, h, z) => [
    [x, y, z],
    [x + w, y, z],
    [x + w, y + h, z],
    [x, y + h, z]
  ];
  const plus = (x, y, r, k, z) =>
    [
      [x - k, y - r],
      [x + k, y - r],
      [x + k, y - k],
      [x + r, y - k],
      [x + r, y + k],
      [x + k, y + k],
      [x + k, y + r],
      [x - k, y + r],
      [x - k, y + k],
      [x - r, y + k],
      [x - r, y - k],
      [x - k, y - k]
    ].map(p => (z == null ? p : [...p, z]));
  /** Thread, wire and drawn lines: pts is refilled by the scene. */
  function thread(n, width = 1, loop = false) {
    const g = shape(
      n,
      [],
      [],
      [],
      Array.from({ length: loop ? n : n - 1 }, (_, i) => [i, (i + 1) % n, 3, width])
    );
    g.set = f => {
      for (let i = 0; i < n; i++) g.pts.set(f(i / (n - 1), i), i * 3);
    };
    return g;
  }

  /** An outline with a hole: both outlines have the same number of points. */
  function frame(O, N, z0, z1, { c = PAPER, b = BLUE, wall = c } = {}) {
    const n = O.length,
      f = [],
      q = (a, z) => [...a, z];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      f.push({ p: [q(O[j], z0), q(O[i], z0), q(N[i], z0), q(N[j], z0)], c, b, up: i ? i - 1 : null });
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      f.push(
        { p: [q(O[i], z0), q(O[j], z0), q(O[j], z1), q(O[i], z1)], c: wall, b, up: i },
        { p: [q(N[j], z0), q(N[i], z0), q(N[i], z1), q(N[j], z1)], c: wall, b, up: i },
        { p: [q(O[i], z1), q(O[j], z1), q(N[j], z1), q(N[i], z1)], c, b, up: n + i * 3 }
      );
    }
    return f;
  }
  const circle = (x, y, r, n = 16, k = 1, turn = 0.5) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + turn) / n) * TAU;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r * k];
    });
  /** A folding screen that stands on the floor along a line (x, z). */
  const screen = (L, h, { c = PAPER, b = BLUE, from = 0, marks = () => [] } = {}) =>
    L.slice(1).map((e, i) => {
      const a = L[i];
      return {
        p: [
          [a[0], 0, a[1]],
          [e[0], 0, e[1]],
          [e[0], h, e[1]],
          [a[0], h, a[1]]
        ],
        c: Array.isArray(c) ? c[i % c.length] : c,
        b,
        marks: marks(i),
        up: i === from ? null : i < from ? i + 1 : i - 1
      };
    });
  const card = (p, c = PAPER, b = c, marks) => [{ p, c, b, marks }];
  /** Any closed shape: every face finds the neighbour it hangs on. */
  function auto(f, root = 0) {
    const key = p => p.map(x => Math.round(x * 1e4)).join(),
      name = (q, j) => [key(q.p[j]), key(q.p[(j + 1) % q.p.length])].sort().join('|'),
      E = new Map(),
      seen = new Set([root]),
      line = [root];
    f.forEach((q, i) =>
      q.p.forEach((_, j) => {
        const k = name(q, j);
        E.has(k) ? E.get(k).push(i) : E.set(k, [i]);
      })
    );
    f[root].up = null;
    for (const i of line)
      f[i].p.forEach((_, j) => {
        for (const k of E.get(name(f[i], j)))
          if (!seen.has(k)) {
            seen.add(k);
            f[k].up = i;
            line.push(k);
          }
      });
    return f;
  }
  /** Printed things: window panes, lines of text. */
  const panes = (x, y, w, h, cols, rows, z, c = BLUE, gap = 0.38) =>
    Array.from({ length: cols * rows }, (_, i) => ({
      q: rect(
        x + (((i % cols) + gap / 2) * w) / cols,
        y + ((((i / cols) | 0) + gap / 2) * h) / rows,
        (w / cols) * (1 - gap),
        (h / rows) * (1 - gap),
        z
      ),
      c
    }));
  const text = (x, y, w, n, step, z, c = GREY, h = 0.03) =>
    Array.from({ length: n }, (_, i) => ({ q: rect(x, y - i * step, w * (i === n - 1 ? 0.55 : i % 3 === 1 ? 0.86 : 1), h, z), c }));
  const dashes = P => {
    const g = shape(
      P.length,
      [],
      [],
      [],
      P.map((_, i) => [i, (i + 1) % P.length, 2, 1])
    );
    P.forEach((p, i) => g.pts.set(p, i * 3));
    g.fold = 0;
    return { g };
  };
  const lines = (P, w = 1) => {
    const g = thread(P.length, w);
    g.set((_, i) => P[i]);
    return { g };
  };

  /* ---------- Small helpers for scenes ---------- */
  /** One object with its own moment to fold. lay turns a standing object up from the table while it closes. */
  function thing(faces, { from = 0, to = 0.75, pos = [0, 0, 0], y = 0, s = 1, lay = false, span, order, x = 0, z = 0 } = {}) {
    const g = net(faces, { span, order }),
      part = { g, pos, y, s, x, z };
    part.pose = t => {
      const p = win(t, from, to);
      g.pose(p);
      const h = at(part.pos, { y: part.y, s: part.s, x: part.x, z: part.z });
      part.m = lay ? mul(h, turn([1, 0, 0], (-Math.PI / 2) * (1 - ease(win(p, 0.25, 1))))) : h;
      part.hide = p <= 0 && from > 0;
    };
    part.pose(0);
    return part;
  }
  /** The idea. It folds itself wherever it is needed. */
  function bird(pos, { s = 0.4, y = 0, from = 0.4, to = 1, beat = 0.5, x = 0, z = 0, rate = 3.4, hang = false } = {}) {
    const g = crane(),
      part = { g, pos, y, s, x, z };
    part.pose = (t, time = 0) => {
      const p = win(t, from, to);
      g.pose(p, p >= 1 ? wave(time + pos[0], rate) * beat : 0);
      part.hide = p <= 0;
      part.m = mul(at(part.pos, { y: part.y, s: part.s * ease(p * 4), x: part.x, z: part.z }), move(0, hang ? -g.top : -g.low, 0));
    };
    part.pose(0);
    return part;
  }
  /** A scene from parts. extra(s, t) runs after the parts are posed. */
  const scene = (parts, cam, o = {}) => ({
    parts,
    cam: { fov: 18, pitch: 20, yaw: 25, ...cam },
    time: 2.6,
    ...o,
    pose: s => {
      const t = o.t ? o.t(s) : (s.state.t ?? s.t);
      o.before?.(s, t);
      parts.forEach(p => p.pose?.(t, s.time));
      o.extra?.(s, t);
    },
    alive: o.alive || (s => !!o.live && s.state.t == null)
  });

  /* ---------- Home: five paragraphs ---------- */
  // The cross that sits between the two letters of the logo, with a heartbeat across it.
  scenes.cross = () => {
    const a = 0.29,
      L = 0.86,
      beat = [
        [-0.86, 0.84],
        [-0.36, 0.84],
        [-0.24, 1.02],
        [-0.06, 0.42],
        [0.14, 1.34],
        [0.28, 0.7],
        [0.36, 0.84],
        [0.86, 0.84]
      ],
      w = 0.032,
      side = beat.map((p, i) => {
        const a = beat[Math.max(0, i - 1)],
          b = beat[Math.min(beat.length - 1, i + 1)],
          u = unit([p[0] - a[0], p[1] - a[1], 0]),
          v = unit([b[0] - p[0], b[1] - p[1], 0]),
          n = unit(add(i ? u : v, i < beat.length - 1 ? v : u)),
          k = w / Math.max(0.35, Math.abs(dot(n, i ? u : v)));
        return [-n[1] * k, n[0] * k];
      }),
      up = beat.map(([x, y], i) => [x + side[i][0], y + side[i][1], 0.3]),
      low = beat.map(([x, y], i) => [x - side[i][0], y - side[i][1], 0.3]);
    const pulse = beat.slice(1).map((_, i) => ({ q: [low[i], low[i + 1], up[i + 1], up[i]], c: BLUE }));
    return scene(
      [
        thing(plate(plus(0, L, L, a), -0.3, 0.3, { marks: pulse, lid: 6 }), { lay: true, to: 0.72 }),
        bird([0.62, 1.15, 0.16], { s: 0.42, y: -34, from: 0.42 })
      ],
      { w: 2.5, h: 2.35, yaw: -28, pitch: 16, look: [0.05, 0.98, 0] }
    );
  };
  // There is always room to get better.
  scenes.stairs = () => {
    const n = 5,
      r = 0.27,
      d = 0.34,
      P = [[0, 0]];
    for (let i = 0; i < n; i++) P.push([i * d, (i + 1) * r], [(i + 1) * d, (i + 1) * r]);
    P.push([n * d, 0]);
    const c = bird([0, 0, 0], { s: 0.42, from: 0.3, to: 0.7 });
    return scene(
      [
        thing(
          plate(
            P.map(([x, y]) => [x - (n * d) / 2, y]),
            -0.45,
            0.45,
            { chain: true, lid: 10 }
          ),
          { to: 0.62, span: 0.3 }
        ),
        c
      ],
      { w: 2.6, h: 2.5, yaw: -32, pitch: 22, look: [0, 0.87, 0] },
      {
        time: 4,
        before: (s, t) => {
          const k = win(t, 0.55, 1) * (n - 1),
            i = Math.min(n - 2, Math.floor(k)),
            u = ease(k - i);
          c.pos = [(i + u + 0.5) * d - (n * d) / 2, (i + 1 + u) * r + Math.sin(Math.PI * clamp(k - i)) * 0.22 * (k < n - 1 ? 1 : 0), 0];
        }
      }
    );
  };
  // Four strips that meet: technology, medicine, business models, market trends.
  scenes.weave = () => {
    const strip = (c, b, high) =>
        net(
          band(
            [
              [-1.5, 0.02],
              [-0.8, 0.02],
              [-0.58, high[0]],
              [-0.06, high[0]],
              [0.06, high[1]],
              [0.58, high[1]],
              [0.8, 0.02],
              [1.5, 0.02]
            ],
            0.42,
            { c, b, from: 3 }
          )
        ),
      up = 0.15,
      lo = 0.02;
    const list = [
      [strip(PAPER, GREY, [up, lo]), 0, -0.31, 0],
      [strip(SKY, PAPER, [lo, up]), 0, 0.31, 0],
      [strip(BLUE, PAPER, [up, lo]), 90, -0.31, 0],
      [strip(GREY, PAPER, [lo, up]), 90, 0.31, 0]
    ].map(([g, y, side], i) => {
      const part = { g };
      part.pose = t => {
        const e = ease(win(t, i * 0.09, 0.5 + i * 0.09));
        g.pose(1);
        g.fold = 0.8;
        part.m = mul(turn([0, 1, 0], y * rad), move((i % 2 ? 1 : -1) * (1 - e) * 2.6, (1 - e) * 0.5, side));
        part.hide = e <= 0;
      };
      return part;
    });
    return scene([...list, bird([0, 0.14, 0], { s: 0.52, y: 20, from: 0.45 })], {
      w: 3.05,
      h: 2.5,
      yaw: 30,
      pitch: 40,
      look: [0, 0.12, 0]
    });
  };
  // A map in the Miura fold, the fold made for maps. The way from the US to Paris, one country at a time.
  const PLACES = [
    [-98, 39],
    [138, 36.5],
    [127.8, 36.4],
    [14.4, 50.1],
    [2.35, 48.9]
  ];
  scenes.map = () => {
    const m = 10,
      n = 5,
      W = 3.2,
      H = 1.62,
      b = W / m,
      a = H / n,
      g = 82 * rad,
      cols = m + 1,
      rows = n + 1,
      tris = [],
      f = [],
      segs = [],
      id = (i, j) => j * cols + i,
      k = shape(cols * rows, tris, f, [], segs);
    k.back = [];
    k.globe = [];
    const bl = b / Math.sin(g),
      off = bl * Math.cos(g);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const y = j * a + (j && j < n ? (i % 2 ? off : 0) - off / 2 : 0);
        k.uv[id(i, j) * 2] = i * b;
        k.uv[id(i, j) * 2 + 1] = y;
        k.globe.push([(i / m) * 0.97 + 0.015, 1 - ((y / H) * 0.745 + 0.195), 2]);
        if (i < m) segs.push([id(i, j), id(i + 1, j), j && j < n ? 1 + ((i + j) % 2) : 0]);
        if (j < n) segs.push([id(i, j), id(i, j + 1), i && i < m ? 1 + (i % 2) : 0]);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < m; i++) {
        const q = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)];
        tris.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        f.push(PAPER, PAPER);
        k.back.push(BLUE, BLUE);
      }
    let S, V, L, h;
    const spot = (i, j) => {
      const len = k.uv[id(i, j) * 2 + 1] - (j ? 0 : 0),
        jj = clamp(j, 1, n - 1),
        rest = (j === 0 ? -k.uv[id(i, 1) * 2 + 1] : j === n ? H - k.uv[id(i, n - 1) * 2 + 1] : 0) / a;
      return [
        (i - m / 2) * S,
        (jj % 2 ? h : 0) + (j === 0 ? -1 : 1) * Math.abs(rest) * (j === 0 ? (1 % 2 ? h : -h) : (n - 1) % 2 ? -h : h),
        -((jj - n / 2) * L + (i % 2 ? V : 0) - V / 2 + rest * L)
      ];
    };
    k.pose = t => {
      const th = mix(84, 24, ease(t)) * rad,
        c = Math.cos(th),
        tg = Math.tan(g),
        q = Math.sqrt(1 + c * c * tg * tg);
      S = (bl * c * tg) / q;
      V = bl / q;
      L = a * Math.sqrt(1 - (Math.sin(th) * Math.sin(g)) ** 2);
      h = a * Math.sin(th) * Math.sin(g);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) k.pts.set(spot(i, j), id(i, j) * 3);
      k.fold = 0.55;
    };
    const lift = ([lon, lat]) => {
      const u = (((lon + 180) / 360 - 0.015) / 0.97) * m,
        v = ((1 - (90 - lat) / 180 - 0.195) / 0.745) * n,
        i = clamp(Math.floor(u), 0, m - 1),
        j = clamp(Math.floor(v), 0, n - 1),
        P = (x, y) => {
          const o = id(x, y) * 3;
          return [k.pts[o], k.pts[o + 1], k.pts[o + 2]];
        },
        x = u - i,
        y = v - j,
        A = P(i, j),
        B = P(i + 1, j),
        C = P(i, j + 1),
        D = P(i + 1, j + 1);
      return A.map((_, q) => mix(mix(A[q], B[q], x), mix(C[q], D[q], x), y));
    };
    const N = 72,
      way = { g: thread(N, 1.5) },
      c = bird([0, 0, 0], { s: 0.38, from: 0.3, to: 0.55, rate: 1.5 }),
      pins = PLACES.map((p, i) => {
        const q = thing(
          turned(
            [
              [0.004, 0],
              [0.07, 0.19],
              [0.07, 0.25],
              [0.002, 0.3]
            ],
            6,
            { c: BLUE, b: BLUE }
          ),
          { from: 0.2 + i * 0.02, to: 0.45 }
        );
        q.at = p;
        return q;
      });
    const path = u => {
      const x = clamp(u) * 4,
        i = Math.min(3, Math.floor(x)),
        e = x - i,
        A = lift(PLACES[i]),
        B = lift(PLACES[i + 1]),
        far = Math.hypot(B[0] - A[0], B[2] - A[2]);
      return [mix(A[0], B[0], e), mix(A[1], B[1], e) + 0.1 + Math.sin(Math.PI * e) * far * 0.22, mix(A[2], B[2], e)];
    };
    const sheet = { g: k, pose: t => k.pose(win(t, 0, 0.4)) };
    return scene(
      [sheet, way, ...pins, c],
      { w: 3.35, h: 2.1, yaw: -12, pitch: 47, look: [0, 0.12, 0.05], fov: 20 },
      {
        globe: true,
        time: 7,
        before: (s, t) => {
          sheet.pose(t);
          pins.forEach(p => {
            p.pos = lift(p.at);
          });
          const u = ease(win(t, 0.5, 1)),
            e = clamp((u * 4) % 1),
            q = path(u),
            r = path(Math.min(1, u + 0.01)),
            d = path(Math.max(0, u - 0.01));
          c.pos = add(q, [0, 0.02, 0]);
          c.y = Math.atan2(-(r[2] - d[2]), r[0] - d[0]) / rad;
          way.g.set(x => path(Math.min(u, x)));
          way.hide = u <= 0;
        }
      }
    );
  };
  // Out of the lab.
  scenes.flask = () => {
    const c = bird([0, 0, 0], { s: 0.56, y: -24, from: 0.4, to: 0.8 });
    return scene(
      [
        thing(
          turned(
            [
              [0.62, 0],
              [0.66, 0.07],
              [0.19, 0.98],
              [0.19, 1.3],
              [0.25, 1.36]
            ],
            10,
            { tint: k => (k === 1 ? PAPER : PAPER) }
          ),
          { to: 0.6 }
        ),
        c
      ],
      { w: 2.4, h: 2.6, yaw: 18, pitch: 17, look: [0.1, 1.1, 0] },
      {
        time: 3.4,
        before: (s, t) => {
          const e = ease(win(t, 0.62, 1));
          c.pos = [mix(0, 0.3, e), mix(0.95, 1.62, e) + (t >= 1 ? wave(s.time, 3.4) * 0.03 : 0), 0];
          c.z = 14 * e;
        }
      }
    );
  };

  /* ---------- Beliefs ---------- */
  /** A clinic with a cross on its roof, or a lab with a flask on it. */
  function building(
    pos,
    { w = 0.9, h = 0.8, d = 0.6, cols = 3, rows = 2, lit = BLUE, sign = 'cross', side = 0, from = 0, to = 0.5, y = 0, c = PAPER } = {}
  ) {
    const z = d / 2,
      door = { q: rect(-0.075, 0, 0.15, 0.2, z), c: lit === GREY ? GREY : INK },
      body = thing(
        box(w, h, d, {
          c,
          marks: {
            3: [...panes(-w / 2 + 0.06, 0.26, w - 0.12, h - 0.32, cols, rows, z, lit), door],
            0: Array.from({ length: rows }, (_, i) => ({
              q: [
                [w / 2, 0.26 + ((i + 0.2) * (h - 0.32)) / rows, 0.16],
                [w / 2, 0.26 + ((i + 0.2) * (h - 0.32)) / rows, -0.16],
                [w / 2, 0.26 + ((i + 0.8) * (h - 0.32)) / rows, -0.16],
                [w / 2, 0.26 + ((i + 0.8) * (h - 0.32)) / rows, 0.16]
              ],
              c: lit
            }))
          }
        }),
        { pos, y, from, to }
      );
    const top = add(pos, [side, h, 0]),
      top2 =
        sign === 'cross'
          ? thing(plate(plus(0, 0.17, 0.16, 0.055), -0.04, 0.04, { c: BLUE, b: PAPER, lid: 6 }), {
              pos: top,
              y,
              from: to - 0.1,
              to: to + 0.2,
              lay: true
            })
          : thing(
              turned(
                [
                  [0.12, 0],
                  [0.13, 0.02],
                  [0.035, 0.22],
                  [0.035, 0.3],
                  [0.05, 0.32]
                ],
                8,
                { c: BLUE, b: PAPER }
              ),
              { pos: top, from: to - 0.1, to: to + 0.2 }
            );
    return [body, top2];
  }
  // 01. Between the lab and the clinic.
  scenes.bridge = () => {
    const X = 0.74,
      Y = 0.54,
      n = 10,
      L = Array.from({ length: n + 1 }, (_, i) => {
        const x = ((i / n) * 2 - 1) * X;
        return [x, 0.012 + Y * (1 - (x / X) ** 2)];
      }),
      rail = z =>
        thing(
          [
            ...L.slice(1).map((e, i) => ({
              p: [
                [...L[i], z],
                [...e, z],
                [e[0], e[1] + 0.1, z],
                [L[i][0], L[i][1] + 0.1, z]
              ],
              c: PAPER,
              b: PAPER,
              up: i ? i - 1 : null
            }))
          ],
          { from: 0.3, to: 0.7 }
        ),
      c = bird([0, 0, 0], { s: 0.44, from: 0.4, to: 0.75 });
    return scene(
      [
        ...building([-1.26, 0, 0], { sign: 'flask', cols: 3 }),
        ...building([1.26, 0, 0], { cols: 3 }),
        thing(band(L, 0.46, { c: PAPER, b: SKY, from: 5 }), { from: 0.2, to: 0.62 }),
        rail(0.23),
        rail(-0.23),
        c
      ],
      { w: 3.8, h: 2.1, yaw: -16, pitch: 17, look: [0, 0.62, 0] },
      {
        time: 4.4,
        ball: { c: [0, 0.6, 0], r: 2.4 },
        before: (s, t) => {
          const x = mix(-0.6, 0.16, ease(win(t, 0.68, 1))),
            k = (-2 * Y * x) / X / X;
          c.pos = [x, 0.02 + Y * (1 - (x / X) ** 2), 0];
          c.z = Math.atan(k) / rad;
        }
      }
    );
  };
  // 02. An ecosystem: touch one piece and all of them move.
  scenes.mobile = () => {
    const rod = () => ({ g: thread(2, 2.6) }),
      cord = () => ({ g: thread(2, 1) }),
      R = [rod(), rod(), rod()],
      C = Array.from({ length: 8 }, cord),
      put2 = (p, a, b) => p.g.set(u => add(a, sub(b, a), u));
    const flat = (f, o) => thing(f, { from: 0, to: 0.5, ...o }),
      P = [
        flat(plate(plus(0, -0.24, 0.24, 0.08), -0.05, 0.05, { lid: 6 })),
        flat(plate(circle(0, -0.2, 0.2, 14), -0.035, 0.035, { c: BLUE, b: PAPER })),
        flat(
          plate(
            [
              [-0.2, -0.5],
              [0.2, -0.5],
              [0.2, -0.18],
              [0, 0],
              [-0.2, -0.18]
            ],
            -0.12,
            0.12,
            { c: SKY, b: PAPER }
          )
        ),
        flat(
          turned(
            [
              [0.2, -0.5],
              [0.21, -0.47],
              [0.06, -0.16],
              [0.06, -0.03],
              [0.085, 0]
            ],
            8,
            {}
          )
        ),
        bird([0, 0, 0], { s: 0.56, from: 0.1, to: 0.6, hang: true })
      ];
    return scene(
      [...R, ...C, ...P],
      { w: 2.7, h: 2.35, yaw: 8, pitch: 10, look: [0, 1.62, 0] },
      {
        live: true,
        time: 2.6,
        ball: { c: [0, 1.1, 0], r: 1.9 },
        before: (s, t) => {
          const T = s.time,
            a = 0.25 + wave(T, 19) * 0.5,
            b = -0.3 + wave(T, 13) * 0.5,
            c = 0.35 + wave(T + 3, 16) * 0.5,
            arm = (o, r, q) => [add(o, [Math.cos(q) * r, 0, Math.sin(q) * r]), add(o, [-Math.cos(q) * r, 0, -Math.sin(q) * r])],
            down = (p, d) => add(p, [0, -d, 0]);
          const top = [0, 2.6, 0],
            o = [0, 2.32, 0],
            [r, l] = arm(o, 0.82, a),
            oB = down(l, 0.3),
            oC = down(r, 0.52),
            [b1, b2] = arm(oB, 0.4, b),
            [c1, c2] = arm(oC, 0.34, c),
            ends = [down(b1, 0.3), down(b2, 0.72), down(c1, 0.26), down(c2, 0.5), down(o, 1.12)],
            yaw = [b * 57 + 24, b * 57 - 20, c * 57 - 26, 0, 24 + wave(T, 11) * 16];
          put2(R[0], l, r);
          put2(R[1], b2, b1);
          put2(R[2], c2, c1);
          [
            [top, o],
            [l, oB],
            [r, oC],
            [b1, ends[0]],
            [b2, ends[1]],
            [c1, ends[2]],
            [c2, ends[3]],
            [o, ends[4]]
          ].forEach(([p, q], i) => put2(C[i], p, q));
          P.forEach((p, i) => {
            p.pos = ends[i];
            p.y = -yaw[i];
          });
        }
      }
    );
  };
  // 03. People, hand in hand: one strip of paper, folded and cut once.
  scenes.people = () => {
    const half = [
        [0, 0.3],
        [0.05, 0],
        [0.17, 0],
        [0.145, 0.4],
        [0.14, 0.56],
        [0.25, 0.55],
        [0.25, 0.65],
        [0.1, 0.72],
        [0.05, 0.735],
        [0.09, 0.78],
        [0.105, 0.86],
        [0.07, 0.94],
        [0, 0.97]
      ],
      doll = [
        ...half,
        ...half
          .slice(1, -1)
          .reverse()
          .map(([x, y]) => [-x, y])
      ],
      n = 7,
      m = doll.length,
      T = Paper.geometry.triangulate(
        doll.map(p => [...p, 0]),
        [0, 0, 1]
      ),
      tris = [],
      front = [],
      segs = [];
    for (let i = 0; i < n; i++) {
      T.forEach(t => {
        tris.push(...t.map(k => k + i * m));
        front.push([PAPER, SKY, PAPER, BLUE, PAPER, SKY, PAPER][i]);
      });
      doll.forEach((p, j) => {
        const e = doll[(j + 1) % m],
          joint = Math.abs(p[0]) === 0.25 && p[0] === e[0];
        if (!joint) segs.push([i * m + j, i * m + ((j + 1) % m), 0]);
        else if (p[0] > 0 && i < n - 1) segs.push([i * m + j, i * m + ((j + 1) % m), 1 + (i % 2)]);
      });
    }
    const g = shape(n * m, tris, front, front, segs),
      S = 1.45;
    for (let i = 0; i < n; i++) doll.forEach(([x, y], j) => g.uv.set([x + i * 0.5, y], (i * m + j) * 2));
    const chain = { g };
    let A = 0;
    chain.pose = t => {
      A = mix(87, 27, ease(win(t, 0, 0.7))) * rad;
      for (let i = 0; i < n; i++)
        doll.forEach(([x, y], j) => {
          const s = i % 2 ? 1 : -1;
          g.pts.set([((i - (n - 1) / 2) * 0.5 + x) * Math.cos(A) * S, y * S, x * Math.sin(A) * s * S], (i * m + j) * 3);
        });
      g.fold = 0.7;
    };
    chain.pose(0);
    return scene(
      [chain, bird([0, 0, 0], { s: 0.4, y: 24, from: 0.45 })],
      { w: 5.05, h: 2.2, yaw: 14, pitch: 13, look: [0.14, 0.78, 0] },
      {
        time: 3,
        ball: { c: [0, 0.7, 0], r: 2.6 },
        before: s => {
          s.scene.parts[1].pos = [0, 0.955 * S, 0];
        }
      }
    );
  };
  // 04. One lens for engineering, one for business.
  scenes.glasses = () => {
    const eye = x => [
        [x - 0.4, 0.02],
        [x - 0.3, -0.24],
        [x + 0.28, -0.24],
        [x + 0.4, 0.02],
        [x + 0.37, 0.24],
        [x - 0.37, 0.24]
      ],
      rim = [
        [-1.02, 0.36],
        [-1.02, 0.06],
        [-0.86, -0.34],
        [-0.2, -0.34],
        [-0.09, -0.06],
        [0.09, -0.06],
        [0.2, -0.34],
        [0.86, -0.34],
        [1.02, 0.06],
        [1.02, 0.36]
      ],
      lens = z => [
        { q: eye(-0.53).map(p => [...p, z]), c: RED },
        { q: eye(0.53).map(p => [...p, z]), c: BLUE }
      ];
    const arm = k => ({
      p: (k > 0 ? q => q : q => [...q].reverse())([
        [1.02 * k, 0.1, -0.03],
        [1.0 * k, 0.1, -1.05],
        [0.96 * k, -0.14, -1.34],
        [0.96 * k, -0.02, -1.36],
        [1.0 * k, 0.24, -1.08],
        [1.02 * k, 0.3, -0.03]
      ]),
      c: PAPER,
      b: SKY
    });
    return scene(
      [
        thing(plate(rim, -0.03, 0.03, { marks: lens(0.03), back: lens(-0.03).map(m => ({ ...m, q: [...m.q].reverse() })), lid: 0 }), {
          lay: true,
          pos: [0, 0.36, 0],
          to: 0.6
        }),
        thing([arm(1)], { pos: [0, 0.36, 0], from: 0.35, to: 0.7 }),
        thing([arm(-1)], { pos: [0, 0.36, 0], from: 0.35, to: 0.7 }),
        bird([0, 0.72, 0], { s: 0.44, y: -58, from: 0.45 })
      ],
      { w: 2.9, h: 2, yaw: -30, pitch: 20, look: [0, 0.42, -0.45] },
      { time: 3 }
    );
  };
  // 05. Learning by doing: the same sheet, five times.
  scenes.stages = () => {
    const at5 = [0, 0.36, 0.55, 0.7, 1],
      list = at5.map((p, i) => {
        const g = crane(),
          part = { g };
        part.pose = (t, time) => {
          const k = ease(win(t, i * 0.1, 0.5 + i * 0.125)),
            q = p * k;
          g.pose(q, q >= 1 ? wave(time, 3.4) * 0.5 : 0);
          const over = ease((q - 0.3) / 0.4),
            R = turn([1, 0, 0], Math.PI * (1 - over));
          let low = 9;
          for (let j = 0; j < g.pts.length; j += 3) low = Math.min(low, R[3] * g.pts[j] + R[4] * g.pts[j + 1] + R[5] * g.pts[j + 2]);
          part.m = mul(
            at([(i - 2) * 1.02 + (i === 4 ? 0.08 : 0), 0.004, 0], { s: [0.46, 0.54, 0.86, 0.74, 0.74][i], y: [35, 20, 36, 40, 24][i] }),
            mul(move(0, -low, 0), R)
          );
        };
        part.pose(0, 0);
        return part;
      });
    return scene(list, { w: 5.6, h: 2, yaw: -10, pitch: 40, look: [0, 0.26, 0] }, { time: 4.4, ball: { c: [0, 0.3, 0], r: 2.9 } });
  };

  /* ---------- Market: the globe, and one object for each field note ---------- */
  const onGlobe = (lon, lat, r = 1) => {
    const a = lon * rad,
      b = lat * rad;
    return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
  };
  // Twelve gores, the way printed globes are really made.
  scenes.globe = () => {
    const K = 9,
      ball = thing(
        turned(
          Array.from({ length: K + 1 }, (_, k) => {
            const a = (k / K - 0.5) * Math.PI;
            return [k === K ? 0 : Math.max(0.012, Math.cos(a)), Math.sin(a)];
          }),
          12,
          { b: SKY }
        ),
        { to: 0.5, span: 0.3 }
      ),
      g = ball.g;
    g.globe = g.rest;
    const spin = { g, m: null },
      c = bird([0, 0, 0], { s: 0.34, from: 0.35, to: 0.6, rate: 1.4, beat: 0.8 }),
      pins = [
        [2.35, 47.5],
        [10.4, 51.2]
      ].map(([lon, lat]) => ({
        at: onGlobe(lon, lat),
        ...thing(
          turned(
            [
              [0.004, 0],
              [0.045, 0.13],
              [0.045, 0.17],
              [0.002, 0.2]
            ],
            6,
            { c: BLUE, b: BLUE }
          ),
          { from: 0.42, to: 0.55 }
        )
      }));
    const way = { g: thread(60, 1.3) },
      path = u => onGlobe(-122 + u * 128, 34 + Math.sin(u * Math.PI) * 22 + u * 12, 1.1 + Math.sin(u * Math.PI) * 0.22);
    return scene(
      [spin, way, ...pins, c],
      { w: 2.75, h: 2.6, yaw: 0, pitch: 14, look: [0, 1.12, 0] },
      {
        globe: true,
        time: 6.5,
        ball: { c: [0, 1.05, 0], r: 1.9 },
        before: (s, t) => {
          g.pose(win(t, 0, 0.5));
          const turned2 = mix(170, 16, ease(win(t, 0.3, 0.96))) + (s.state.spin || 0),
            M = mul(
              move(0, 1.03, 0),
              mul(
                turn([1, 0, 0], 0.5 * ease(win(t, 0.3, 0.6))),
                mul(turn([0, 0, 1], -0.14 * ease(win(t, 0.3, 0.6))), turn([0, 1, 0], turned2 * rad))
              )
            );
          spin.m = M;
          const stand = (p, up, ahead) => {
            const y = unit(up),
              x = unit(sub(ahead, [y[0] * dot(ahead, y), y[1] * dot(ahead, y), y[2] * dot(ahead, y)])),
              z = cross(x, y);
            return mul(M, [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2], ...p]);
          };
          pins.forEach(q => {
            const p = win(t, 0.42, 0.55);
            q.g.pose(p);
            q.hide = p <= 0;
            q.m = stand(q.at, q.at, [1, 0, 0]);
            q.pose = null;
          });
          const u = ease(win(t, 0.52, 1)) * 0.8,
            a = path(u),
            b = path(Math.min(1, u + 0.01)),
            d = path(Math.max(0, u - 0.01));
          const at2 = put(M, a),
            go = sub(put(M, b), put(M, d)),
            y = unit(add([0, 1, 0], unit(sub(at2, [0, 1.03, 0])), 0.3)),
            x = unit(sub(go, [y[0] * dot(go, y), y[1] * dot(go, y), y[2] * dot(go, y)])),
            z = cross(x, y);
          c.fly = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2], ...at2];
          way.g.set(x => put(M, path(u * x)));
          way.hide = u <= 0;
          s.pins = pins.map(q => {
            const p = put(
                M,
                q.at.map(v => v * 1.17)
              ),
              n = sub(p, [0, 1.03, 0]);
            return { p, n };
          });
        },
        extra: (s, t) => {
          const tags = s.host.querySelectorAll('[data-pin]');
          s.pins.forEach(({ p, n }, i) => {
            const e = tags[i];
            if (!e) return;
            const [x, y] = Paper.place(s, p);
            e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
            e.style.opacity = t > 0.5 && n[2] > 0.15 ? 1 : 0;
          });
          c.m = mul(c.fly, mul(size(0.42 * ease(win(t, 0.35, 0.6) * 4)), move(0, -c.g.low, 0)));
        }
      }
    );
  };
  // Five convictions: five sheets, each folded once, that only stand because they hold each other.
  scenes.star = () => {
    const R = 1.2,
      r = 0.5,
      y = R * Math.cos(Math.PI / 5),
      p = (k, a, z) => [Math.sin(a) * k, y + Math.cos(a) * k, z],
      mid = [0, y, 0.36];
    const units = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * TAU,
        tip = p(R, a, 0),
        part = thing(
          [
            { p: [mid, tip, p(r, a - TAU / 10, 0)], c: PAPER, b: SKY },
            { p: [mid, p(r, a + TAU / 10, 0), tip], c: BLUE, b: SKY, up: 0 }
          ],
          { from: i * 0.11, to: 0.42 + i * 0.11, span: 1 }
        );
      part.a = a;
      return part;
    });
    return scene(
      [...units, bird([0.03, y + R - 0.02, 0], { s: 0.52, y: -52, from: 0.5 })],
      { w: 3, h: 3.05, yaw: -22, pitch: 10, look: [0, 1.24, 0] },
      {
        alive: s => s.gliding,
        before: (s, t) => {
          const lift = glide(
            s,
            units.map((_, i) => (s.state.on === i ? 1 : 0))
          );
          units.forEach((u, i) => {
            const far = (1 - ease(win(t, i * 0.11, 0.42 + i * 0.11))) * 0.9 + lift[i] * 0.16;
            u.pos = [Math.sin(u.a) * far, Math.cos(u.a) * far, far * 0.7];
          });
        }
      }
    );
  };
  // The second hospital: would they use it?
  scenes.clinics = () =>
    scene(
      [
        ...building([-0.82, 0, 0.1], { w: 1, h: 0.86 }),
        ...building([0.72, 0, -0.1], { w: 1, h: 1.16, rows: 3, lit: GREY, side: -0.26, from: 0.15, to: 0.65 }),
        bird([0.98, 1.16, -0.04], { s: 0.44, y: -44, from: 0.5 })
      ],
      { w: 3, h: 2, yaw: -20, pitch: 20, look: [0, 0.7, 0] }
    );
  // A very large number, and nobody to pay for the follow-up.
  scenes.wallet = () => {
    const H = 0.98,
      X = 0.98,
      Z = 0.5,
      pocket = (k, h, x0, c, lift) => {
        const p = u => [k * X * u, Z * u],
          [a, b] = [p(x0), p(0.94)],
          q = [
            [a[0], 0.05, a[1]],
            [b[0], 0.05, b[1]],
            [b[0], h, b[1]],
            [a[0], h, a[1]]
          ];
        return { q: k > 0 ? [...q].reverse() : q, c, in: true, lift };
      };
    const L = {
        p: [
          [0, 0, 0],
          [-X, 0, Z],
          [-X, H, Z],
          [0, H, 0]
        ],
        c: BLUE,
        b: SKY,
        up: null,
        marks: [pocket(-1, 0.72, 0.06, PAPER, 0.015), pocket(-1, 0.52, 0.06, PAPER, 0.03), pocket(-1, 0.32, 0.06, PAPER, 0.045)]
      },
      R = {
        p: [
          [X, 0, Z],
          [0, 0, 0],
          [0, H, 0],
          [X, H, Z]
        ],
        c: BLUE,
        b: SKY,
        up: 0,
        marks: [pocket(1, 0.6, 0.06, PAPER, 0.018)]
      };
    return scene([thing([L, R], { to: 0.6 }), bird([0.05, 0, 0.84], { s: 0.52, y: -22, from: 0.4 })], {
      w: 2.5,
      h: 1.8,
      yaw: 12,
      pitch: 26,
      look: [0, 0.42, 0.35]
    });
  };
  // A referral with a page missing.
  scenes.referral = () => {
    const page = (n, o) => {
      const L = [
          [0, 0.004],
          [-0.12, 0.42],
          [0.02, 0.84],
          [-0.1, 1.26]
        ],
        f = band(L, 0.96, { c: PAPER, b: PAPER });
      f.forEach((q, i) => {
        q.marks =
          i === 2
            ? [
                { p: rect(0.2, 0.4, 0.1, 0.44).map(p => p.slice(0, 2)), c: BLUE },
                { p: rect(0.08, 0.14, 0.035, 0.7).map(p => p.slice(0, 2)), c: GREY }
              ]
            : Array.from({ length: 4 }, (_, j) => ({
                p: rect(0.06 + j * 0.085, 0.12 + (j === n % 4 ? 0.32 : 0), 0.032, j === n % 4 ? 0.4 : 0.72).map(p => p.slice(0, 2)),
                c: i === 1 && j === 1 ? ROSE : GREY
              }));
      });
      return thing(f, { y: 90, ...o });
    };
    const w = 0.48,
      h = 0.66;
    return scene(
      [
        page(0, { pos: [-1.02, 0, 0] }),
        page(1, { pos: [1.02, 0, 0], from: 0.1, to: 0.85 }),
        dashes([
          [-w + 0.02, 0.006, 0.5],
          [w - 0.02, 0.006, 0.5],
          [w - 0.02, 0.006, 0.5 - h * 1.7],
          [-w + 0.02, 0.006, 0.5 - h * 1.7]
        ]),
        bird([0, 0, 0.02], { s: 0.5, y: -24, from: 0.4 })
      ],
      { w: 3.3, h: 2, yaw: -12, pitch: 28, look: [0, 0.5, 0] }
    );
  };
  // The slides are already sitting in the lab.
  const slide = (z = 0.012) => {
    const blob = (x, y, r, k = 1) =>
        circle(x, y, r, 11, k).map(([a, b], i) => [a + Math.sin(i * 2.4) * r * 0.16, b + Math.cos(i * 3.1) * r * 0.14]),
      print = q => [
        { q: rect(-0.24, 0.76, 0.48, 0.22, q), c: BLUE },
        { q: rect(-0.17, 0.84, 0.34, 0.05, q), c: PAPER, lift: 0.008 },
        { q: blob(0, 0.42, 0.19, 1.25).map(p => [...p, q]), c: ROSE },
        { q: blob(0.05, 0.47, 0.08).map(p => [...p, q]), c: WINE, lift: 0.008 }
      ];
    return plate(
      [
        [-0.27, 0],
        [0.27, 0],
        [0.27, 1.02],
        [-0.27, 1.02]
      ],
      -z,
      z,
      { c: SKY, b: SKY, marks: print(z), back: print(-z).map(m => ({ ...m, q: [...m.q].reverse() })) }
    );
  };
  scenes.slides = () =>
    scene(
      [
        thing(box(1.5, 0.3, 0.76, { top: false }), { to: 0.5 }),
        ...[0, 1, 2, 3, 4].map(i =>
          thing(slide(), {
            pos: [-0.56 + i * 0.28, i === 3 ? 0.34 : 0.02, 0],
            y: 90,
            z: 0,
            from: 0.18 + i * 0.06,
            to: 0.62 + i * 0.06,
            lay: true
          })
        ),
        bird([-0.56, 1, 0], { s: 0.46, y: 14, from: 0.5 })
      ],
      { w: 2.7, h: 2, yaw: 48, pitch: 20, look: [0.02, 0.68, 0.05] }
    );
  // A Paris pilot, a German invoice.
  scenes.invoice = () => {
    const W = 0.92,
      H = 1.16,
      f = [
        {
          p: [
            [W, 0, 0],
            [-W, 0, 0],
            [-W, H, 0],
            [W, H, 0]
          ],
          c: PAPER,
          b: SKY
        },
        {
          p: [
            [-W, 0, 0],
            [0.06, H * 0.5, 0.045],
            [-W, H, 0]
          ],
          c: PAPER,
          b: BLUE,
          up: 0
        },
        {
          p: [
            [W, H, 0],
            [-0.06, H * 0.5, 0.045],
            [W, 0, 0]
          ],
          c: PAPER,
          b: BLUE,
          up: 0
        },
        {
          p: [
            [-W, 0, 0],
            [W, 0, 0],
            [0, H * 0.62, 0.1]
          ],
          c: PAPER,
          b: BLUE,
          up: 0
        },
        {
          p: [
            [-W, H, 0],
            [W, H, 0],
            [0, H * 1.5, -0.3]
          ].reverse(),
          c: PAPER,
          b: BLUE,
          up: 0
        }
      ];
    const bill = thing(
      card(rect(-0.76, 0, 1.52, 1.2, 0), PAPER, PAPER, [
        ...text(-0.62, 1.0, 0.5, 1, 0.1, 0, BLUE, 0.07),
        ...text(-0.62, 0.84, 1.24, 4, 0.09, 0),
        { q: rect(0.2, 0.44, 0.42, 0.07, 0), c: INK }
      ]),
      { from: 0.42, to: 0.45 }
    );
    return scene(
      [thing(f, { to: 0.6, x: -9 }), bill, bird([0.62, 0, 0.5], { s: 0.46, y: -150, from: 0.45 })],
      { w: 2.7, h: 2.2, yaw: -18, pitch: 16, look: [0, 0.82, 0] },
      {
        before: (s, t) => {
          const y = 0.1 + 0.5 * ease(win(t, 0.5, 0.9));
          bill.x = -9;
          bill.pos = [0, y * 0.988, 0.008 - y * 0.156];
        }
      }
    );
  };
  // What travels?
  scenes.suitcase = () => {
    const w = 1.6,
      h = 1.04,
      z = 0.24,
      strap = x => ({ q: rect(x, 0, 0.14, h, z), c: BLUE }),
      side = x => ({
        q: [
          [x, h, z],
          [x + 0.14, h, z],
          [x + 0.14, h, -z],
          [x, h, -z]
        ],
        c: BLUE
      });
    return scene(
      [
        thing(
          box(w, h, z * 2, {
            marks: {
              3: [
                strap(-0.56),
                strap(0.42),
                { q: circle(-0.12, 0.58, 0.2, 16).map(p => [...p, z]), c: SAND },
                { q: plus(-0.12, 0.58, 0.12, 0.04, z), c: BLUE, lift: 0.008 },
                { q: rect(0.1, 0.2, 0.26, 0.17, z), c: ROSE }
              ],
              top: [side(-0.56), side(0.42)]
            }
          }),
          { to: 0.62 }
        ),
        thing(
          band(
            [
              [-0.24, h],
              [-0.2, h + 0.16],
              [0.2, h + 0.16],
              [0.24, h]
            ],
            0.12,
            { c: BLUE, b: PAPER }
          ),
          { from: 0.45, to: 0.75 }
        ),
        bird([0.52, h, 0], { s: 0.44, y: -30, from: 0.45 })
      ],
      { w: 2.6, h: 2.1, yaw: -26, pitch: 20, look: [0, 0.72, 0] }
    );
  };
  // The inventor and the owner.
  const key = (c = PAPER) => [
    frame(circle(0, 1.32, 0.36), circle(0, 1.32, 0.2), -0.07, 0.07, { c }),
    plate(
      [
        [-0.08, 1.0],
        [-0.08, 0],
        [0.08, 0],
        [0.08, 0.07],
        [0.3, 0.07],
        [0.3, 0.2],
        [0.18, 0.2],
        [0.18, 0.29],
        [0.3, 0.29],
        [0.3, 0.42],
        [0.08, 0.42],
        [0.08, 1.0]
      ],
      -0.07,
      0.07,
      { c, lid: 11 }
    )
  ];
  scenes.keys = () => {
    const one = (c, pos, y, z, from) => key(c).map(f => thing(f, { pos, y, z, from, to: from + 0.6 }));
    return scene(
      [
        ...one(PAPER, [-0.5, 0.02, 0.1], 8, 13, 0),
        ...one(BLUE, [0.5, 0.02, -0.12], -12, -13, 0.1),
        bird([-0.8, 1.655, 0.1], { s: 0.46, y: -44, from: 0.45 })
      ],
      { w: 2.6, h: 2.5, yaw: -16, pitch: 14, look: [0, 0.98, 0] }
    );
  };
  // Five years. The question is about year two.
  scenes.five = () => {
    const w = 0.62,
      a = 24 * rad,
      L = Array.from({ length: 6 }, (_, i) => [(i - 2.5) * w * Math.cos(a), i % 2 ? 0.13 : -0.13]),
      H = 1.12,
      dots = i =>
        Array.from({ length: i + 1 }, (_, j) => ({
          p: rect(0.1 + (j % 3) * 0.15, 0.78 - ((j / 3) | 0) * 0.17, 0.1, 0.1).map(p => p.slice(0, 2)),
          c: i === 1 ? BLUE : GREY
        }));
    return scene(
      [
        thing(
          screen(L, H, {
            c: [PAPER, SKY, PAPER, PAPER, PAPER],
            b: BLUE,
            from: 2,
            marks: i => [
              ...dots(i),
              {
                p: [
                  [0.1, 0.12],
                  [0.5, 0.12],
                  [0.5, 0.16],
                  [0.1, 0.16]
                ],
                c: GREY
              },
              {
                p: [
                  [0.1, 0.24],
                  [0.42, 0.24],
                  [0.42, 0.28],
                  [0.1, 0.28]
                ],
                c: GREY
              }
            ]
          }),
          { to: 0.6 }
        ),
        bird([(1 - 2) * w * Math.cos(a), 0, 0.52], { s: 0.5, y: -30, from: 0.4 })
      ],
      { w: 3.4, h: 1.9, yaw: 12, pitch: 20, look: [0, 0.5, 0.1] }
    );
  };

  /* ---------- Sourcing: a call on a paper phone, and eight places ---------- */
  const cupOf = (o = {}) =>
    turned(
      [
        [0.25, 0],
        [0.35, 0.66],
        [0.375, 0.7],
        [0.36, 0.72]
      ],
      14,
      { tint: k => (k === 0 ? PAPER : BLUE), ...o }
    );
  scenes.cups = () => {
    const X = 1.5,
      Y = 0.86,
      N = 40,
      string = { g: thread(N, 1.4) },
      c = bird([0, 0, 0], { s: 0.52, y: -12, from: 0.4 }),
      sag = x => Y - 0.1 * (1 - (x / 1.02) ** 2);
    return scene(
      [
        thing(box(0.72, 0.5, 0.72, { c: SKY, b: PAPER }), { pos: [-X - 0.12, 0, 0], to: 0.4 }),
        thing(box(0.72, 0.5, 0.72, { c: SKY, b: PAPER }), { pos: [X + 0.12, 0, 0], from: 0.05, to: 0.45 }),
        thing(cupOf(), { pos: [-X + 0.3, Y, 0], z: 90, from: 0.15, to: 0.7 }),
        thing(cupOf(), { pos: [X - 0.3, Y, 0], z: -90, from: 0.2, to: 0.75 }),
        string,
        c
      ],
      { w: 4.3, h: 1.9, yaw: -14, pitch: 14, look: [0, 0.66, 0] },
      {
        time: 3.2,
        ball: { c: [0, 0.6, 0], r: 2.5 },
        before: (s, t) => {
          const k = ease(win(t, 0.55, 0.8));
          string.g.set(u => {
            const x = mix(-X + 0.3, X - 0.3, u);
            return [x, sag((x * 1.02) / 1.2) - (1 - k) * 0.3 * (1 - (x / 1.2) ** 2), 0];
          });
          string.hide = k <= 0;
          c.pos = [0, sag(0) - 0.012, 0];
        }
      }
    );
  };
  // PariSanté Campus.
  scenes.campus = () =>
    scene(
      [
        ...building([-0.35, 0, 0], { w: 1.5, h: 0.78, d: 0.7, cols: 5, side: -0.45 }),
        thing(box(0.62, 1.34, 0.7, { c: BLUE, b: PAPER, marks: { 3: panes(-0.25, 0.2, 0.5, 1.04, 2, 4, 0.35, SKY) } }), {
          pos: [0.72, 0, 0],
          from: 0.1,
          to: 0.6
        }),
        bird([0.72, 1.34, 0], { s: 0.46, y: -52, from: 0.45 })
      ],
      { w: 2.7, h: 2.1, yaw: -22, pitch: 20, look: [0, 0.72, 0] }
    );
  // Réseau SATT: a prototype before it has a name.
  const gear = (n, R, r, h, c) => {
    const O = [],
      N = [];
    for (let i = 0; i < n; i++)
      for (const [a, q] of [
        [-0.3, r],
        [-0.17, R],
        [0.17, R],
        [0.3, r]
      ]) {
        const t = ((i + a) / n) * TAU;
        O.push([Math.cos(t) * q, Math.sin(t) * q]);
        N.push([Math.cos(t) * h, Math.sin(t) * h]);
      }
    return frame(O, N, -0.11, 0.11, { c, b: PAPER });
  };
  scenes.gears = () => {
    const a = thing(gear(12, 0.62, 0.5, 0.2, BLUE), { from: 0, to: 0.6, lay: true, span: 0.3 }),
      b = thing(gear(8, 0.44, 0.32, 0.13, PAPER), { from: 0.1, to: 0.7, lay: true, span: 0.3 });
    return scene(
      [a, b, bird([0.55, 1.43, 0], { s: 0.46, y: -52, from: 0.45 })],
      { w: 2.4, h: 2.1, yaw: -20, pitch: 16, look: [0.06, 0.82, 0] },
      {
        time: 3.4,
        before: (s, t) => {
          const k = ease(win(t, 0.55, 1)) * 52.2;
          a.pos = [-0.36, 0.62, 0];
          a.z = k;
          b.pos = [0.55, 0.99, 0];
          b.z = (52.2 - k) * 1.5;
        }
      }
    );
  };
  // Bpifrance and La French Tech: grants, loans and equity are three different piles.
  scenes.coins = () => {
    const coin = (x, i, c, from) =>
      thing(block(circle(0, 0, 0.31, 14), 0, 0.1, { c, b: PAPER, lid: 0 }), {
        pos: [x + Math.sin(i * 2.2) * 0.02, i * 0.104, Math.cos(i * 1.7) * 0.02],
        from,
        to: from + 0.35
      });
    const piles = [
      [-0.78, 2, PAPER],
      [0, 4, SKY],
      [0.78, 7, BLUE]
    ];
    return scene(
      [
        ...piles.flatMap(([x, n, c], k) => Array.from({ length: n }, (_, i) => coin(x, i, c, k * 0.06 + i * 0.06))),
        bird([0.78, 0.728, 0], { s: 0.46, y: -48, from: 0.5 })
      ],
      { w: 2.7, h: 1.8, yaw: -16, pitch: 24, look: [0, 0.46, 0] }
    );
  };
  // Station F: a train hall with three vaults.
  scenes.station = () => {
    const n = 8,
      arch = r =>
        Array.from({ length: n + 1 }, (_, i) => {
          const a = Math.PI * (1 - i / n);
          return [Math.cos(a) * r, 0.3 + Math.sin(a) * r * 0.92];
        }),
      L = [[-0.46, 0.004], ...arch(0.46), [0.46, 0.004]];
    const vault = (x, i) => {
      const f = band(L, 1.9, { c: i === 1 ? SKY : PAPER, b: BLUE, from: 0 });
      f.forEach((q, k) => {
        if (k === 4 || k === 5)
          q.marks = Array.from({ length: 5 }, (_, j) => ({ p: rect(0.05, 0.16 + j * 0.34, 0.09, 0.24).map(p => p.slice(0, 2)), c: BLUE }));
      });
      return thing(f, { pos: [x, 0, 0], from: i * 0.08, to: 0.55 + i * 0.08 });
    };
    return scene([vault(-0.94, 0), vault(0, 1), vault(0.94, 2), bird([0, 0, 1.12], { s: 0.46, y: -8, from: 0.45 })], {
      w: 3.6,
      h: 1.9,
      yaw: 26,
      pitch: 24,
      look: [0, 0.4, 0.1]
    });
  };
  // 50 Partners: who gets invited back?
  scenes.door = () => {
    const O = [
        [-0.56, 0],
        [0.56, 0],
        [0.56, 1.62],
        [-0.56, 1.62]
      ],
      N = [
        [-0.42, 0.012],
        [0.42, 0.012],
        [0.42, 1.48],
        [-0.42, 1.48]
      ],
      leaf = thing(
        box(0.82, 1.44, 0.05, {
          c: BLUE,
          b: PAPER,
          marks: {
            3: [{ q: rect(0.24, 0.66, 0.06, 0.14, 0.025), c: PAPER }],
            1: [{ q: rect(0.24, 0.66, 0.06, 0.14, -0.025).reverse(), c: PAPER }]
          }
        }),
        { from: 0.2, to: 0.6 }
      );
    return scene(
      [thing(frame(O, N, -0.09, 0.09), { lay: true, to: 0.55 }), leaf, bird([0.3, 0, 0.74], { s: 0.5, y: -150, from: 0.45 })],
      { w: 2.4, h: 2.1, yaw: -26, pitch: 16, look: [0.05, 0.78, 0.2] },
      {
        before: (s, t) => {
          const a = mix(0, 62, ease(win(t, 0.6, 1)));
          leaf.y = -a;
          leaf.pos = [-0.41 + 0.41 * Math.cos(a * rad), 0.02, 0.41 * Math.sin(a * rad)];
        }
      }
    );
  };
  // EIT Health: from the home clinic to a partner abroad.
  const dart = () => {
    const N = [0.98, 0.1, 0],
      A = [-0.86, 0.2, 0.6],
      B = [-0.86, 0.16, 0.06],
      K = [-0.86, -0.16, 0],
      m = p => [p[0], p[1], -p[2]];
    return auto(
      [
        { p: [N, B, A], c: PAPER, b: SKY },
        { p: [N, K, B], c: PAPER, b: SKY },
        { p: [N, m(B), K], c: PAPER, b: SKY },
        { p: [N, m(A), m(B)], c: PAPER, b: SKY }
      ],
      0
    );
  };
  scenes.plane = () => {
    const p = thing(dart(), { to: 0.5 }),
      c = bird([0, 0, 0], { s: 0.3, y: 0, from: 0.3, to: 0.7 }),
      trail = { g: thread(50, 1.4) },
      path = u => [mix(-1.7, 0.75, u), 0.35 + 1.0 * u + Math.sin(u * 9) * 0.1 * (1 - u), mix(0.4, 0, u)];
    trail.g.segs.forEach((q, i) => {
      if (i % 2) q[3] = 0;
    });
    return scene(
      [...building([-1.5, 0, -0.5], { w: 0.62, h: 0.5, d: 0.4, cols: 2, rows: 1 }), trail, p, c],
      { w: 3.4, h: 2.15, yaw: -14, pitch: 14, look: [-0.2, 0.8, 0] },
      {
        time: 3,
        before: (s, t) => {
          const u = ease(win(t, 0.4, 1)),
            q = path(u);
          p.pos = q;
          p.z = 16;
          p.y = 4;
          p.x = -10;
          c.pos = add(q, [-0.2, 0.1, 0.02]);
          c.z = 16;
          trail.g.set(x => path(x * u * 0.8));
          trail.hide = u <= 0;
        }
      }
    );
  };
  // European Commission Library.
  scenes.books = () => {
    const book = (w, h, d, c, o) =>
      thing(
        box(w, h, d, {
          c,
          b: PAPER,
          marks: {
            3: [
              { q: rect(-w / 2 + 0.1, 0, 0.09, h, d / 2), c: c === PAPER ? BLUE : PAPER },
              { q: rect(w / 2 - 0.3, h * 0.36, 0.18, h * 0.28, d / 2), c: c === PAPER ? GREY : PAPER }
            ],
            0: [
              {
                q: [
                  [w / 2, 0.025, d / 2 - 0.02],
                  [w / 2, 0.025, -d / 2 + 0.03],
                  [w / 2, h - 0.025, -d / 2 + 0.03],
                  [w / 2, h - 0.025, d / 2 - 0.02]
                ],
                c: PAPER
              }
            ]
          }
        }),
        o
      );
    return scene(
      [
        book(1.5, 0.22, 1.0, BLUE, { y: 4, to: 0.4 }),
        book(1.36, 0.17, 0.94, PAPER, { pos: [0.03, 0.222, 0], y: -8, from: 0.1, to: 0.5 }),
        book(1.42, 0.26, 0.9, SKY, { pos: [-0.04, 0.394, 0], y: 7, from: 0.2, to: 0.6 }),
        book(1.1, 0.15, 0.8, BLUE, { pos: [0.05, 0.656, 0], y: -14, from: 0.3, to: 0.7 }),
        bird([0.02, 0.808, 0], { s: 0.52, y: -58, from: 0.5 })
      ],
      { w: 2.4, h: 1.9, yaw: -28, pitch: 20, look: [0, 0.58, 0] }
    );
  };

  /* ---------- Memos ---------- */
  // Owkin: can the same software be sold twice?
  scenes.twins = () => {
    const a = 0.4,
      h = 0.74,
      flap = (p, q, out) => ({ p: [q, p, add(p, out), add(q, out)], c: PAPER, b: BLUE }),
      open = box(a * 2, h, a * 2, { top: false }),
      T = [
        [a, h, a],
        [a, h, -a],
        [-a, h, -a],
        [-a, h, a]
      ],
      O = [
        [0.3, 0.1, 0],
        [0, 0.1, -0.3],
        [-0.3, 0.1, 0],
        [0, 0.1, 0.3]
      ];
    O.forEach((o, i) =>
      open.push({ ...flap(T[i], T[(i + 1) % 4], o), p: [T[i], T[(i + 1) % 4], add(T[(i + 1) % 4], o), add(T[i], o)], up: i + 1 })
    );
    const tape = {
        3: [
          { q: rect(-0.07, h - 0.22, 0.14, 0.22, a), c: BLUE },
          { q: rect(-0.26, 0.14, 0.2, 0.06, a), c: GREY }
        ],
        top: [
          {
            q: [
              [-0.07, h, a],
              [0.07, h, a],
              [0.07, h, -a],
              [-0.07, h, -a]
            ],
            c: BLUE
          }
        ]
      },
      c = bird([-0.68, 0.3, 0], { s: 0.54, y: -34, from: 0.35, to: 0.8 });
    return scene(
      [
        thing(open, { pos: [-0.68, 0, 0], y: 8, to: 0.6 }),
        thing(box(a * 2, h, a * 2, { marks: tape }), { pos: [0.68, 0, -0.06], y: -10, from: 0.1, to: 0.65 }),
        c
      ],
      { w: 2.9, h: 2, yaw: 2, pitch: 24, look: [0, 0.62, 0] },
      {
        time: 3,
        before: (s, t) => {
          c.pos = [-0.68, mix(0.16, 0.92, ease(win(t, 0.6, 1))) + (t >= 1 ? wave(s.time, 3.4) * 0.02 : 0), 0];
        }
      }
    );
  };
  // Waiv: the slide, read before the next test.
  scenes.microscope = () => {
    const arm = [
        [-0.5, 0.14],
        [-0.18, 0.14],
        [-0.2, 0.34],
        [-0.3, 0.6],
        [-0.27, 0.92],
        [-0.02, 1.14],
        [-0.12, 1.36],
        [-0.42, 1.16],
        [-0.56, 0.84],
        [-0.56, 0.5]
      ],
      tube = thing(
        turned(
          [
            [0.07, 0],
            [0.075, 0.14],
            [0.12, 0.17],
            [0.12, 0.62],
            [0.085, 0.66],
            [0.085, 0.84],
            [0.11, 0.87],
            [0.11, 0.9]
          ],
          10,
          { b: PAPER, top: true, tint: k => (k < 2 ? BLUE : k > 4 ? BLUE : PAPER) }
        ),
        { pos: [0.13, 0.62, 0], z: 16, from: 0.3, to: 0.8, span: 0.3 }
      );
    const sl = thing(
      box(0.6, 0.02, 0.2, {
        c: SKY,
        b: SKY,
        marks: {
          top: [
            {
              q: [
                [-0.06, 0.02, 0.07],
                [0.1, 0.02, 0.07],
                [0.12, 0.02, -0.05],
                [-0.04, 0.02, -0.07]
              ],
              c: ROSE
            },
            {
              q: [
                [-0.28, 0.02, 0.08],
                [-0.18, 0.02, 0.08],
                [-0.18, 0.02, -0.08],
                [-0.28, 0.02, -0.08]
              ],
              c: BLUE
            }
          ]
        }
      }),
      { pos: [0.14, 0.53, 0.16], y: 6, from: 0.5, to: 0.8 }
    );
    return scene(
      [
        thing(
          block(
            [
              [0.5, 0.34],
              [0.56, 0],
              [0.5, -0.34],
              [-0.56, -0.34],
              [-0.62, 0],
              [-0.56, 0.34]
            ],
            0,
            0.14,
            { c: BLUE, b: PAPER }
          ),
          { to: 0.4 }
        ),
        thing(plate(arm, -0.12, 0.12, { lid: 0 }), { lay: true, from: 0.1, to: 0.6 }),
        thing(box(0.74, 0.07, 0.6), { pos: [0.1, 0.46, 0], from: 0.2, to: 0.6 }),
        thing(
          turned(
            [
              [0.13, 0],
              [0.13, 0.05],
              [0.08, 0.1]
            ],
            10,
            { c: SKY, b: PAPER, top: true }
          ),
          { pos: [0.13, 0.14, 0], from: 0.3, to: 0.6 }
        ),
        sl,
        tube,
        bird([0.98, 0, 0.4], { s: 0.5, y: -170, from: 0.5 })
      ],
      { w: 2.5, h: 2.1, yaw: -24, pitch: 18, look: [0.16, 0.72, 0] }
    );
  };
  // Nabla: look at the patient, not at the keyboard.
  scenes.laptop = () => {
    const keys = Array.from({ length: 27 }, (_, i) => {
      const x = -0.6 + (i % 9) * 0.135,
        z = -0.3 + ((i / 9) | 0) * 0.15;
      return {
        q: [
          [x, 0.06, z + 0.11],
          [x + 0.105, 0.06, z + 0.11],
          [x + 0.105, 0.06, z],
          [x, 0.06, z]
        ],
        c: GREY
      };
    });
    const lid = thing(
      box(1.44, 0.05, 0.98, {
        c: BLUE,
        b: PAPER,
        marks: {
          base: [
            {
              q: [
                [-0.66, 0, -0.42],
                [-0.66, 0, 0.42],
                [0.66, 0, 0.42],
                [0.66, 0, -0.42]
              ].reverse(),
              c: PAPER
            }
          ]
        }
      }),
      { from: 0.2, to: 0.5 }
    );
    return scene(
      [
        thing(
          box(1.44, 0.06, 0.98, {
            marks: {
              top: [
                ...keys,
                {
                  q: [
                    [-0.18, 0.06, 0.4],
                    [0.18, 0.06, 0.4],
                    [0.18, 0.06, 0.2],
                    [-0.18, 0.06, 0.2]
                  ],
                  c: SKY
                }
              ]
            }
          }),
          { to: 0.45 }
        ),
        lid,
        bird([0.24, 0, 1.05], { s: 0.58, y: -30, from: 0.4 })
      ],
      { w: 2.6, h: 1.8, yaw: -20, pitch: 22, look: [0, 0.36, 0.1] },
      {
        before: (s, t) => {
          const a = mix(100, 34, ease(win(t, 0.5, 1))),
            k = a * rad;
          lid.x = -a;
          lid.pos = [0, 0.062 + 0.49 * Math.sin(k), -0.49 + 0.49 * Math.cos(k)];
        }
      }
    );
  };
  // Resilience Care: how long until someone calls back?
  const phoneFace = (w, h, r = 0.1, z) => {
    const P = [];
    [
      [w - r, r, -90],
      [w - r, h - r, 0],
      [r - w, h - r, 90],
      [r - w, r, 180]
    ].forEach(([x, y, a]) => {
      for (let i = 0; i <= 2; i++) {
        const t = (a + i * 45) * rad;
        P.push(z == null ? [x + Math.cos(t) * r, y + Math.sin(t) * r] : [x + Math.cos(t) * r, y + Math.sin(t) * r, z]);
      }
    });
    return P;
  };
  const stroke = (P, w, z) => {
    const S = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        u = unit([p[0] - a[0], p[1] - a[1], 0]),
        v = unit([b[0] - p[0], b[1] - p[1], 0]),
        d = unit(add(i ? u : v, i < P.length - 1 ? v : u)),
        k = w / 2 / Math.max(0.4, Math.abs(dot(d, i ? u : v)));
      return [-d[1] * k, d[0] * k];
    });
    return z == null
      ? [...P.map(([x, y], i) => [x - S[i][0], y - S[i][1]]), ...P.map(([x, y], i) => [x + S[i][0], y + S[i][1]]).reverse()]
      : P.slice(1).map((_, i) => ({
          q: [
            [P[i][0] - S[i][0], P[i][1] - S[i][1], z],
            [P[i + 1][0] - S[i + 1][0], P[i + 1][1] - S[i + 1][1], z],
            [P[i + 1][0] + S[i + 1][0], P[i + 1][1] + S[i + 1][1], z],
            [P[i][0] + S[i][0], P[i][1] + S[i][1], z]
          ]
        }));
  };
  const phone = (marks, o) =>
    thing(
      plate(phoneFace(0.36, 1.4), -0.05, 0.05, {
        marks: [
          { q: phoneFace(0.31, 1.3, 0.06, 0.05).map(([x, y, z]) => [x, y + 0.05, z]), c: BLUE },
          ...marks.map(m => ({ lift: 0.009, ...m }))
        ],
        lid: 5
      }),
      { lay: true, ...o }
    );
  scenes.alert = () => {
    const beat = stroke(
        [
          [-0.26, 0.72],
          [-0.12, 0.72],
          [-0.06, 0.84],
          [0.02, 0.52],
          [0.09, 0.94],
          [0.14, 0.72],
          [0.26, 0.72]
        ],
        0.035,
        0.05
      ).map(m => ({ ...m, c: PAPER })),
      bell = turned(
        [
          [0.33, 0],
          [0.34, 0.05],
          [0.24, 0.17],
          [0.2, 0.44],
          [0.1, 0.58],
          [0.03, 0.62],
          [0.03, 0.68]
        ],
        12,
        { tint: k => (k === 0 ? BLUE : PAPER), top: true }
      );
    return scene(
      [
        phone([...beat, { q: rect(-0.2, 1.1, 0.4, 0.06, 0.05), c: SKY }, { q: rect(-0.2, 0.26, 0.4, 0.14, 0.05), c: PAPER }], {
          pos: [-0.4, 0.02, 0],
          x: -8,
          to: 0.6
        }),
        thing(bell, { pos: [0.56, 0, 0.1], from: 0.15, to: 0.7 }),
        bird([0.56, 0.68, 0.1], { s: 0.46, y: -52, from: 0.45 })
      ],
      { w: 2.5, h: 2, yaw: -20, pitch: 16, look: [0, 0.7, 0] }
    );
  };
  // Paris Brain Institute.
  scenes.brain = () => {
    const head = [
        [-0.46, 0],
        [-0.38, 0.34],
        [-0.56, 0.62],
        [-0.64, 0.96],
        [-0.54, 1.3],
        [-0.26, 1.53],
        [0.1, 1.58],
        [0.4, 1.44],
        [0.55, 1.18],
        [0.57, 0.98],
        [0.6, 0.88],
        [0.75, 0.69],
        [0.62, 0.63],
        [0.64, 0.53],
        [0.58, 0.46],
        [0.59, 0.35],
        [0.49, 0.25],
        [0.27, 0.25],
        [0.2, 0.12],
        [0.24, 0]
      ],
      z = 0.16,
      brain = Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * TAU,
          r = 1 + 0.075 * Math.cos(a * 7);
        return [-0.06 + Math.cos(a) * 0.4 * r, 1.08 + Math.sin(a) * 0.31 * r, z];
      });
    const fold = (...P) => stroke(P, 0.036, z).map(m => ({ ...m, c: PAPER, lift: 0.009 }));
    return scene(
      [
        thing(
          plate(head, -z, z, {
            marks: [
              { q: brain, c: BLUE },
              ...fold([-0.4, 1.06], [-0.3, 1.16], [-0.22, 1.04], [-0.12, 1.14], [-0.02, 1.03], [0.06, 1.12]),
              ...fold([-0.22, 1.32], [-0.14, 1.23], [-0.03, 1.31], [0.06, 1.22], [0.16, 1.29]),
              ...fold([0.29, 1.14], [0.18, 1.1], [0.2, 0.98], [0.08, 0.94], [-0.02, 0.87]),
              ...fold([-0.3, 0.93], [-0.2, 0.9], [-0.14, 0.82])
            ],
            lid: 0
          }),
          { lay: true, to: 0.7, span: 0.35 }
        ),
        bird([-0.06, 1.57, 0], { s: 0.48, y: -52, from: 0.45 })
      ],
      { w: 2.3, h: 2.2, yaw: -22, pitch: 14, look: [0, 0.94, 0] }
    );
  };

  /* ---------- Short notes ---------- */
  const bubble = (w, h, side, { c = PAPER, n = 3, ink = GREY } = {}) => {
    const r = 0.1,
      z = 0.05,
      P = [
        [-w + r, 0],
        ...(side < 0
          ? [
              [-w * 0.62, 0],
              [-w * 0.78, -0.2],
              [-w * 0.3, 0]
            ]
          : [
              [w * 0.3, 0],
              [w * 0.78, -0.2],
              [w * 0.62, 0]
            ]),
        [w - r, 0],
        [w, r],
        [w, h - r],
        [w - r, h],
        [r - w, h],
        [-w, h - r],
        [-w, r]
      ];
    return plate(P, -z, z, {
      c,
      b: c === PAPER ? BLUE : PAPER,
      marks: Array.from({ length: n }, (_, i) => ({
        q: rect(-w + 0.12, h - 0.16 - i * 0.13, (w * 2 - 0.24) * [1, 0.8, 0.5][i % 3], 0.05, z),
        c: ink
      })),
      lid: 5
    });
  };
  scenes.talk = () =>
    scene(
      [
        thing(bubble(0.62, 0.62, -1, { ink: SKY }), { pos: [-0.46, 0.62, 0.12], y: 10, lay: true, to: 0.6 }),
        thing(bubble(0.54, 0.5, 1, { c: BLUE, n: 2, ink: PAPER }), { pos: [0.52, 0.24, -0.1], y: -8, lay: true, from: 0.15, to: 0.75 }),
        bird([0.52, 0.74, -0.1], { s: 0.46, y: -50, from: 0.45 })
      ],
      { w: 2.5, h: 1.9, yaw: -18, pitch: 14, look: [0, 0.72, 0] }
    );
  scenes.tongues = () =>
    scene(
      [
        [-0.98, 0.5, 0.42, 0.42, -1, PAPER, SKY],
        [-0.36, 1.04, 0.4, 0.4, 1, BLUE, PAPER],
        [0.46, 0.36, 0.42, 0.42, -1, SKY, BLUE],
        [1.02, 0.96, 0.36, 0.38, 1, PAPER, GREY]
      ]
        .map(([x, y, w, h, side, c, ink], i) =>
          thing(bubble(w, h, side, { c, ink, n: 2 }), {
            pos: [x, y, (i % 2) * 0.3 - 0.15],
            y: 6 - i * 4,
            lay: true,
            from: i * 0.1,
            to: 0.6 + i * 0.1
          })
        )
        .concat(bird([-0.3, 0, 0.2], { s: 0.5, y: -48, from: 0.45 })),
      { w: 3.35, h: 2.05, yaw: -14, pitch: 14, look: [0, 0.78, 0] }
    );
  // On building something.
  scenes.tower = () => {
    const b = (w, y, c, turnBy, i) =>
      thing(box(w, 0.34, w, { c, b: c === PAPER ? BLUE : PAPER }), {
        pos: [Math.sin(i * 2) * 0.03, y, 0],
        y: turnBy,
        from: i * 0.12,
        to: 0.4 + i * 0.12
      });
    return scene(
      [
        b(0.96, 0, BLUE, 8, 0),
        b(0.84, 0.342, PAPER, -9, 1),
        b(0.72, 0.684, SKY, 12, 2),
        b(0.6, 1.026, PAPER, -14, 3),
        bird([0.02, 1.368, 0], { s: 0.5, y: -52, from: 0.5 })
      ],
      { w: 2.2, h: 2.1, yaw: -22, pitch: 18, look: [0, 0.86, 0] },
      { time: 3 }
    );
  };
  // A summit of one's own.
  scenes.summit = () => {
    const n = 9,
      ring = (r, y, k, j) =>
        Array.from({ length: n }, (_, i) => {
          const a = ((i + j) / n) * TAU;
          return [
            Math.cos(a) * r * (1 + 0.16 * Math.sin(i * 2.7 + k)),
            y ? y * (1 + 0.2 * Math.cos(i * 3.3 + k)) : 0,
            Math.sin(a) * r * 0.8 * (1 + 0.12 * Math.cos(i * 1.9 + k))
          ];
        }),
      A = ring(1.2, 0, 0, 0),
      B = ring(0.74, 0.5, 1, 0.5),
      C = ring(0.36, 1.02, 2, 0),
      T = [0.04, 1.62, 0],
      f = [{ p: A, c: PAPER, b: BLUE }];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        h = (i + n - 1) % n;
      f.push(
        { p: [A[j], A[i], B[i]], c: BLUE, b: SKY },
        { p: [A[i], B[h], B[i]].reverse(), c: BLUE, b: SKY },
        { p: [B[i], C[i], C[j]], c: SKY, b: BLUE },
        { p: [B[h], C[i], B[i]], c: SKY, b: BLUE },
        { p: [C[j], C[i], T], c: PAPER, b: BLUE }
      );
    }
    return scene(
      [thing(auto(f), { to: 0.75, span: 0.3 }), bird([0.04, 1.6, 0], { s: 0.44, y: -52, from: 0.5 })],
      { w: 2.8, h: 2.62, yaw: -18, pitch: 14, look: [0, 0.74, 0] },
      { time: 3 }
    );
  };
  // The right question.
  scenes.question = () => {
    const P = stroke(
      [
        [-0.36, 1.18],
        [-0.3, 1.44],
        [-0.08, 1.6],
        [0.18, 1.56],
        [0.34, 1.34],
        [0.28, 1.1],
        [0.08, 0.94],
        [0, 0.78],
        [0, 0.56]
      ],
      0.22
    );
    return scene(
      [
        thing(plate(P, -0.12, 0.12, { c: BLUE, b: PAPER, lid: 0 }), { lay: true, to: 0.65, span: 0.4 }),
        thing(box(0.25, 0.25, 0.25, { c: BLUE, b: PAPER }), { from: 0.15, to: 0.6 }),
        bird([0.56, 0, 0.34], { s: 0.52, y: -168, from: 0.4 })
      ],
      { w: 2.1, h: 2.1, yaw: -22, pitch: 14, look: [0.06, 0.84, 0] }
    );
  };
  // Across the valley of death.
  scenes.valley = () => {
    const cliff = (k, c) =>
        plate(
          [
            [k * 1.7, 0],
            [k * 0.34, 0],
            [k * 0.46, 0.3],
            [k * 0.38, 0.62],
            [k * 0.5, 0.92],
            [k * 1.7, 0.92]
          ],
          -0.42,
          0.42,
          { c: PAPER, b: BLUE, lid: 1 }
        ),
      c = bird([0, 0, 0], { s: 0.56, y: -14, from: 0.3, to: 0.6 }),
      way = { g: thread(46, 1.4) },
      path = u => [mix(-1.2, 1.1, u), 0.98 + Math.sin(u * Math.PI) * 0.5, 0];
    way.g.segs.forEach((q, i) => {
      if (i % 2) q[3] = 0;
    });
    return scene(
      [
        thing(cliff(-1), { lay: true, to: 0.55 }),
        thing(cliff(1), { lay: true, from: 0.1, to: 0.6 }),
        ...building([1.32, 0.92, -0.1], { w: 0.5, h: 0.42, d: 0.36, cols: 2, rows: 1, from: 0.3, to: 0.7 }),
        ...[
          thing(
            turned(
              [
                [0.14, 0],
                [0.16, 0.03],
                [0.045, 0.28],
                [0.045, 0.38],
                [0.06, 0.4]
              ],
              8,
              { c: BLUE, b: PAPER }
            ),
            { pos: [-1.42, 0.92, -0.1], from: 0.3, to: 0.6 }
          )
        ],
        way,
        c
      ],
      { w: 3.7, h: 2, yaw: -12, pitch: 13, look: [0, 0.86, 0] },
      {
        time: 3.6,
        ball: { c: [0, 0.7, 0], r: 2.3 },
        before: (s, t) => {
          const u = ease(win(t, 0.5, 1)) * 0.62,
            q = path(u);
          c.pos = q;
          c.z = 18 * Math.cos(u * Math.PI);
          way.g.set(x => path(x * u));
          way.hide = u <= 0;
        }
      }
    );
  };
  // Learning.
  scenes.reading = () => {
    const w = 0.92,
      d = 0.66,
      leaf = (deg, c, marks) => {
        const a = deg * rad,
          P = u => [Math.cos(a) * w * u, 0.03 + Math.sin(a) * w * u];
        const [x, y] = P(1),
          q =
            a > Math.PI / 2
              ? [
                  [0, 0.03, -d],
                  [x, y, -d],
                  [x, y, d],
                  [0, 0.03, d]
                ]
              : [
                  [0, 0.03, d],
                  [x, y, d],
                  [x, y, -d],
                  [0, 0.03, -d]
                ];
        return {
          p: q,
          c,
          b: c,
          marks: marks
            ? Array.from({ length: 5 }, (_, i) => ({
                p: rect(0.14, 0.2 + i * 0.2, i === 4 ? 0.36 : 0.62, 0.05).map(p => p.slice(0, 2)),
                c: i ? GREY : BLUE
              }))
            : [],
          up: null
        };
      };
    const pages = [7, 24, 66, 112, 156, 173].map((a, i) => {
        const f = leaf(a, i === 2 ? SKY : PAPER, i === 1 || i === 4),
          g = thing([f], { from: 0, to: 0 });
        g.to = a;
        return g;
      }),
      c = bird([0, 0, 0], { s: 0.56, y: -46, from: 0.35, to: 0.8 });
    pages.forEach((p, i) => {
      p.pose = t => {
        const e = ease(win(t, i * 0.05, 0.5 + i * 0.05)),
          from = 90;
        p.m = turn([0, 0, 1], (from - p.to) * (1 - e) * rad, [0, 0.03, 0]);
      };
    });
    return scene(
      [thing(box(w * 2 + 0.1, 0.03, d * 2 + 0.1, { c: BLUE, b: PAPER }), { to: 0.3 }), ...pages, c],
      { w: 2.5, h: 2, yaw: -16, pitch: 26, look: [0, 0.62, 0] },
      {
        before: (s, t) => {
          c.pos = [0, mix(0.3, 1.02, ease(win(t, 0.55, 1))), 0];
        }
      }
    );
  };

  /* ---------- CV ---------- */
  // The finished bird on its own unfolded sheet: every crease that went into it.
  scenes.sheet = () => {
    const flat = { g: crane() };
    flat.pose = t => {
      const p = 1 - ease(win(t, 0, 0.5));
      flat.g.pose(p * 0.32);
      flat.m = at([0, 0.01 - Math.min(0, flat.g.low * 1.1), 0], { x: 180, s: 1.12 });
      let low = 9;
      for (let i = 0; i < flat.g.pts.length; i += 3) low = Math.min(low, -flat.g.pts[i + 1]);
      flat.m[10] = 0.004 - low * 1.12;
    };
    return scene(
      [flat, bird([0, 0.02, 0], { s: 1.0, y: 4, from: 0.3 })],
      { w: 3.1, h: 2.2, yaw: 38, pitch: 32, look: [0, 0.26, 0] },
      { live: true, time: 4.2, ball: { c: [0, 0.4, 0], r: 2 } }
    );
  };
  scenes.cap = () => {
    const q = 0.86,
      y = 0.56,
      cord = { g: thread(9, 2) };
    return scene(
      [
        thing(
          turned(
            [
              [0.4, 0.1],
              [0.44, 0.52]
            ],
            12,
            { c: BLUE, b: SKY }
          ),
          { to: 0.5 }
        ),
        thing(
          block(
            [
              [q, 0],
              [0, q],
              [-q, 0],
              [0, -q]
            ],
            y - 0.03,
            y + 0.02,
            { c: BLUE, b: PAPER }
          ),
          { y: 12, from: 0.1, to: 0.6 }
        ),
        thing(block(circle(0, 0, 0.05, 8), y + 0.02, y + 0.05, { c: PAPER }), { from: 0.4, to: 0.7 }),
        cord,
        thing(
          turned(
            [
              [0.05, 0],
              [0.075, 0.02],
              [0.05, 0.2],
              [0.03, 0.24]
            ],
            8,
            { c: PAPER, top: true }
          ),
          { pos: [0.62, 0.02, 0.44], from: 0.5, to: 0.8 }
        ),
        bird([-0.1, y + 0.02, -0.08], { s: 0.5, y: -58, from: 0.45 })
      ],
      { w: 2.3, h: 1.8, yaw: -26, pitch: 24, look: [0, 0.52, 0] },
      {
        extra: (s, t) => {
          cord.hide = t < 0.55;
          const L = [
            [0, y + 0.05, 0],
            [0.2, y + 0.055, 0.14],
            [0.42, y + 0.05, 0.3],
            [0.6, y + 0.03, 0.425],
            [0.625, y - 0.04, 0.44],
            [0.62, 0.44, 0.44],
            [0.62, 0.36, 0.44],
            [0.62, 0.3, 0.44],
            [0.62, 0.25, 0.44]
          ];
          cord.g.set((_, i) => L[i]);
        }
      }
    );
  };
  scenes.briefcase = () => {
    const w = 1.6,
      h = 1.06,
      z = 0.22;
    return scene(
      [
        thing(
          box(w, h, z * 2, {
            c: BLUE,
            b: PAPER,
            marks: {
              3: [
                { q: rect(-w / 2, 0.62, w, 0.03, z), c: INK },
                { q: rect(-0.5, 0.55, 0.16, 0.17, z), c: PAPER, lift: 0.009 },
                { q: rect(0.34, 0.55, 0.16, 0.17, z), c: PAPER, lift: 0.009 }
              ]
            }
          }),
          { to: 0.62 }
        ),
        thing(
          band(
            [
              [-0.26, h],
              [-0.22, h + 0.17],
              [0.22, h + 0.17],
              [0.26, h]
            ],
            0.12,
            { c: PAPER, b: SKY }
          ),
          { from: 0.4, to: 0.7 }
        ),
        bird([0.54, h, 0], { s: 0.48, y: -58, from: 0.45 })
      ],
      { w: 2.5, h: 2, yaw: -26, pitch: 18, look: [0, 0.72, 0] }
    );
  };
  scenes.mic = () => {
    const R = [],
      n = 7;
    for (let k = 0; k <= n; k++) {
      const a = (-0.32 + (0.82 * k) / n) * Math.PI;
      R.push([k === n ? 0 : Math.cos(a) * 0.27, 0.74 + Math.sin(a) * 0.27]);
    }
    const body = turned(
        [
          [0.09, 0],
          [0.15, 0.62],
          [0.19, 0.66],
          [0.19, 0.72 - 0.05]
        ],
        12,
        { c: BLUE, b: PAPER, top: true }
      ),
      head = turned(R, 12, { b: BLUE, tint: (k, i) => ((k + i) % 2 ? PAPER : SKY) }),
      tilt = { pos: [-0.3, 0.52, 0], z: -34 };
    return scene(
      [
        thing(block(circle(0, 0, 0.42, 14), 0, 0.07, { c: PAPER }), { pos: [0, 0, 0], to: 0.4 }),
        thing(box(0.07, 0.82, 0.07, { c: PAPER }), { pos: [0, 0.07, 0], from: 0.1, to: 0.5 }),
        thing(body, { ...tilt, from: 0.1, to: 0.6 }),
        thing(head, { ...tilt, from: 0.2, to: 0.75, span: 0.3 }),
        bird([0.82, 0, 0.34], { s: 0.5, y: -168, from: 0.45 })
      ],
      { w: 2.4, h: 2, yaw: -22, pitch: 15, look: [0.2, 0.74, 0] }
    );
  };
  scenes.trophy = () => {
    const ear = k =>
      band(
        [
          [0.36, 1.24],
          [0.6, 1.27],
          [0.7, 1.1],
          [0.62, 0.9],
          [0.36, 0.8]
        ].map(([x, y]) => [x * k, y]),
        0.12,
        { c: k > 0 ? BLUE : PAPER, b: k > 0 ? PAPER : BLUE }
      );
    return scene(
      [
        thing(box(0.72, 0.2, 0.72, { c: BLUE, b: PAPER, marks: { 3: [{ q: rect(-0.2, 0.06, 0.4, 0.08, 0.36), c: PAPER }] } }), { to: 0.4 }),
        thing(
          turned(
            [
              [0.24, 0.2],
              [0.22, 0.25],
              [0.08, 0.36],
              [0.08, 0.56],
              [0.3, 0.74],
              [0.42, 1.02],
              [0.44, 1.34]
            ],
            12,
            {}
          ),
          { from: 0.1, to: 0.7, span: 0.3 }
        ),
        thing(ear(1), { from: 0.4, to: 0.8 }),
        thing(ear(-1), { from: 0.4, to: 0.8 }),
        bird([0, 1.3, 0], { s: 0.5, y: -52, from: 0.5 })
      ],
      { w: 2.3, h: 2.2, yaw: -20, pitch: 15, look: [0, 0.92, 0] }
    );
  };
  const stick = (a, b, w, z, o) => plate(stroke([a, b], w), -z, z, o);
  scenes.bag = () => {
    const cords = [0, 1, 2, 3].map(() => ({ g: thread(2, 1.6) })),
      bag = thing(
        turned(
          [
            [0.27, 0.34],
            [0.3, 0.4],
            [0.3, 0.56],
            [0.3, 1.16],
            [0.3, 1.32],
            [0.27, 1.38]
          ],
          14,
          { c: PAPER, top: true, tint: k => (k === 1 || k === 3 ? BLUE : PAPER) }
        ),
        { from: 0.1, to: 0.7, span: 0.3 }
      );
    return scene(
      [
        thing(box(1.5, 0.08, 0.7, { c: BLUE, b: PAPER }), { pos: [-0.3, 0, 0], to: 0.4 }),
        thing(
          plate(
            [
              [-0.92, 0.08],
              [-0.8, 0.08],
              [-0.8, 1.8],
              [0.12, 1.8],
              [0.12, 1.92],
              [-0.92, 1.92]
            ],
            -0.07,
            0.07,
            { lid: 0 }
          ),
          { lay: true, from: 0.05, to: 0.6 }
        ),
        ...cords,
        bag,
        bird([-0.62, 1.92, 0], { s: 0.46, y: -50, from: 0.5 })
      ],
      { w: 2.5, h: 2.5, yaw: -20, pitch: 12, look: [-0.2, 1.06, 0] },
      {
        extra: (s, t) => {
          cords.forEach((c, i) => {
            const a = ((i + 0.5) / 4) * TAU;
            c.hide = t < 0.55;
            c.g.set(u => (u ? [Math.sin(a) * 0.24, 1.38, Math.cos(a) * 0.24] : [0, 1.8, 0]));
          });
        }
      }
    );
  };
  scenes.knight = () => {
    const H = [
        [-0.3, 0.2],
        [0.32, 0.2],
        [0.27, 0.42],
        [0.17, 0.62],
        [0.2, 0.76],
        [0.36, 0.74],
        [0.52, 0.7],
        [0.61, 0.78],
        [0.61, 0.9],
        [0.46, 1.06],
        [0.31, 1.24],
        [0.25, 1.42],
        [0.12, 1.3],
        [-0.06, 1.27],
        [-0.24, 1.1],
        [-0.35, 0.84],
        [-0.36, 0.52]
      ],
      z = 0.15;
    return scene(
      [
        thing(block(circle(0, 0, 0.52, 14), 0, 0.11, { c: BLUE, b: PAPER }), { to: 0.4 }),
        thing(block(circle(0, 0, 0.42, 14), 0.11, 0.2, {}), { from: 0.05, to: 0.45 }),
        thing(
          plate(H, -z, z, {
            marks: [
              { q: circle(0.27, 1.02, 0.035, 8).map(p => [...p, z]), c: INK },
              ...stroke(
                [
                  [0.12, 1.24],
                  [-0.04, 1.2],
                  [-0.18, 1.06],
                  [-0.27, 0.84],
                  [-0.28, 0.54],
                  [-0.24, 0.28]
                ],
                0.07,
                z
              ).map(m => ({ ...m, c: BLUE })),
              ...stroke(
                [
                  [0.6, 0.82],
                  [0.5, 0.82],
                  [0.42, 0.86]
                ],
                0.025,
                z
              ).map(m => ({ ...m, c: GREY }))
            ],
            lid: 0
          }),
          { lay: true, from: 0.1, to: 0.7, span: 0.35 }
        ),
        bird([0.86, 0, 0.32], { s: 0.5, y: -168, from: 0.45 })
      ],
      { w: 2.3, h: 2, yaw: -22, pitch: 15, look: [0.14, 0.74, 0] }
    );
  };
  scenes.gi = () => {
    const half = [
        [0.16, 1.5],
        [0.62, 1.4],
        [0.98, 0.98],
        [0.76, 0.76],
        [0.52, 0.96],
        [0.5, 0.04]
      ],
      P = [...half.map(([x, y]) => [-x, y]).reverse(), ...half].map(([x, y]) => [x, y]),
      z = 0.07,
      k = (Q, w, c, lift) => stroke(Q, w, z).map(m => ({ ...m, c, lift }));
    return scene(
      [
        thing(
          plate(P, -z, z, {
            b: SKY,
            marks: [
              ...k(
                [
                  [-0.13, 1.46],
                  [0.2, 0.7],
                  [0.26, 0.06]
                ],
                0.1,
                SKY,
                0.004
              ),
              ...k(
                [
                  [0.13, 1.46],
                  [0.0, 1.16]
                ],
                0.1,
                SKY,
                0.007
              ),
              { q: rect(-0.51, 0.6, 1.02, 0.1, z), c: GREY, lift: 0.012 },
              ...k(
                [
                  [0.02, 0.65],
                  [-0.12, 0.36]
                ],
                0.08,
                GREY,
                0.015
              ),
              ...k(
                [
                  [0.02, 0.65],
                  [0.14, 0.34]
                ],
                0.08,
                GREY,
                0.018
              ),
              { q: rect(-0.05, 0.58, 0.13, 0.14, z), c: GREY, lift: 0.021 }
            ],
            lid: 0
          }),
          { lay: true, x: -6, to: 0.7, span: 0.4 }
        ),
        bird([0.98, 0, 0.3], { s: 0.5, y: -168, from: 0.45 })
      ],
      { w: 2.5, h: 2, yaw: -20, pitch: 14, look: [0.12, 0.76, 0] }
    );
  };
  scenes.bike = () => {
    const wheel = x =>
        thing(frame(circle(x, 0.44, 0.44, 18), circle(x, 0.44, 0.375, 18), -0.035, 0.035, { c: PAPER }), {
          lay: true,
          from: x > 0 ? 0.1 : 0,
          to: x > 0 ? 0.65 : 0.55,
          span: 0.3
        }),
      spokes = x =>
        lines(
          Array.from({ length: 18 }, (_, i) => {
            const a = ((i >> 1) / 9) * TAU * 4;
            return i % 2 ? [x, 0.44, 0] : [x + Math.cos(a) * 0.38, 0.44 + Math.sin(a) * 0.38, 0];
          }),
          0.8
        ),
      A = [-0.66, 0.44],
      B = [-0.06, 0.42],
      S = [-0.24, 0.98],
      H = [0.44, 1.0],
      F = [0.66, 0.44],
      bar = (a, b, w, i) =>
        thing(stick(a, b, w, 0.03 + i * 0.002, { c: BLUE, b: PAPER }), { lay: true, from: 0.2 + i * 0.04, to: 0.6 + i * 0.04 }),
      sp = [spokes(-0.66), spokes(0.66)];
    return scene(
      [
        wheel(-0.66),
        wheel(0.66),
        ...sp,
        bar(A, B, 0.05, 0),
        bar(A, S, 0.045, 1),
        bar(S, H, 0.055, 2),
        bar(B, [-0.275, 1.1], 0.055, 3),
        bar(B, H, 0.06, 4),
        bar([0.415, 1.12], F, 0.055, 5),
        thing(box(0.3, 0.05, 0.13, { c: INK, b: PAPER }), { pos: [-0.29, 1.1, 0], from: 0.5, to: 0.8 }),
        thing(
          plate(
            stroke(
              [
                [0.36, 1.12],
                [0.5, 1.16],
                [0.6, 1.1],
                [0.56, 1.0]
              ],
              0.045
            ),
            -0.16,
            0.16,
            { c: PAPER, lid: 0 }
          ),
          { lay: true, from: 0.5, to: 0.85 }
        ),
        bird([0.1, 0.99, 0], { s: 0.42, y: -52, from: 0.5 })
      ],
      { w: 2.6, h: 1.9, yaw: -22, pitch: 12, look: [0, 0.7, 0] },
      {
        extra: (s, t) =>
          sp.forEach(q => {
            q.hide = t < 0.62;
          })
      }
    );
  };

  /* ---------- Shapes that follow numbers or time ---------- */
  /** A strip of paper through space: set(i => [one edge, other edge]). */
  function ribbon(n, { c = PAPER, b = BLUE, tint } = {}) {
    const tris = [],
      front = [],
      segs = [];
    for (let i = 0; i < n - 1; i++) {
      tris.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
      const k = tint ? tint(i) : c;
      front.push(k, k);
      segs.push([i * 2, i * 2 + 2, 0], [i * 2 + 1, i * 2 + 3, 0]);
    }
    const g = shape(
      n * 2,
      tris,
      front,
      front.map(() => b),
      segs
    );
    for (let i = 0; i < n; i++) segs.push([i * 2, i * 2 + 1, i && i < n - 1 ? 1 + (i % 2) : 0]);
    for (let i = 0; i < n; i++) g.uv.set([i * 0.1, 0, i * 0.1, 0.2], i * 4);
    g.fold = 0.85;
    g.set = f => {
      for (let i = 0; i < n; i++) {
        const [p, q] = f(i);
        g.pts.set(p, i * 6);
        g.pts.set(q, i * 6 + 3);
      }
    };
    return g;
  }
  /** A round cake in slices: set(shares from 0 to 1, how far each one is pulled out). */
  function cake(colours, { R = 1, h = 0.36, seg = 14 } = {}) {
    const m = colours.length,
      v = seg * 2 + 4,
      tris = [],
      front = [],
      segs = [];
    colours.forEach((c, k) => {
      const o = k * v,
        T = i => o + 1 + i,
        B = i => o + seg + 3 + i,
        add3 = (...t) => {
          tris.push(...t);
          front.push(c);
        };
      for (let i = 0; i < seg; i++) {
        add3(o, T(i), T(i + 1));
        add3(B(i), B(i + 1), T(i + 1));
        add3(B(i), T(i + 1), T(i));
        segs.push([T(i), T(i + 1), 0], [B(i), B(i + 1), 0]);
      }
      const z = o + seg + 2;
      add3(z, B(0), T(0));
      add3(z, T(0), o);
      add3(B(seg), z, o);
      add3(B(seg), o, T(seg));
      segs.push([o, T(0), 0], [o, T(seg), 0], [z, o, 0], [T(0), B(0), 0], [T(seg), B(seg), 0], [z, B(0), 0], [z, B(seg), 0]);
    });
    const g = shape(m * v, tris, front, front, segs);
    g.middle = [];
    g.set = (shares, out = [], start = 200, tall = 1, wide = 1) => {
      let a = start * rad;
      const total = shares.reduce((x, y) => x + y, 0) || 1;
      colours.forEach((_, k) => {
        const w = (shares[k] / total) * TAU,
          mid = a + w / 2,
          dx = Math.cos(mid) * (out[k] || 0),
          dz = -Math.sin(mid) * (out[k] || 0),
          o = k * v,
          H = h * tall,
          W = R * wide,
          set = (i, x, y, z) => g.pts.set([x + dx, y, z + dz], i * 3),
          none = shares[k] < 1e-4;
        set(o, 0, none ? 0 : H, 0);
        set(o + seg + 2, 0, 0, 0);
        for (let i = 0; i <= seg; i++) {
          const q = a + (w * i) / seg,
            x = Math.cos(q) * W,
            z = -Math.sin(q) * W;
          set(o + 1 + i, none ? 0 : x, none ? 0 : H, none ? 0 : z);
          set(o + seg + 3 + i, none ? 0 : x, 0, none ? 0 : z);
        }
        g.middle[k] = [Math.cos(mid) * W * 0.62 + dx, H, -Math.sin(mid) * W * 0.62 + dz];
        a += w;
      });
    };
    g.fold = 1;
    return g;
  }
  /** Boxes whose heights are values: set([x, z, width, depth, bottom, top], ...). */
  function columns(colours) {
    const F = [
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
        [4, 5, 6, 7]
      ],
      tris = [],
      front = [],
      segs = [];
    colours.forEach((c, k) => {
      F.forEach(f => {
        const [a, b, d, e] = f.map(i => i + k * 8);
        tris.push(a, b, d, a, d, e);
        front.push(c, c);
      });
      [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
        [4, 5],
        [5, 6],
        [6, 7],
        [7, 4],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7]
      ].forEach(([a, b]) => segs.push([a + k * 8, b + k * 8, 0]));
    });
    const g = shape(colours.length * 8, tris, front, front, segs);
    g.set = list =>
      list.forEach(([x, z, w, d, y0, y1], k) => {
        const e = y1 - y0 < 1e-4 ? 0 : 1;
        [y0, y1].forEach((y, j) =>
          [
            [-1, 1],
            [1, 1],
            [1, -1],
            [-1, -1]
          ].forEach(([a, b], i) => g.pts.set([x + ((a * w) / 2) * e, y, z + ((b * d) / 2) * e], (k * 8 + j * 4 + i) * 3))
        );
      });
    return g;
  }
  /** Values glide to where the calculator puts them. */
  function glide(s, goal) {
    const now = s.now || (s.now = [...goal]),
      d = Math.min(0.1, s.time - (s.last ?? s.time));
    s.last = s.time;
    let far = 0;
    goal.forEach((v, i) => {
      now[i] = still.matches ? v : now[i] + (v - now[i]) * (1 - Math.exp(-d * 7));
      const e = Math.abs(v - now[i]);
      if (e < 0.001) now[i] = v;
      far = Math.max(far, e);
    });
    s.gliding = far >= 0.001;
    return now;
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)'),
    gliding = { alive: s => s.gliding };

  /* ---------- Finance tools. state.goal holds the numbers of the calculator ---------- */
  // Founders, option pool, the other investors, and your own slice with the bird on it.
  scenes.valuation = state => {
    const g = cake([PAPER, SKY, BLUE, RED]),
      c = bird([0, 0, 0], { s: 0.5, y: -44, from: 0.4 });
    return scene(
      [{ g }, c],
      { w: 2.8, h: 2.1, yaw: -10, pitch: 34, look: [0, 0.12, 0.1] },
      {
        ...gliding,
        before: (s, t) => {
          const v = glide(s, state.goal || [0.7, 0.1, 0.15, 0.05]),
            e = ease(win(t, 0, 0.6));
          g.set(
            v.map((x, i) => (i ? x * e : 1 - (1 - v[0] / v.reduce((a, b) => a + b, 0)) * e)),
            [0, 0, 0.05 * e, 0.26 * e],
            258,
            ease(win(t, 0, 0.3))
          );
          c.pos = v[3] > 0.004 ? add(g.middle[3], [0, 0, 0]) : [0, 0.36, 0];
        }
      }
    );
  };
  // The same company after the seed round and after series A. The area is its value.
  scenes.captable = state => {
    const a = cake([PAPER, SKY, BLUE], { R: 1, h: 0.3 }),
      b = cake([PAPER, SKY, BLUE, GREY], { R: 1, h: 0.3 }),
      pa = { g: a },
      pb = { g: b },
      c = bird([0, 0, 0], { s: 0.48, y: -46, from: 0.45 });
    return scene(
      [pa, pb, c],
      { w: 4.1, h: 1.9, yaw: -12, pitch: 32, look: [-0.06, 0.12, 0] },
      {
        ...gliding,
        before: (s, t) => {
          const v = glide(s, state.goal || [0.7, 0.1, 0.2, 0.56, 0.08, 0.16, 0.2, 0.5]),
            e = ease(win(t, 0, 0.5)),
            f = ease(win(t, 0.3, 0.85)),
            small = clamp(v[7], 0.3, 1);
          a.set(v.slice(0, 3), [], 230, e, small * e + 0.001);
          b.set(v.slice(3, 7), [0, 0, 0, 0.12 * f], 230, f, f + 0.001);
          pa.m = move(-1.32, 0, 0.1);
          pb.m = move(0.72, 0, 0);
          pb.hide = f <= 0;
          c.pos = add([0.72, 0, 0], b.middle[0]);
        }
      }
    );
  };
  // Money in and money out, each at its own year.
  scenes.returns = state => {
    const g = columns([BLUE, SKY, PAPER]),
      rail = { g: columns([GREY]) },
      c = bird([0, 0, 0], { s: 0.5, y: -52, from: 0.45 });
    rail.g.set([[0, 0, 3.1, 0.56, 0, 0.03]]);
    return scene(
      [rail, { g }, c],
      { w: 3.4, h: 2.4, yaw: -20, pitch: 18, look: [0, 0.84, 0] },
      {
        ...gliding,
        before: (s, t) => {
          const [i, f, x, y] = glide(s, state.goal || [0.2, 0.1, 1, 0.33]),
            e = k => ease(win(t, k, k + 0.45));
          g.set([
            [-1.25, 0, 0.42, 0.42, 0.03, 0.03 + i * 1.5 * e(0)],
            [mix(-1.25, 1.25, y), 0, 0.42 * (y < 0.17 ? 0.9 : 1), 0.42, 0.03, 0.03 + f * 1.5 * e(0.15)],
            [1.25, 0, 0.42, 0.42, 0.03, 0.03 + x * 1.5 * e(0.3)]
          ]);
          c.pos = [1.25, 0.03 + x * 1.5 * e(0.3), 0];
        }
      }
    );
  };
  // One entry and three ways out.
  scenes.scenarios = state => {
    const list = [GREY, SKY, BLUE].map(c => ({ g: ribbon(9, { c, b: PAPER }) })),
      c = bird([0, 0, 0], { s: 0.5, y: -52, from: 0.5 }),
      foot = { g: columns([PAPER]) };
    foot.g.set([[-1.5, 0, 0.5, 1.5, 0, 0.1]]);
    return scene(
      [foot, ...list, c],
      { w: 3.95, h: 2.45, yaw: -22, pitch: 22, look: [0, 0.84, 0] },
      {
        ...gliding,
        before: (s, t) => {
          const v = glide(s, state.goal || [0.12, 0.4, 1]),
            at3 = (k, u) => {
              const e = ease(win(t, k * 0.12, 0.6 + k * 0.12)),
                x = mix(-1.42, 1.35, u * e),
                rise = v[k] * 1.45 * e;
              return [x, 0.1 + rise * Math.pow(u, 1.5), (1 - k) * mix(0.44, 0.66, u * e)];
            };
          list.forEach((p, k) =>
            p.g.set(i => {
              const q = at3(k, i / 8),
                fold = (i % 2 ? 0.035 : -0.0) * 1;
              return [
                [q[0], q[1] + fold, q[2] + 0.19],
                [q[0], q[1] + fold, q[2] - 0.19]
              ];
            })
          );
          c.pos = add(at3(2, 0.97), [0, 0, 0]);
        }
      }
    );
  };
  // Paid in, next to what came back and what is still held. The dashed box is the commitment.
  scenes.fund = state => {
    const g = columns([GREY, BLUE, SKY]),
      wire = dashes([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0]
      ]),
      c = bird([0, 0, 0], { s: 0.5, y: -52, from: 0.45 });
    return scene(
      [{ g }, wire, c],
      { w: 2.9, h: 2.45, yaw: -22, pitch: 18, look: [0, 0.9, 0] },
      {
        ...gliding,
        before: (s, t) => {
          const [size, paid, dist, nav] = glide(s, state.goal || [0.5, 0.4, 0.25, 0.75]),
            e = k => ease(win(t, k, k + 0.45)),
            H = 1.5,
            a = -0.62,
            b = 0.55,
            w = 0.72,
            z = w / 2 + 0.012,
            top = 0.001 + size * H;
          g.set([
            [a, 0, w, w, 0, paid * H * e(0)],
            [b, 0, w, w, 0, dist * H * e(0.15)],
            [b, 0, w, w, dist * H * e(0.15), dist * H * e(0.15) + nav * H * e(0.35)]
          ]);
          [
            [a - w / 2, 0.002, z],
            [a + w / 2, 0.002, z],
            [a + w / 2, top, z],
            [a - w / 2, top, z]
          ].forEach((p, i) => wire.g.pts.set(p, i * 3));
          wire.hide = t < 0.4;
          c.pos = [b, dist * H * e(0.15) + nav * H * e(0.35), 0];
        }
      }
    );
  };
  // The calculators: an adding machine whose paper tape comes out folded.
  scenes.adder = () => {
    const A = Math.atan2(0.4, 0.86) / rad,
      W = 1.3,
      up = v => [0.14 + v * Math.sin(A * rad), 0.72 - v * Math.cos(A * rad)],
      n = Math.cos(A * rad) * 0.004,
      keys = [];
    const body = thing(
      plate(
        [
          [-0.62, 0],
          [0.72, 0],
          [0.72, 0.14],
          [-0.14, 0.54],
          [-0.62, 0.54]
        ],
        -W / 2,
        W / 2,
        { c: BLUE, b: PAPER, lid: 4 }
      ),
      { y: -90, to: 0.5 }
    );
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        if (i === 3 && j === 1) continue;
        const tall = i === 3 && j === 0,
          [y, z] = up(0.15 + j * 0.205 + (tall ? 0.1 : 0));
        keys.push(
          thing(box(0.215, 0.07, tall ? 0.36 : 0.155, { c: i === 3 ? (tall ? INK : SKY) : PAPER, b: SKY }), {
            pos: [-0.42 + i * 0.28, y + n, z],
            x: A,
            from: 0.3 + (i + j) * 0.035,
            to: 0.6 + (i + j) * 0.035
          })
        );
      }
    const shown = [
        [-0.4, 0.16],
        [-0.2, 0.1],
        [-0.06, 0.1],
        [0.08, 0.1],
        [0.27, 0.13]
      ].map(([x, w]) => ({ q: rect(x, 0.13, w, 0.11, 0.05), c: SKY })),
      screen = thing(
        box(1.14, 0.36, 0.1, {
          c: BLUE,
          b: PAPER,
          marks: { 3: [{ q: rect(-0.5, 0.06, 1, 0.24, 0.05), c: INK }, ...shown.map(m => ({ ...m, lift: 0.009 }))] }
        }),
        { pos: [0, 0.54, -0.02], x: -12, from: 0.2, to: 0.6 }
      );
    const L = [
        [0.36, 0.5],
        [0.4, 0.92],
        [0.18, 1.14],
        [0.46, 1.36],
        [0.2, 1.58],
        [0.48, 1.8]
      ],
      paper = band(L, 0.62, { c: PAPER, b: PAPER });
    paper.forEach((q, k) => {
      const l = Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]);
      q.marks = [0.28, 0.58].map((u, j) => ({
        p: rect(l * u, 0.08, 0.035, (k + j) % 3 ? 0.3 : 0.44).map(p => p.slice(0, 2)),
        c: (k + j) % 3 ? GREY : SKY
      }));
    });
    return scene(
      [body, ...keys, screen, thing(paper, { y: 90, from: 0.4, to: 0.95 }), bird([0.02, 1.79, -0.46], { s: 0.56, y: -58, from: 0.5 })],
      { w: 2.7, h: 2.65, yaw: -24, pitch: 17, look: [0, 1.08, 0] }
    );
  };
  // What a customer is worth, next to what it costs to win one.
  scenes.uniteconomics = state => {
    const N = 20,
      coin = c => thing(block(circle(0, 0, 0.36, 14), 0, 0.085, { c, b: PAPER }), { to: 0.3 }),
      A = Array.from({ length: N }, () => coin(GREY)),
      B = Array.from({ length: N }, () => coin(BLUE)),
      c = bird([0, 0, 0], { s: 0.5, y: -50, from: 0.5 });
    return scene(
      [...A, ...B, c],
      { w: 2.7, h: 2.2, yaw: -18, pitch: 18, look: [0, 0.82, 0] },
      {
        ...gliding,
        before: (s, t) => {
          const v = glide(s, state.goal || [2, 13]),
            put3 = (L, x, n, delay) =>
              L.forEach((p, i) => {
                p.pose = () => {
                  const e = ease(win(t, delay + i * 0.03, delay + 0.25 + i * 0.03)),
                    k = clamp(n - i);
                  p.g.pose(1);
                  p.hide = e * k <= 0.02;
                  p.m = mul(
                    move(x + Math.sin(i * 2.2) * 0.02, i * 0.088 + (1 - e) * 0.5, Math.cos(i * 1.7) * 0.02),
                    size(1, Math.max(0.05, k), 1)
                  );
                };
              });
          put3(A, -0.6, Math.min(N, v[0]), 0);
          put3(B, 0.6, Math.min(N, v[1]), 0.1);
          c.pos = [0.6, Math.min(N, v[1]) * 0.088, 0];
        }
      }
    );
  };

  /* ---------- Reports ---------- */
  // Who pays for progress? An idea in one pan, money in the other.
  scenes.scale = () => {
    const Y = 1.62,
      L = 1.02,
      A = 7,
      pan = x =>
        thing(
          turned(
            [
              [0.2, 0],
              [0.44, 0.1],
              [0.46, 0.13]
            ],
            14,
            { b: SKY }
          ),
          { from: 0.2, to: 0.7 }
        ),
      P = [pan(-1), pan(1)],
      cords = Array.from({ length: 6 }, () => ({ g: thread(2, 1.2) })),
      beam = thing(
        plate(
          [
            [-L, -0.03],
            [0, -0.06],
            [L, -0.03],
            [L, 0.03],
            [0, 0.06],
            [-L, 0.03]
          ],
          -0.035,
          0.035,
          { c: BLUE, b: PAPER }
        ),
        { lay: false, from: 0.1, to: 0.6 }
      ),
      coins = [0, 1, 2, 3].map(i =>
        thing(block(circle(0, 0, 0.2, 12), 0, 0.07, { c: i % 2 ? SKY : PAPER }), { from: 0.4 + i * 0.05, to: 0.7 + i * 0.05 })
      ),
      c = bird([0, 0, 0], { s: 0.52, y: -52, from: 0.35 });
    return scene(
      [
        thing(block(circle(0, 0, 0.46, 14), 0, 0.1, { c: BLUE, b: PAPER }), { to: 0.4 }),
        thing(
          turned(
            [
              [0.1, 0.1],
              [0.06, 0.22],
              [0.045, 1.52],
              [0.07, 1.6],
              [0.02, 1.74]
            ],
            8,
            { top: true }
          ),
          { from: 0.05, to: 0.6 }
        ),
        beam,
        ...P,
        ...cords,
        ...coins,
        c
      ],
      { w: 3.35, h: 2.25, yaw: -14, pitch: 13, look: [0, 0.94, 0] },
      {
        time: 3.4,
        before: (s, t) => {
          const a =
            (t < 1
              ? A * Math.cos(win(t, 0.55, 1) * 9) * (1 - win(t, 0.55, 1)) - A * ease(win(t, 0.55, 1)) * 0.8
              : -A * 0.8 + wave(s.time, 7) * 0.6) *
            ease(win(t, 0.4, 0.6)) *
            rad;
          beam.pos = [0, Y, 0];
          beam.z = a / rad;
          [-1, 1].forEach((k, i) => {
            const e = [k * L * Math.cos(a), Y + k * L * Math.sin(a), 0],
              q = [e[0], e[1] - 0.92, 0];
            P[i].pos = q;
            [0, 1, 2].forEach(j => {
              const w = (j / 3 + 0.08) * TAU,
                o = cords[i * 3 + j];
              o.hide = t < 0.55;
              o.g.set(u => (u ? add(q, [Math.sin(w) * 0.45, 0.13, Math.cos(w) * 0.45]) : e));
            });
            if (i)
              coins.forEach((o, j) => {
                o.pos = add(q, [Math.sin(j * 2) * 0.02, 0.02 + j * 0.072, 0]);
              });
            else c.pos = add(q, [0, 0.02, 0]);
          });
        }
      }
    );
  };
  scenes.dna = () => {
    const N = 25,
      A = ribbon(N, { c: BLUE, b: SKY }),
      B = ribbon(N, { c: PAPER, b: SKY }),
      rungs = Array.from({ length: 12 }, (_, i) => ({
        g: ribbon(3, { b: GREY, tint: k => (k ? [SKY, GREY, SKY, PAPER][i % 4] : [PAPER, SKY, GREY, SKY][i % 4]) })
      })),
      c = bird([0, 0, 0], { s: 0.5, y: -48, from: 0.5 });
    let tw = 0;
    const P = (u, k, r = 0.44) => {
      const a = tw * (u - 0.5) + (k ? Math.PI : 0) + 0.5;
      return [Math.cos(a) * r, 0.12 + u * 2.1, Math.sin(a) * r];
    };
    return scene(
      [{ g: A }, { g: B }, ...rungs, c],
      { w: 2.1, h: 2.95, yaw: -14, pitch: 10, look: [0.04, 1.4, 0] },
      {
        live: true,
        time: 3,
        before: (s, t) => {
          tw = mix(0, 7.6, ease(win(t, 0.1, 0.9)));
          [A, B].forEach((g, k) =>
            g.set(i => {
              const p = P(i / (N - 1), k);
              return [add(p, [0, -0.075, 0]), add(p, [0, 0.075, 0])];
            })
          );
          rungs.forEach((r, i) => {
            const u = (i + 0.5) / 12;
            r.g.set(j => {
              const p = P(u, 0, 0.42),
                q = P(u, 1, 0.42),
                m = add(p, sub(q, p), j / 2);
              return [add(m, [0, 0.03, 0]), add(m, [0, -0.03, 0])];
            });
          });
          const spin = turn([0, 1, 0], s.time * 0.22 * (t >= 1 ? 1 : 0));
          [A, B].forEach((g, k) => {
            s.scene.parts[k].m = spin;
          });
          rungs.forEach(r => {
            r.m = spin;
          });
          c.pos = [0, 2.3, 0];
        }
      }
    );
  };
  scenes.protein = () => {
    const N = 57,
      H = ribbon(N, { c: BLUE, b: SKY }),
      S = 7,
      strand = ribbon(S + 3, { c: PAPER, b: SKY }),
      loop = { g: thread(26, 3) },
      tail = { g: thread(12, 3) },
      c = bird([0, 0, 0], { s: 0.5, y: -46, from: 0.5 });
    return scene(
      [{ g: H }, { g: strand }, loop, tail, c],
      { w: 3.7, h: 2, yaw: -20, pitch: 20, look: [0, 0.72, 0] },
      {
        time: 3,
        before: (s, t) => {
          const e = ease(win(t, 0, 0.7)),
            turns = 4.2 * TAU,
            r = 0.42;
          H.set(i => {
            const u = i / (N - 1),
              a = u * turns * e + 1.2,
              x = mix(-1.45 + u * 1.5, -1.45 + u * 1.5, e),
              y = 0.62 + Math.sin(a) * r * e,
              z = Math.cos(a) * r * e;
            return [
              [x - 0.12, y, z],
              [x + 0.12, y, z]
            ];
          });
          const f = ease(win(t, 0.25, 0.8)),
            w = j => (j < S ? 0.15 : j === S ? 0.3 : 0.3 - (j - S) * 0.15);
          strand.set(j => {
            const q = Math.min(j, S + 2),
              x = 0.5 + q * 0.135 * f,
              y = 0.74 + (j < S ? (j % 2 ? 0.05 : -0.05) : 0) + q * 0.03,
              k = j === S + 2 ? 0.001 : w(j);
            return [
              [x, y, k],
              [x, y, -k]
            ];
          });
          const endA = [0.05, 0.62 + Math.sin(turns * e + 1.2) * r * e, Math.cos(turns * e + 1.2) * r * e],
            start = [0.5, 0.69, 0];
          loop.g.set(u =>
            add(add(endA, sub(start, endA), u), [Math.sin(u * Math.PI) * 0.08, Math.sin(u * Math.PI) * 0.42, Math.sin(u * TAU) * 0.1])
          );
          tail.g.set(u => [1.7 + u * 0.16, 0.98 + Math.sin(u * 3) * 0.1, 0]);
          loop.hide = tail.hide = t < 0.55;
          tail.hide = true;
          c.pos = [1.05, 0.92, 0];
        }
      }
    );
  };
  // Two laboratories, one subject.
  scenes.paths = () => {
    const N = 33,
      strip = (c, b) => ribbon(N, { c, b }),
      A = strip(BLUE, SKY),
      B = strip(PAPER, SKY),
      at2 = (u, k) => {
        const x = mix(-2.2, 2.2, u),
          a = u * TAU * 1.5;
        return [x, 0.05 + Math.max(0, Math.cos(a) * (k ? -1 : 1) * Math.abs(Math.cos(a))) * 0.34, Math.sin(a) * 0.56 * (k ? -1 : 1)];
      },
      pins = [0.1, 0.24, 0.42, 0.58, 0.76, 0.92].map((u, i) => {
        const p = thing(
          turned(
            [
              [0.004, 0],
              [0.055, 0.15],
              [0.055, 0.2],
              [0.002, 0.24]
            ],
            6,
            { c: i % 2 ? PAPER : BLUE, b: SKY }
          ),
          { from: 0.45 + i * 0.06, to: 0.65 + i * 0.06 }
        );
        p.u = u;
        p.k = i % 2;
        return p;
      }),
      c = bird([0, 0, 0], { s: 0.56, y: -34, from: 0.4, to: 0.8 });
    return scene(
      [{ g: A }, { g: B }, ...pins, c],
      { w: 5.2, h: 2.1, yaw: -16, pitch: 34, look: [0, 0.16, 0] },
      {
        time: 3.4,
        ball: { c: [0, 0.3, 0], r: 2.6 },
        before: (s, t) => {
          const e = ease(win(t, 0, 0.7));
          [A, B].forEach((g, k) =>
            g.set(i => {
              const u = (i / (N - 1)) * Math.max(0.02, e),
                p = at2(u, k);
              return [add(p, [0, 0, 0.17]), add(p, [0, 0, -0.17])];
            })
          );
          pins.forEach(p => {
            p.pos = at2(p.u, p.k);
          });
          const u = mix(0.2, 0.8, ease(win(t, 0.55, 1))),
            q = at2(u, 0);
          c.pos = add(q, [0, 0.5, 0.1]);
        }
      }
    );
  };
  scenes.tubes = () => {
    const tube = (x, h, c, i) =>
      thing(
        turned(
          [
            [0.02, 0.1],
            [0.1, 0.15],
            [0.13, 0.24],
            [0.13, h],
            [0.13, 1.24],
            [0.155, 1.27],
            [0.155, 1.31]
          ],
          12,
          { b: SKY, tint: k => (k < 3 ? c : PAPER) }
        ),
        { pos: [x, 0, 0], from: 0.15 + i * 0.1, to: 0.6 + i * 0.1, span: 0.35 }
      );
    return scene(
      [
        thing(box(1.7, 0.1, 0.5, { c: BLUE, b: PAPER }), { to: 0.35 }),
        thing(box(0.08, 0.86, 0.5, { c: BLUE, b: PAPER }), { pos: [-0.81, 0.1, 0], from: 0.05, to: 0.45 }),
        thing(box(0.08, 0.86, 0.5, { c: BLUE, b: PAPER }), { pos: [0.81, 0.1, 0], from: 0.05, to: 0.45 }),
        thing(box(1.53, 0.06, 0.42), { pos: [0, 0.84, 0], from: 0.15, to: 0.5 }),
        tube(-0.48, 0.6, BLUE, 0),
        tube(0, 0.42, SKY, 1),
        tube(0.48, 0.74, ROSE, 2),
        bird([0.48, 1.25, 0], { s: 0.48, y: -52, from: 0.5 })
      ],
      { w: 2.6, h: 2.1, yaw: -22, pitch: 17, look: [0, 0.82, 0] }
    );
  };

  /* ---------- Get in touch: a coffee or a call ---------- */
  scenes.contact = state => {
    const cup = thing(
        turned(
          [
            [0.33, 0],
            [0.352, 0.24],
            [0.402, 0.74],
            [0.43, 1.02],
            [0.46, 1.05],
            [0.46, 1.13],
            [0.38, 1.17]
          ],
          16,
          { top: true, tint: k => (k === 1 ? BLUE : k > 2 ? SKY : PAPER) }
        ),
        { to: 1, span: 0.4 }
      ),
      call = phone(
        [
          { q: circle(0, 0.92, 0.13, 14).map(p => [...p, 0.05]), c: PAPER },
          { q: circle(0, 0.52, 0.19, 14, 0.5).map(([x, y]) => [x, y + 0.1, 0.05]), c: PAPER },
          { q: circle(-0.13, 0.24, 0.07, 12).map(p => [...p, 0.05]), c: SKY },
          { q: circle(0.13, 0.24, 0.07, 12).map(p => [...p, 0.05]), c: PAPER }
        ],
        { x: -6, pos: [0, 0.02, 0], to: 1 }
      ),
      c = bird([0, 0, 0], { s: 0.56, y: -166, from: 0.4 });
    let k = 0,
      fly = 0;
    return scene(
      [cup, call, c],
      { w: 2.7, h: 2.1, yaw: -20, pitch: 16, look: [0.22, 0.72, 0] },
      {
        alive: s => s.busy,
        before: (s, t) => {
          const d = Math.min(0.05, s.time - (s.last ?? s.time));
          s.last = s.time;
          const to = state.type === 'Call' ? 1 : 0;
          k += clamp(to - k, -d * 1.1, d * 1.1);
          if (state.sent) fly = Math.min(1, fly + d / 1.9);
          else fly = 0;
          s.busy = k !== to || (fly > 0 && fly < 1) || (state.sent && !fly);
          const a = Math.min(t / 0.75, 1) * (1 - ease(win(k, 0, 0.5))),
            b = ease(win(k, 0.45, 1)) * Math.min(t / 0.75, 1);
          cup.pose = () => {
            cup.g.pose(a);
            cup.hide = a <= 0.01;
            cup.m = at([-0.1, 0, 0], { s: Math.min(1, a * 5) });
          };
          const lay = call.lay2 || (call.lay2 = call.pose);
          call.pose = () => {
            lay(b);
            call.hide = b <= 0.01;
            call.m = mul(at([-0.1, 0, 0], { s: Math.min(1, b * 5) }), call.m);
          };
          const e = ease(fly);
          c.pos = [0.86 + e * 1.9, e * 1.7 + Math.sin(e * Math.PI) * 0.12, 0.3];
          c.y = mix(-166, -28, ease(win(fly, 0, 0.25)));
          c.z = 24 * Math.sin(e * Math.PI);
        }
      }
    );
  };

  /* ---------- Footer: a paper sea ---------- */
  scenes.sea = () => {
    const nx = 60,
      nz = 12,
      dx = 0.5,
      dz = 0.42,
      cols = nx + 1,
      rows = nz + 1,
      tris = [],
      front = [],
      segs = [],
      g = shape(cols * rows, tris, front, null, segs),
      id = (i, j) => j * cols + i,
      rnd = i => {
        const x = Math.sin(i * 127.1) * 43758.5;
        return x - Math.floor(x);
      };
    g.back = front;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = id(i, j),
          b = id(i + 1, j),
          c = id(i, j + 1),
          d = id(i + 1, j + 1),
          T =
            j % 2
              ? [
                  [a, b, d],
                  [a, d, c]
                ]
              : [
                  [a, b, c],
                  [b, d, c]
                ];
        T.forEach((q, k) => {
          tris.push(q[0], q[1], q[2]);
          const r = rnd(j * 200 + i * 2 + k);
          front.push(r > 0.955 ? PAPER : r > 0.8 ? SKY : r > 0.55 ? WAVE : r > 0.25 ? BLUE : DEEP);
        });
        segs.push([a, b, 1 + ((i + j) % 2)], [a, c, 1 + (i % 2)]);
      }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) g.uv.set([i * dx, j * dz], id(i, j) * 2);
    g.fold = 0.9;
    const X = (i, j) => (i - nx / 2 + (j % 2) * 0.5) * dx,
      Z = j => (5.2 - j) * dz,
      h = (x, z, T) =>
        0.15 * Math.sin(x * 1.25 + T * 0.8 + z * 0.5) +
        0.1 * Math.sin(x * 2.3 - T * 0.55 + z * 1.9) +
        0.07 * Math.sin(z * 3.1 + T * 0.7 + x * 0.4);
    const P = [-1, 0.5, 0],
      Q = [1, 0.5, 0],
      K = [-0.52, 0, 0],
      L = [0.52, 0, 0],
      M = [0, 0.34, 0.36],
      O = [0, 0.34, -0.36],
      U = [0, 1.0, 0],
      a1 = [-0.5, 0.3, 0.1],
      b1 = [0.5, 0.3, 0.1],
      a2 = [-0.5, 0.3, -0.1],
      b2 = [0.5, 0.3, -0.1];
    const hull = [
        [K, L, M],
        [P, K, M],
        [L, Q, M],
        [L, K, O],
        [K, P, O],
        [Q, L, O],
        [a1, b1, U],
        [b2, a2, U]
      ],
      boat = {
        g: shape(
          24,
          hull.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2]),
          hull.map((_, i) => PAPER),
          hull.map(() => SKY),
          hull.flatMap((_, i) => [
            [i * 3, i * 3 + 1, 0],
            [i * 3 + 1, i * 3 + 2, 0],
            [i * 3 + 2, i * 3, 0]
          ])
        )
      };
    hull.flat().forEach((p, i) => {
      boat.g.pts.set(p, i * 3);
      boat.g.uv.set([p[0], p[1]], i * 2);
    });
    const c = bird([0, 0, 0], { s: 0.44, from: 0, to: 0.001 });
    return {
      parts: [{ g }, boat, c],
      cam: { w: 1, h: 2.55, yaw: 0, pitch: 11.1, fov: 23.81, look: [0, 0.742, -0.093], sway: 5 },
      ball: { c: [0, 0.2, 0], r: 9 },
      floor: null,
      bleed: 0,
      time: 0.1,
      alive: s => s.state.t == null,
      pose: s => {
        const T = (s.state.t ?? s.time) + 3;
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            const x = X(i, j),
              z = Z(j);
            g.pts.set([x, h(x, z, T), z], id(i, j) * 3);
          }
        const half = ((s.box.w / s.box.h) * 2.55) / 2,
          span = half * 2 + 2.6,
          x = ((T * 0.16 + half * 0.9 + 1.3) % span) - span / 2,
          z = 0.1,
          y = h(x, z, T),
          slope = Math.atan((h(x + 0.4, z, T) - h(x - 0.4, z, T)) / 0.8) / rad;
        boat.m = at([x, y - 0.1, z], { s: 0.56, y: -14, z: slope * 0.7 });
        c.pos = put(boat.m, [-0.62, 0.5, 0]);
        c.y = -10;
        c.z = slope * 0.7;
        c.pose(1, s.time);
      }
    };
  };
})();
