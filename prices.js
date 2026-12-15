/* ============================================================
   shopcos — ONE price source for the whole site (hina, 2026-12-15)
   "Har site pe har jagah wahi rate" + "Admin panel se payment change
   kar sakte hon — jo edit karein wo har jagah wahi edit ho jaye."

   How it works:
   - The table below is the built-in DEFAULT (also the seed for
     db/prices.sql). Pages render these immediately — no flash of a
     wrong/empty price.
   - On load we fetch the central price store (Supabase `prices`
     table, anon read) and merge admin-edited values over the
     defaults, then re-render every [data-price] element and notify
     onReady listeners (cart/checkout re-read amounts from here).
   - If the store is unreachable or db/prices.sql has not been run
     yet, defaults stay — nothing breaks, no wrong prices.
   - Admin edits prices in shopcos.shop/admin → 💳 Payments
     (write access: chishtioffice2@gmail.com only, via RLS).
   - POS software mirrors this in server/plan-pricing.js and syncs
     from the same store when online.
   PKR rates are hina's. USD: existing figures kept; NEW monthly USD
   derived at the site rate (Rs 278 = $1) — flagged for hina.
   15-day / 6-month amounts are PLACEHOLDERS pending hina's rates.
   Distribution plan yearly: NOT stated yet — null, never invented.
   ============================================================ */
