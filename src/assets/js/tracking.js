(function () {
  'use strict';

  var DEBOUNCE_MS = 2000;
  var lastFired = Object.create(null);

  function getConfig() {
    return window.__TRACKING_CONFIG__ || {};
  }

  function isValidConversionId(id) {
    return typeof id === 'string' && id.trim().indexOf('AW-') === 0;
  }

  function ensureGtag(conversionId) {
    if (!isValidConversionId(conversionId)) return false;

    if (!window.dataLayer) {
      window.dataLayer = [];
    }

    if (typeof window.gtag !== 'function') {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
    }

    var scriptPrefix = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(conversionId);
    var existingScript = document.querySelector('script[src^="https://www.googletagmanager.com/gtag/js"]');
    if (!existingScript) {
      var script = document.createElement('script');
      script.async = true;
      script.src = scriptPrefix;
      document.head.appendChild(script);
      window.gtag('js', new Date());
      window.gtag('config', conversionId);
    }

    return true;
  }

  function resolveLabel(type, labels) {
    if (!labels || typeof labels !== 'object') return '';
    if (type === 'call') {
      return typeof labels.call === 'string' ? labels.call.trim() : '';
    }
    if (type === 'whatsapp') {
      return typeof labels.whatsapp === 'string' ? labels.whatsapp.trim() : '';
    }
    if (type === 'form_whatsapp') {
      var formLabel = typeof labels.form_whatsapp === 'string' ? labels.form_whatsapp.trim() : '';
      if (formLabel) return formLabel;
      return typeof labels.whatsapp === 'string' ? labels.whatsapp.trim() : '';
    }
    return '';
  }

  window.trackGoogleConversion = function (type) {
    if (type !== 'call' && type !== 'whatsapp' && type !== 'form_whatsapp') {
      return false;
    }

    var config = getConfig();
    var conversionId = typeof config.conversionId === 'string' ? config.conversionId.trim() : '';
    if (!isValidConversionId(conversionId)) {
      return false;
    }

    var label = resolveLabel(type, config.labels);
    if (!label) {
      return false;
    }

    var now = Date.now();
    if (lastFired[type] && now - lastFired[type] < DEBOUNCE_MS) {
      return false;
    }
    lastFired[type] = now;

    if (!ensureGtag(conversionId)) {
      return false;
    }

    window.gtag('event', 'conversion', {
      send_to: conversionId + '/' + label,
      transport_type: 'beacon'
    });

    return true;
  };

  var initialConfig = getConfig();
  if (isValidConversionId(initialConfig.conversionId)) {
    ensureGtag(initialConfig.conversionId.trim());
  }

  document.addEventListener(
    'click',
    function (event) {
      if (!event.target || typeof event.target.closest !== 'function') return;
      var link = event.target.closest('a');
      if (!link) return;

      // استثناء المطور الصارم قبل أي فحص آخر
      if (
        link.getAttribute('data-no-track') === 'true' ||
        link.hasAttribute('data-no-track') ||
        link.closest('[data-no-track="true"]')
      ) {
        return;
      }

      // استثناء الأرقام المحظورة ديناميكياً من الإعدادات المركزية
      var rawHref = (link.getAttribute('href') || link.href || '').trim();
      if (!rawHref) return;
      var lowerHref = rawHref.toLowerCase();
      var cleanNumbers = rawHref.replace(/\D/g, '');
      var excluded =
        window.__TRACKING_CONFIG__ && Array.isArray(window.__TRACKING_CONFIG__.excludedPhones)
          ? window.__TRACKING_CONFIG__.excludedPhones
          : [];

      if (
        excluded.some(function (num) {
          var cleanExcluded = String(num || '').replace(/\D/g, '');
          return cleanExcluded && cleanNumbers.indexOf(cleanExcluded) !== -1;
        })
      ) {
        return;
      }

      // معالجة تحويلات اتصال العميل
      if (lowerHref.indexOf('tel:') === 0) {
        window.trackGoogleConversion('call');
        return;
      }

      // معالجة تحويلات واتساب العميل
      if (
        lowerHref.indexOf('wa.me') !== -1 ||
        lowerHref.indexOf('api.whatsapp.com') !== -1 ||
        lowerHref.indexOf('whatsapp.com/send') !== -1 ||
        lowerHref.indexOf('whatsapp://') === 0
      ) {
        window.trackGoogleConversion('whatsapp');
        return;
      }
    },
    { capture: true, passive: true }
  );
})();
