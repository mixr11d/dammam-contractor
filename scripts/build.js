'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const CONFIG_PATH = path.join(SRC_DIR, 'data', 'site-config.json');
const LAYOUT_PATH = path.join(SRC_DIR, 'templates', 'layout.html');
const PAGES_DIR = path.join(SRC_DIR, 'pages');
const ASSETS_DIR = path.join(SRC_DIR, 'assets');
const IMAGES_DIR = path.join(ROOT_DIR, 'images');

let formCounter = 0;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function emptyDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
  ensureDir(dirPath);
}

function copyRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  const stats = fs.statSync(src);
  if (stats.isDirectory()) {
    ensureDir(dest);
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    ensureDir(path.dirname(dest));
    fs.copyFileSync(src, dest);
  }
}

function minifyCssSafe(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function encodeImagePath(filename) {
  return '/images/' + encodeURIComponent(filename);
}

function buildWhatsappUrl(number, message) {
  const cleanNum = String(number || '').replace(/\D/g, '');
  const text = encodeURIComponent(message || '');
  return `https://wa.me/${cleanNum}?text=${text}`;
}

function buildServiceCardsHtml(config) {
  return config.services
    .map((service) => {
      const imgUrl = encodeImagePath(service.coverImage);
      const serviceWaUrl = buildWhatsappUrl(
        config.contact.whatsappNumber,
        `${config.contact.whatsappDefaultMessage}${service.title}`
      );
      return `
        <article class="service-card">
          <a href="/${service.slug}/" class="service-card__media" aria-label="${escapeHtml(service.title)}">
            <img
              src="${imgUrl}"
              alt="${escapeHtml(service.title)} في ${escapeHtml(config.business.city)}"
              width="400"
              height="300"
              loading="lazy"
              decoding="async"
            />
          </a>
          <div class="service-card__body">
            <h3 class="service-card__title">
              <a href="/${service.slug}/">${escapeHtml(service.title)}</a>
            </h3>
            <p class="service-card__desc">${escapeHtml(service.description)}</p>
            <div class="service-card__actions">
              <a href="/${service.slug}/" class="btn btn--outline btn--sm">التفاصيل والصور</a>
              <a href="${serviceWaUrl}" class="btn btn--whatsapp btn--sm" target="_blank" rel="noopener">طلب واتساب</a>
            </div>
          </div>
        </article>`;
    })
    .join('\n');
}

function buildFeaturesHtml(config) {
  return config.business.features
    .map(
      (feat) => `
      <li class="feature-item">
        <span class="feature-item__icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
        </span>
        <span class="feature-item__text">${escapeHtml(feat)}</span>
      </li>`
    )
    .join('\n');
}

function buildDistrictsChipsHtml(config) {
  const list = Array.isArray(config.business.districtsList) ? config.business.districtsList : [];
  return list
    .map((district) => `<li class="district-chip">${escapeHtml(district)}</li>`)
    .join('\n');
}

function buildGalleryGridHtml(service, city) {
  return service.images
    .map((imgName, idx) => {
      const imgUrl = encodeImagePath(imgName);
      const altText = `${service.title} - تنفيذ ${city} نموذج ${idx + 1}`;
      return `
        <figure class="gallery-item" data-category="${escapeHtml(service.id)}">
          <img
            src="${imgUrl}"
            alt="${escapeHtml(altText)}"
            width="600"
            height="450"
            loading="lazy"
            decoding="async"
          />
          <figcaption class="gallery-item__caption">${escapeHtml(service.shortTitle)} - عمل رقم ${idx + 1}</figcaption>
        </figure>`;
    })
    .join('\n');
}

function buildAllGalleriesHtml(config) {
  return config.services
    .map(
      (service) => `
      <div class="gallery-section-block" data-gallery-group="${escapeHtml(service.id)}">
        <div class="gallery-section-block__head">
          <h2 class="section-title">${escapeHtml(service.title)}</h2>
          <a href="/${service.slug}/" class="btn btn--outline btn--sm">صفحة الخدمة</a>
        </div>
        <div class="gallery-grid">
          ${buildGalleryGridHtml(service, config.business.city)}
        </div>
      </div>`
    )
    .join('\n');
}

function buildGalleryFilterButtonsHtml(config) {
  const buttons = [
    `<button type="button" class="filter-pill is-active" data-filter="all">الكل</button>`
  ];
  for (const service of config.services) {
    buttons.push(
      `<button type="button" class="filter-pill" data-filter="${escapeHtml(service.id)}">${escapeHtml(service.shortTitle)}</button>`
    );
  }
  return buttons.join('\n');
}

function buildQuickWhatsappFormHtml(config, defaultService = '') {
  formCounter += 1;
  const suffix = formCounter;
  const options = config.services
    .map((s) => {
      const selected = s.title === defaultService ? ' selected' : '';
      return `<option value="${escapeHtml(s.title)}"${selected}>${escapeHtml(s.title)}</option>`;
    })
    .join('\n');

  return `
    <form class="wa-form" data-whatsapp-form="true" novalidate>
      <div class="wa-form__grid">
        <div class="form-group">
          <label for="wa-name-${suffix}">الاسم الكريم <span class="req">*</span></label>
          <input type="text" id="wa-name-${suffix}" name="name" placeholder="مثال: أبو خالد" required autocomplete="name" />
        </div>
        <div class="form-group">
          <label for="wa-phone-${suffix}">رقم الجوال <span class="req">*</span></label>
          <input type="tel" id="wa-phone-${suffix}" name="phone" placeholder="05xxxxxxxx" required inputmode="tel" autocomplete="tel" />
        </div>
        <div class="form-group">
          <label for="wa-district-${suffix}">الحي في ${escapeHtml(config.business.city)}</label>
          <input type="text" id="wa-district-${suffix}" name="district" placeholder="مثال: الشاطئ / الفيصلية / طيبة" />
        </div>
        <div class="form-group">
          <label for="wa-service-${suffix}">الخدمة المطلوبة <span class="req">*</span></label>
          <select id="wa-service-${suffix}" name="service" required>
            <option value="">اختر الخدمة...</option>
            ${options}
            <option value="معاينة مجانية واستشارة">معاينة مجانية واستشارة</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label for="wa-notes-${suffix}">تفاصيل إضافية (المساحة أو نوع العمل)</label>
        <textarea id="wa-notes-${suffix}" name="notes" rows="2" placeholder="اكتب تفاصيل العمل أو المساحة التقريبية..."></textarea>
      </div>
      <p class="wa-form__error" role="alert" aria-live="polite" hidden></p>
      <button type="submit" class="btn btn--whatsapp btn--block btn--lg">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.016-1.313-4.984-4.359-5.141-4.563-.141-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375s.406 0 .578.016c.188.016.438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.031.547-.094.203-.141.328-.297.5-.156.172-.313.391-.453.516-.156.141-.313.297-.141.594.172.297.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.422 1.5.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.719.813 2.016.953.297.156.484.219.563.344.078.125.078.719-.172 1.422z"/></svg>
        إرسال الطلب عبر واتساب الآن
      </button>
    </form>`;
}

function buildTrackingHeadSnippet(config) {
  const trackingPayload = {
    conversionId: (config.tracking && config.tracking.conversionId) || '',
    labels: {
      call: (config.tracking && config.tracking.labels && config.tracking.labels.call) || '',
      whatsapp: (config.tracking && config.tracking.labels && config.tracking.labels.whatsapp) || '',
      form_whatsapp: (config.tracking && config.tracking.labels && config.tracking.labels.form_whatsapp) || ''
    },
    excludedPhones: (config.tracking && config.tracking.excludedPhones) || [],
    whatsappNumber: config.contact.whatsappNumber,
    whatsappDefaultMessage: config.contact.whatsappDefaultMessage,
    phoneDisplay: config.contact.phoneDisplay,
    phoneHref: config.contact.phoneHref,
    domain: config.domain
  };

  let gtagSnippet = '';
  if (trackingPayload.conversionId && trackingPayload.conversionId.startsWith('AW-')) {
    gtagSnippet = `
  <script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trackingPayload.conversionId)}"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${trackingPayload.conversionId}');
  </script>`;
  }

  return `${gtagSnippet}
  <script>
    window.__TRACKING_CONFIG__ = ${JSON.stringify(trackingPayload)};
  </script>`;
}

function buildSchemaJson(config, page, canonicalUrl) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: config.business.shortName,
    legalName: config.business.fullName,
    description: page.description,
    url: canonicalUrl,
    telephone: `+966${config.contact.phoneDisplay.replace(/^0/, '')}`,
    image: `${config.domain}/${config.assets.ogImage}`,
    logo: `${config.domain}${encodeImagePath(config.assets.logo)}`,
    areaServed: {
      '@type': 'City',
      name: config.business.city
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: config.business.city,
      addressRegion: 'المنطقة الشرقية',
      addressCountry: 'SA'
    },
    priceRange: '$$',
    openingHours: 'Sa-Th 07:00-22:00'
  };
  return JSON.stringify(schema);
}

