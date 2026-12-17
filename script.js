/* ==========================================================
   Funerales ECCO · script.js
   Un solo motor de scroll (rAF) + módulos independientes.
   Todo degrada con elegancia: sin JS el contenido se ve completo.
   ========================================================== */
(() => {
  'use strict';

  /* Número de WhatsApp (único lugar). Formato: 52 + 10 dígitos. Si queda vacío, se ocultan los botones de WhatsApp. */
  const WHATSAPP_NUMBER = "528971073022";

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = window.matchMedia('(pointer: fine)');
  const reduce = () => mqReduce.matches;
  const vh = () => window.innerHeight || document.documentElement.clientHeight;
  const vw = () => window.innerWidth || document.documentElement.clientWidth;

  /* ---------- WhatsApp ---------- */
  function wireWa(a) {
    if (!WHATSAPP_NUMBER) { a.hidden = true; return; }
    a.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(a.dataset.wa || 'Hola, vi la página de Funerales ECCO y necesito orientación.');
    a.target = '_blank';
    a.rel = 'noopener';
  }
  $$('[data-wa]').forEach(wireWa);
  if (!WHATSAPP_NUMBER) {
    const fw = $('.float-wa'); if (fw) fw.classList.add('off');
    const fs = $('#f-send'); if (fs) fs.hidden = true;
  }

  /* ---------- Cargador ---------- */
  const loader = $('#loader');
  let heroStarted = false, heroDone = false;
  function startHero() {
    if (heroStarted) return;
    heroStarted = true;
    const spans = $$('.h1-line > span');
    if (window.anime && !reduce() && spans.length) {
      spans.forEach(s => { s.style.transition = 'none'; });
      window.anime({
        targets: spans,
        translateY: ['112%', '0%'],
        delay: window.anime.stagger(140),
        duration: 1200,
        easing: 'easeOutExpo',
        complete: () => { heroDone = true; root.classList.add('hero-go'); }
      });
      setTimeout(() => {
        if (!heroDone) { spans.forEach(s => { s.style.transform = ''; s.style.transition = ''; }); root.classList.add('hero-go'); }
      }, 4500);
    } else {
      root.classList.add('hero-go');
    }
  }
  function closeLoader() {
    if (!loader) { root.classList.remove('cargando'); startHero(); return; }
    loader.classList.add('open');
    startHero();
    setTimeout(() => {
      loader.classList.add('gone');
      loader.setAttribute('aria-hidden', 'true');
      root.classList.remove('cargando');
    }, 600);
  }
  setTimeout(closeLoader, 1800);
  setTimeout(() => { root.classList.add('hero-go'); }, 5200); // respaldo final

  /* ---------- Cabecera y menú ---------- */
  const head = $('#head');
  const burger = $('.burger');
  const menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    root.style.overflow = open ? 'hidden' : '';
  }
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Revelado (IntersectionObserver + respaldo por geometría) ---------- */
  const revealEls = $$('[data-reveal]');
  let pending = revealEls.slice();
  function reveal(el) { el.classList.add('is-in'); }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  }
  function geoReveal(all) {
    const H = vh(), W = vw();
    pending = pending.filter(el => {
      if (el.classList.contains('is-in')) return false;
      const r = el.getBoundingClientRect();
      const inside = r.top < H * (all ? 1.2 : .94) && r.bottom > 0 && r.left < W && r.right > 0;
      if (inside || all) { reveal(el); return false; }
      return true;
    });
  }
  setTimeout(() => geoReveal(false), 2000);
  setTimeout(() => geoReveal(false), 4000);
  window.addEventListener('load', () => geoReveal(false));

  /* ---------- Palabras del manifiesto ---------- */
  const mText = $('#manif-text');
  const words = [];
  if (mText) {
    (function split(node) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) frag.appendChild(document.createTextNode(tok));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s); words.push(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) split(n);
      });
    })(mText);
    mText.classList.add('split');
  }
  let lastLit = -1;
  function updateManif() {
    if (!mText) return;
    let count;
    if (reduce()) count = words.length;
    else {
      const r = mText.getBoundingClientRect();
      const p = clamp((vh() * .85 - r.top) / (r.height + vh() * .2));
      count = Math.round(p * words.length * 1.04);
    }
    if (count === lastLit) return;
    lastLit = count;
    words.forEach((w, i) => w.classList.toggle('on', i < count));
  }

  /* ---------- Camino (recorrido horizontal fijado) ---------- */
  const camino = $('#camino');
  const track = $('.camino__track', camino);
  const panels = $$('.panel', camino);
  const hitoBtns = $$('[data-hito]');
  let pinOn = false, maxX = 0;
  function updatePin() {
    const want = vw() >= 900 && !reduce();
    if (want !== pinOn) {
      pinOn = want;
      camino.classList.toggle('camino--pin', pinOn);
      if (!pinOn) { track.style.transform = ''; camino.classList.remove('fin'); }
    }
    if (pinOn) maxX = Math.max(0, track.scrollWidth - vw());
  }
  hitoBtns.forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.hito, panel = panels[i];
    if (!panel) return;
    const rect = camino.getBoundingClientRect();
    const top = rect.top + window.pageYOffset;
    let target;
    if (pinOn && maxX > 0) {
      const pi = clamp((panel.offsetLeft - vw() * .1) / maxX);
      target = top + pi * (camino.offsetHeight - vh());
    } else {
      target = panel.getBoundingClientRect().top + window.pageYOffset - 90;
    }
    window.scrollTo({ top: target, behavior: reduce() ? 'auto' : 'smooth' });
  }));
  function updateCamino(p) {
    if (!pinOn) return;
    track.style.transform = 'translate3d(' + (-p * maxX).toFixed(1) + 'px,0,0)';
    hitoBtns.forEach((b, i) => b.classList.toggle('on', p >= i / 4 - .03));
    camino.classList.toggle('fin', p > .93);
    const W = vw();
    panels.forEach(pn => { if (!pn.classList.contains('is-in') && pn.getBoundingClientRect().left < W * .85) pn.classList.add('is-in'); });
  }

  /* ---------- Escenas con progreso ---------- */
  const scenes = $$('[data-scene]');
  function sceneP(el) {
    const r = el.getBoundingClientRect(), H = vh(), t = el.dataset.scene;
    if (t === 'sticky') { const d = r.height - H; return d > 0 ? clamp(-r.top / d) : 0; }
    if (t === 'end') return clamp((H - r.top) / r.height);
    return clamp((H - r.top) / (H + r.height));
  }
  const lastP = new WeakMap();
  const caminoId = camino;

  /* ---------- Parallax, panorámica y tarjetas apiladas ---------- */
  const parEls = $$('[data-par]');
  const parX = $$('[data-parx]');
  const heroPortal = $('.hero__portal');
  const heroGiant = $('.hero__giant');
  const dove = $('.manif__dove svg');
  const cards = $$('.scard');
  const navLinks = $$('.nav a');
  const navSecs = navLinks.map(a => $(a.getAttribute('href')));
  const bar = $('.progress span');

  function tick() {
    ticking = false;
    const H = vh(), y = window.pageYOffset;
    const docH = document.documentElement.scrollHeight - H;
    root.style.setProperty('--sp', docH > 0 ? clamp(y / docH).toFixed(4) : 0);
    head.classList.toggle('sticky', y > 40);

    scenes.forEach(el => {
      const p = sceneP(el);
      const prev = lastP.get(el);
      if (prev === undefined || Math.abs(prev - p) > .0004) {
        lastP.set(el, p);
        el.style.setProperty('--p', p.toFixed(4));
        if (el === caminoId) updateCamino(p);
      }
    });
    if (pinOn && lastP.has(camino)) updateCamino(lastP.get(camino));

    updateManif();
    geoReveal(y + H >= document.documentElement.scrollHeight - 4);

    if (dove) {
      const r = dove.getBoundingClientRect();
      const d = reduce() ? 0 : 1 - clamp((H * .92 - r.top) / (H * .55) * 1.1);
      dove.style.setProperty('--dd', d.toFixed(3));
    }

    if (!reduce()) {
      if (y < H * 1.3) {
        if (heroGiant) heroGiant.style.setProperty('--gx', (-y * .18).toFixed(1) + 'px');
        if (heroPortal && vw() < 1000) heroPortal.style.transform = 'translateY(' + clamp(y * .05, -20, 20).toFixed(1) + 'px)';
        else if (heroPortal) heroPortal.style.transform = '';
      }
      parEls.forEach(el => {
        const par = el.parentElement.getBoundingClientRect();
        if (par.bottom < -200 || par.top > H + 200) return;
        const off = (par.top + par.height / 2 - H / 2) * parseFloat(el.dataset.par);
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
      parX.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > H + 100) return;
        const p = clamp((H - r.top) / (H + r.height));
        el.style.setProperty('--px', ((p - .5) * -72).toFixed(1) + 'px');
      });
    }

    /* Tarjetas apiladas */
    cards.forEach((c, i) => {
      const inner = c.firstElementChild, next = cards[i + 1];
      let t = 0;
      if (next && !reduce()) {
        const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
        t = clamp(1 - (b.top - a.top) / (a.height * .9));
      }
      inner.style.setProperty('--s', (1 - .045 * t).toFixed(3));
      inner.style.setProperty('--b', (1 - .4 * t).toFixed(3));
    });

    /* Enlace activo */
    let act = -1;
    navSecs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= H * .35) act = i; });
    navLinks.forEach((a, i) => a.classList.toggle('act', i === act));
  }
  let ticking = false;
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', () => { updatePin(); svcMode(); sizeCanvases(); lastP.delete(camino); req(); });
  updatePin();

  /* ---------- Partículas ---------- */
  const pointer = { x: -9999, y: -9999 };
  window.addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
  const systems = [];
  function Particles(canvas, opts) {
    const ctx = canvas.getContext('2d');
    const s = { canvas, ctx, list: [], visible: true, w: 0, h: 0, dpr: 1, opts, t0: performance.now() };
    s.size = function () {
      s.dpr = Math.min(window.devicePixelRatio || 1, 2);
      s.w = canvas.clientWidth; s.h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(s.w * s.dpr)); canvas.height = Math.max(1, Math.round(s.h * s.dpr));
      const n = Math.round(Math.min(opts.max, s.w / opts.div));
      s.list = Array.from({ length: n }, () => mk(true));
      if (reduce()) draw(0);
    };
    function mk(any) {
      return { x: Math.random() * s.w, y: any ? Math.random() * s.h : s.h + 10, r: opts.rMin + Math.random() * (opts.rMax - opts.rMin), v: .12 + Math.random() * .38, ph: Math.random() * 6.28, sp: .4 + Math.random() * .9, tw: Math.random() * 6.28 };
    }
    function draw(t) {
      const { ctx } = s;
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.w, s.h);
      ctx.globalCompositeOperation = 'lighter';
      const rect = canvas.getBoundingClientRect();
      const px = pointer.x - rect.left, py = pointer.y - rect.top;
      s.list.forEach(p => {
        if (!reduce()) {
          p.y -= p.v; p.x += Math.sin(t * .001 * p.sp + p.ph) * .25;
          const dx = p.x - px, dy = p.y - py, d2 = dx * dx + dy * dy;
          if (d2 < 10000 && d2 > 1) { const d = Math.sqrt(d2), f = (100 - d) / 100 * 1.2; p.x += dx / d * f; p.y += dy / d * f; }
          if (p.y < -10) Object.assign(p, mk(false));
          if (p.x < -10) p.x = s.w + 10; else if (p.x > s.w + 10) p.x = -10;
        }
        const a = .35 + .45 * Math.sin(t * .002 * p.sp + p.tw);
        ctx.fillStyle = 'rgba(240,213,138,' + (a * .12).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.283); ctx.fill();
        ctx.fillStyle = 'rgba(240,213,138,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      });
    }
    s.draw = draw;
    s.size();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(en => { s.visible = en[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    }
    systems.push(s);
    return s;
  }
  function sizeCanvases() { systems.forEach(s => s.size()); }
  const cvHero = $('#cv-hero'), cvCont = $('#cv-cont');
  if (cvHero && cvHero.getContext) Particles(cvHero, { max: 90, div: 14, rMin: .6, rMax: 2.2 });
  if (cvCont && cvCont.getContext) Particles(cvCont, { max: 45, div: 22, rMin: .5, rMax: 1.6 });
  function loop(t) {
    if (!document.hidden && !reduce()) systems.forEach(s => { if (s.visible) s.draw(t); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- Inclinación 3D del hero ---------- */
  const hero = $('#inicio'), stage = $('.hero__stage');
  if (hero && stage) {
    hero.addEventListener('pointermove', e => {
      if (!mqFine.matches || vw() < 1000 || reduce()) return;
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, yy = (e.clientY - r.top) / r.height - .5;
      stage.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      stage.style.setProperty('--rx', (-yy * 10).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { stage.style.setProperty('--ry', '0deg'); stage.style.setProperty('--rx', '0deg'); });
  }

  /* ---------- Botones magnéticos y luz de vela ---------- */
  if (mqFine.matches) {
    $$('.btn--mag').forEach(b => {
      b.addEventListener('pointermove', e => {
        if (reduce()) return;
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - r.left - r.width / 2) / r.width * 12, -6, 6);
        const dy = clamp((e.clientY - r.top - r.height / 2) / r.height * 12, -6, 6);
        b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
    const vela = $('.vela-cursor');
    if (vela && !reduce()) {
      let tx = 0, ty = 0, cx = 0, cy = 0, run = false;
      const anim = () => {
        cx += (tx - cx) * .12; cy += (ty - cy) * .12;
        vela.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
        if (Math.abs(tx - cx) > .3 || Math.abs(ty - cy) > .3) requestAnimationFrame(anim); else run = false;
      };
      window.addEventListener('pointermove', e => {
        tx = e.clientX; ty = e.clientY;
        const dark = e.target.closest && e.target.closest('.dark');
        vela.classList.toggle('on', !!dark);
        if (!run) { run = true; requestAnimationFrame(anim); }
      }, { passive: true });
      document.addEventListener('pointerleave', () => vela.classList.remove('on'));
    }
  }

  /* ---------- Servicios (índice + vitrina / acordeón) ---------- */
  const svc = $('#svc');
  const rows = $$('.svc__row', svc);
  const vitrina = $('#vitrina');
  const vitMedia = $('#vit-media');
  const vm = [];
  rows.forEach((row, i) => {
    const media = $('.svc__media', row).cloneNode(true);
    media.removeAttribute('data-reveal');
    $$('img', media).forEach(im => { im.loading = 'eager'; });
    vitMedia.appendChild(media);
    vm.push(media);
  });
  let svcActive = -1, svcUser = false, svcTimer = null;
  const mqDesk = window.matchMedia('(min-width:1000px)');
  function setSvc(i, user) {
    if (user) { svcUser = true; clearInterval(svcTimer); }
    const desk = mqDesk.matches;
    if (!desk && i === svcActive && user) { svcActive = -1; } else { svcActive = i; }
    rows.forEach((r, k) => {
      const on = k === svcActive;
      r.classList.toggle('is-active', on);
      $('.svc__btn', r).setAttribute('aria-expanded', String(on));
      if (on) $('.svc__btn', r).setAttribute('aria-current', 'true'); else $('.svc__btn', r).removeAttribute('aria-current');
    });
    if (desk && svcActive >= 0) {
      const r = rows[svcActive];
      vm.forEach((m, k) => m.classList.toggle('on', k === svcActive));
      $('#vit-n').textContent = String(svcActive + 1).padStart(2, '0');
      $('#vit-t').textContent = r.dataset.svc;
      $('#vit-d').textContent = $('.svc__d', r).textContent;
      const cta = $('#vit-cta');
      cta.dataset.wa = 'Hola, vi la página de Funerales ECCO. Quiero preguntar por: ' + r.dataset.svc + '.';
      wireWa(cta);
    }
  }
  function svcMode() {
    const desk = mqDesk.matches;
    svc.classList.toggle('svc--desk', desk);
    vitrina.hidden = !desk;
    clearInterval(svcTimer);
    if (desk) {
      setSvc(svcActive >= 0 ? svcActive : 0, false);
      if (!svcUser && !reduce()) {
        svcTimer = setInterval(() => {
          const r = $('#servicios').getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh()) setSvc((svcActive + 1) % rows.length, false);
        }, 5000);
      }
    }
  }
  rows.forEach((r, i) => {
    const b = $('.svc__btn', r);
    b.addEventListener('click', () => setSvc(i, true));
    b.addEventListener('mouseenter', () => { if (mqDesk.matches) setSvc(i, true); });
    b.addEventListener('focus', () => { if (mqDesk.matches) setSvc(i, true); });
  });
  svcMode();

  /* ---------- Configurador de homenaje ---------- */
  const confSvg = $('#conf-svg');
  if (confSvg) {
    const forms = { 'cruz': $('#s-cruz'), 'lápida': $('#s-lapida'), 'mármol': $('#s-marmol') };
    const cfgY = { 'cruz': 380, 'lápida': 236, 'mármol': 274 };
    const art = { 'cruz': 'una cruz', 'lápida': 'una lápida', 'mármol': 'un mármol' };
    const tNombre = $('#conf-nombre'), tFrase = $('#conf-frase');
    const inNombre = $('#conf-in-nombre'), selFrase = $('#conf-in-frase'), inOtra = $('#conf-in-otra'), boxOtra = $('#conf-otra');
    const cta = $('#conf-cta');
    let tipo = 'cruz';
    function fraseActual() {
      if (selFrase.value === 'otra') return inOtra.value.trim() || 'Su frase aquí';
      return selFrase.value;
    }
    function confUpdate() {
      Object.keys(forms).forEach(k => forms[k].classList.toggle('on', k === tipo));
      const nombre = inNombre.value.trim(), frase = fraseActual();
      const y = cfgY[tipo];
      const sn = Math.max(14, Math.min(34, 470 / Math.max(nombre.length, 1)));
      const sf = Math.max(11, Math.min(20, 400 / Math.max(frase.length, 1)));
      tNombre.textContent = nombre;
      tNombre.setAttribute('y', y); tNombre.style.fontSize = sn + 'px';
      tFrase.textContent = frase;
      tFrase.setAttribute('y', nombre ? y + 30 : y + 8); tFrase.style.fontSize = sf + 'px';
      let msg = 'Hola, me interesa cotizar ' + art[tipo];
      if (nombre) msg += ' con el nombre «' + nombre + '» y la frase «' + frase + '»'; else msg += ' con la frase «' + frase + '»';
      msg += '. ¿Me pueden orientar?';
      cta.dataset.wa = msg; wireWa(cta);
    }
    $$('.tipo').forEach(b => b.addEventListener('click', () => {
      tipo = b.dataset.tipo;
      $$('.tipo').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      confUpdate();
    }));
    inNombre.addEventListener('input', confUpdate);
    inOtra.addEventListener('input', confUpdate);
    selFrase.addEventListener('change', () => { boxOtra.hidden = selFrase.value !== 'otra'; if (!boxOtra.hidden) inOtra.focus(); confUpdate(); });
    confUpdate();
  }

  /* ---------- Preguntas frecuentes ---------- */
  const acc = $('#acc');
  if (acc) {
    $$('.acc__it', acc).forEach(it => {
      const b = $('button', it);
      b.addEventListener('click', () => {
        const open = !it.classList.contains('open');
        $$('.acc__it', acc).forEach(o => { o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
        if (open) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
      });
    });
  }

  /* ---------- Formulario de contacto → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const fields = $$('.field', form);
    const sync = f => { const c = $('input,select,textarea', f); f.classList.toggle('filled', !!(c && c.value)); };
    fields.forEach(f => {
      const c = $('input,select,textarea', f);
      c.addEventListener('input', () => { sync(f); if (c.required && c.value.trim()) f.classList.remove('invalid'); });
      c.addEventListener('change', () => sync(f));
      sync(f);
    });
    $$('.conf__form .field').forEach(f => {
      const c = $('input,select,textarea', f);
      const s = () => f.classList.toggle('filled', !!c.value || c.tagName === 'SELECT');
      c.addEventListener('input', s); c.addEventListener('change', s); s();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      const msgs = { 'f-nombre': 'Escriba su nombre.', 'f-ciudad': 'Elija su ciudad.', 'f-necesidad': 'Cuéntenos qué necesita.' };
      fields.forEach(f => {
        const c = $('input,select,textarea', f);
        if (c.required) {
          const bad = !c.value.trim();
          f.classList.toggle('invalid', bad);
          const er = $('.err', f); if (er) er.textContent = bad ? (msgs[c.id] || 'Campo requerido.') : '';
          if (bad && ok) { ok = false; c.focus(); }
        }
      });
      if (!ok || !WHATSAPP_NUMBER) return;
      const n = $('#f-nombre').value.trim(), ci = $('#f-ciudad').value, ne = $('#f-necesidad').value, m = $('#f-msg').value.trim();
      const text = 'Hola, soy ' + n + '. Estoy en ' + ci + '. Necesito: ' + ne + '.' + (m ? ' ' + m : '');
      const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
      $('#f-ok').hidden = false;
    });
  }

  /* ---------- Etiqueta del botón flotante ---------- */
  const fw = $('.float-wa');
  if (fw && WHATSAPP_NUMBER) {
    setTimeout(() => fw.classList.add('tip'), 5000);
    setTimeout(() => fw.classList.remove('tip'), 10000);
  }

  /* ---------- Arranque ---------- */
  mqReduce.addEventListener && mqReduce.addEventListener('change', () => { updatePin(); lastLit = -1; req(); });
  window.addEventListener('load', () => { updatePin(); sizeCanvases(); req(); });
  updatePin();
  req();
})();
