/* Draws every fare tile on one WebGL canvas inside the hero.
   Springs and card shaders adapted from the Living Page kit by VBASE. */
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const spring = (x = 0) => ({ x, v: 0 });
export const pull = (s, to, stiffness, damping, dt) => { s.v += ((to - s.x) * stiffness - s.v * 2 * damping * Math.sqrt(stiffness)) * dt; s.x += s.v * dt; return s.x; };

const VS = `#version 300 es
in vec2 q;in vec4 a0,a1,a2;uniform vec2 S;uniform float cam;out vec2 u;out vec3 nn,pp;flat out float id,al,k;flat out vec2 sz;
mat3 rot(vec3 r){float a=sin(r.x),b=cos(r.x),c=sin(r.y),d=cos(r.y),e=sin(r.z),f=cos(r.z);return mat3(f,e,0,-e,f,0,0,0,1)*mat3(d,0,-c,0,1,0,c,0,d)*mat3(1,0,0,0,b,a,0,-a,b);}
void main(){vec2 s=vec2(a1.z,a1.w);k=a2.w;float g=k>.5?1.5:1.;vec3 p=vec3(q*s*.5*g,0.);vec3 n=vec3(0,0,1);float b=a2.z*2.;if(abs(b)>.001){float t=q.x*g*b*.5;float r=s.x/b;p.x=sin(t)*r;p.z=(cos(t)-1.)*r;n=vec3(sin(t),0.,cos(t));}
 mat3 R=rot(vec3(a0.w,a1.xy));p=R*p+a0.xyz;nn=R*n;pp=p;if(k>.5){p.y-=6.+s.y*.12;p.z-=10.;}float w=max(.05,1.-p.z/cam);u=q*g;id=a2.x;al=a2.y;sz=s;gl_Position=vec4(p.xy/S*2.,p.z/6000.*w,w);}`;
const FS = `#version 300 es
precision highp float;in vec2 u;in vec3 nn,pp;flat in float id,al,k;flat in vec2 sz;uniform sampler2D tx;uniform vec2 grid;uniform float rad,shade;out vec4 o;
void main(){float r=rad*min(sz.x,sz.y);vec2 h=sz*.5,p=abs(u)*h-(h-r);float d=length(max(p,0.))+min(max(p.x,p.y),0.)-r;
 if(k>.5){float s=min(sz.x,sz.y)*.34;float a=1.-smoothstep(-s,s*.9,d);o=vec4(0,0,0,a*a*shade*al);return;}
 float a=1.-smoothstep(-.8,.8,d/max(fwidth(d),.0001)*.8);if(a<.004)discard;
 vec3 n=normalize(nn);float f=gl_FrontFacing?-1.:1.;n*=f;vec2 c=vec2(mod(id,grid.x),floor(id/grid.x)),t=u*vec2(.5,-.5)+.5;if(f<0.)t.x=1.-t.x;t=mix(vec2(.004),vec2(.996),t);
 vec3 col=texture(tx,(c+t)/grid).rgb;float l=.84+.24*dot(n,normalize(vec3(-.35,.75,.6)));col*=f<0.?mix(l,.62,.5):l;o=vec4(col*a*al,a*al);}`;

/**
 * @param {HTMLElement} host   positioned box the canvas fills; all coordinates are relative to it
 * @param {object} o  count, ratio, cell [w,h], draw(ctx,w,h,i), place(i, T, box) => target, step(T, dt, box), calm, lost(),
 *   lead(i) => 0, 1, 2... for tiles that were chosen, undefined for the rest
 */
