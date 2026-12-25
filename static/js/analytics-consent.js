/* PDFora: Google Analytics loads only after the visitor opts in.
   AdSense verification is separate, and this is not an advertising CMP. */
(() => {
  'use strict';
  const id = document.currentScript?.dataset.googleTagId;
  if (!id || !/^G-[A-Z0-9]+$/.test(id) || window.pdforaAnalyticsConsent) return;
  window.pdforaAnalyticsConsent = true;
  const storageKey = 'pdfora:analytics-consent:v1';
  const disableKey = 'ga-disable-' + id;
  const defaults = {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied'
  };
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  const gtag = window.gtag;
  gtag('consent', 'default', defaults);
  gtag('set', 'allow_google_signals', false);
  gtag('set', 'allow_ad_personalization_signals', false);
  // The site's paths identify public tools; avoid forwarding query strings or fragments.
  gtag('set', 'page_location', location.origin + location.pathname);
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch (_) {}
  gtag('set', 'page_referrer', referrer);
  let choice = null;
  let loaded = false;
  let banner;
  let status;
  let settings;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'granted' || saved === 'denied') choice = saved;
  } catch (_) {}
  window[disableKey] = choice !== 'granted';

  function applyConsent(value) {
    window[disableKey] = value !== 'granted';
    gtag('consent', 'update', { ...defaults, analytics_storage: value });
    if (value !== 'granted') return;
    if (!loaded) {
      loaded = true;
      gtag('js', new Date());
      // Use the exact Google tag endpoint supplied for this Analytics property.
      const script = document.createElement('script');
      script.async = true;
      script.id = 'pdfora-google-tag';
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(id);
      document.head.appendChild(script);
    }
  }
  if (choice === 'granted') applyConsent('granted');

  function clearAnalyticsCookies() {
    // Remove ordinary first-party GA cookies where this origin can access them.
    // No unrelated essential cookies or user document data are touched.
    const names = document.cookie.split(';').map(v => v.trim().split('=')[0])
      .filter(name => /^_ga(?:_|$)|^_gid$|^_gat(?:_|$)/.test(name));
    const domain = location.hostname;
    for (const name of names) {
      const expiry = name + '=; Max-Age=0; Path=/; SameSite=Lax';
      document.cookie = expiry;
      document.cookie = expiry + '; Domain=' + domain;
      if (domain === 'pdfora.site' || domain.endsWith('.pdfora.site')) {
        document.cookie = expiry + '; Domain=pdfora.site';
      }
    }
  }
  function setChoice(value, persist = true) {
    choice = value;
    if (persist) {
      try { localStorage.setItem(storageKey, value); } catch (_) {}
    }
    applyConsent(value);
    if (value === 'denied') clearAnalyticsCookies();
    if (banner) banner.hidden = true;
    if (settings) settings.setAttribute('aria-expanded', 'false');
    if (status) status.textContent = value === 'granted'
      ? 'Analytics allowed. You can change this choice under Analytics choices in the footer.'
      : 'Analytics declined. You can change this choice under Analytics choices in the footer.';
  }

  function initUI() {
    banner = document.createElement('section');
    banner.className = 'analytics-choice';
    banner.id = 'analytics-choices';
    banner.setAttribute('aria-labelledby', 'analytics-choice-title');
    banner.hidden = choice !== null;
    banner.innerHTML = '<div class="analytics-choice-inner"><div><h2 id="analytics-choice-title">Your analytics choices</h2><p>PDFora uses optional Google Analytics to understand which pages are useful. You can allow or decline it. All PDF tools work either way. <a href="/cookie-policy">Learn about cookies</a>.</p></div><div class="analytics-choice-actions"><button type="button" data-analytics-choice="denied">Decline analytics</button><button type="button" data-analytics-choice="granted">Allow analytics</button></div></div>';
    const header = document.querySelector('header.site-header') || document.querySelector('header');
    if (header) header.after(banner);
    else document.body.prepend(banner);
    banner.querySelectorAll('[data-analytics-choice]').forEach(button => {
      button.addEventListener('click', () => {
        setChoice(button.dataset.analyticsChoice);
        // Restore focus without jumping down the page or losing an in-progress file.
        const main = document.querySelector('main');
        if (main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
        main?.focus({ preventScroll: true });
      });
    });
    const footer = document.querySelector('.footer-bottom > div') || document.querySelector('footer');
    settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = 'Analytics choices';
    settings.setAttribute('aria-controls', 'analytics-choices');
    settings.setAttribute('aria-expanded', 'false');
    (footer || document.body).appendChild(settings);
    settings.addEventListener('click', () => {
      banner.hidden = !banner.hidden;
      settings.setAttribute('aria-expanded', String(!banner.hidden));
      if (!banner.hidden) {
        banner.scrollIntoView({ block: 'center', behavior: 'auto' });
        banner.querySelector('[data-analytics-choice]').focus({ preventScroll: true });
      }
    });
    status = document.createElement('p');
    status.className = 'analytics-choice-status';
    status.setAttribute('role', 'status');
    (footer || document.body).appendChild(status);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUI, { once: true });
  else initUI();
  window.addEventListener('storage', event => {
    if (event.key !== storageKey) return;
    if (event.newValue === 'denied' || event.newValue === 'granted') setChoice(event.newValue, false);
    else {
      choice = null;
      applyConsent('denied');
      clearAnalyticsCookies();
      if (banner) banner.hidden = false;
    }
  });
})();
