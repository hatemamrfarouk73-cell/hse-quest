// HSE Quest — language switch (English / Arabic).
// Text is written in English everywhere in the code; H.tr() looks it up in the Arabic dictionary (js/i18n-ar.js)
// when Arabic is selected. H.tf() does the same for a template with {0}, {1} … placeholders.
// Static page text is marked with data-i18n and re-applied on every switch.
(function (H) {
  'use strict';
  const KEY = 'hse-quest-lang';
  let lang = 'en';
  try { lang = localStorage.getItem(KEY) === 'ar' ? 'ar' : 'en'; } catch (e) { /* private mode */ }
  const AR = H.AR = H.AR || {};
  const listeners = [];

  H.lang = () => lang;
  H.isAr = () => lang === 'ar';
  H.tr = (s) => (lang === 'ar' && s != null && Object.prototype.hasOwnProperty.call(AR, s)) ? AR[s] : s;
  H.tf = (tpl, ...a) => String(H.tr(tpl)).replace(/\{(\d)\}/g, (m, i) => (a[+i] === undefined ? '' : a[+i]));
  H.onLang = (fn) => listeners.push(fn);
  H.applyLang = () => {
    const ar = lang === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.body.classList.toggle('lang-ar', ar);
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      if (el.dataset.en === undefined) el.dataset.en = el.innerHTML;
      const en = el.dataset.en;
      el.innerHTML = ar && Object.prototype.hasOwnProperty.call(AR, en) ? AR[en] : en;
    });
    document.title = ar ? 'HSE Quest — جولة السلامة في الموقع' : 'HSE Quest — Site Safety Walk';
  };
  H.setLang = (l) => {
    lang = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ }
    H.applyLang();
    listeners.forEach((fn) => { try { fn(lang); } catch (e) { console.error(e); } });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', H.applyLang);
  else H.applyLang();
})(window.HSE = window.HSE || {});
