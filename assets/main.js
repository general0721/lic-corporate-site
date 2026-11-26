(() => {
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Loader（セッション内の初回だけ） ----------
  const loader = document.getElementById('loader');
  let seen = false;
  try { seen = sessionStorage.getItem('lic-seen') === '1'; sessionStorage.setItem('lic-seen', '1'); } catch (e) {}
  const ready = () => body.classList.add('is-ready');
  if (loader && !seen && !reduce) {
    // Lic. を書き順どおりに描き（約3秒）、書き終わったら黒幕が上下に開く
    const t0 = performance.now();
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      loader.classList.add('is-done');
      setTimeout(ready, 250);
      setTimeout(() => loader.remove(), 1500);
    };
    const start = () => setTimeout(open, Math.max(0, 3300 - (performance.now() - t0)));
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
    setTimeout(open, 6000);
  } else {
    if (loader) loader.remove();
    requestAnimationFrame(() => requestAnimationFrame(ready));
  }

  // ---------- Menu ----------
  const menuBtn = document.getElementById('menuBtn');
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = !body.classList.contains('is-menu');
    body.classList.toggle('is-menu', open);
    body.classList.toggle('is-lock', open);
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.drawer a').forEach(a => a.addEventListener('click', () => {
    body.classList.remove('is-menu', 'is-lock');
  }));

  // ---------- Reveal ----------
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.rv, .rv-img, .mask, .flow').forEach(el => io.observe(el));

  // ---------- Stage（全面写真の上を本文が流れる） ----------
  // --q: 0→1 で本文が上がってくるにつれて写真を暗くし、タイトルを消す
  const stages = [...document.querySelectorAll('[data-stage]')];
  if (stages.length) {
    const tickStage = () => {
      const vh = innerHeight;
      stages.forEach(st => {
        const r = st.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const q = Math.min(1, Math.max(0, -r.top / (vh * .7)));
        st.style.setProperty('--q', q.toFixed(4));
      });
    };
    addEventListener('scroll', () => requestAnimationFrame(tickStage), { passive: true });
    addEventListener('resize', tickStage);
    tickStage();
  }

  // ---------- Parallax ----------
  const px = [...document.querySelectorAll('[data-px]')];
  if (px.length && !reduce) {
    const tick = () => {
      const vh = innerHeight;
      px.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const p = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
        el.style.transform = `translate3d(0,${(p * -14).toFixed(2)}%,0)`;
      });
    };
    addEventListener('scroll', () => requestAnimationFrame(tick), { passive: true });
    tick();
  }

  // ---------- Column filter ----------
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-pressed', t === b));
    const cat = b.dataset.cat;
    let n = 0;
    document.querySelectorAll('.cards .card').forEach(c => {
      const show = cat === 'all' || c.dataset.cat === cat;
      c.classList.toggle('is-hidden', !show);
      if (show) n++;
    });
    const empty = document.querySelector('.empty');
    if (empty) empty.style.display = n ? 'none' : 'block';
  }));

  // ---------- Article TOC ----------
  const tocLinks = [...document.querySelectorAll('.art-toc a')];
  if (tocLinks.length) {
    const heads = tocLinks.map(a => document.getElementById(a.hash.slice(1)));
    const mark = () => {
      let cur = 0;
      heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 160) cur = i; });
      tocLinks.forEach((a, i) => a.classList.toggle('is-current', i === cur));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
  }

  // ---------- Contact form ----------
  const form = document.getElementById('contactForm');
  if (form) {
    const agree = form.querySelector('#agree');
    const submit = form.querySelector('button[type=submit]');
    const sync = () => { submit.disabled = !agree.checked; };
    agree.addEventListener('change', sync); sync();
    const type = new URLSearchParams(location.search).get('type');
    if (type === 'recruit') form.querySelector('#f-type').value = '採用について';
    const msg = form.querySelector('.form-msg');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const url = form.dataset.endpoint;
      if (!url) { msg.textContent = '送信先が未設定のため、このプレビューでは送信されません。'; return; }
      submit.disabled = true;
      msg.textContent = '送信しています…';
      try {
        const res = await fetch(url, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || 'error');
        form.reset(); sync();
        msg.textContent = 'お問い合わせを受け付けました。内容を確認のうえ、3営業日以内にご連絡いたします。';
      } catch (err) {
        submit.disabled = false;
        msg.textContent = '送信できませんでした。時間をおいて再度お試しください。';
      }
    });
  }
})();
