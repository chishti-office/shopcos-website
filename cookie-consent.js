/* shopcos soft — cookie consent banner (standalone, no dependencies)
   Choice is stored in localStorage key "sc_cookie_consent" as JSON:
   { "choice": "accepted" | "declined", "date": "ISO date" }.
   If the visitor declines, window.__scNoCookies is set to true and
   Google Analytics is disabled for this page via the standard
   ga-disable-<ID> flag (effective when GA has not loaded yet). */
(function () {
  'use strict';
  var KEY = 'sc_cookie_consent';
  var GA_ID = 'G-JLTE8X1KN7';

  function getChoice() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.choice ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveChoice(choice) {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        choice: choice,
        date: new Date().toISOString()
      }));
    } catch (e) { /* storage unavailable — banner will simply reappear */ }
  }

  function applyDeclined() {
    window.__scNoCookies = true;
    // Standard Google Analytics opt-out flag: stops GA from running/collecting
    // when set before the GA snippet executes.
    window['ga-disable-' + GA_ID] = true;
  }

  var existing = getChoice();
  if (existing) {
    if (existing.choice === 'declined') applyDeclined();
    return; // a choice was already made — never show the banner again
  }

  function buildBanner() {
    if (document.getElementById('sc-cookie-banner')) return;

    var style = document.createElement('style');
    style.textContent =
      '#sc-cookie-banner{position:fixed;left:0;right:0;bottom:0;z-index:99990;' +
      'background:#0a1a33;color:#fff;padding:14px 16px;box-shadow:0 -4px 24px rgba(0,0,0,.35);' +
      'border-top:3px solid #d4af37;font-family:inherit;}' +
      '#sc-cookie-banner .sc-cc-inner{max-width:1100px;margin:0 auto;display:flex;' +
      'flex-wrap:wrap;align-items:center;gap:12px;}' +
      '#sc-cookie-banner p{margin:0;flex:1 1 320px;font-size:14px;line-height:1.55;color:#eef2f8;}' +
      '#sc-cookie-banner a{color:#d4af37;text-decoration:underline;}' +
      '#sc-cookie-banner .sc-cc-btns{display:flex;gap:10px;flex-wrap:wrap;}' +
      '#sc-cookie-banner button{cursor:pointer;font-size:14px;font-weight:600;' +
      'border-radius:8px;padding:9px 20px;}' +
      '#sc-cc-accept{background:#d4af37;color:#0a1a33;border:2px solid #d4af37;}' +
      '#sc-cc-decline{background:transparent;color:#fff;border:2px solid #d4af37;}';

    var banner = document.createElement('div');
    banner.id = 'sc-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie consent');
    banner.innerHTML =
      '<div class="sc-cc-inner">' +
      '<p>We use cookies to show ads, understand how visitors use this site ' +
      '(analytics) and remember your preferences such as language and currency. ' +
      '<a href="/privacy/#cookies">Learn more</a></p>' +
      '<div class="sc-cc-btns">' +
      '<button type="button" id="sc-cc-accept">Accept</button>' +
      '<button type="button" id="sc-cc-decline">Decline</button>' +
      '</div></div>';

    document.head.appendChild(style);
    document.body.appendChild(banner);

    document.getElementById('sc-cc-accept').addEventListener('click', function () {
      saveChoice('accepted');
      banner.remove();
    });
    document.getElementById('sc-cc-decline').addEventListener('click', function () {
      saveChoice('declined');
      applyDeclined();
      banner.remove();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildBanner);
  } else {
    buildBanner();
  }
})();
