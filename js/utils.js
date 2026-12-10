// ── SHARED UTILITIES ──────────────────────────────

// Every page loads utils, so this records which ad (if any) brought the visitor.
import './attribution.js';

export function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Cloudinary optimization helper
export function cldOptimize(url, { w, h, c = 'limit' } = {}) {
  if (!url || typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;
  
  const transforms = ['f_auto', 'q_auto'];
  if (w) transforms.push(`w_${w}`);
  if (h) transforms.push(`h_${h}`);
  if (w || h) transforms.push(`c_${c}`);

  const insertStr = transforms.join(',');
  return url.replace(/\/upload\/(v\d+\/)?/, `/upload/${insertStr}/$1`);
}

// Cursor
export function initCursor() {
  const c = document.getElementById('cursor');
  if (!c) return;

  let rafActive = false;
  document.addEventListener('mousemove', e => {
    if (rafActive) return;
    rafActive = true;
    requestAnimationFrame(() => {
      c.style.left = e.clientX + 'px';
      c.style.top  = e.clientY + 'px';
      rafActive = false;
    });
  });

  document.querySelectorAll('a, button, .p-card, .ev-card, .ev-full-card, .gallery-item, input')
    .forEach(el => {
      el.addEventListener('mouseenter', () => c.classList.add('grow'));
      el.addEventListener('mouseleave', () => c.classList.remove('grow'));
    });

  document.addEventListener('mousedown', () => c.classList.add('click'));
  document.addEventListener('mouseup',   () => c.classList.remove('click'));
}

// Nav scroll border + active link + mobile hamburger
export function initNav() {
  const nav   = document.getElementById('nav');
  const links = document.querySelectorAll('.nav-link[data-page]');

  // highlight current page + aria-current for accessibility/SEO
  links.forEach(a => {
    if (window.location.pathname.includes(a.dataset.page)) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    } else {
      a.removeAttribute('aria-current');
    }
  });
  // Home link is always active on index
  const homeLink = document.querySelector('.nav-link[href="/"]');
  if (homeLink && window.location.pathname === '/') {
    homeLink.setAttribute('aria-current', 'page');
  }

  // scrolled border
  window.addEventListener('scroll', () => {
    nav?.classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  // ── MOBILE HAMBURGER ──────────────────────────
  const navRight = nav?.querySelector('.nav-right');
  if (!navRight) return;

  const btn = document.createElement('button');
  btn.id = 'nav-menu-btn';
  btn.setAttribute('aria-label', 'Toggle menu');
  btn.innerHTML = '<span></span><span></span><span></span>';
  navRight.prepend(btn);

  const menu = document.createElement('div');
  menu.id = 'mobile-menu';

  const allNavLinks = document.querySelectorAll('.nav-link');
  menu.innerHTML = Array.from(allNavLinks).map(a =>
    `<a href="${a.getAttribute('href')}" class="mobile-nav-link${a.classList.contains('active') ? ' active' : ''}">${a.textContent.trim()}</a>`
  ).join('');

  document.body.insertAdjacentElement('afterbegin', menu);

  function closeMenu() {
    menu.classList.remove('open');
    btn.classList.remove('open');
    document.body.style.overflow = '';
  }

  btn.addEventListener('click', () => {
    const opening = !menu.classList.contains('open');
    menu.classList.toggle('open', opening);
    btn.classList.toggle('open', opening);
    document.body.style.overflow = opening ? 'hidden' : '';
  });

  menu.querySelectorAll('.mobile-nav-link').forEach(a => {
    a.addEventListener('click', closeMenu);
  });

  window.addEventListener('scroll', closeMenu, { passive: true });

  initWhatsAppFab();
}

// Floating "chat with us" WhatsApp button, on every page that has the nav.
// Kept as a direct child of <body> (see FIXED_IDS in smooth-scroll.js) so it stays fixed.
export const WHATSAPP_NUMBER = '19088846483';

export function initWhatsAppFab() {
  if (document.getElementById('wa-fab')) return;
  const a = document.createElement('a');
  a.id = 'wa-fab';
  a.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi GearHeadz! I have a question 🏁')}`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.setAttribute('aria-label', 'Chat with us on WhatsApp');
  a.innerHTML = `<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg><span class="wa-fab-label">Questions? Chat with us</span>`;
  // Meta "Contact" event, so the ads can count chats too (pixel.js is already loaded on public pages)
  a.addEventListener('click', () => {
    import('./pixel.js').then(m => m.track('Contact', { content_name: 'whatsapp_fab' })).catch(() => {});
  });
  document.body.appendChild(a);
}

// Scroll reveal
export function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) e.target.classList.add('visible');
    });
  }, { threshold: .08 });

  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

// Smooth anchor scroll
export function initSmoothLinks() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href').slice(1);
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

