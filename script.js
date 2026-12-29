{
  const $ = id => document.getElementById(id);
  const all = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const part = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Préparation : lettres, mots, répétitions
  let i = 0;
  all('.w').forEach(w => {
    w.innerHTML = [...w.textContent].map(c => `<span class="ch" style="--i:${i++}"><span>${c}</span></span>`).join('');
  });
  all('.words').forEach(h => {
    h.innerHTML = h.textContent.split(' ').map(w => `<span>${w}</span>`).join(' ');
  });
  all('[data-n]').forEach(e => {
    e.innerHTML = Array.from({ length: e.dataset.n }, (_, k) => `<i style="--i:${k}"></i>`).join('');
  });
  const tick = $('ticker');
  tick.innerHTML += tick.innerHTML + tick.innerHTML + tick.innerHTML;

  // Lumières de scène (WebGL)
  const cv = $('lights'), hero = $('haut');
  const gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
  let draw = null;
  const mouse = { x: .5, y: .45, tx: .5, ty: .45, last: -9999 };
  if (gl) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform vec2 r,m;uniform float t;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fog(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+9.)*.15;}
      float beam(vec2 u,vec2 o,float a,float w){vec2 d=u-o;float l=length(d);float x=abs(atan(d.x,-d.y)-a);return (smoothstep(w,0.,x)*.75+smoothstep(w*.35,0.,x)*.6)*exp(-l*.75)+.018/(l*l+.012)*.6;}
      void main(){
        vec2 u=gl_FragCoord.xy/r.y;float A=r.x/r.y;
        float s=.35+1.15*fog(u*2.3+vec2(t*.13,-t*.07));
        vec3 red=vec3(1.,.09,.2),blu=vec3(.13,.27,1.),wht=vec3(1.,.9,.93);
        vec3 c=vec3(.03,.023,.046);
        c+=red*beam(u,vec2(A*.08,1.06),.45+sin(t*.5)*.38,.2)*s*1.5;
        c+=blu*beam(u,vec2(A*.92,1.06),-.45+sin(t*.43+1.)*.38,.2)*s*1.7;
        c+=red*beam(u,vec2(A*.7,1.06),sin(t*.37+2.)*.6,.12)*s;
        c+=blu*beam(u,vec2(A*.3,1.06),sin(t*.41+4.)*.6,.12)*s*1.2;
        vec2 o=vec2(A*.5,1.12),d=m-o;
        c+=wht*beam(u,o,atan(d.x,-d.y),.15)*s*1.05;
        c+=wht*exp(-dot(u-m,u-m)*9.)*.16*s;
        c+=mix(red,blu,u.x/A)*smoothstep(.45,0.,u.y)*.28*s;
        c=1.-exp(-c*1.35);
        c+=(h(gl_FragCoord.xy+t)-.5)*.035;
        gl_FragColor=vec4(c,1.);
      }`));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
      gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
      const U = k => gl.getUniformLocation(prog, k), ur = U('r'), um = U('m'), ut = U('t');
      const size = () => {
        const q = innerWidth < 760 ? .7 : .6;
        cv.width = Math.max(1, hero.clientWidth * q); cv.height = Math.max(1, hero.clientHeight * q);
        gl.viewport(0, 0, cv.width, cv.height);
        if (calm) draw(3000);
      };
      draw = ms => {
        gl.uniform2f(ur, cv.width, cv.height);
        gl.uniform2f(um, mouse.x * cv.width / cv.height, 1 - mouse.y);
        gl.uniform1f(ut, (ms / 1000) % 600);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      size(); addEventListener('resize', size);
      cv.addEventListener('webglcontextlost', () => { draw = null; cv.style.display = 'none'; });
    } else cv.style.display = 'none';
  } else cv.style.display = 'none';

  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    mouse.tx = (e.clientX - b.left) / b.width; mouse.ty = (e.clientY - b.top) / b.height;
    mouse.last = performance.now();
  });

  // Compteur
  const num = $('n');
  const count = () => {
    const t0 = performance.now();
    const step = t => {
      const k = clamp((t - t0) / 1800);
      num.textContent = Math.round(174 * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (!calm) {
    all('.cols p,.offers>h2,.contact>div,form').forEach(e => e.classList.add('up-in'));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      if (e.target === num) count(); else e.target.classList.add('on');
    }), { threshold: .15 });
    all('.up-in').forEach(e => io.observe(e)); io.observe(num);
  } else all('.words span').forEach(s => s.classList.add('on'));

  // Boucle d'animation liée au défilement
  const head = document.querySelector('header');
  const letters = all('.ch'), grow = letters.map(() => 1);
  const words = all('.words span'), cards = all('article');
  const bunk = $('bunker'), pin = bunk.firstElementChild;
  const [dl, dr] = all('.door');
  let y0 = scrollY, vel = 0, tx = 0, bp = 0, half = tick.scrollWidth / 4;
  addEventListener('resize', () => { half = tick.scrollWidth / 4; });
  document.fonts.ready.then(() => { half = tick.scrollWidth / 4; });

  let before = performance.now();
  const frame = ms => {
    const dt = Math.min(50, ms - before) / 16.7; before = ms;
    const vh = innerHeight, y = scrollY, dy = y - y0; y0 = y;
    vel += (dy - vel) * .12;
    head.classList.toggle('solid', y > vh * .7);
    if (dy > 2 && y > vh) head.classList.add('up'); else if (dy < -2 || y < vh) head.classList.remove('up');

    if (y < vh) {
      if (ms - mouse.last > 2500) { // sans curseur, le projecteur balaie le nom tout seul
        mouse.tx = .5 + Math.sin(ms / 1500) * .42; mouse.ty = .55 + Math.sin(ms / 1100) * .14;
      }
      mouse.x += (mouse.tx - mouse.x) * .07 * dt; mouse.y += (mouse.ty - mouse.y) * .07 * dt;
      if (draw) draw(ms);
      const boxes = letters.map(l => [l.offsetLeft + l.offsetWidth / 2, l.offsetTop + l.offsetHeight / 2]);
      const h1 = letters[0].closest('h1');
      const mx = mouse.x * innerWidth - h1.offsetLeft, my = mouse.y * vh - h1.offsetTop;
      letters.forEach((l, k) => {
        const d = Math.hypot((boxes[k][0] - mx) / innerWidth, (boxes[k][1] - my) / vh * .6);
        grow[k] += (1 + (innerWidth < 760 ? .14 : .3) * Math.exp(-d * d * 28) - grow[k]) * .12 * dt;
        l.style.transform = `translateY(${y * -.02 * (k % 3)}px) scaleY(${grow[k].toFixed(3)})`;
      });
    }

    tx = (tx + (1.4 + Math.abs(vel) * .5) * dt) % (half || 1);
    tick.style.transform = `translateX(${-tx}px) skewX(${clamp(-vel * .25, -12, 12)}deg)`;

    words.forEach(w => w.classList.toggle('on', w.getBoundingClientRect().top < vh * .78));

    const b = bunk.getBoundingClientRect();
    if (b.top < vh && b.bottom > 0) {
      const p = clamp(-b.top / (b.height - vh));
      bp += (p - bp) * Math.min(1, .16 * dt);
      const open = part(bp, .3, .75);
      pin.style.setProperty('--r', part(bp, .02, .34) * 270 + 'deg');
      pin.style.setProperty('--f', part(bp, .28, .42) * (1 - part(bp, .42, .72)));
      pin.style.setProperty('--s', .72 + .28 * part(bp, .4, .85));
      pin.style.setProperty('--o', part(bp, .4, .7));
      const shake = bp > .2 && bp < .36 ? Math.sin(ms / 18) * 3 : 0;
      dl.style.transform = `translate(${-open * 101}%,${shake}px)`;
      dr.style.transform = `translate(${open * 101}%,${-shake}px)`;
    }

    cards.forEach((c, k) => {
      const next = cards[k + 1]; if (!next) return;
      const t = clamp(1 - (next.getBoundingClientRect().top - 60) / vh);
      c.style.transform = t > .15 ? `scale(${1 - .07 * part(t, .15, 1)})` : '';
    });
    requestAnimationFrame(frame);
  };
  if (!calm) requestAnimationFrame(frame); else if (draw) draw(3000);

  // Le lien « Bunker » mène directement à la scène ouverte
  const enter = smooth => {
    const top = bunk.offsetTop + bunk.offsetHeight - innerHeight;
    scrollTo({ top, behavior: smooth && !calm ? 'smooth' : 'auto' });
  };
  all('a[href="#bunker"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); enter(true); }));
  bunk.addEventListener('focusin', e => { if (bp < .7 && e.target.matches(':focus-visible')) enter(false); });

  // Boutons magnétiques
  if (!calm && matchMedia('(hover:hover)').matches) all('.mag').forEach(b => {
    b.style.transition = 'translate .5s cubic-bezier(.16,1,.3,1)';
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });

  // Formulaire : prépare le message, l'envoi reste un lien ordinaire
  const c = window.CONTACT || {}, form = $('demande'), send = $('envoyer');
  const ids = ['nom', 'type', 'date', 'msg'];
  try { const s = JSON.parse(sessionStorage.demande || '{}'); ids.forEach(k => { if (s[k]) $(k).value = s[k]; }); } catch {}
  const prep = () => {
    const d = $('date').value;
    const txt = ['Bonjour, je souhaite proposer une collaboration à Patcko Yao.',
      'Nom ou marque : ' + $('nom').value.trim(), 'Type : ' + $('type').value,
      d && 'Date souhaitée : ' + d.split('-').reverse().join('/'),
      'Projet : ' + $('msg').value.trim()].filter(Boolean).join('\n');
    send.href = c.whatsapp ? 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(txt)
      : 'mailto:' + (c.email || '') + '?subject=Collaboration&body=' + encodeURIComponent(txt);
    try { sessionStorage.demande = JSON.stringify(Object.fromEntries(ids.map(k => [k, $(k).value]))); } catch {}
  };
  send.textContent = c.whatsapp ? 'Envoyer sur WhatsApp' : 'Envoyer par e-mail';
  form.addEventListener('input', prep);
  form.addEventListener('submit', e => { e.preventDefault(); send.click(); });
  send.addEventListener('click', e => {
    prep(); form.classList.add('try');
    if (!form.reportValidity()) e.preventDefault();
  });
  all('[data-offre]').forEach(a => a.addEventListener('click', () => { $('type').value = a.dataset.offre; prep(); }));
  prep();
}