function replaceAllTokens(html, tokens) {
  let result = html;
  for (const [key, value] of Object.entries(tokens)) {
    result = result.split(`{{${key}}}`).join(value);
  }
  return result;
}

function injectDynamicSections(html, config) {
  let output = html;

  for (const service of config.services) {
    output = output
      .split(`{{GALLERY:${service.id}}}`)
      .join(buildGalleryGridHtml(service, config.business.city));

    const formToken = `{{WHATSAPP_FORM:${service.id}}}`;
    while (output.includes(formToken)) {
      output = output.replace(formToken, buildQuickWhatsappFormHtml(config, service.title));
    }

    output = output
      .split(`{{SERVICE_WA_URL:${service.id}}}`)
      .join(
        buildWhatsappUrl(
          config.contact.whatsappNumber,
          `${config.contact.whatsappDefaultMessage}${service.title}`
        )
      );
  }

  while (output.includes('{{WHATSAPP_FORM}}')) {
    output = output.replace('{{WHATSAPP_FORM}}', buildQuickWhatsappFormHtml(config));
  }

  output = output.split('{{GALLERY_ALL}}').join(buildAllGalleriesHtml(config));
  output = output.split('{{GALLERY_FILTERS}}').join(buildGalleryFilterButtonsHtml(config));
  output = output.split('{{SERVICES_CARDS}}').join(buildServiceCardsHtml(config));
  output = output.split('{{FEATURES_LIST}}').join(buildFeaturesHtml(config));
  output = output.split('{{DISTRICTS_CHIPS}}').join(buildDistrictsChipsHtml(config));
  return output;
}

