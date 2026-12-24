/* Paper: every illustration on this site is a sheet that folds.
   One hidden WebGL canvas draws them all: a key light with soft shadows, a ring of sky lights that
   darkens the folds, and a floor that shows nothing but shadow. No libraries and no requests.
   A device without a graphics card gets the same scenes from a lighter painter (flat, below).
   Scenes are described in paper-models.js; <div data-paper="name"> puts one on the page. */
(() => {
  'use strict';
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
    mix = (a, b, t) => a + (b - a) * t;
  const ease = t => ((t = clamp(t)), t * t * (3 - 2 * t)),
    rad = Math.PI / 180;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = a => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };

  /* ---------- Placement: nine numbers of rotation and scale, three of position ---------- */
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const mul = (A, B) => {
    const o = new Array(12);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c];
    for (let r = 0; r < 3; r++) o[9 + r] = A[r * 3] * B[9] + A[r * 3 + 1] * B[10] + A[r * 3 + 2] * B[11] + A[9 + r];
    return o;
  };
  const put = (M, p) => [
    M[0] * p[0] + M[1] * p[1] + M[2] * p[2] + M[9],
    M[3] * p[0] + M[4] * p[1] + M[5] * p[2] + M[10],
    M[6] * p[0] + M[7] * p[1] + M[8] * p[2] + M[11]
  ];
  const turn = (e, a, at = [0, 0, 0]) => {
    const [x, y, z] = e,
      c = Math.cos(a),
      s = Math.sin(a),
      k = 1 - c;
    const R = [
      c + x * x * k,
      x * y * k - z * s,
      x * z * k + y * s,
      y * x * k + z * s,
      c + y * y * k,
      y * z * k - x * s,
      z * x * k - y * s,
      z * y * k + x * s,
      c + z * z * k
    ];
    return [
      ...R,
      at[0] - (R[0] * at[0] + R[1] * at[1] + R[2] * at[2]),
      at[1] - (R[3] * at[0] + R[4] * at[1] + R[5] * at[2]),
      at[2] - (R[6] * at[0] + R[7] * at[1] + R[8] * at[2])
    ];
  };
  const move = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z],
    size = (x, y = x, z = x) => [x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0];
  const at = (p, { x = 0, y = 0, z = 0, s = 1 } = {}) =>
    mul(
      move(...p),
      mul(turn([0, 1, 0], y * rad), mul(turn([1, 0, 0], x * rad), mul(turn([0, 0, 1], z * rad), Array.isArray(s) ? size(...s) : size(s))))
    );

  /* ---------- Shapes that fold ---------- */
  function triangulate(P, n) {
    if (P.length === 3) return [[0, 1, 2]];
    const u = unit(sub(P[1], P[0])),
      v = cross(n, u),
      q = P.map(p => [dot(p, u), dot(p, v)]),
      left = P.map((_, i) => i),
      out = [];
    const area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    let guard = 999;
    while (left.length > 3 && guard--)
      for (let i = 0; i < left.length; i++) {
        const a = left[(i + left.length - 1) % left.length],
          b = left[i],
          c = left[(i + 1) % left.length];
        if (area(q[a], q[b], q[c]) <= 1e-9) continue;
        if (
          left.some(
            k =>
              k !== a &&
              k !== b &&
              k !== c &&
              area(q[a], q[b], q[k]) > -1e-9 &&
              area(q[b], q[c], q[k]) > -1e-9 &&
              area(q[c], q[a], q[k]) > -1e-9
          )
        )
          continue;
        out.push([a, b, c]);
        left.splice(i, 1);
        break;
      }
    return left.length === 3 ? [...out, left] : out;
  }
  const normalOf = P => {
    let n = [0, 0, 0];
    for (let i = 0; i < P.length; i++) n = add(n, cross(P[i], P[(i + 1) % P.length]));
    return unit(n);
  };

  /** A shape given in its folded state. It works out its own flat net: every face hangs on a parent by one edge.
      faces: {p: points seen from outside anticlockwise, c: outside colour, b: inside colour, up: parent face, marks: printed shapes}. */
  function net(faces, { span = 0.55, order } = {}) {
    const n = faces.map(f => normalOf(f.p)),
      key = p => p.map(x => Math.round(x * 1e4)).join(),
      pts = [],
      tris = [],
      front = [],
      back = [],
      own = [],
      segs = [],
      rest = [],
      over = [];
    const kids = faces.map(() => []),
      hinge = [],
      depth = [];
    let root = 0;
    faces.forEach((f, i) => (f.up == null ? (root = i) : kids[f.up].push(i)));
    const queue = [root];
    depth[root] = 0;
    for (const i of queue)
      for (const k of kids[i]) {
        const P = faces[i].p,
          K = new Map(faces[k].p.map((p, j) => [key(p), j]));
        let e;
        for (let j = 0; j < P.length && !e; j++) {
          const a = P[j],
            b = P[(j + 1) % P.length];
          if (K.has(key(a)) && K.has(key(b))) e = [a, b];
        }
        if (!e) throw new Error('Paper: face ' + k + ' shares no edge with ' + i);
        const x = unit(sub(e[1], e[0]));
        hinge[k] = { a: e[0], b: e[1], x, angle: Math.atan2(dot(cross(n[i], n[k]), x), dot(n[i], n[k])) };
        depth[k] = depth[i] + 1;
        queue.push(k);
      }
    const edges = new Map(),
      name = (a, b) => [key(a), key(b)].sort().join('|');
    faces.forEach((f, i) =>
      f.p.forEach((a, j) => {
        const k = name(a, f.p[(j + 1) % f.p.length]);
        edges.has(k) ? edges.get(k).push(i) : edges.set(k, [i]);
      })
    );
    const level = (i, a, b) => edges.get(name(a, b)).some(j => j !== i && dot(n[i], n[j]) > 0.999); // neighbours in one plane need no line between them
    const deep = Math.max(1, ...depth),
      wait = queue.map((_, i) => 0);
    queue.forEach(i => {
      wait[i] = i === root ? 0 : (order ? order(i, depth[i], deep) : (depth[i] - 1) / Math.max(1, deep - 1)) * (1 - span);
    });
    faces.forEach((f, i) => {
      const o = rest.length,
        face = [];
      f.p.forEach(p => {
        rest.push(p);
        own.push(i);
      });
      triangulate(f.p, n[i]).forEach(t => {
        face.push(front.length);
        tris.push(...t.map(k => k + o));
        front.push(f.c ?? 0);
        back.push(f.b ?? f.c ?? 0);
      });
      f.p.forEach((a, j) => {
        const b = f.p[(j + 1) % f.p.length],
          isUp = hinge[i] && [key(hinge[i].a), key(hinge[i].b)].includes(key(a)) && [key(hinge[i].a), key(hinge[i].b)].includes(key(b));
        const isKid = kids[i].some(
          k => [key(hinge[k].a), key(hinge[k].b)].includes(key(a)) && [key(hinge[k].a), key(hinge[k].b)].includes(key(b))
        );
        if (isUp) {
          if (Math.abs(hinge[i].angle) > 0.01) segs.push([o + j, o + ((j + 1) % f.p.length), hinge[i].angle > 0 ? 1 : 2, i]);
        } else if (!isKid && !level(i, a, b)) segs.push([o + j, o + ((j + 1) % f.p.length), 0, i]);
      });
      for (const m of f.marks || []) {
        const u = unit(sub(f.p[1], f.p[0])),
          v = cross(n[i], u),
          q = rest.length,
          side = (m.in ? -1 : 1) * (m.lift || 0.004),
          P = m.q ? m.q.map(p => add(p, n[i], side)) : m.p.map(([x, y]) => add(add(add(f.p[0], u, x), v, y), n[i], side));
        P.forEach(p => {
          rest.push(p);
          own.push(i);
        });
        triangulate(P, n[i]).forEach(t => {
          over[front.length] = face;
          tris.push(...t.map(k => k + q));
          front.push(m.c);
          back.push(m.c);
        });
      }
    });
    const X = faces.map(() => I),
      g = shape(rest.length, tris, front, back, segs),
      closed = [...edges.values()].every(l => l.length > 1);
    g.pose = p => {
      for (const i of queue)
        if (i !== root) {
          const h = hinge[i];
          X[i] = mul(X[faces[i].up], turn(h.x, -h.angle * (1 - ease((p - wait[i]) / span)), h.a));
        }
      for (let k = 0; k < rest.length; k++) {
        const q = put(X[own[k]], rest[k]);
        g.pts[k * 3] = q[0];
        g.pts[k * 3 + 1] = q[1];
        g.pts[k * 3 + 2] = q[2];
      }
      g.fold = p;
      if (closed) g.tint = ease((p - 0.9) * 10);
    };
    g.pose(0);
    const f = unit(sub(faces[root].p[1], faces[root].p[0])),
      r = cross(n[root], f); // paper grain follows the flat sheet
    for (let k = 0; k < rest.length; k++) {
      const q = [g.pts[k * 3], g.pts[k * 3 + 1], g.pts[k * 3 + 2]];
      g.uv[k * 2] = dot(q, f);
      g.uv[k * 2 + 1] = dot(q, r);
    }
    g.rest = rest;
    g.own = own;
    g.over = over;
    return g;
  }
  function shape(count, tris, front, back, segs) {
    return { pts: new Float32Array(count * 3), uv: new Float32Array(count * 2), tris, front, back, segs, fold: 1, pose() {} };
  }

  /* ---------- Renderer ---------- */
  const SKY = 11,
    HEAD = '#version 300 es\nprecision highp float;precision highp int;';
  const LIGHTS = `const int N=${SKY + 1};uniform highp sampler2DShadow uMap;uniform highp sampler2D uRaw;uniform mat4 uL[N];uniform vec3 uD[N],uE[N];uniform vec4 uPen;
    float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    vec2 disc(float i,float n,float a){float t=i*2.3999632+a;return sqrt((i+.5)/n)*vec2(cos(t),sin(t));}
    float keyLight(vec3 p,float a){vec3 s=(uL[0]*vec4(p,1.)).xyz*.5+.5;if(s.x<.0||s.y<.0||s.x>1.||s.y>1.)return 1.;vec2 h=vec2(.5,1.);float b=0.,c=0.;
      for(float i=0.;i<FIND;i++){float d=textureLod(uRaw,clamp(s.xy+disc(i,FIND,a)*uPen.x,.002,.998)*h,0.).r;if(d<s.z-uPen.w){b+=d;c++;}}
      if(c<.5)return 1.;float w=clamp((s.z-b/c)*uPen.y,uPen.z,uPen.x),v=0.;
      for(float i=0.;i<TAPS;i++)v+=texture(uMap,vec3(clamp(s.xy+disc(i,TAPS,a)*w,.002,.998)*h,s.z-uPen.w));return v/TAPS;}
    float skyLight(int k,vec3 p,float a){vec3 s=(uL[k]*vec4(p,1.)).xyz*.5+.5;if(s.x<.0||s.y<.0||s.x>1.||s.y>1.)return 1.;int j=k-1;vec2 o=vec2(.5+.125*float(j%4),.25*float(j/4));float v=0.;
      for(float i=0.;i<SOFT;i++)v+=texture(uMap,vec3(o+clamp(s.xy+disc(i,SOFT,a+float(k)*1.7)*.05,.01,.99)*vec2(.125,.25),s.z-.012));return v/SOFT;}`;
  const SRC = {
    depth: [`layout(location=0) in vec3 aP;uniform mat4 uVP;void main(){gl_Position=uVP*vec4(aP,1.);}`, `void main(){}`],
    sheet: [
      `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec2 aU;layout(location=3) in vec2 aC;layout(location=4) in vec3 aG;
      uniform mat4 uVP;uniform vec3 uPal[16];out vec3 vP,vN,vG;out vec2 vU;flat out vec3 vF,vB;
      void main(){vP=aP;vN=aN.xyz;vU=aU;vG=aG;vF=uPal[int(aC.x+.5)];vB=mix(uPal[int(aC.y+.5)],vF,aN.w);gl_Position=uVP*vec4(aP,1.);}`,
      `in vec3 vP,vN,vG;in vec2 vU;flat in vec3 vF,vB;out vec4 o;uniform float uBias;uniform sampler2D uLand;uniform vec3 uSea,uSoil;uniform float uMapSoft;${LIGHTS}
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){vec3 n=normalize(vN),c=vF,b=vB;float a=grain(gl_FragCoord.xy)*6.2831853;if(!gl_FrontFacing){n=-n;c=vB;b=vF;}
        if(vG.z>1.5||dot(vG,vG)>.25){vec3 g=normalize(vG);vec2 m=vG.z>1.5?vG.xy:vec2(atan(g.x,g.z)/6.2831853+.5,.5-asin(clamp(g.y,-1.,1.))/3.1415927);float l=texture(uLand,m).r,w=max(length(vec2(dFdx(vP.x+vP.y+vP.z),dFdy(vP.x+vP.y+vP.z)))*uMapSoft,.02);l=smoothstep(.46-w,.46+w,l);if(gl_FrontFacing)c=mix(uSea,uSoil,l);}
        float f=noise(vU*vec2(38.,210.))*.5+noise(vU*vec2(190.,60.)+7.)*.3+noise(vU*420.)*.2;c*=1.+(f-.5)*.075;
        vec3 E=vec3(0.),T=vec3(0.);for(int i=0;i<N;i++){float d=dot(n,uD[i]);float v=i==0?keyLight(vP+n*sign(d)*uBias,a):skyLight(i,vP+n*sign(d)*uBias*1.6,a);if(d>0.)E+=uE[i]*d*v;else T-=uE[i]*d*v;}
        vec3 k=c*(E+(.5-.5*n.y)*.2+.05)+c*b*T*.34;k=mix(k,.82+.18*(1.-exp(-(k-.82)/.18)),step(.82,k));o=vec4(pow(max(k,0.),vec3(1./2.2)),1.);}`
    ],
    floor: [
      `layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec4 uAt;uniform float uR;out vec3 vP;out vec2 vQ;void main(){vQ=aP;vP=vec3(uAt.x+aP.x*uR,uAt.y,uAt.z+aP.y*uR);gl_Position=uVP*vec4(vP,1.);}`,
      `in vec3 vP;in vec2 vQ;out vec4 o;uniform vec4 uShade;uniform vec2 uSize;${LIGHTS}
      void main(){float a=grain(gl_FragCoord.xy)*6.2831853,e=0.,m=0.;for(int i=0;i<N;i++){float d=max(uD[i].y,0.)*uE[i].g;m+=d;e+=d*(i==0?keyLight(vP,a):skyLight(i,vP+vec3(0.,.004,0.),a));}
        float s=(1.-pow(clamp(e/m,0.,1.),.4545))*uShade.a*(1.-smoothstep(.55,1.,length(vQ)));vec2 q=gl_FragCoord.xy/uSize;q=min(q,1.-q);s*=smoothstep(0.,.13,q.x)*smoothstep(0.,.13,q.y);o=vec4(uShade.rgb*s,s);}`
    ],
    line: [
      `layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec3 aK;uniform mat4 uVP;uniform vec3 uPx;out vec3 vK;out float vS;flat out float vL;out float vD;
      void main(){float e=float(gl_VertexID>>1),s=float(gl_VertexID&1)*2.-1.;vec4 a=uVP*vec4(aA,1.),b=uVP*vec4(aB,1.);vec2 p=a.xy/a.w*uPx.xy,q=b.xy/b.w*uPx.xy,d=q-p;float l=max(length(d),.001);d/=l;
        vec4 c=mix(a,b,e);float w=(aK.x>2.5?aK.z:.62)*uPx.z+.5;c.xy+=vec2(-d.y,d.x)*s*w/uPx.xy*c.w;c.z-=.0003*c.w;vK=aK;vS=e*l/uPx.z;vL=l/uPx.z;vD=s*w;gl_Position=c;}`,
      `in vec3 vK;in float vS;flat in float vL;in float vD;out vec4 o;uniform vec4 uInk[4];uniform vec3 uPx;
      void main(){float k=vK.x,f=smoothstep(.12,.75,vK.y),w=(k>2.5?vK.z:.62)*uPx.z;float a=clamp(w+.5-abs(vD),0.,1.);vec4 c;
        if(k>2.5)c=uInk[3];else if(k<.5)c=vec4(uInk[0].rgb,mix(uInk[0].a,.16,f));else{float d=k<1.5?step(mod(vS,17.),9.)+step(11.6,mod(vS,17.))*step(mod(vS,17.),14.):step(mod(vS,8.),4.6);vec4 z=k<1.5?uInk[1]:uInk[2];c=mix(vec4(z.rgb,z.a*min(d,1.)),vec4(k<1.5?vec3(1.):uInk[0].rgb,k<1.5?.3:.2),f);}
        a*=c.a;o=vec4(c.rgb*a,a);}`
    ]
  };
  let gl,
    view,
    programs,
    depth,
    tile,
    land,
    quadVao,
    parallel,
    tall = 0,
    wide = 0;
  function start() {
    view = document.createElement('canvas');
    view.width = view.height = 16;
    gl = view.getContext('webgl2', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: true
    });
    if (!gl) return false;
    const small = matchMedia('(pointer: coarse)').matches,
      taps = (a, b, c) => `\n#define TAPS ${a}.\n#define FIND ${b}.\n#define SOFT ${c}.\n`,
      quick = small ? taps(10, 6, 2) : taps(16, 9, 3),
      fine = small ? taps(28, 14, 6) : taps(44, 20, 9);
    programs = {};
    const build = (name, key, defs) => {
      const p = gl.createProgram();
      for (const [i, type] of [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].entries()) {
        const s = gl.createShader(type);
        gl.shaderSource(s, HEAD + defs + SRC[name][i]);
        gl.compileShader(s);
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      programs[key] = { p };
    };
    parallel = gl.getExtension('KHR_parallel_shader_compile');
    build('depth', 'depth', quick);
    build('line', 'line', quick);
    for (const name of ['sheet', 'floor']) {
      build(name, name, quick);
      build(name, name + 'Fine', fine);
    }
    return null;
  }
  /** The graphics card prepares itself in the background: null until it is done, then whether it can draw. */
  function finish() {
    if (!gl) return false;
    if (parallel && Object.values(programs).some(o => !gl.getProgramParameter(o.p, parallel.COMPLETION_STATUS_KHR))) return null;
    for (const [name, o] of Object.entries(programs)) {
      if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) {
        console.warn('Paper:', name, gl.getProgramInfoLog(o.p), ...gl.getAttachedShaders(o.p).map(s => gl.getShaderInfoLog(s)));
        return false;
      }
      o.u = {};
      for (let i = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i--;) {
        const n = gl.getActiveUniform(o.p, i).name;
        o.u[n.replace('[0]', '')] = gl.getUniformLocation(o.p, n);
      }
    }
    tile = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tile);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 1024);
    const sampler = compare => {
      const s = gl.createSampler(),
        f = compare ? gl.LINEAR : gl.NEAREST;
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(s, k, f);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.samplerParameteri(s, k, gl.CLAMP_TO_EDGE);
      if (compare) {
        gl.samplerParameteri(s, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        gl.samplerParameteri(s, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      }
      return s;
    };
    gl.bindSampler(0, sampler(true));
    gl.bindSampler(1, sampler(false));
    for (const i of [0, 1]) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tile);
    }
    depth = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, depth);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tile, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    view.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      gl = null;
    });
    view.addEventListener('webglcontextrestored', () => {
      ready = undefined;
      stages.forEach(s => {
        s.gpu = null;
        wake(s);
      });
    });
    return true;
  }
  /** The coastlines, softened so that they can be drawn sharp at any size. */
  const LAND_W = 448,
    LAND_H = 224;
  let coast;
  function coastline() {
    if (coast || !window.PAPER_LAND) return coast;
    const W = LAND_W,
      H = LAND_H,
      map = new Uint8Array(W * H),
      abc = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$~';
    let run = 0,
      shift = 0,
      at = 0,
      dry = 0;
    for (const ch of window.PAPER_LAND) {
      const d = abc.indexOf(ch);
      run |= (d & 31) << shift;
      if (d & 32) {
        shift += 5;
        continue;
      }
      map.fill(dry * 255, at, (at += run));
      dry ^= 1;
      run = shift = 0;
    }
    for (let y = 1; y < H; y += 2) map.subarray(y * W, y * W + W).reverse(); // the rows run back and forth
    const soft = (a, dx, dy) =>
      a.map((_, i) => {
        const x = i % W,
          y = (i / W) | 0,
          g = k => a[clamp(y + dy * k, 0, H - 1) * W + ((x + dx * k + W) % W)];
        return (g(-1) + 2 * a[i] + g(1)) / 4;
      });
    return (coast = soft(soft(map, 1, 0), 0, 1));
  }
  function landMask() {
    const field = land ? null : coastline();
    if (!field) return;
    const W = LAND_W,
      H = LAND_H;
    land = gl.createTexture();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, land);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, H, 0, gl.RED, gl.UNSIGNED_BYTE, field);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
  }

  /* ---------- Light and colour ---------- */
  const lin = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
  // 0 paper, 1 red, 2 blue, 3 ink, 4 grey, 5 pale blue, 6 pale red, 7 sand, 8 deep red, 9 sheet lines, 10 and 11 water
  const PALETTE = {
    light: [
      '#f7f6f2',
      '#dc3a26',
      '#2f5fd0',
      '#1d2738',
      '#c9ced6',
      '#b9cbf3',
      '#f3b6aa',
      '#e6d9c0',
      '#a82616',
      '#aab2be',
      '#5480e2',
      '#2450b2'
    ],
    dark: [
      '#f1f0ee',
      '#ee4b34',
      '#4d7df0',
      '#0d1428',
      '#aab4c8',
      '#a9bff2',
      '#f1ab9e',
      '#dccfb6',
      '#b02c1b',
      '#8794b0',
      '#6c95f5',
      '#3a66da'
    ]
  };
  const INK = {
    light: [
      [0.11, 0.15, 0.22, 0.38],
      [0.84, 0.2, 0.13, 0.95],
      [0.13, 0.33, 0.8, 0.95],
      [0.11, 0.15, 0.22, 0.8]
    ],
    dark: [
      [0.05, 0.08, 0.16, 0.5],
      [0.9, 0.25, 0.16, 1],
      [0.2, 0.4, 0.92, 1],
      [0.85, 0.89, 0.97, 0.75]
    ]
  };
  const KEY = unit([-0.42, 0.82, 0.86]),
    DIRS = [KEY];
  for (let i = 0; i < SKY; i++) {
    const y = i < 5 ? 0.3 : i < 10 ? 0.68 : 0.985,
      a = i * 2.3999632 + 0.4,
      r = Math.sqrt(1 - y * y);
    DIRS.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const LIGHT = (() => {
    const up = DIRS.slice(1).reduce((s, d) => s + d[1], 0),
      k = 0.56 / KEY[1],
      w = 0.42 / up;
    return DIRS.flatMap((d, i) => (i ? [w * 0.97, w * 1.0, w * 1.05] : [k * 1.015, k, k * 0.975]));
  })();
  function ortho(d, c, r) {
    // looks along -d at a ball of radius r
    const f = d,
      s = unit(Math.abs(f[1]) > 0.97 ? cross([0, 0, 1], f) : cross([0, 1, 0], f)),
      u = cross(f, s),
      k = 1 / r;
    return [
      s[0] * k,
      u[0] * k,
      -f[0] * k * 0.5,
      0,
      s[1] * k,
      u[1] * k,
      -f[1] * k * 0.5,
      0,
      s[2] * k,
      u[2] * k,
      -f[2] * k * 0.5,
      0,
      -dot(s, c) * k,
      -dot(u, c) * k,
      dot(f, c) * k * 0.5,
      1
    ];
  }
  function camera({ yaw, pitch, fov, look, dist, near, far }, aspect) {
    const cp = Math.cos(pitch),
      f = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp],
      eye = add(look, f, dist),
      s = [Math.cos(yaw), 0, -Math.sin(yaw)],
      u = cross(f, s),
      h = 1 / Math.tan(fov / 2),
      w = h / aspect,
      A = (far + near) / (near - far),
      B = (2 * far * near) / (near - far);
    return [
      s[0] * w,
      u[0] * h,
      f[0] * A,
      -f[0],
      s[1] * w,
      u[1] * h,
      f[1] * A,
      -f[1],
      s[2] * w,
      u[2] * h,
      f[2] * A,
      -f[2],
      -dot(s, eye) * w,
      -dot(u, eye) * h,
      -dot(f, eye) * A + B,
      dot(f, eye)
    ];
  }

  /* ---------- One stage: a scene on the page ---------- */
  const stages = new Set(),
    scenes = {},
    still = matchMedia('(prefers-reduced-motion: reduce)');
  const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  let ready;
  function buffers(scene) {
    const parts = scene.parts,
      nt = parts.reduce((s, p) => s + p.g.tris.length / 3, 0),
      ns = parts.reduce((s, p) => s + p.g.segs.length, 0),
      fixed = new Float32Array(nt * 21),
      dyn = new Float32Array(nt * 21),
      seg = new Float32Array(ns * 9);
    let k = 0;
    for (const { g } of parts)
      for (let i = 0; i < g.tris.length; i++) {
        const v = g.tris[i],
          t = (i / 3) | 0;
        fixed.set([g.uv[v * 2], g.uv[v * 2 + 1], g.front[t], g.back[t], ...(g.globe ? g.globe[v] : [0, 0, 0])], k);
        k += 7;
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buf = (data, use) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, use);
        return b;
      },
      attr = (i, n, stride, off, div) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4);
        if (div) gl.vertexAttribDivisor(i, 1);
      };
    const d = buf(dyn, gl.DYNAMIC_DRAW);
    attr(0, 3, 7, 0);
    attr(1, 4, 7, 3);
    buf(fixed, gl.STATIC_DRAW);
    attr(2, 2, 7, 0);
    attr(3, 2, 7, 2);
    attr(4, 3, 7, 4);
    const lines = gl.createVertexArray();
    gl.bindVertexArray(lines);
    const l = buf(seg, gl.DYNAMIC_DRAW);
    attr(0, 3, 9, 0, 1);
    attr(1, 3, 9, 3, 1);
    attr(2, 3, 9, 6, 1);
    gl.bindVertexArray(null);
    return { vao, lines, d, l, dyn, seg, nt, ns };
  }
  function fill(scene, dyn, seg) {
    let k = 0,
      j = 0;
    for (const { g, m, hide } of scene.parts) {
      const P = g.pts,
        M = m || I,
        n = P.length / 3,
        W = g.world || (g.world = new Float32Array(P.length));
      for (let i = 0; i < n; i++) {
        const x = P[i * 3],
          y = P[i * 3 + 1],
          z = P[i * 3 + 2],
          h = hide ? 0 : 1;
        W[i * 3] = (M[0] * x + M[1] * y + M[2] * z) * h + M[9];
        W[i * 3 + 1] = (M[3] * x + M[4] * y + M[5] * z) * h + M[10];
        W[i * 3 + 2] = (M[6] * x + M[7] * y + M[8] * z) * h + M[11];
      }
      for (let i = 0; i < g.tris.length; i += 3) {
        const a = g.tris[i] * 3,
          b = g.tris[i + 1] * 3,
          c = g.tris[i + 2] * 3,
          ux = W[b] - W[a],
          uy = W[b + 1] - W[a + 1],
          uz = W[b + 2] - W[a + 2],
          vx = W[c] - W[a],
          vy = W[c + 1] - W[a + 1],
          vz = W[c + 2] - W[a + 2];
        let nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
        for (const v of [a, b, c]) {
          dyn[k++] = W[v];
          dyn[k++] = W[v + 1];
          dyn[k++] = W[v + 2];
          dyn[k++] = nx;
          dyn[k++] = ny;
          dyn[k++] = nz;
          dyn[k++] = g.tint || 0;
        }
      }
      for (const s of g.segs) {
        const a = s[0] * 3,
          b = s[1] * 3;
        seg[j++] = W[a];
        seg[j++] = W[a + 1];
        seg[j++] = W[a + 2];
        seg[j++] = W[b];
        seg[j++] = W[b + 1];
        seg[j++] = W[b + 2];
        seg[j++] = s[2];
        seg[j++] = hide ? 1 : g.fold;
        seg[j++] = s[2] === 3 ? s[3] : 0;
      }
    }
  }
  /** Where the camera stands. cam.w and cam.h are the width and height, in scene units, that must fit the box. */
  function frame({ scene, box, canvas, t, px, py }) {
    const c = scene.cam.now ? { ...scene.cam, ...scene.cam.now } : scene.cam,
      f = c.from || c,
      k = ease(t),
      get = (n, or) => mix(f[n] ?? c[n] ?? or, c[n] ?? or, k),
      sway = c.sway ?? 14,
      half = Math.tan((get('fov', 20) * rad) / 2),
      scale = Math.min(box.w / get('w', 2), box.h / get('h', 2)),
      dist = box.h / (2 * scale * half),
      look = c.look || [0, 0, 0],
      from = f.look || look,
      r = scene.ball?.r || c.w || 2;
    return {
      yaw: (get('yaw', 0) + px * sway) * rad,
      pitch: clamp(get('pitch', 24) + py * sway * 0.5, 3, 89.9) * rad,
      fov: 2 * Math.atan((half * canvas.clientHeight) / box.h),
      look: look.map((v, i) => mix(from[i], v, k)),
      dist,
      near: Math.max(dist * 0.1, dist - r * 2.2),
      far: dist + r * 4
    };
  }
  /** Where a point of the scene lands, in pixels of the host element, and whether it faces the reader. */
  function place(stage, p) {
    const c = frame(stage),
      w = stage.canvas.clientWidth,
      h = stage.canvas.clientHeight,
      M = camera(c, w / h),
      W = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
    return [
      (((M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / W + 1) * w) / 2 - (w - stage.box.w) / 2,
      ((1 - (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / W) * h) / 2 - (h - stage.box.h) / 2
    ];
  }
  function draw(stage, fine) {
    const { scene, canvas, ctx } = stage,
      W = canvas.width,
      H = canvas.height,
      k = fine ? 1 : load,
      w = Math.round(W * k),
      h = Math.round(H * k);
    if (!W || !H) return;
    scene.pose?.(stage);
    if (!ready || !gl) return flat(stage);
    const G = stage.gpu || (stage.gpu = buffers(scene)),
      mode = theme(),
      pal = scene.palette?.[mode] || PALETTE[mode];
    fill(scene, G.dyn, G.seg);
    if (scene.globe) landMask();
    if (view.width < w || view.height < h) {
      view.width = wide = Math.max(wide, w);
      view.height = tall = Math.max(tall, h);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.d);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.dyn);
    gl.bindBuffer(gl.ARRAY_BUFFER, G.l);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.seg);
    const c = scene.ball?.c || scene.cam.look || [0, 0, 0],
      r = scene.ball?.r || Math.max(scene.cam.w || 2, scene.cam.h || 2) * 0.75,
      L = DIRS.map(d => ortho(d, c, r)),
      flatL = new Float32Array(L.flat());
    gl.bindFramebuffer(gl.FRAMEBUFFER, depth);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    gl.useProgram(programs.depth.p);
    gl.bindVertexArray(G.vao);
    L.forEach((m, i) => {
      if (i) {
        const j = i - 1;
        gl.viewport(1024 + 256 * (j % 4), 256 * (j >> 2), 256, 256);
      } else gl.viewport(0, 0, 1024, 1024);
      gl.uniformMatrix4fv(programs.depth.u.uVP, false, m);
      gl.drawArrays(gl.TRIANGLES, 0, G.nt * 3);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, w + 2, h + 2);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.scissor(0, 0, w, h);
    const cam = frame(stage),
      VP = camera(cam, w / h),
      lights = p => {
        gl.useProgram(p.p);
        gl.uniformMatrix4fv(p.u.uVP, false, VP);
        gl.uniform1i(p.u.uMap, 0);
        gl.uniform1i(p.u.uRaw, 1);
        gl.uniformMatrix4fv(p.u.uL, false, flatL);
        gl.uniform3fv(p.u.uD, DIRS.flat());
        gl.uniform3fv(p.u.uE, LIGHT);
        gl.uniform4f(p.u.uPen, 0.085, 0.55, 0.0035, 0.0022);
      };
    if (scene.floor !== null) {
      const p = fine ? programs.floorFine : programs.floor;
      lights(p);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(p.u.uSize, w, h);
      gl.uniform4f(p.u.uAt, c[0], scene.floor ?? 0, c[2], 0);
      gl.uniform1f(p.u.uR, r * 1.9);
      gl.uniform4f(p.u.uShade, ...(mode === 'dark' ? [0.005, 0.01, 0.04, 0.92] : [0.09, 0.12, 0.2, 0.74 * (scene.shade ?? 1)]));
      gl.bindVertexArray(quadVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    {
      const p = fine ? programs.sheetFine : programs.sheet;
      lights(p);
      gl.uniform1f(p.u.uBias, r * 0.004);
      gl.uniform3fv(
        p.u.uPal,
        new Float32Array(48).map((_, i) => (pal._ || (pal._ = pal.flatMap(lin)))[i] ?? 0)
      );
      if (scene.globe) {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, land);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1i(p.u.uLand, 2);
      gl.uniform1f(p.u.uMapSoft, 14);
      gl.uniform3fv(p.u.uSea, lin(mode === 'dark' ? '#f1f0ee' : '#f7f6f2'));
      gl.uniform3fv(p.u.uSoil, lin(mode === 'dark' ? '#4d7df0' : '#3f69cf'));
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1, 1);
      gl.bindVertexArray(G.vao);
      gl.drawArrays(gl.TRIANGLES, 0, G.nt * 3);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (G.ns) {
      const p = programs.line;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(p.u.uVP, false, VP);
      gl.uniform3f(p.u.uPx, w / 2, h / 2, stage.dpr * k);
      gl.uniform4fv(p.u.uInk, (scene.ink?.[mode] || INK[mode]).flat());
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.bindVertexArray(G.lines);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.ns);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(view, 0, view.height - h, w, h, 0, 0, W, H);
  }
  /** Without a graphics card: the same scene as plain shaded facets, painted back to front on a soft shadow. */
  const NEAR = [
      KEY,
      ...[
        [0.14, 0, 0],
        [-0.14, 0, 0],
        [0, 0, 0.14],
        [0, 0, -0.14]
      ].map(d => unit(add(KEY, d)))
    ],
    ABOVE = DIRS.slice(6, 12);
  function flat(stage) {
    const { scene, canvas, ctx } = stage,
      w = canvas.width,
      h = canvas.height,
      mode = theme(),
      pal = scene.palette?.[mode] || PALETTE[mode];
    const S = stage.soft || (stage.soft = plan(scene));
    fill(scene, S.dyn, S.seg);
    const cam = frame(stage),
      M = camera(cam, w / h),
      D = S.dyn,
      list = [],
      far = [];
    const see = (x, y, z, W, H) => {
      const q = M[3] * x + M[7] * y + M[11] * z + M[15];
      return [
        ((1 + (M[0] * x + M[4] * y + M[8] * z + M[12]) / q) * W) / 2,
        ((1 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / q) * H) / 2,
        q
      ];
    };
    const tone = (hex, e) => `rgb(${lin(hex).map(v => Math.round(255 * Math.min(1, Math.pow(v * e, 1 / 2.2))))})`;
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    if (scene.floor !== null) shadow(stage, see, mode);

    let k = 0,
      n = 0;
    for (const { g } of scene.parts)
      for (let t = 0; t < g.tris.length / 3; t++, n++, k += 21) {
        const p = [0, 7, 14].map(o => see(D[k + o], D[k + o + 1], D[k + o + 2], w, h)),
          z = (far[n] = g.over?.[t] ? Math.min(...g.over[t].map(i => far[n - t + i])) : p[0][2] + p[1][2] + p[2][2]),
          front = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) < 0;
        if (!front && D[k + 6] > 0.5) continue; // the inside of a closed shape is never seen
        const N = [D[k + 3], D[k + 4], D[k + 5]].map(v => (front ? v : -v)),
          e = 0.5 + 0.12 * N[1] + 0.42 * Math.max(0, dot(N, KEY)),
          land = front && S.land.get(n);
        const face = land ? tone(mode === 'dark' ? '#f1f0ee' : '#f7f6f2', e) : tone(pal[(front ? g.front : g.back)[t]] || pal[0], e);
        list.push([
          z,
          () => {
            ctx.fillStyle = ctx.strokeStyle = face;
            ctx.lineWidth = 1;
            ctx.beginPath();
            p.forEach(q => ctx.lineTo(q[0], q[1]));
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            if (!land) return;
            ctx.fillStyle = ctx.strokeStyle = tone(mode === 'dark' ? '#4d7df0' : '#3f69cf', e);
            ctx.beginPath();
            for (let i = 0; i < land.length; i += 2) {
              const a = land[i],
                b = land[i + 1],
                c = 1 - a - b;
              ctx[i % 6 ? 'lineTo' : 'moveTo'](p[0][0] * c + p[1][0] * a + p[2][0] * b, p[0][1] * c + p[1][1] * a + p[2][1] * b);
              if (i % 6 === 4) ctx.closePath();
            }
            ctx.fill();
            ctx.stroke();
          }
        ]);
      }
    const ink = scene.ink?.[mode] || INK[mode],
      r = scene.ball?.r || Math.max(scene.cam.w || 2, scene.cam.h || 2) * 0.75,
      css = (c, a) => `rgba(${c.slice(0, 3).map(v => Math.round(v * 255))},${a})`;
    for (let j = 0; j < S.seg.length; j += 9) {
      const a = see(S.seg[j], S.seg[j + 1], S.seg[j + 2], w, h),
        b = see(S.seg[j + 3], S.seg[j + 4], S.seg[j + 5], w, h),
        [kind, fold, wide] = S.seg.subarray(j + 6, j + 9),
        f = ease((fold - 0.12) / 0.63);
      if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.5) continue;
      const line = (style, width, dash = []) => {
        ctx.strokeStyle = style;
        ctx.lineWidth = width * stage.dpr;
        ctx.setLineDash(dash.map(v => v * stage.dpr));
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        ctx.setLineDash([]);
      };
      const on = S.on[j / 9];
      list.push([
        on.length ? Math.min(...on.map(i => far[i])) : (a[2] + b[2]) * 1.5 - r * (kind > 2 ? 0.3 : 0.04),
        () => {
          if (kind > 2) line(css(ink[3], ink[3][3]), wide * 2);
          else if (kind < 1) line(css(ink[0], mix(ink[0][3], 0.16, f)), 1.2);
          else {
            if (f < 1) line(css(ink[kind], ink[kind][3] * (1 - f)), 1.24, kind < 2 ? [9, 2.6, 2.4, 3] : [4.6, 3.4]);
            if (f) line(kind < 2 ? `rgba(255,255,255,${0.3 * f})` : css(ink[0], 0.2 * f), 1.24);
          }
        }
      ]);
    }
    list.sort((a, b) => b[0] - a[0]).forEach(([, paint]) => paint());
  }
  /** What the light painter needs to know once per scene: its buffers, which faces a line lies on, and which corners of a globe are land. */
  function plan(scene) {
    const sum = f => scene.parts.reduce((s, p) => s + f(p.g), 0),
      land = new Map(),
      on = [],
      step = 7;
    let n = 0,
      first = 0;
    for (const { g } of scene.parts) {
      const at = i => [0, 1, 2].map(c => Math.round(g.pts[i * 3 + c] * 500)).join(),
        side = (a, b) => [at(a), at(b)].sort().join('|'),
        sides = new Map();
      for (let t = 0; t < g.tris.length / 3; t++)
        for (let i = 0; i < 3; i++) {
          const k = side(g.tris[t * 3 + i], g.tris[t * 3 + ((i + 1) % 3)]);
          sides.set(k, [...(sides.get(k) || []), first + t]);
        }
      for (const s of g.segs) on.push(sides.get(side(s[0], s[1])) || []);
      first += g.tris.length / 3;
    }
    for (const { g } of scene.parts)
      for (let t = 0; t < g.tris.length / 3; t++, n++) {
        const G = g.globe && [0, 1, 2].map(i => g.globe[g.tris[t * 3 + i]]);
        if (!G || !coastline()) continue;
        const out = [];
        const dry = (a, b) => {
          const q = [0, 1, 2].map(i => G[0][i] * (1 - a - b) + G[1][i] * a + G[2][i] * b),
            d = unit(q),
            [u, v] = q[2] > 1.5 ? q : [Math.atan2(d[0], d[2]) / (2 * Math.PI) + 0.5, 0.5 - Math.asin(clamp(d[1], -1, 1)) / Math.PI];
          return coast[clamp(Math.floor(v * LAND_H), 0, LAND_H - 1) * LAND_W + ((Math.floor(u * LAND_W) + LAND_W) % LAND_W)] > 117;
        };
        for (let i = 0; i < step; i++)
          for (let j = 0; j < step - i; j++)
            for (const up of [true, false]) {
              const c = up
                ? [
                    [i, j],
                    [i + 1, j],
                    [i, j + 1]
                  ]
                : [
                    [i + 1, j],
                    [i + 1, j + 1],
                    [i, j + 1]
                  ];
              if (!up && i + j > step - 2) continue;
              if (dry(c.reduce((s, q) => s + q[0], 0) / 3 / step, c.reduce((s, q) => s + q[1], 0) / 3 / step))
                out.push(...c.flat().map(v => v / step));
            }
        land.set(n, out);
      }
    return {
      dyn: new Float32Array(sum(g => g.tris.length * 7)),
      seg: new Float32Array(sum(g => g.segs.length * 9)),
      on,
      land,
      floor: document.createElement('canvas')
    };
  }
  /** The shadow on the floor: the outline of every facet as a few lights throw it, painted small and enlarged so that it is soft. */
  function shadow(stage, see, mode) {
    const { scene, canvas, ctx, soft: S } = stage,
      W = Math.ceil(canvas.width / stage.dpr / 5),
      H = Math.ceil(canvas.height / stage.dpr / 5),
      y0 = scene.floor ?? 0,
      D = S.dyn;
    S.floor.width = W;
    S.floor.height = H;
    const c = S.floor.getContext('2d');
    for (const d of [...NEAR, ...ABOVE]) {
      const key = NEAR.includes(d),
        a = (mode === 'dark' ? 0.34 : 0.25 * (scene.shade ?? 1)) * (key ? 1 / NEAR.length : 0.13);
      c.fillStyle = mode === 'dark' ? `rgba(1,3,10,${a})` : `rgba(23,31,51,${a})`;
      c.beginPath();
      for (let k = 0; k < D.length; k += 21) {
        const p = [0, 7, 14].map(o => {
          const t = Math.max(0, D[k + o + 1] - y0) / d[1];
          return see(D[k + o] - d[0] * t, y0, D[k + o + 2] - d[2] * t, W, H);
        });
        if ((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) < (p[1][1] - p[0][1]) * (p[2][0] - p[0][0])) p.reverse(); // all turn the same way, so that overlaps add up to one shape
        p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
        c.closePath();
      }
      c.fill();
    }
    c.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [
      [W, 0],
      [0, H]
    ]) {
      const g = c.createLinearGradient(0, 0, x, y);
      [
        [0, 0],
        [0.13, 1],
        [0.87, 1],
        [1, 0]
      ].forEach(([o, a]) => g.addColorStop(o, `rgba(0,0,0,${a})`));
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(S.floor, 0, 0, canvas.width, canvas.height);
  }

  /* ---------- Running ---------- */
  let running = 0,
    before = 0,
    load = 1,
    late = 0;
  function tick(now) {
    if (ready === undefined) ready = start();
    if (ready === null) ready = finish();
    if (ready === null) {
      before = now;
      running = requestAnimationFrame(tick);
      return;
    }
    const gap = (now - before) / 1000 || 0.016,
      dt = Math.min(0.05, gap);
    before = now;
    let busy = false;
    // A slow machine gets smaller moving pictures; the one that stays is always sharp.
    late = gap > 0.03 && gap < 0.4 ? late + 1 : Math.max(0, late - 1);
    if (late > 9 && load > 0.5) {
      load -= 0.2;
      late = 0;
    }
    for (const s of stages)
      if (s.seen && s.awake && s.box) {
        s.time += dt;
        const calm = still.matches;
        if (s.go) s.t = calm ? 1 : Math.min(1, s.t + dt / (s.scene.time || 2.2));
        s.px += (s.tx - s.px) * Math.min(1, dt * 5);
        s.py += (s.ty - s.py) * Math.min(1, dt * 5);
        const moving = Math.abs(s.tx - s.px) + Math.abs(s.ty - s.py) > 0.002;
        if (!moving) {
          s.px = s.tx;
          s.py = s.ty;
        }
        draw(s);
        s.awake = !document.hidden && ((s.go && s.t < 1) || moving || (!calm && (s.scene.alive?.(s) ?? false)));
        busy ||= s.awake;
        if (!s.awake) draw(s, true);
      }
    running = busy ? requestAnimationFrame(tick) : 0;
  }
  function wake(s) {
    s.awake = true;
    if (!running) {
      before = performance.now();
      running = requestAnimationFrame(tick);
    }
  }
  function measure(s) {
    const w = s.host.clientWidth,
      h = s.host.clientHeight;
    if (!w || !h) {
      if (s.box) {
        s.canvas.width = s.canvas.height = 0;
        s.box = null;
        s.awake = s.go = s.seen = false;
        if (s.scene.enter !== false && !still.matches) s.t = 0;
      }
      return;
    }
    const b = s.scene.bleed ?? 0.22,
      W = Math.round(w * (1 + 2 * b)),
      H = Math.round(h * (1 + 2 * b));
    s.box = { w, h };
    s.dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 2 : 2.5, 2600 / Math.max(W, H));
    s.canvas.style.cssText = `position:absolute;left:${-w * b}px;top:${-h * b}px;width:${W}px;height:${H}px;max-width:none;pointer-events:none`;
    const cw = Math.round(W * s.dpr),
      ch = Math.round(H * s.dpr);
    if (s.canvas.width !== cw || s.canvas.height !== ch) {
      s.canvas.width = cw;
      s.canvas.height = ch;
    }
    wake(s);
  }
  const seen = new IntersectionObserver(
    list => {
      for (const e of list) {
        const s = e.target._paper;
        if (!s) continue;
        s.seen = e.isIntersecting;
        if (e.isIntersecting) {
          if (e.intersectionRatio > 0.3 || e.boundingClientRect.top < innerHeight * 0.75) s.go = true;
          wake(s);
        }
      }
    },
    { rootMargin: '10% 0px', threshold: [0, 0.15, 0.35, 0.6] }
  );
  const sized = new ResizeObserver(list => list.forEach(e => e.target._paper && measure(e.target._paper)));

  /** Put a scene on an element. state is anything the scene reads while it moves. */
  function mount(host, name = host.dataset.paper, state = {}) {
    if (host._paper) return host._paper;
    const make = scenes[name];
    if (!make) return null;
    const canvas = document.createElement('canvas'),
      scene = make(state, host);
    canvas.setAttribute('aria-hidden', 'true');
    host.append(canvas);
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const s = (host._paper = {
      host,
      scene,
      state,
      canvas,
      ctx: canvas.getContext('2d'),
      t: scene.enter === false || still.matches ? 1 : 0,
      time: 0,
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
      go: false,
      seen: false,
      awake: false,
      wake: () => wake(s),
      again: () => {
        s.t = 0;
        s.go = true;
        wake(s);
      }
    });
    stages.add(s);
    measure(s);
    seen.observe(host);
    sized.observe(host);
    const area = host.closest('[data-paper-area]') || host;
    if (matchMedia('(hover: hover)').matches) {
      area.addEventListener(
        'pointermove',
        e => {
          const r = host.getBoundingClientRect();
          s.tx = clamp((e.clientX - r.left - r.width / 2) / Math.max(r.width, 300), -1, 1);
          s.ty = clamp((e.clientY - r.top - r.height / 2) / Math.max(r.height, 300), -1, 1);
          wake(s);
        },
        { passive: true }
      );
      area.addEventListener('pointerleave', () => {
        s.tx = s.ty = 0;
        wake(s);
      });
    }
    return s;
  }
  function unmount(host) {
    const s = host._paper;
    if (!s) return;
    stages.delete(s);
    seen.unobserve(host);
    sized.unobserve(host);
    if (s.gpu && gl) {
      gl.deleteVertexArray(s.gpu.vao);
      gl.deleteVertexArray(s.gpu.lines);
      gl.deleteBuffer(s.gpu.d);
      gl.deleteBuffer(s.gpu.l);
    }
    s.canvas.remove();
    delete host._paper;
  }
  function scan(root = document) {
    stages.forEach(s => s.host.isConnected || unmount(s.host));
    root.querySelectorAll('[data-paper]').forEach(h => mount(h));
  }
  addEventListener('site-theme-change', () => stages.forEach(wake));
  document.addEventListener('visibilitychange', () => document.hidden || stages.forEach(wake));
  still.addEventListener('change', () => stages.forEach(wake));
  window.Paper = {
    scenes,
    place,
    mount,
    unmount,
    scan,
    stages,
    net,
    shape,
    geometry: { clamp, mix, ease, rad, sub, add, dot, cross, unit, mul, put, turn, move, size, at, triangulate, normalOf, I }
  };
})();