export async function fareMap(host, o) {
  const cv = document.createElement('canvas'); cv.className = 'tiles'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
  let tex = null, prog, vao, ib, data, cols, rows; const N = o.count;
  if (gl) {
    const shader = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null;
  }
  const uniforms = {}, uni = (n) => (uniforms[n] ??= gl.getUniformLocation(prog, n));
  if (prog && N) {
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const strip = []; for (let i = 0; i <= 10; i++) strip.push(i / 5 - 1, -1, i / 5 - 1, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    const q = gl.getAttribLocation(prog, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    ib = gl.createBuffer(); data = new Float32Array(N * 24); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    ['a0', 'a1', 'a2'].forEach((n, i) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(l, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    /* every face on one sheet, so all tiles cost one draw */
    await Promise.all(['900 40px Satoshi', '700 40px Satoshi', '500 40px Outfit'].map((f) => document.fonts.load(f))).catch(() => {});
    const [cw, ch] = o.cell, sheet = document.createElement('canvas'), x = sheet.getContext('2d');
    cols = Math.ceil(Math.sqrt(N * (ch / cw))); rows = Math.ceil(N / cols); sheet.width = cols * cw; sheet.height = rows * ch;
    for (let i = 0; i < N; i++) { x.save(); x.translate((i % cols) * cw, ((i / cols) | 0) * ch); x.beginPath(); x.rect(0, 0, cw, ch); x.clip(); o.draw(x, cw, ch, i); x.restore(); }
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    host.append(cv);
    cv.addEventListener('webglcontextlost', () => { tex = null; cv.remove(); o.lost?.(); });
  }
  const st = Array.from({ length: N }, () => ({ x: new Float32Array(10), v: new Float32Array(10), on: false })), order = st.map((_, i) => i);
  let quality = 1, slow = 0, T = 0, last = 0, raf = 0, seen = true, since = 0;

  const paint = (box) => {
    const dpr = Math.min(2, devicePixelRatio || 1) * quality, W = Math.round(box.w * dpr), H = Math.round(box.h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const up = (i) => st[i].x[2] + (o.lead(i) === undefined ? 0 : 1e4); order.sort((m, n) => up(m) - up(n)); /* chosen tiles always pass in front */
    let p = 0, cnt = 0;
    for (const i of order) { const x = st[i].x; if (x[8] < 0.01) continue; for (let sh = 1; sh >= 0; sh--) { data.set([x[0], x[1], x[2], x[3], x[4], x[5], Math.abs(x[6]), Math.abs(x[7]), i, clamp(x[8]), x[9], sh], p); p += 12; cnt++; } }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!cnt) return;
    gl.useProgram(prog); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, p));
    gl.uniform2f(uni('S'), box.w, box.h); gl.uniform1f(uni('cam'), 1500); gl.uniform2f(uni('grid'), cols, rows); gl.uniform1f(uni('rad'), 0.15); gl.uniform1f(uni('shade'), 0.22);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 22, cnt);
  };
  const frame = (dt) => {
    T += dt; const r = host.getBoundingClientRect(), box = { w: r.width, h: r.height, left: r.left, top: r.top };
    o.step(T, dt, box); if (!tex) return;
    for (let i = 0; i < N; i++) {
      const q = o.place(i, T, box), s = st[i], n = o.lead(i), chosen = n !== undefined;
      const late = chosen ? clamp((T - since) * 5 - n * 0.45, 0.02, 1) : clamp((T - since) * 2.6 - (i / N) * 0.9, 0.04, 1); /* they leave one after another */
      for (let j = 0; j < 10; j++) {
        if (o.calm || !s.on) { s.x[j] = j === 8 && !o.calm ? 0 : q[j]; s.v[j] = 0; continue; }
        const kk = (j === 8 ? 60 : j > 5 || chosen ? 70 : 48) * late, z = chosen || j > 5 ? 1 : 0.82; /* chosen tiles stop without overshooting */ s.v[j] += ((q[j] - s.x[j]) * kk - s.v[j] * 2 * z * Math.sqrt(kk)) * dt; s.x[j] += s.v[j] * dt;
      }
      s.on = true;
    }
    paint(box);
  };
  const tick = (now) => {
    raf = requestAnimationFrame(tick); const real = last ? now - last : 16; if (real < 14 && last) return; last = now;
    if (real < 200 && real > 26) { if (++slow > 45 && quality > 0.7) { quality -= 0.2; slow = 0; } } else if (slow) slow -= 0.25;
    frame(clamp(real / 1000, 0.001, 0.05));
  };
  /* with motion off, draw once per change instead of running a clock */
  const run = () => { cancelAnimationFrame(raf); if (o.calm) { if (seen) raf = requestAnimationFrame(() => frame(0.016)); return; } if (seen && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { rootMargin: '80px' }).observe(host);
  new ResizeObserver(() => o.calm && run()).observe(host);
  document.addEventListener('visibilitychange', run); run();
  return { drawn: Boolean(tex), changed() { since = T; if (o.calm) run(); } };
}