function buildSitemapXml(config) {
  const today = new Date().toISOString().split('T')[0];
  const urls = config.pages
    .filter((p) => p.slug !== '404')
    .map((p) => {
      const loc = p.slug ? `${config.domain}/${p.slug}/` : `${config.domain}/`;
      const priority = p.slug === '' ? '1.0' : '0.85';
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${priority}</priority>
  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}

function buildRobotsTxt(config) {
  return `User-agent: *
Allow: /

Sitemap: ${config.domain}/sitemap.xml
`;
}

function buildRedirectsFile(config) {
  const lines = ['/index.html / 301'];
  for (const page of config.pages) {
    if (page.slug && page.slug !== '404') {
      lines.push(`/${page.source} /${page.slug}/ 301`);
    }
  }
  return lines.join('\n') + '\n';
}

function buildHeadersFile() {
  return `/assets/*
  Cache-Control: public, max-age=31536000, immutable

/images/*
  Cache-Control: public, max-age=31536000, immutable

/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
`;
}

function copyOgImage(config) {
  const ogFilename = config.assets.ogImage;
  const candidates = [
    path.join(ROOT_DIR, ogFilename),
    path.join(IMAGES_DIR, ogFilename),
    path.join(ASSETS_DIR, 'img', ogFilename)
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      fs.copyFileSync(candidate, path.join(DIST_DIR, ogFilename));
      return true;
    }
  }

  console.warn(
    `[تحذير] لم يتم العثور على صورة المشاركة (${ogFilename}) في جذر المشروع أو مجلد images/. يرجى إضافتها قبل النشر.`
  );
  return false;
}

function main() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Config file not found: ${CONFIG_PATH}`);
  }
  if (!fs.existsSync(LAYOUT_PATH)) {
    throw new Error(`Layout template not found: ${LAYOUT_PATH}`);
  }

  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  const layoutTemplate = fs.readFileSync(LAYOUT_PATH, 'utf8');
  const cssPath = path.join(ASSETS_DIR, 'css', 'styles.css');
  const inlinedCss = fs.existsSync(cssPath)
    ? minifyCssSafe(fs.readFileSync(cssPath, 'utf8'))
    : '';

  emptyDir(DIST_DIR);

  copyRecursive(IMAGES_DIR, path.join(DIST_DIR, 'images'));
  copyRecursive(ASSETS_DIR, path.join(DIST_DIR, 'assets'));
  copyOgImage(config);

  const clientWhatsappUrl = buildWhatsappUrl(
    config.contact.whatsappNumber,
    config.contact.whatsappDefaultMessage
  );
  const devWhatsappUrl = buildWhatsappUrl(
    config.developer.whatsappNumber,
    config.developer.whatsappMessage
  );
  const trackingHeadSnippet = buildTrackingHeadSnippet(config);
  const currentYear = String(new Date().getFullYear());

  for (const page of config.pages) {
    formCounter = 0;
    const pageSourcePath = path.join(PAGES_DIR, page.source);
    if (!fs.existsSync(pageSourcePath)) {
      throw new Error(`Page source not found: ${pageSourcePath}`);
    }

    const rawPageContent = fs.readFileSync(pageSourcePath, 'utf8');
    const canonicalUrl = page.slug
      ? page.slug === '404'
        ? `${config.domain}/404.html`
        : `${config.domain}/${page.slug}/`
      : `${config.domain}/`;

    const heroImageFile =
      (config.assets.heroImages && config.assets.heroImages[page.heroKey]) ||
      config.assets.heroImages.home;
    const heroImageUrl = encodeImagePath(heroImageFile);

    const robotsMeta = page.slug === '404' ? 'noindex, nofollow' : 'index, follow';

    const navActiveTokens = {
      NAV_HOME_CLASS: page.navKey === 'home' ? 'is-active' : '',
      NAV_GALLERY_CLASS: page.navKey === 'gallery' ? 'is-active' : '',
      NAV_ABOUT_CLASS: page.navKey === 'about' ? 'is-active' : '',
      NAV_FAQ_CLASS: page.navKey === 'faq' ? 'is-active' : '',
      NAV_CONTACT_CLASS: page.navKey === 'contact' ? 'is-active' : ''
    };

    let fullHtml = layoutTemplate.replace('{{CONTENT}}', rawPageContent);
    fullHtml = injectDynamicSections(fullHtml, config);

    const tokens = {
      SITE_FULL_NAME: escapeHtml(config.business.fullName),
      SITE_SHORT_NAME: escapeHtml(config.business.shortName),
      SITE_DESCRIPTION: escapeHtml(config.business.description),
      CITY: escapeHtml(config.business.city),
      DISTRICTS: escapeHtml(config.business.districts),
      WARRANTY: escapeHtml(config.business.warranty),
      FREE_INSPECTION: escapeHtml(config.business.freeInspection),
      PHONE_DISPLAY: escapeHtml(config.contact.phoneDisplay),
      PHONE_HREF: escapeHtml(config.contact.phoneHref),
      WHATSAPP_URL: escapeHtml(clientWhatsappUrl),
      DEV_NAME: escapeHtml(config.developer.name),
      DEV_WHATSAPP_URL: escapeHtml(devWhatsappUrl),
      DOMAIN: escapeHtml(config.domain),
      CANONICAL_URL: escapeHtml(canonicalUrl),
      PAGE_TITLE: escapeHtml(page.title),
      PAGE_DESC: escapeHtml(page.description),
      ROBOTS_META: robotsMeta,
      LOGO_URL: encodeImagePath(config.assets.logo),
      OG_IMAGE_URL: `${config.domain}/${encodeURIComponent(config.assets.ogImage)}`,
      HERO_BG_URL: heroImageUrl,
      INLINE_CSS: inlinedCss,
      TRACKING_HEAD: trackingHeadSnippet,
      SCHEMA_JSON: buildSchemaJson(config, page, canonicalUrl),
      YEAR: currentYear,
      ...navActiveTokens
    };

    fullHtml = replaceAllTokens(fullHtml, tokens);

    let destPath;
    if (page.slug === '') {
      destPath = path.join(DIST_DIR, 'index.html');
    } else if (page.slug === '404') {
      destPath = path.join(DIST_DIR, '404.html');
    } else {
      const folder = path.join(DIST_DIR, page.slug);
      ensureDir(folder);
      destPath = path.join(folder, 'index.html');
    }

    fs.writeFileSync(destPath, fullHtml, 'utf8');
  }

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), buildSitemapXml(config), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), buildRobotsTxt(config), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '_redirects'), buildRedirectsFile(config), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '_headers'), buildHeadersFile(), 'utf8');

  console.log(`Build completed successfully! Pages built: ${config.pages.length}`);
}

main();
