(function () {
  'use strict';

  // 1. Mobile Navigation Toggle & Services Submenu Dropdown
  var navToggle = document.getElementById('nav-toggle');
  var mainNav = document.getElementById('main-nav');
  var servicesMenuBtn = document.getElementById('services-menu-btn');
  var servicesMenuItem = servicesMenuBtn ? servicesMenuBtn.closest('.nav-item--has-sub') : null;

  if (servicesMenuBtn && servicesMenuItem) {
    servicesMenuBtn.addEventListener('click', function (event) {
      event.stopPropagation();
      var isOpen = servicesMenuItem.classList.toggle('is-open');
      servicesMenuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      var isOpen = mainNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    mainNav.addEventListener('click', function (event) {
      if (event.target && event.target.closest('a')) {
        mainNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        if (servicesMenuItem && servicesMenuBtn) {
          servicesMenuItem.classList.remove('is-open');
          servicesMenuBtn.setAttribute('aria-expanded', 'false');
        }
      }
    });

    document.addEventListener('click', function (event) {
      if (
        mainNav.classList.contains('is-open') &&
        !mainNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        mainNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
      if (
        servicesMenuItem &&
        servicesMenuItem.classList.contains('is-open') &&
        !servicesMenuItem.contains(event.target)
      ) {
        servicesMenuItem.classList.remove('is-open');
        if (servicesMenuBtn) servicesMenuBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 2. Scroll-to-Top Button
  var scrollTopBtn = document.getElementById('scroll-top-btn');
  if (scrollTopBtn) {
    var toggleScrollBtn = function () {
      if (window.scrollY > 350) {
        scrollTopBtn.classList.add('is-visible');
      } else {
        scrollTopBtn.classList.remove('is-visible');
      }
    };

    window.addEventListener('scroll', toggleScrollBtn, { passive: true });
    toggleScrollBtn();

    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // 3. Gallery Category Filtering
  var filterPills = document.querySelectorAll('.filter-pill[data-filter]');
  var galleryGroups = document.querySelectorAll('.gallery-section-block[data-gallery-group]');

  if (filterPills.length > 0 && galleryGroups.length > 0) {
    filterPills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        var selected = pill.getAttribute('data-filter');

        filterPills.forEach(function (btn) {
          btn.classList.remove('is-active');
        });
        pill.classList.add('is-active');

        galleryGroups.forEach(function (group) {
          var groupKey = group.getAttribute('data-gallery-group');
          group.hidden = !(selected === 'all' || selected === groupKey);
        });
      });
    });
  }

  // 4. Image Lightbox Modal
  var lightbox = document.getElementById('image-lightbox');
  var lightboxImg = document.getElementById('lightbox-img');
  var lightboxCaption = document.getElementById('lightbox-caption');
  var lightboxClose = document.getElementById('lightbox-close');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (lightboxImg) lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  if (lightbox && lightboxImg) {
    document.addEventListener('click', function (event) {
      var figure = event.target && event.target.closest ? event.target.closest('.gallery-item') : null;
      if (!figure) return;

      var img = figure.querySelector('img');
      if (!img) return;

      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt || '';
      if (lightboxCaption) {
        var cap = figure.querySelector('.gallery-item__caption');
        lightboxCaption.textContent = cap ? cap.textContent : img.alt || '';
      }
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
    });

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }

    lightbox.addEventListener('click', function (event) {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !lightbox.hidden) {
        closeLightbox();
      }
    });
  }

  // 5. Quick WhatsApp Order Form Handler (Centralized Config & Safe Popup Fallback)
  var whatsappForms = document.querySelectorAll('form[data-whatsapp-form="true"]');

  whatsappForms.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var errorBox = form.querySelector('.wa-form__error');
      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var districtInput = form.querySelector('[name="district"]');
      var serviceInput = form.querySelector('[name="service"]');
      var notesInput = form.querySelector('[name="notes"]');

      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';
      var districtVal = districtInput ? districtInput.value.trim() : '';
      var serviceVal = serviceInput ? serviceInput.value.trim() : '';
      var notesVal = notesInput ? notesInput.value.trim() : '';

      var errorMessage = '';
      var focusTarget = null;

      if (nameVal.length < 2) {
        errorMessage = 'يرجى كتابة الاسم الكريم بشكل صحيح.';
        focusTarget = nameInput;
      } else if (phoneVal.replace(/\D/g, '').length < 8) {
        errorMessage = 'يرجى إدخال رقم جوال صحيح للتواصل.';
        focusTarget = phoneInput;
      } else if (!serviceVal) {
        errorMessage = 'يرجى اختيار الخدمة المطلوبة من القائمة.';
        focusTarget = serviceInput;
      }

      if (errorMessage) {
        if (errorBox) {
          errorBox.textContent = errorMessage;
          errorBox.hidden = false;
        }
        if (focusTarget && typeof focusTarget.focus === 'function') {
          focusTarget.focus();
        }
        return;
      }

      if (errorBox) {
        errorBox.textContent = '';
        errorBox.hidden = true;
      }

      var config = window.__TRACKING_CONFIG__ || {};
      var waNumber = String(config.whatsappNumber || '').replace(/\D/g, '');
      if (!waNumber) return;

      var defaultPrefix =
        typeof config.whatsappDefaultMessage === 'string' ? config.whatsappDefaultMessage : '';

      var lines = [
        defaultPrefix + serviceVal,
        'الاسم: ' + nameVal,
        'رقم الجوال: ' + phoneVal
      ];
      if (districtVal) lines.push('الحي: ' + districtVal);
      if (notesVal) lines.push('تفاصيل إضافية: ' + notesVal);

      var finalUrl = 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(lines.join('\n'));

      // Fire Google Ads form_whatsapp conversion FIRST
      if (typeof window.trackGoogleConversion === 'function') {
        window.trackGoogleConversion('form_whatsapp');
      }

      // Open WhatsApp without passing 'noopener' as 3rd argument
      var win = window.open(finalUrl, '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch (e) {}
      }

      // Fallback if popup was actually blocked
      if (!win || win.closed || typeof win.closed === 'undefined') {
        window.setTimeout(function () {
          window.location.href = finalUrl;
        }, 250);
      }
    });
  });
})();
