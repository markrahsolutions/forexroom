/* ==========================================================================
   THE FOREX ROOM — interactive behaviors
   ========================================================================== */

(() => {
  'use strict';

  /* ---------- SCROLL REVEAL ---------- */
  const reveals = document.querySelectorAll('.reveal, .reveal-item');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in-view');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  reveals.forEach(el => io.observe(el));

  /* ---------- STAT COUNTERS ---------- */
  const counters = document.querySelectorAll('[data-count]');
  const cIo = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        const el = e.target;
        const target = +el.dataset.count;
        const dur = 1400;
        const start = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(eased * target);
          if (p < 1) requestAnimationFrame(tick);
          else el.textContent = target;
        };
        requestAnimationFrame(tick);
        cIo.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  counters.forEach(c => cIo.observe(c));

  /* ---------- NAV: scroll state + burger + active section ---------- */
  const nav = document.getElementById('nav');
  const navBurger = document.getElementById('navBurger');
  const navLinks = document.querySelector('.nav-links');

  const onScroll = () => {
    if (window.scrollY > 30) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  navBurger?.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));

  // Active section highlighting
  const sections = ['problem', 'framework', 'layers', 'assessment', 'engagement'];
  const navMap = new Map();
  document.querySelectorAll('[data-nav]').forEach(a => {
    navMap.set(a.getAttribute('href').slice(1), a);
  });
  const sIo = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      const id = e.target.id;
      const link = navMap.get(id);
      if (!link) return;
      if (e.isIntersecting) {
        navLinks?.querySelectorAll('a').forEach(a => a.classList.remove('active'));
        link.classList.add('active');
      }
    });
  }, { threshold: 0.4, rootMargin: '-100px 0px -40% 0px' });
  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) sIo.observe(el);
  });

  /* ---------- COMPARISON TABLE FILTER (INTERACTIVE) ---------- */
  const tabs = document.querySelectorAll('#filterTabs .tab');
  const rows = document.querySelectorAll('#compareTable tbody tr');
  tabs.forEach(t => {
    t.addEventListener('click', () => {
      tabs.forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      const filter = t.dataset.filter;
      rows.forEach(r => {
        const tags = r.dataset.tags.split(' ');
        const show = filter === 'all' || tags.includes(filter);
        r.classList.toggle('hidden', !show);
      });
    });
  });

  /* ---------- PRE-ASSESSMENT WIZARD (INTERACTIVE) ---------- */
  const form = document.getElementById('assessForm');
  const steps = Array.from(form.querySelectorAll('.assess-step'));
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const progressFill = document.getElementById('progressFill');
  const progressLabel = document.getElementById('progressLabel');
  const resultEl = document.getElementById('assessResult');
  const ringFg = document.getElementById('ringFg');
  const scoreVal = document.getElementById('scoreVal');
  const scoreTier = document.getElementById('scoreTier');
  const scoreNarr = document.getElementById('scoreNarrative');
  const navEl = document.querySelector('.assess-nav');
  let currentStep = 1;
  const totalSteps = steps.length;
  const circ = 2 * Math.PI * 52; // ~326.726

  function updateProgress() {
    const pct = (currentStep / totalSteps) * 100;
    progressFill.style.width = pct + '%';
    progressLabel.textContent = `Question ${currentStep} of ${totalSteps}`;
    prevBtn.disabled = currentStep === 1;
    nextBtn.textContent = currentStep === totalSteps ? 'Compute Score →' : 'Next →';
  }

  function showStep(n) {
    steps.forEach(s => {
      s.classList.toggle('active', +s.dataset.step === n);
    });
    currentStep = n;
    updateProgress();
  }

  function currentSelectedValue() {
    const step = steps[currentStep - 1];
    const input = step.querySelector('input[type="radio"]:checked');
    return input ? parseInt(input.value, 10) : null;
  }

  prevBtn.addEventListener('click', () => {
    if (currentStep > 1) showStep(currentStep - 1);
  });

  nextBtn.addEventListener('click', () => {
    if (currentSelectedValue() === null) {
      // pulse the options to indicate selection needed
      const step = steps[currentStep - 1];
      step.querySelector('.assess-options').animate(
        [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }],
        { duration: 280 }
      );
      return;
    }
    if (currentStep < totalSteps) {
      showStep(currentStep + 1);
    } else {
      computeScore();
    }
  });

  // Allow .opt labels to receive keyboard space
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); nextBtn.click(); }
  });

  function computeScore() {
    let total = 0;
    for (let i = 1; i <= totalSteps; i++) {
      const sel = form.querySelector(`input[name="q${i}"]:checked`);
      if (sel) total += parseInt(sel.value, 10);
    }
    // hide nav, reveal result
    navEl.style.display = 'none';
    document.querySelector('.assess-progress').style.display = 'none';
    steps.forEach(s => s.classList.remove('active'));
    resultEl.hidden = false;
    // animate ring
    const pct = total / 30;
    const offset = circ * (1 - pct);
    ringFg.style.strokeDashoffset = offset;
    // count up
    let n = 0;
    const dur = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      n = Math.round(eased * total);
      scoreVal.textContent = n;
      if (p < 1) requestAnimationFrame(tick);
      else scoreVal.textContent = total;
    };
    requestAnimationFrame(tick);
    // tier + narrative
    let tier = 'Ad-hoc';
    let narrative = '';
    if (total <= 10) {
      tier = 'Ad-hoc Governance';
      narrative = 'Execution is largely undocumented and dealer-driven. A formal Pre-Assessment is strongly recommended to begin capturing baseline policy, defining structural limits, and moving the function toward auditable decision records.';
    } else if (total <= 18) {
      tier = 'Emerging Governance';
      narrative = 'Some controls exist on paper but are inconsistently applied. The Forex Room would focus on tightening rule logic, formalizing exception pathways, and moving exception handling from email-driven to system-driven.';
    } else if (total <= 24) {
      tier = 'Established Governance';
      narrative = 'Mature controls and partial audit. Optimization opportunities lie in closing the loop between RMA™ policy and SMEC™ live execution—turning static documentation into continuous measurement.';
    } else {
      tier = 'Structured Governance';
      narrative = 'A high maturity profile. The next horizon is continuous measurement, live dashboards, and integration of feedback loops. We focus on elevating the framework to the SOTA level across all six pillars.';
    }
    scoreTier.textContent = tier;
    scoreNarr.textContent = narrative;
    // scroll to result
    resultEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- MODAL ---------- */
  const modal = document.getElementById('modal');
  const openers = document.querySelectorAll('[data-open-modal]');
  const closers = document.querySelectorAll('[data-close-modal]');
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');

  function openModal() {
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => modal.querySelector('input, select')?.focus(), 50);
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = '';
    contactForm.reset();
    formStatus.hidden = true;
  }
  openers.forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); openModal(); }));
  closers.forEach(b => b.addEventListener('click', closeModal));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });

  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const required = ['type', 'first', 'last', 'email', 'consent'];
    for (const k of required) {
      const v = fd.get(k);
      if (!v || (k === 'consent' && v !== 'on')) {
        formStatus.hidden = false;
        formStatus.textContent = 'Please complete all required fields before submitting.';
        formStatus.style.background = 'rgba(196,98,95,0.12)';
        formStatus.style.borderColor = '#c4625f';
        formStatus.style.color = '#e08d8a';
        return;
      }
    }
    // simulate success (no backend)
    const ref = 'FRX-' + new Date().getFullYear() + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
    formStatus.hidden = false;
    formStatus.style.background = 'rgba(201,169,110,0.12)';
    formStatus.style.borderColor = '#c9a96e';
    formStatus.style.color = '#e8d3a8';
    formStatus.innerHTML = `<strong>Request received.</strong><br>Reference: <code>${ref}</code><br/>The Forex Room team will respond within 2 business days. This form is for institutional inquiries only.`;
    contactForm.querySelectorAll('input, select, textarea, button[type="submit"]').forEach(el => el.disabled = true);
  });

  /* ---------- LIVE FX MARKETS (TradingView widgets) ---------- */
  const TICKERS = [
    { symbol: 'FX:EURUSD', label: 'EUR/USD', desc: 'Euro / US Dollar' },
    { symbol: 'FX:GBPUSD', label: 'GBP/USD', desc: 'Sterling / US Dollar' },
    { symbol: 'FX:USDJPY', label: 'USD/JPY', desc: 'US Dollar / Yen' },
    { symbol: 'FX:USDCHF', label: 'USD/CHF', desc: 'US Dollar / Swiss Franc' },
    { symbol: 'FX:AUDUSD', label: 'AUD/USD', desc: 'Aussie / US Dollar' },
    { symbol: 'FX:USDCAD', label: 'USD/CAD', desc: 'US Dollar / Loonie' }
  ];
  const tickersRow = document.getElementById('tickersRow');
  const chartTabs = document.querySelectorAll('#chartTabs .chart-tab');
  const chartMount = document.getElementById('chartMount');
  const chartLoading = document.getElementById('chartLoading');
  const loadingPair = document.getElementById('loadingPair');

  function fmtPrice(n, decimals) {
    return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  // Build ticker cards
  TICKERS.forEach(t => {
    const card = document.createElement('div');
    card.className = 'ticker-card';
    card.dataset.symbol = t.symbol;
    card.dataset.label = t.label;
    card.innerHTML = `
      <div class="tc-pair">${t.label}</div>
      <div class="tc-desc">${t.desc}</div>
      <div class="tc-price loading">Streaming\u2026</div>
      <div class="tc-change\"><span class="tc-arrow">\u2014</span><span class="tc-pct">--.--%</span></div>
    `;
    if (tickersRow) tickersRow.appendChild(card);
  });

  // Live ticker quotes via TradingView's free QuoteFeed-like snapshot endpoint is unreliable for free embeds.
  // Instead we use the official Mini Symbol Overview script (single embedded widget per pair) wrapped into a card.
  // TradingView's `tv.js` exposes `new TradingView.MiniSymbolOverviewWidget` which provides live last/change.
  function buildMiniOverview(symbol, host, dark = true) {
    const conf = {
      symbol, width: '100%', height: '100%',
      locale: 'en', dateRange: '1D', colorTheme: dark ? 'dark' : 'light',
      isTransparent: true, autosize: true, largeChartUrl: ''
    };
    return new TradingView.MiniSymbolOverviewWidget({ ...conf, container_id: host });
  }

  // Embed mini overviews inside each ticker card (off-card iframe approach is heavier; mini overview renders inline-friendly)
  const tickerHosts = document.querySelectorAll('.ticker-card');
  tickerHosts.forEach((card) => {
    const symbol = card.dataset.symbol;
    // Using an inline mini-symbol-overview widget in a hidden inner div, then we forward live price text via querySelectors.
    // Since widget host divs need height, we add a fixed-height child.
    const host = document.createElement('div');
    host.style.height = '1px';
    host.style.overflow = 'hidden';
    host.style.opacity = '0';
    host.style.position = 'absolute';
    host.style.pointerEvents = 'none';
    host.id = `mini-${symbol.replace(':', '-')}`;
    card.appendChild(host);

    try {
      buildMiniOverview(symbol, host.id, true);
      // Polling fallback: after embed loads we read its rendered text. We poll briefly.
      let attempts = 0;
      const poll = setInterval(() => {
        attempts++;
        const priceEl = host.querySelector('[class*="price"]') || host.querySelector('div');
        const changeEl = host.querySelector('[class*="change"]');
        if (priceEl && /\d/.test(priceEl.textContent)) {
          const txt = priceEl.textContent.trim();
          const isUp   = (host.querySelector('[class*="green"]') || host.querySelector('[class*="up"]')) !== null;
          const isDown = (host.querySelector('[class*="red"]')   || host.querySelector('[class*="down"]')) !== null;
          updateTickerCard(card, txt, changeEl ? changeEl.textContent.trim() : '\u2014', isUp && !isDown ? 'up' : isDown ? 'down' : '');
          if (attempts >= 4) clearInterval(poll);
        } else if (attempts >= 12) {
          clearInterval(poll);
        }
      }, 700);
    } catch (e) {
      // Keep placeholder text; the chart still works independently.
      console.warn('Mini overview failed for', symbol, e);
    }
  });

  function updateTickerCard(card, priceText, changeText, direction) {
    const priceEl = card.querySelector('.tc-price');
    const changeEl = card.querySelector('.tc-change');
    if (!priceEl) return;
    const prev = priceEl.textContent;
    priceEl.classList.remove('loading');
    priceEl.textContent = priceText;
    if (changeEl) changeEl.innerHTML = `<span class="tc-arrow">${direction === 'up' ? '\u25B2' : direction === 'down' ? '\u25BC' : '\u2014'}</span><span class="tc-pct">${changeText}</span>`;
    if (direction) card.classList.add(direction);
    if (prev !== priceText && direction) {
      card.classList.remove('tc-flash-up', 'tc-flash-down');
      void card.offsetWidth;
      card.classList.add(direction === 'up' ? 'tc-flash-up' : 'tc-flash-down');
    }
  }

  // Click any ticker card -> load that pair in the big chart
  tickerHosts.forEach(card => {
    card.addEventListener('click', () => {
      const symbol = card.dataset.symbol;
      const label = card.dataset.label;
      activateChart(symbol, label);
    });
  });

  /* ---- Advanced chart setup ---- */
  let currentChart = null;
  function activateChart(symbol, label) {
    if (loadingPair) loadingPair.textContent = label || symbol;
    chartLoading?.classList.remove('hidden');
    chartTabs.forEach(b => b.classList.toggle('active', b.dataset.symbol === symbol));
    if (!chartMount || typeof TradingView === 'undefined') return;
    try {
      if (currentChart && typeof currentChart.remove === 'function') currentChart.remove();
      chartMount.innerHTML = '';
      currentChart = new TradingView.widget({
        symbol,
        interval: '60',
        timezone: 'Etc/UTC',
        theme: 'dark',
        style: '1',
        locale: 'en',
        toolbar_bg: '#0e0e11',
        enable_publishing: false,
        allow_symbol_change: true,
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: false,
        backgroundColor: '#0e0e11',
        gridColor: 'rgba(255,255,255,0.06)',
        studies: ['MASimple@tv-basicstudies'],
        overrides: {
          'paneProperties.background': '#0e0e11',
          'paneProperties.backgroundType': 'solid',
          'paneProperties.vertGridProperties.color': 'rgba(255,255,255,0.06)',
          'paneProperties.horzGridProperties.color': 'rgba(255,255,255,0.06)',
          'scalesProperties.textColor': '#a8a59e',
          'scalesProperties.lineColor': 'rgba(255,255,255,0.1)',
          'mainSeriesProperties.candleStyle.upColor': '#6cbf6c',
          'mainSeriesProperties.candleStyle.downColor': '#d97a76',
          'mainSeriesProperties.candleStyle.borderUpColor': '#6cbf6c',
          'mainSeriesProperties.candleStyle.borderDownColor': '#d97a76',
          'mainSeriesProperties.candleStyle.wickUpColor': '#6cbf6c',
          'mainSeriesProperties.candleStyle.wickDownColor': '#d97a76'
        },
        container_id: 'chartMount'
      });
      // Hide loading once widget signals ready
      const hideLoading = () => chartLoading?.classList.add('hidden');
      setTimeout(hideLoading, 1800);
    } catch (e) {
      console.error('Chart init failed', e);
    }
  }

  chartTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const symbol = tab.dataset.symbol;
      const label  = tab.dataset.label;
      activateChart(symbol, label);
    });
  });

  // Lazy-load: only initialize when markets section enters viewport
  const marketsEl = document.getElementById('markets');
  if (marketsEl && 'IntersectionObserver' in window) {
    let booted = false;
    const mIo = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting && !booted) {
          booted = true;
          activateChart('FX:EURUSD', 'EUR/USD');
          mIo.disconnect();
        }
      });
    }, { threshold: 0.15 });
    mIo.observe(marketsEl);
  } else {
    activateChart('FX:EURUSD', 'EUR/USD');
  }

  /* ---------- SMOOTH ANCHOR SCROLL (compensate for fixed nav) ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ---------- init ---------- */
  updateProgress();
})();
