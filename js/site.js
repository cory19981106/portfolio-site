'use strict';

(() => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.main-nav');
  const shade = document.querySelector('.menu-shade');
  const mobile = window.matchMedia('(max-width: 960px)');
  const disclosures = [...document.querySelectorAll('.nav-disclosure')];
  const background = [...document.querySelectorAll('body > main, body > aside, body > footer')];
  const initialInert = new Map(background.map((element) => [element, element.inert]));

  function setMenu(open, restore = false) {
    if (!toggle || !menu || !shade) return;
    open = open && mobile.matches;
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    shade.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    menu.inert = mobile.matches && !open;
    background.forEach((element) => { element.inert = open || initialInert.get(element); });
    if (!open) disclosures.forEach((details) => { details.open = false; });
    if (open) requestAnimationFrame(() => { if (menu.classList.contains('open')) menu.querySelector('a')?.focus(); });
    else if (restore) toggle.focus();
  }
  if (toggle && menu && shade) {
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    shade.addEventListener('click', () => setMenu(false, true));
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a') && mobile.matches) setMenu(false);
    });
    mobile.addEventListener('change', () => setMenu(false));
    document.addEventListener('keydown', (event) => {
      if (!menu.classList.contains('open')) return;
      if (event.key === 'Escape') { event.preventDefault(); setMenu(false, true); }
      if (event.key === 'Tab') {
        const focusable = [toggle, ...menu.querySelectorAll('a[href], summary')]
          .filter((element) => element.getClientRects().length > 0);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    setMenu(false);
  }
  document.addEventListener('click', (event) => {
    disclosures.forEach((details) => { if (!details.contains(event.target)) details.open = false; });
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobile.matches) {
      disclosures.forEach((details) => {
        if (details.open) {
          details.open = false;
          details.querySelector('summary').focus();
        }
      });
    }
  });

  document.querySelectorAll('[data-filter-scope]').forEach((scope) => {
    const controls = [...scope.querySelectorAll('[data-filter]')];
    const items = [...scope.querySelectorAll('[data-category]')];
    const count = scope.querySelector('[data-filter-count]');
    controls.forEach((control) => control.addEventListener('click', () => {
      const value = control.dataset.filter;
      controls.forEach((button) => button.setAttribute('aria-pressed', String(button === control)));
      let shown = 0;
      items.forEach((item) => {
        item.hidden = value !== 'all' && !item.dataset.category.split(/\s+/).includes(value);
        if (!item.hidden) shown += Number(item.dataset.count || 1);
      });
      scope.querySelector('.project-grid')?.classList.toggle('is-filtered', value !== 'all');
      if (count) count.textContent = `${String(shown).padStart(2, '0')} ${count.dataset.unit}`;
    }));
  });

  document.querySelectorAll('.video-play').forEach((button) => {
    button.querySelector('img')?.addEventListener('error', (event) => event.target.remove());
    button.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      const url = new URL(button.dataset.embed);
      if (url.hostname === 'www.youtube-nocookie.com') url.searchParams.set('autoplay', '1');
      iframe.src = url.href;
      iframe.title = button.dataset.title;
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      button.replaceWith(iframe);
      iframe.focus();
    });
  });

  const form = document.querySelector('.contact-form');
  if (form) {
    const date = form.querySelector('[name="shoot_date"]');
    const month = form.querySelector('[name="shoot_month"]');
    const now = new Date();
    const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    date.min = localDate;
    month.min = localDate.slice(0, 7);
    function dateMode() {
      const value = form.querySelector('[name="booking_option"]:checked')?.value;
      [[date, '確定日期'], [month, '預計月份']].forEach(([input, mode]) => {
        const active = value === mode;
        input.closest('.form-group').hidden = !active;
        input.disabled = !active;
        input.required = active;
      });
    }
    form.querySelectorAll('[name="booking_option"]').forEach((radio) => radio.addEventListener('change', dateMode));
    dateMode();
    form.addEventListener('submit', () => {
      // The original endpoint owns delivery and confirmation; no simulated success.
      const status = form.querySelector('.form-status');
      status.textContent = '預約服務將在新分頁開啟，請查看該頁的送出結果。';
    });
  }
  // Defer third-party players until the visitor chooses to watch a film.
  const filmDialog = document.querySelector('#film-dialog');
  if (filmDialog && typeof filmDialog.showModal === 'function') {
    const player = filmDialog.querySelector('.film-dialog-player');
    const title = filmDialog.querySelector('#film-dialog-title');
    const external = filmDialog.querySelector('#film-external');
    let opener = null;
    document.querySelectorAll('[data-film]').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const url = new URL(link.dataset.film);
        if (url.origin !== 'https://www.youtube-nocookie.com') return;
        event.preventDefault();
        opener = link;
        title.textContent = link.dataset.filmTitle;
        external.href = link.href;
        const iframe = document.createElement('iframe');
        url.searchParams.set('autoplay', '1');
        iframe.src = url.href;
        iframe.title = link.dataset.filmTitle;
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        player.replaceChildren(iframe);
        filmDialog.showModal();
        document.body.classList.add('modal-open');
      });
    });
    filmDialog.querySelector('[data-film-close]').addEventListener('click', () => filmDialog.close());
    filmDialog.addEventListener('click', (event) => {
      const rect = filmDialog.getBoundingClientRect();
      if (event.target === filmDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) filmDialog.close();
    });
    filmDialog.addEventListener('close', () => {
      player.replaceChildren();
      document.body.classList.remove('modal-open');
      opener?.focus({preventScroll:true});
    });
  }

  // Optional entrance motion; all content remains readable without JavaScript.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const reveals = [...document.querySelectorAll('[data-reveal]')];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          entry.target.classList.remove('reveal-pending');
          observer.unobserve(entry.target);
        }
      });
    }, {threshold: 0.08, rootMargin: '0px 0px -20px 0px'});
    reveals.forEach((element) => {
      // Avoid hiding content already within the first viewport.
      if (element.getBoundingClientRect().top > window.innerHeight) {
        element.classList.add('reveal-ready', 'reveal-pending');
        observer.observe(element);
      }
    });
    document.addEventListener('focusin', (event) => {
      const element = event.target.closest('[data-reveal]');
      if (element) {
        element.classList.remove('reveal-pending');
        element.classList.add('is-visible');
      }
    });
    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      observer.disconnect();
      reveals.forEach((element) => element.classList.remove('reveal-pending'));
    });
  }
})();
