// app.js — Lenis + GSAP + interactions

/* ── PRELOADER ─────────────────────────────────────────────── */
function initPreloader() {
  const loader = document.getElementById('preloader');
  if (!loader) return;

  const logo = loader.querySelector('.pre-logo');
  const fill = loader.querySelector('.pre-fill');
  const num  = loader.querySelector('.pre-num');
  let pct = 0;

  requestAnimationFrame(() => logo && logo.classList.add('show'));

  const iv = setInterval(() => {
    pct += Math.random() * 9 + 3;
    if (pct >= 100) { pct = 100; clearInterval(iv); setTimeout(dismiss, 280); }
    if (fill) fill.style.width = pct + '%';
    if (num)  num.textContent  = Math.round(pct) + '%';
  }, 75);

  function dismiss() {
    loader.style.cssText += 'transition:opacity .8s cubic-bezier(.76,0,.24,1),transform .8s cubic-bezier(.76,0,.24,1);opacity:0;transform:translateY(-16px)';
    setTimeout(() => {
      loader.style.display = 'none';
      document.body.classList.remove('loading');
      document.dispatchEvent(new CustomEvent('site-ready'));
    }, 820);
  }
}

/* ── CURSOR + TRAILING RING ────────────────────────────────── */
function initCursor() {
  const dot  = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  if (!dot || window.matchMedia('(pointer:coarse)').matches) return;
  if (ring) ring.style.display = 'block';

  let rx = window.innerWidth / 2, ry = window.innerHeight / 2;
  let targetX = rx, targetY = ry;
  let targetScale = 1, currentScale = 1;

  document.addEventListener('mousemove', e => {
    targetX = e.clientX;
    targetY = e.clientY;
    dot.style.transform = `translate(${e.clientX - 4}px,${e.clientY - 4}px)`;
  });

  document.querySelectorAll(
    'a,button,.pf-card,.portfolio-slide,.srv,.srv-row,.faq-q,.chip,.tech-pill,.pf-filter'
  ).forEach(el => {
    el.addEventListener('mouseenter', () => {
      dot.classList.add('hovered');
      targetScale = 1.65;
    });
    el.addEventListener('mouseleave', () => {
      dot.classList.remove('hovered');
      targetScale = 1;
    });
  });

  // Smooth trailing ring
  function animRing() {
    rx += (targetX - rx) * 0.082;
    ry += (targetY - ry) * 0.082;
    currentScale += (targetScale - currentScale) * 0.09;
    if (ring) {
      ring.style.transform = `translate(${rx - 22}px,${ry - 22}px) scale(${currentScale})`;
    }
    requestAnimationFrame(animRing);
  }
  animRing();
}

/* ── NAV ───────────────────────────────────────────────────── */
function initNav() {
  const burger  = document.getElementById('burger');
  const overlay = document.getElementById('nav-overlay');

  if (burger && overlay) {
    burger.addEventListener('click', () => {
      const open = burger.classList.toggle('open');
      overlay.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    overlay.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        burger.classList.remove('open');
        overlay.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  // Active state
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href === page || (page === '' && href === 'index.html')) a.classList.add('active');
  });
}

/* ── LENIS SMOOTH SCROLL ───────────────────────────────────── */
function initLenis() {
  if (typeof Lenis === 'undefined') return null;
  const lenis = new Lenis({ lerp: 0.075, smoothWheel: true });

  if (typeof ScrollTrigger !== 'undefined') {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  return lenis;
}

/* ── HERO SCROLL EFFECT ────────────────────────────────────── */
function initHeroScroll() {
  if (typeof gsap === 'undefined') return;
  gsap.registerPlugin(ScrollTrigger);

  const hero = document.querySelector('.hero');
  if (!hero) return;

  const title   = hero.querySelector('.hero-title');
  const label   = hero.querySelector('.hero-label');
  const desc    = hero.querySelector('.hero-desc');
  const actions = hero.querySelector('.hero-actions');
  const badge   = hero.querySelector('.hero-badge');
  const bgImg   = hero.querySelector('.hero-bg-img');

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: hero,
      start: 'top top',
      end: 'bottom top',
      pin: true,
      scrub: 1.4,
      anticipatePin: 1,
    }
  });

  if (label)   tl.to(label,   { y: -30, opacity: 0, duration: .6 }, 0);
  if (title)   tl.to(title,   { y: -70, opacity: 0, duration: 1  }, 0.05);
  if (desc)    tl.to(desc,    { y: -45, opacity: 0, duration: .8 }, 0.12);
  if (actions) tl.to(actions, { y: -35, opacity: 0, duration: .7 }, 0.18);
  if (badge)   tl.to(badge,   { opacity: 0, duration: .4 }, 0);
  if (bgImg)   tl.to(bgImg,   { scale: 1.1, duration: 1.8 }, 0);
}

