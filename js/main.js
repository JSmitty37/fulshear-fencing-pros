/* ============================================================
   Fulshear Fencing Pros — Main JavaScript
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

  /* ---------- STICKY HEADER ---------- */
  const header = document.getElementById('site-header');
  if (header) {
    const onScroll = () => {
      if (window.scrollY > 60) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- MOBILE MENU ---------- */
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('open');
      const expanded = mobileMenu.classList.contains('open');
      menuBtn.setAttribute('aria-expanded', expanded);
    });
    // Close on link click
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => mobileMenu.classList.remove('open'));
    });
  }

  /* ---------- FAQ ACCORDION ---------- */
  document.querySelectorAll('.faq-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      // Close all
      document.querySelectorAll('.faq-btn').forEach(b => {
        b.setAttribute('aria-expanded', 'false');
        b.nextElementSibling?.classList.remove('open');
      });
      // Open clicked (unless it was open)
      if (!expanded) {
        btn.setAttribute('aria-expanded', 'true');
        btn.nextElementSibling?.classList.add('open');
      }
    });
  });

  /* ---------- SCROLL REVEAL ---------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- FORM HANDLING ---------- */
  // Quote forms post to our lead relay (a small Cloudflare Worker, code in
  // lead-relay/). The relay holds the Zapier Catch Hook URL as a secret and
  // forwards each lead, so that URL never appears in this public repo or site.
  // When the worker is deployed, set this to its URL, and the same URL in
  // every <form action="..."> (search the repo for REPLACE-ME).
  const LEAD_RELAY_URL = 'https://fulshear-lead-relay.REPLACE-ME.workers.dev/';
  const relayOrigin = new URL(LEAD_RELAY_URL).origin;

  document.querySelectorAll('form').forEach(form => {
    let actionOrigin = '';
    try { actionOrigin = new URL(form.action).origin; } catch (e) {}
    if (actionOrigin !== relayOrigin) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const btn = form.querySelector('button[type="submit"]');
      const btnLabel = btn ? btn.textContent : '';
      if (btn) { btn.textContent = 'Sending…'; btn.disabled = true; }

      // Build URL-encoded body from all named form fields
      const body = new URLSearchParams(new FormData(form)).toString();

      fetch(LEAD_RELAY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Accept': 'application/json' },
        body: body
      })
      .then(res => {
        if (!res.ok) throw new Error('Lead relay returned ' + res.status);
        // One GA4 generate_lead per successful send, then go to the thank-you page.
        // The typeof guard and the timeout keep a missing or slow gtag from blocking the redirect.
        let done = false;
        const go = () => { if (!done) { done = true; window.location.href = '/thank-you.html'; } };
        if (typeof gtag === 'function') {
          try {
            gtag('event', 'generate_lead', {
              form_id: form.getAttribute('data-form') || form.id || 'quote_form',
              page_path: location.pathname,
              transport_type: 'beacon',
              event_callback: go
            });
          } catch (e) {}
        }
        setTimeout(go, 800);
      })
      .catch(() => {
        if (btn) { btn.textContent = btnLabel || 'Send Request — We\'ll Call You'; btn.disabled = false; }
        alert('Something went wrong. Please call us at (832) 734-9878 or try again.');
      });
    });
  });

  /* ---------- SMOOTH SCROLL FOR ANCHORS ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const headerH = header ? header.offsetHeight : 80;
        const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

});