(function () {
  'use strict';
  var DURATIONS = {
    '7days':    { days: 7,    label: '7 days — Free trial' },
    '15days':   { days: 15,   label: '15 days' },
    '1month':   { days: 30,   label: '1 month' },
    '6months':  { days: 180,  label: '6 months' },
    '1year':    { days: 365,  label: '1 year' },
    'lifetime': { days: null, label: 'Lifetime' }
  };
  // Purchasing flow (hina, 2026-12-15): software pehle, phir duration.
  // 7-day trial is FREE and ONE-TIME per account per software.
  var PURCHASABLE = ['7days', '15days', '1month', '6months', '1year', 'lifetime'];
  var PURCHASE_DURATIONS = PURCHASABLE.slice();
  // Step 1 list — har software, chahe abhi Coming Soon ho.
  var SOFTWARE = [
    { id: 'starter',              name: 'POS (Kiryana Store)',  tag: '🏪', category: 'kiryana',    comingSoon: false },
    { id: 'kiryana_distribution', name: 'Kiryana Distribution', tag: '🚚', category: 'wholesale',  comingSoon: false },
    { id: 'enterprise',           name: 'Distribution',         tag: '🏢', category: 'wholesale',  comingSoon: false },
    { id: 'restaurant',           name: 'Restaurant',           tag: '🍽️', category: 'restaurant', comingSoon: false },
    { id: 'garments',             name: 'Garments',             tag: '👕', category: 'garments',   comingSoon: true },
    { id: 'mobile',               name: 'Mobile Shop',          tag: '📱', category: 'mobile',     comingSoon: true },
    { id: 'medical',              name: 'Medical Store',        tag: '💊', category: 'medical',    comingSoon: true }
  ];

  var PRODUCTS = {
    // shopcos soft POS plan levels
    starter:      { name: 'Kiryana Store (POS)', tag: '🏪', prices: { '7days': [0, 0], '15days': [1000, 4], '1month': [2000, 7], '6months': [6000, 22], '1year': [10000, 36], 'lifetime': [25000, 90] } },
    business:     { name: 'Business (purana plan — existing customers)', tag: '💼', prices: { '7days': [0, 0], '15days': [1000, 4], '1month': [2000, 7], '6months': [6000, 22], '1year': [10000, 36], 'lifetime': [40000, 145] } },
    professional: { name: 'Professional (purana plan — existing customers)', tag: '🚀', prices: { '7days': [0, 0], '15days': [1000, 4], '1month': [2000, 7], '6months': [6000, 22], '1year': [10000, 36], 'lifetime': [80000, 290] } },
    enterprise:   { name: 'Distribution', tag: '🏢', prices: { '7days': [0, 0], '15days': [2500, 9], '1month': [5000, 18], '6months': [30000, 108], '1year': null, 'lifetime': [150000, 545] } },
    yearly:       { name: 'Yearly (purana plan — existing customers)', tag: '📅', prices: { '7days': [0, 0], '1month': [2000, 7], '1year': [10000, 36], 'lifetime': null } },
    // other softwares (downloads / request flow)
    restaurant:   { name: 'Restaurant',   tag: '🍽️', prices: { '7days': [0, 0], '15days': [1000, 4], '1month': [2000, 7], '6months': [6000, 22], '1year': [10000, 36], 'lifetime': [25000, 90] } },
    kiryana_distribution: { name: 'Kiryana Distribution', tag: '🚚', prices: { '7days': [0, 0], '15days': [1500, 5], '1month': [3000, 11], '6months': [7500, 27], '1year': [15000, 54], 'lifetime': [50000, 180] } },
    // Coming Soon — rates hina ne abhi tay nahi kiye, kabhi invent nahi.
    garments:     { name: 'Garments',     tag: '👕', prices: { '7days': null, '15days': null, '1month': null, '6months': null, '1year': null, 'lifetime': null } },
    mobile:       { name: 'Mobile Shop',  tag: '📱', prices: { '7days': null, '15days': null, '1month': null, '6months': null, '1year': null, 'lifetime': null } },
    medical:      { name: 'Medical Store',tag: '💊', prices: { '7days': null, '15days': null, '1month': null, '6months': null, '1year': null, 'lifetime': null } }
  };
  // 'distribution' is the display name; DB/cart id stays 'enterprise'.
  var ALIASES = { distribution: 'enterprise' };

  function norm(id) { id = String(id || '').toLowerCase(); return ALIASES[id] || id; }
  function price(id, duration) {
    var p = PRODUCTS[norm(id)];
    if (!p) return null;
    var v = p.prices[duration || 'lifetime'];
    if (!v) return null;
    return { pkr: v[0], usd: v[1] };
  }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function softwareById(id) {
    id = norm(id);
    for (var i = 0; i < SOFTWARE.length; i++) if (SOFTWARE[i].id === id) return SOFTWARE[i];
    return null;
  }
  // License/order/request row -> software id (trial one-time check).
  function softwareForRecord(r) {
    if (!r) return null;
    var plan = norm(r.software || r.plan || '');
    if (softwareById(plan)) return plan;
    var cat = String(r.category || '').toLowerCase();
    for (var i = 0; i < SOFTWARE.length; i++) {
      if (SOFTWARE[i].category === cat && SOFTWARE[i].id !== 'enterprise') return SOFTWARE[i].id;
    }
    if (cat === 'general') return 'starter';
    return null;
  }
  function isTrialRecord(r) {
    if (!r) return false;
    var t = String(r.type || r.duration || '').toLowerCase();
    return t === 'trial' || t === '7days';
  }
  // Rows may come from trial_history, licenses, orders or requests.
  // Rejected orders/requests do not consume the trial; everything else
  // (pending/review/approved/activated/active/expired) does.
  function trialUsedInRows(rows, softwareId) {
    var want = norm(softwareId);
    return (rows || []).some(function (r) {
      if (!r || String(r.status || '').toLowerCase() === 'rejected') return false;
      var isHistory = Object.prototype.hasOwnProperty.call(r, 'software') && !r.type && !r.duration && !r.plan;
      if (!isHistory && !isTrialRecord(r)) return false;
      return softwareForRecord(r) === want;
    });
  }

  /* ---------- central store (Supabase `prices`) ---------- */
  var SUPABASE_URL = 'https://qqlgebbqhixbvyeotdkm.supabase.co';
  // public anon key — same one already shipped in script.js/admin/checkout
  var SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFxbGdlYmJxaGl4YnZ5ZW90ZGttIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE5ODEyNzQsImV4cCI6MjEwNzU1NzI3NH0.2-7imtVkkH0NfxTMcC-eCGLiZN5tCkiRkNR6XRzfXns';

  var storeLoaded = false;   // true once store values merged
  var readyCallbacks = [];
  function onReady(cb) {
    if (storeLoaded) { try { cb(); } catch (e) {} }
    else readyCallbacks.push(cb);
  }
  function fireReady() {
    storeLoaded = true;
    var cbs = readyCallbacks; readyCallbacks = [];
    cbs.forEach(function (cb) { try { cb(); } catch (e) {} });
  }

  // Merge store rows [{product,duration,amount_pkr,amount_usd}] over
  // defaults. Unknown products/durations and non-numeric amounts are
  // ignored — a bad row can never blank out a price.
  function applyRows(rows) {
    var applied = 0;
    (rows || []).forEach(function (r) {
      if (!r) return;
      var p = PRODUCTS[norm(r.product)];
      if (!p || !DURATIONS[r.duration]) return;
      var pkr = Number(r.amount_pkr), usd = Number(r.amount_usd);
      if (!isFinite(pkr) || !isFinite(usd) || pkr < 0 || usd < 0) return;
      p.prices[r.duration] = [Math.round(pkr), Math.round(usd)];
      applied++;
    });
    return applied;
  }

  // Current table as store rows (admin Payments save uses this shape).
  function rowsFromProducts() {
    var rows = [];
    Object.keys(PRODUCTS).forEach(function (id) {
      Object.keys(DURATIONS).forEach(function (d) {
        var v = PRODUCTS[id].prices[d];
        if (!v) return;
        rows.push({ product: id, duration: d, amount_pkr: v[0], amount_usd: v[1] });
      });
    });
    return rows;
  }

  function load(fetchImpl) {
    var f = fetchImpl || (typeof fetch !== 'undefined' ? fetch : null);
    if (!f) { fireReady(); return Promise.resolve(false); }
    return f(SUPABASE_URL + '/rest/v1/prices?select=product,duration,amount_pkr,amount_usd,updated_at', {
      headers: { 'apikey': SUPABASE_ANON, 'Authorization': 'Bearer ' + SUPABASE_ANON }
    }).then(function (res) {
      if (!res.ok) throw new Error('prices store ' + res.status);
      return res.json();
    }).then(function (rows) {
      var n = applyRows(rows);
      renderDom();
      fireReady();
      return n > 0;
    }).catch(function () {
      // store unreachable / SQL not run yet — defaults stay, site fine
      fireReady();
      return false;
    });
  }

  /* ---------- DOM binder ----------
     <span data-price="starter:lifetime:pkr">25,000</span>  (number only)
     <div class="price" data-price-card="starter:lifetime" data-usd="90" data-pkr="25000">
     <span data-price-inline="starter:lifetime"> for FAQ inline amounts
       (updates data-usd-inline / data-pkr-inline; currency switcher
        in script.js re-renders text from those attributes). */
  function renderDom() {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-price]').forEach(function (el) {
      var parts = String(el.getAttribute('data-price')).split(':');
      var pr = price(parts[0], parts[1]);
      if (!pr) return;
      el.textContent = fmt(parts[2] === 'usd' ? pr.usd : pr.pkr);
    });
    document.querySelectorAll('[data-price-card]').forEach(function (el) {
      var parts = String(el.getAttribute('data-price-card')).split(':');
      var pr = price(parts[0], parts[1]);
      if (!pr) return;
      el.setAttribute('data-usd', pr.usd);
      el.setAttribute('data-pkr', pr.pkr);
      var card = el.closest ? el.closest('.price-card') : null;
      var sub = card ? card.querySelector('.price-pkr') : null;
      if (sub) sub.setAttribute('data-pkr', pr.pkr);
    });
    document.querySelectorAll('[data-price-inline]').forEach(function (el) {
      var parts = String(el.getAttribute('data-price-inline')).split(':');
      var pr = price(parts[0], parts[1]);
      if (!pr) return;
      el.setAttribute('data-usd-inline', pr.usd);
      el.setAttribute('data-pkr-inline', pr.pkr);
    });
    // Re-run the site's currency renderer so card text matches the
    // updated attributes (script.js listens for change on #curSelect).
    var sel = document.getElementById('curSelect');
    if (sel) {
      try { sel.dispatchEvent(new Event('change')); } catch (e) {}
    } else {
      // No currency switcher on this page: render cards in USD/PKR.
      document.querySelectorAll('[data-price-card]').forEach(function (el) {
        var parts = String(el.getAttribute('data-price-card')).split(':');
        var pr = price(parts[0], parts[1]);
        if (!pr) return;
        el.innerHTML = '<span class="cur">$</span>' + pr.usd + ' <span class="usd">USD</span>';
        var card = el.closest ? el.closest('.price-card') : null;
        var sub = card ? card.querySelector('.price-pkr') : null;
        if (sub) sub.textContent = 'Rs ' + fmt(pr.pkr) + ' PKR' + (sub.getAttribute('data-suffix') || '');
      });
    }
  }

  var api = {
    DURATIONS: DURATIONS, PURCHASABLE: PURCHASABLE, PURCHASE_DURATIONS: PURCHASE_DURATIONS,
    PRODUCTS: PRODUCTS, SOFTWARE: SOFTWARE,
    norm: norm, price: price, fmt: fmt, softwareById: softwareById,
    softwareForRecord: softwareForRecord, isTrialRecord: isTrialRecord,
    trialUsedInRows: trialUsedInRows,
    applyRows: applyRows, rowsFromProducts: rowsFromProducts,
    load: load, onReady: onReady, renderDom: renderDom,
    get storeLoaded() { return storeLoaded; }
  };
  if (typeof window !== 'undefined') {
    window.ShopcosPrices = api;
    if (typeof document !== 'undefined') {
      var start = function () { renderDom(); load(); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
      else start();
      // i18n may rewrite price-bearing text after us; re-render on load
      // and whenever the language selector changes.
      window.addEventListener('load', function () { setTimeout(renderDom, 60); });
      document.addEventListener('change', function (e) {
        if (e.target && /lang/i.test(e.target.id || '')) setTimeout(renderDom, 60);
      });
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