/* ── HORIZONTAL PORTFOLIO ──────────────────────────────────── */
function initPortfolioH() {
  if (typeof gsap === 'undefined') return;

  const track = document.querySelector('.portfolio-track');
  const wrap  = document.querySelector('.portfolio-scroll-wrap');
  if (!track || !wrap) return;

  const slides = track.querySelectorAll('.portfolio-slide');
  if (!slides.length) return;

  const gap    = 2;
  const slideW = slides[0].offsetWidth + gap;
  const totalW = slideW * slides.length;
  const maxX   = -(totalW - window.innerWidth);

  gsap.to(track, {
    x: maxX,
    ease: 'none',
    scrollTrigger: {
      trigger: wrap,
      start: 'top top',
      end: () => `+=${Math.abs(maxX) + 120}`,
      pin: true,
      scrub: 1.1,
      anticipatePin: 1,
      onUpdate(self) {
        const fill = document.querySelector('.portfolio-h-fill');
        if (fill) fill.style.width = (self.progress * 100) + '%';
      }
    }
  });

  // Arrow buttons (non-ScrollTrigger manual nav)
  let cur = 0;
  const prev = document.getElementById('ph-prev');
  const next = document.getElementById('ph-next');

  function goTo(idx) {
    cur = Math.max(0, Math.min(slides.length - 1, idx));
    gsap.to(track, { x: -(slideW * cur), duration: .9, ease: 'power3.inOut' });
    const fill = document.querySelector('.portfolio-h-fill');
    if (fill) fill.style.width = (cur / (slides.length - 1) * 100) + '%';
  }

  if (prev) prev.addEventListener('click', () => goTo(cur - 1));
  if (next) next.addEventListener('click', () => goTo(cur + 1));
}

/* ── COUNTER ANIMATIONS ────────────────────────────────────── */
function initCounters() {
  document.querySelectorAll('.stat-n[data-val]').forEach(el => {
    const target = parseFloat(el.dataset.val);
    const suffix = el.dataset.suffix || '';
    const isInt  = Number.isInteger(target);

    const obs = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      const t0 = performance.now();
      const dur = 1600;

      (function tick(now) {
        const p = Math.min((now - t0) / dur, 1);
        const e = 1 - Math.pow(1 - p, 3);
        el.textContent = (isInt ? Math.round(e * target) : (e * target).toFixed(1)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }, { threshold: .5 });

    obs.observe(el);
  });
}

/* ── SKILL BARS ─────────────────────────────────────────────── */
function initSkillBars() {
  document.querySelectorAll('.skill-fill[data-pct]').forEach(el => {
    const obs = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      setTimeout(() => {
        el.style.transition = 'width 1.1s cubic-bezier(.76,0,.24,1)';
        el.style.width = el.dataset.pct + '%';
      }, parseInt(el.dataset.delay || 0));
    }, { threshold: .5 });
    obs.observe(el.closest('.skill-item') || el.parentElement);
  });
}

/* ── FAQ ACCORDION ──────────────────────────────────────────── */
function initFAQ() {
  document.querySelectorAll('.faq-item').forEach(item => {
    const q = item.querySelector('.faq-q');
    const a = item.querySelector('.faq-a');
    if (!q || !a) return;

    q.addEventListener('click', () => {
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(o => {
        o.classList.remove('open');
        const oa = o.querySelector('.faq-a');
        if (oa) oa.style.height = '0';
      });
      if (!wasOpen) {
        item.classList.add('open');
        a.style.height = a.scrollHeight + 'px';
      }
    });
  });
}

/* ── SCROLL REVEAL ──────────────────────────────────────────── */
function initReveal() {
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = parseInt(el.dataset.delay || 0);
      setTimeout(() => el.classList.add('visible'), delay);
      obs.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

  document.querySelectorAll('.fade-up,.fade-left').forEach(el => obs.observe(el));
}

/* ── TECH PILLS ─────────────────────────────────────────────── */
function initTechPills() {
  const pills = document.querySelectorAll('.tech-pill');
  if (!pills.length) return;

  const obs = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    pills.forEach((p, i) => setTimeout(() => p.classList.add('show'), i * 48));
  }, { threshold: .15 });

  obs.observe(pills[0].parentElement);
}

/* ── PORTFOLIO FILTERS ──────────────────────────────────────── */
function initFilters() {
  const btns  = document.querySelectorAll('.pf-filter');
  const cards = document.querySelectorAll('.pf-card[data-cat]');
  if (!btns.length) return;

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.filter;
      cards.forEach(c => {
        c.style.opacity   = '0';
        c.style.transform = 'scale(.96)';
        setTimeout(() => {
          c.style.display = (cat === 'all' || c.dataset.cat === cat) ? '' : 'none';
          requestAnimationFrame(() => {
            c.style.opacity   = '1';
            c.style.transform = '';
            c.style.transition = 'opacity .4s, transform .4s';
          });
        }, 80);
      });
    });
  });
}