// Newsletter
export function initNewsletter() {
  document.getElementById('nl-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const input = e.target.querySelector('input[type="email"]');
    const email = input.value;
    
    if (!email) return;
    
    const originalText = btn.textContent;
    btn.textContent = 'JOINING...';
    btn.disabled = true;

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      const data = await res.json();
      
      if (res.ok) {
        import('./cart.js').then(m => m.toast(data.message || 'Welcome to the grid!', '✓'));
        e.target.reset();
      } else {
        import('./cart.js').then(m => m.toast(data.error || 'Failed to subscribe', '⚠'));
      }
    } catch (err) {
      console.error('Newsletter error:', err);
      import('./cart.js').then(m => m.toast('Network error. Try again later.', '⚠'));
    } finally {
      btn.textContent = originalText;
      btn.disabled = false;
    }
  });
}

// ── 3D CARD TILT ──────────────────────────────────
export function initCardTilt() {
  // Only on non-touch devices
  if (window.matchMedia('(hover: none)').matches) return;

  let tiltRaf = false;
  document.addEventListener('mousemove', e => {
    if (tiltRaf) return;
    tiltRaf = true;
    requestAnimationFrame(() => {
      tiltRaf = false;
      const card = e.target.closest('.p-card');
      if (!card) return;

      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left)  / rect.width;
      const y = (e.clientY - rect.top)   / rect.height;

      const tiltX = (y - 0.5) * -12;
      const tiltY = (x - 0.5) *  12;

      const baseSkew = window.innerWidth > 768 ? 'skewX(-4deg)' : '';
      card.style.transform = `${baseSkew} perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-8px)`;

      let glare = card.querySelector('.tilt-glare');
      if (!glare) {
        glare = document.createElement('div');
        glare.className = 'tilt-glare';
        card.appendChild(glare);
      }
      glare.style.setProperty('--glare-x', `${x * 100}%`);
      glare.style.setProperty('--glare-y', `${y * 100}%`);
    });
  });

  document.addEventListener('mouseleave', e => {
    const card = e.target.closest?.('.p-card');
    if (!card) return;
    const baseSkew = window.innerWidth > 768 ? 'skewX(-4deg)' : '';
    card.style.transform = `${baseSkew}`;
  }, true);

  // Reset on mouseout from card
  document.addEventListener('mouseout', e => {
    if (e.target.classList?.contains('p-card')) {
      const baseSkew = window.innerWidth > 768 ? 'skewX(-4deg)' : '';
      e.target.style.transform = `${baseSkew}`;
    }
  });
}

// ── SIZE GUIDE MODAL ──────────────────────────────
export function initSizeGuide() {
  if (document.getElementById('size-guide-modal')) return;

  const overlay = document.createElement('div');
  overlay.id = 'size-guide-overlay';

  const modal = document.createElement('div');
  modal.id = 'size-guide-modal';
  modal.innerHTML = `
    <div class="sg-header">
      <span class="sg-title">SIZE GUIDE</span>
      <button class="sg-close" id="sg-close">✕</button>
    </div>
    <div class="sg-body">
      <p class="sg-note">All measurements are in inches. For the best fit, measure a shirt you already own and compare to the chart below.</p>
      <table class="sg-table">
        <thead>
          <tr>
            <th>SIZE</th>
            <th>CHEST</th>
            <th>LENGTH</th>
            <th>SLEEVE</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>XS</td><td>34 – 36</td><td>27</td><td>7.5</td></tr>
          <tr><td>S</td><td>36 – 38</td><td>28</td><td>8.0</td></tr>
          <tr><td>M</td><td>38 – 40</td><td>29</td><td>8.5</td></tr>
          <tr><td>L</td><td>40 – 42</td><td>30</td><td>9.0</td></tr>
          <tr><td>XL</td><td>42 – 44</td><td>31</td><td>9.5</td></tr>
          <tr><td>2XL</td><td>44 – 46</td><td>32</td><td>10.0</td></tr>
        </tbody>
      </table>
      <p class="sg-note">Sizes 2XL and up have a $2 surcharge — they cost us more to print.</p>
    </div>`;

  document.body.appendChild(overlay);
  document.body.appendChild(modal);

  function close() {
    overlay.classList.remove('open');
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  overlay.addEventListener('click', close);
  modal.querySelector('#sg-close').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}

export function openSizeGuide() {
  const overlay = document.getElementById('size-guide-overlay');
  const modal   = document.getElementById('size-guide-modal');
  if (overlay && modal) {
    overlay.classList.add('open');
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

// ── FAQ ACCORDION ─────────────────────────────────
export function initFaq() {
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');

      // Close all other items
      document.querySelectorAll('.faq-item.open').forEach(el => {
        if (el !== item) el.classList.remove('open');
      });

      item.classList.toggle('open', !isOpen);
    });
  });
}
