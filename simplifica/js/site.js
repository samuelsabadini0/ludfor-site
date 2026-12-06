/* Simplifica Energia — troca de perfil, animações de rolagem e simulador */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  const tabs = [...document.querySelectorAll('.perfis button')];
  const paineis = Object.fromEntries([...document.querySelectorAll('.painel')].map(p => [p.dataset.nome, p]));
  const thumb = document.querySelector('.perfis .thumb');
  const cortina = document.getElementById('cortina');
  const nav = document.getElementById('nav');
  const portal = nav.querySelector('.portal');
  /* botão do topo muda conforme o perfil; os portais de parceiro e usineiro ainda não têm endereço */
  const PORTAL = { cliente: ['Portal do cliente', 'https://cliente.simplificaenergia.com.br/'], parceiro: ['Portal do parceiro/indicador', '#'], usinas: ['Portal do usineiro', '#'] };
  const reais = n => 'R$ ' + Math.round(n).toLocaleString('pt-BR');
  let lenis = null;
  const paraTopo = () => { if (lenis) lenis.scrollTo(0, { immediate: true }); else scrollTo(0, 0); };

  /* ---------- ícones: <i data-ic="nome"></i>; só animam enquanto estão na tela ---------- */
  const ICONES = window.SIMPLIFICA_ICONES || {};
  const vivos = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('vivo', e.isIntersecting && !reduce)), { rootMargin: '40px' });
  document.querySelectorAll('[data-ic]').forEach((el, i) => {
    const d = ICONES[el.dataset.ic];
    if (!d) return;
    el.innerHTML = `<svg class="ic" viewBox="0 0 100 100" aria-hidden="true"><path d="${d}"/></svg>`;
    el.style.setProperty('--d', i % 6);
    vivos.observe(el);
  });

  /* seta dupla dos botões */
  const SETA = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M15 5H7M15 5v8"/></svg>';
  document.querySelectorAll('.btn i').forEach(el => { el.innerHTML = SETA + SETA; });

  /* ---------- revelar ao entrar na tela ---------- */
  document.querySelectorAll('.lines').forEach(h => [...h.children].forEach((line, i) => {
    line.innerHTML = `<span>${line.innerHTML}</span>`;
    line.firstElementChild.style.setProperty('--i', i);
  }));
  document.querySelectorAll('[data-reveal]').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));

  function contar(el) {
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const fmt = v => pre + v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 1800;
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(contar);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  const ANIM = '[data-reveal],.lines,.wipe';
  const armar = root => root.querySelectorAll(ANIM).forEach(el => { el.classList.remove('in'); io.observe(el); });
  document.querySelectorAll('footer ' + ANIM).forEach(el => io.observe(el));

  /* ---------- troca de perfil ---------- */
  let atual = null, trocando = false;
  const ALIAS = { indicador: 'parceiro' };
  const alvo = h => ALIAS[h] || h;
  function moverThumb() {
    const b = tabs.find(t => t.getAttribute('aria-selected') === 'true');
    if (!b) return;
    thumb.style.width = b.offsetWidth + 'px';
    thumb.style.transform = `translateX(${b.offsetLeft}px)`;
  }
  addEventListener('resize', moverThumb);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moverThumb);
  function mostrar(nome) {
    Object.entries(paineis).forEach(([n, p]) => { p.hidden = n !== nome; });
    tabs.forEach((b, i) => {
      const on = b.dataset.alvo === nome;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    moverThumb();
    body.dataset.perfil = nome;
    const pt = PORTAL[nome]; portal.textContent = pt[0]; portal.href = pt[1];
    document.title = paineis[nome].dataset.titulo;
    paraTopo();
    armar(paineis[nome]);
    atual = nome;
    onScroll();
  }
  function trocar(nome, foco) {
    if (nome === atual || trocando || !paineis[nome]) return;
    history.replaceState(null, '', '#' + nome);
    if (foco) foco.focus({ preventScroll: true });
    if (reduce) { mostrar(nome); return; }
    trocando = true;
    cortina.className = 'cortina entra';
    setTimeout(() => {
      mostrar(nome);
      cortina.className = 'cortina sai';
      setTimeout(() => { cortina.className = 'cortina'; trocando = false; }, 560);
    }, 410);
  }
  tabs.forEach((b, i) => {
    b.onclick = () => trocar(b.dataset.alvo);
    b.onkeydown = e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const prox = tabs[(i + d + tabs.length) % tabs.length];
      trocar(prox.dataset.alvo, prox);
    };
  });
  document.querySelectorAll('[data-ir]').forEach(a => a.onclick = e => { e.preventDefault(); trocar(a.dataset.ir); });
  addEventListener('hashchange', () => trocar(alvo(location.hash.slice(1))));

  /* ---------- topo: fica sólido ao rolar; no celular o logo sobe e o seletor permanece ---------- */
  let lastY = scrollY;
  function onScroll() {
    const y = scrollY;
    nav.classList.toggle('solid', y > 40);
    const recolhe = y > 240 && y > lastY + 4, mostra = y < lastY - 4 || y <= 240;
    if (recolhe || mostra) { nav.classList.toggle('hide', recolhe); body.classList.toggle('topo-oculto', recolhe); }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mapa dos escritórios: embutido para usar a fonte do site nos nomes das cidades ---------- */
  document.querySelectorAll('[data-svg]').forEach(el => {
    fetch(el.dataset.svg).then(r => r.ok ? r.text() : '').then(t => {
      if (!t.startsWith('<svg')) return;
      el.innerHTML = t;
      /* pontos dos escritórios ganham uma onda pulsando, cada um no seu tempo */
      el.querySelectorAll('circle').forEach((c, i) => { const o = c.cloneNode(); o.setAttribute('class', 'onda'); o.style.animationDelay = (i * .35) + 's'; c.before(o); });
      /* mapa das usinas: cada estado atendido acende na sua vez, do sul para o norte */
      if (el.classList.contains('acende')) {
        new IntersectionObserver((es, ob) => es.forEach(e => {
          if (!e.isIntersecting) return;
          ob.disconnect();
          const on = [...el.querySelectorAll('.on,.df')].sort((a, b) => b.getBBox().y - a.getBBox().y);
          on.forEach((p, i) => p.style.setProperty('--i', i));
          el.querySelectorAll('text').forEach(t => { const y = +t.getAttribute('y'), x = +t.getAttribute('x'); const k = on.findIndex(p => { const bb = p.getBBox(); return y >= bb.y && y <= bb.y + bb.height && x >= bb.x && x <= bb.x + bb.width; }); t.style.setProperty('--i', k < 0 ? on.length : k); });
          requestAnimationFrame(() => el.classList.add('in'));
        }), { threshold: .3 }).observe(el);
      }
    }).catch(() => {});
  });

  /* ---------- números: luz que segue o mouse nos cards ---------- */
  document.querySelectorAll('.nums .n').forEach(n => n.addEventListener('pointermove', e => {
    const r = n.getBoundingClientRect();
    n.style.setProperty('--mx', (e.clientX - r.left) + 'px'); n.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* ---------- depoimentos ---------- */
  document.querySelectorAll('.dep').forEach(sec => {
    const sl = sec.querySelector('.slider'), prog = sec.querySelector('.prog i');
    sec.querySelectorAll('.arrows button').forEach(b => b.onclick = () => sl.scrollBy({ left: b.dataset.d * sl.clientWidth * .8, behavior: 'smooth' }));
    const pinta = () => {
      const max = sl.scrollWidth - sl.clientWidth, w = sl.clientWidth / sl.scrollWidth || 1;
      prog.style.width = (w * 100) + '%';
      prog.style.transform = `translateX(${max ? (sl.scrollLeft / max) * ((1 - w) / w) * 100 : 0}%)`;
    };
    sl.addEventListener('scroll', pinta, { passive: true });
    new ResizeObserver(pinta).observe(sl);
  });

  /* ---------- É mais simples do que parece: o destaque percorre os 4 passos ---------- */
  document.querySelectorAll('.passos').forEach(passos => {
    const itens = [...passos.querySelectorAll('.passo')], trilho = passos.querySelector('.passos-trilho');
    let k = -1, timer = null;
    const marca = i => {
      itens.forEach((el, j) => { el.classList.toggle('ativo', j === i); el.classList.toggle('feito', j < i); });
      trilho.style.setProperty('--p', i / (itens.length - 1));
    };
    const roda = () => { k = (k + 1) % itens.length; marca(k); };
    itens.forEach((el, j) => el.addEventListener('mouseenter', () => { clearInterval(timer); timer = null; k = j; marca(j); }));
    passos.addEventListener('mouseleave', () => { if (!reduce && !timer && passos.offsetParent) timer = setInterval(roda, 2200); });
    new IntersectionObserver(es => es.forEach(e => {
      clearInterval(timer); timer = null;
      if (!e.isIntersecting) return;
      if (reduce) { marca(itens.length - 1); return; }
      k = -1; setTimeout(roda, 500); timer = setInterval(roda, 2200);
    }), { threshold: .35 }).observe(passos);
  });

  /* ---------- perguntas frequentes: abre e fecha deslizando, uma por vez em cada lista ---------- */
  document.querySelectorAll('.faq details').forEach(d => {
    const sum = d.querySelector('summary'), resp = d.querySelector('p');
    const anima = (abrir) => {
      if (reduce || !resp.animate) { d.open = abrir; return; }
      if (abrir) d.open = true;
      const h = resp.offsetHeight;
      const a = resp.animate(abrir ? [{ height: 0, opacity: 0, transform: 'translateY(-8px)' }, { height: h + 'px', opacity: 1, transform: 'none' }]
                                   : [{ height: h + 'px', opacity: 1 }, { height: 0, opacity: 0 }], { duration: abrir ? 480 : 320, easing: 'cubic-bezier(.22,1,.36,1)' });
      if (!abrir) a.onfinish = () => { d.open = false; };
    };
    d._anima = anima;
    sum.addEventListener('click', e => {
      e.preventDefault();
      const abrir = !d.open;
      if (abrir) d.closest('.lista').querySelectorAll('details[open]').forEach(o => o !== d && o._anima(false));
      anima(abrir);
    });
  });

  /* ---------- simulador: barra fixa + formulário ---------- */
  /* desconto máximo por distribuidora */
  const DESCONTO = { 'RGE': .27, 'COPEL': .28, 'Equatorial CEEE': .18, 'CELESC': .24, 'CEMIG': .25, 'Equatorial Goiás': .29, 'CPFL Paulista': .23, 'Elektro': .27, 'Neoenergia DF': .23 };
  const eco = document.getElementById('eco');
  const out = eco.querySelector('output'), res = eco.querySelector('.res strong'), resTxt = eco.querySelector('.res small');
  const ecoDist = eco.querySelector('[name=eco-dist]');
  const form = document.getElementById('simule'), formDist = form.querySelector('[name=dist]');
  const MIN = 300, MAX = 15000;
  let conta = MIN;
  function pintar() {
    out.textContent = reais(conta);
    const pct = DESCONTO[ecoDist.value];
    eco.classList.toggle('sem-dist', !pct);
    resTxt.innerHTML = pct ? 'Você pode economizar <b>até</b>' : 'Selecione a distribuidora';
    res.textContent = pct ? reais(conta * pct * 12) + '/ano' : 'R$ —/ano';
  }
  eco.querySelectorAll('.step button').forEach(b => b.onclick = () => {
    conta = Math.min(MAX, Math.max(MIN, conta + (+b.dataset.d)));
    pintar();
  });
  ecoDist.onchange = () => { formDist.value = ecoDist.value; pintar(); };
  formDist.addEventListener('change', () => { ecoDist.value = formDist.value; pintar(); });
  document.querySelectorAll('[data-simular]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => form.querySelector('input').focus({ preventScroll: true }), reduce ? 0 : 700);
  }));
  document.querySelectorAll('.eco,.fixa').forEach(b => {
    b.querySelector('.fechar').onclick = () => b.classList.add('minimo');
    b.querySelector('.abrir').onclick = () => b.classList.remove('minimo');
  });
  form.onsubmit = e => {
    e.preventDefault();
    form.classList.add('feito');
    form.querySelector('.ok b').textContent = 'até ' + Math.round((DESCONTO[formDist.value] || 0) * 100) + '% na conta';
  };
  pintar();

  /* ---------- início: abre no perfil do link ou em Cliente ---------- */
  const ini = alvo(location.hash.slice(1));
  history.scrollRestoration = 'manual';
  thumb.style.transition = 'none';
  mostrar(paineis[ini] ? ini : 'cliente');
  requestAnimationFrame(() => requestAnimationFrame(() => { thumb.style.transition = ''; }));

  /* ---------- scroll suave no desktop; a página funciona sem ele ---------- */
  addEventListener('load', () => {
    if (reduce || !matchMedia('(min-width: 1001px) and (pointer: fine)').matches) return;
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';
    s.onload = () => {
      lenis = new Lenis({ lerp: .1 });
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    };
    document.head.appendChild(s);
  });
})();