/* ── CONTACT FORM ───────────────────────────────────────────── */
function initForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', e => {
    e.preventDefault();
    const btn = form.querySelector('.f-submit');
    const orig = btn.textContent;
    btn.textContent = 'Envoi en cours…';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = 'Message envoyé ✓';
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; form.reset(); }, 3000);
    }, 1100);
  });
}

/* ── HERO CINEMATIC ENTRANCE ────────────────────────────────── */
function initHeroEntrance() {
  if (typeof gsap === 'undefined') return;
  const hero = document.querySelector('.hero');
  if (!hero) return;

  document.addEventListener('site-ready', () => {
    const tl = gsap.timeline({ delay: 0.05 });
    tl.from('.hero-label',   { y: 32, opacity: 0, duration: 0.95, ease: 'power4.out' }, 0)
      .from('.hero-title',   { y: 90, opacity: 0, duration: 1.30, ease: 'power4.out',
                               skewY: 2 }, 0.18)
      .from('.hero-desc',    { y: 40, opacity: 0, duration: 1.00, ease: 'power3.out' }, 0.40)
      .from('.hero-actions', { y: 28, opacity: 0, duration: 0.90, ease: 'power3.out' }, 0.55)
      .from('.hero-badge',   { y: -24, opacity: 0, duration: 0.80, ease: 'power3.out' }, 0.32)
      .from('.scroll-cue',   { opacity: 0, duration: 0.90 }, 0.90);
  }, { once: true });
}

/* ── MAGNETIC BUTTONS ───────────────────────────────────────── */
function initMagneticButtons() {
  if (typeof gsap === 'undefined') return;
  if (window.matchMedia('(pointer:coarse)').matches) return;

  document.querySelectorAll('.btn-gold, .nav-cta, .ph-btn').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r  = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width  / 2);
      const dy = e.clientY - (r.top  + r.height / 2);
      gsap.to(btn, { x: dx * 0.38, y: dy * 0.38, duration: 0.4, ease: 'power2.out' });
    });
    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.75, ease: 'elastic.out(1,0.4)' });
    });
  });
}

/* ── 3D CARD TILT ───────────────────────────────────────────── */
function initCardTilt() {
  if (window.matchMedia('(pointer:coarse)').matches) return;

  document.querySelectorAll('.portfolio-slide, .pf-card, .stat-block').forEach(card => {
    const intense = card.classList.contains('stat-block') ? 3 : 6;

    card.addEventListener('mousemove', e => {
      const r  = card.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width  / 2) / (r.width  / 2);
      const dy = (e.clientY - r.top  - r.height / 2) / (r.height / 2);
      card.style.transition = 'none';
      card.style.transform = `perspective(1000px) rotateY(${dx * intense}deg) rotateX(${-dy * (intense * 0.66)}deg) scale(1.02)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transition = 'transform 0.7s cubic-bezier(0.34,1.56,0.64,1)';
      card.style.transform  = '';
    });
  });
}

/* ── MOUSE PARALLAX ON IMAGES ───────────────────────────────── */
function initImageParallax() {
  if (typeof gsap === 'undefined') return;
  if (window.matchMedia('(pointer:coarse)').matches) return;

  document.addEventListener('mousemove', e => {
    const dx = (e.clientX / window.innerWidth  - 0.5) * 2;
    const dy = (e.clientY / window.innerHeight - 0.5) * 2;
    document.querySelectorAll('.about-img-inner').forEach(img => {
      gsap.to(img, { x: dx * -10, y: dy * -8, duration: 1.4, ease: 'power2.out' });
    });
  });
}

/* ── HORIZONTAL MARQUEE — scroll speed boost ────────────────── */
function initMarqueeScroll() {
  const inner = document.querySelector('.marquee-inner');
  if (!inner) return;

  let vel = 0, lastY = window.scrollY;
  window.addEventListener('scroll', () => {
    const delta = window.scrollY - lastY;
    vel = Math.abs(delta) * 0.35;
    lastY = window.scrollY;
    inner.style.animationDuration = Math.max(8, 22 - vel) + 's';
    clearTimeout(inner._rt);
    inner._rt = setTimeout(() => {
      inner.style.animationDuration = '22s';
    }, 300);
  });
}

/* ── INIT ───────────────────────────────────────────────────── */
function init() {
  initPreloader();
  initCursor();
  initNav();
  initLenis();
  initHeroEntrance();
  initHeroScroll();
  initPortfolioH();
  initCounters();
  initSkillBars();
  initFAQ();
  initReveal();
  initTechPills();
  initFilters();
  initForm();
  initMagneticButtons();
  initCardTilt();
  initImageParallax();
  initMarqueeScroll();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
