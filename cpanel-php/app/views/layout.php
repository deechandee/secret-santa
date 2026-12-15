<?php
declare(strict_types=1);
/** @var array $settings */
/** @var array $content */
/** @var string $view */
/** @var string $pageTitle */
/** @var string $pageDescription */
/** @var string $path */
$accentVars = build_accent_css_vars((string)($settings['accent_color'] ?? '#DD070F'));
$siteName = (string)($settings['site_name'] ?? 'Santaroo');
$logoUrl = (string)($settings['logo_url'] ?: '/brand/santaroo-logo.svg');
$baseUrl = get_base_url();
$canonical = $baseUrl . ($path === '/' ? '/' : $path);
$year = gmdate('Y');
$copyright = str_replace('{year}', $year, (string)($content['footer']['copyright'] ?? "© {$year} {$siteName}. All rights reserved."));
?>
<!DOCTYPE html>
<html lang="en" style="<?= h($accentVars) ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= h($pageTitle) ?></title>
  <?php if ($pageDescription): ?>
  <meta name="description" content="<?= h($pageDescription) ?>" />
  <meta property="og:description" content="<?= h($pageDescription) ?>" />
  <?php endif; ?>
  <meta property="og:title" content="<?= h($pageTitle) ?>" />
  <meta property="og:site_name" content="<?= h($siteName) ?>" />
  <meta property="og:url" content="<?= h($canonical) ?>" />
  <meta property="og:type" content="website" />
  <link rel="canonical" href="<?= h($canonical) ?>" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/assets/styles.css?v=4" />
</head>
<body>
  <a href="#main-content" class="sr-only">Skip to content</a>

  <?php if (!empty($settings['announcement_enabled']) && !empty($content['announcement']['text'])): ?>
  <div class="announcement">
    <span><?= h($content['announcement']['text']) ?></span>
    <?php if (!empty($content['announcement']['linkLabel'])): ?>
      <a href="<?= h($content['announcement']['linkHref'] ?: '/order') ?>"><?= h($content['announcement']['linkLabel']) ?> →</a>
    <?php endif; ?>
  </div>
  <?php endif; ?>

  <header class="site-header" id="site-header">
    <div class="container header-inner">
      <a href="/" class="brand-logo" data-close-nav>
        <img src="<?= h($logoUrl) ?>" alt="<?= h($siteName) ?>" />
      </a>

      <nav aria-label="Primary" class="desktop-nav">
        <a href="/#how-it-works">How it works</a>
        <a href="/#packages">Packages</a>
        <a href="/#sample">Sample</a>
        <a href="/#privacy-guarantee">Privacy</a>
        <a href="/#faq">FAQ</a>
        <div class="nav-dropdown">
          <button type="button" class="nav-dropdown-btn" id="extras-btn" aria-expanded="false">Free Extras ▾</button>
          <div class="nav-dropdown-menu" id="extras-menu">
            <a href="/letter" data-close-nav>Letter to Santa</a>
            <a href="/certificate" data-close-nav>Nice List Certificate</a>
            <a href="/contact" data-close-nav>Contact</a>
          </div>
        </div>
      </nav>

      <div class="header-actions">
        <a href="/order" class="btn btn-primary btn-sm header-order-btn" data-close-nav>Order now</a>
        <button type="button" class="menu-toggle" id="mobile-menu-btn" aria-expanded="false" aria-controls="mobile-nav-drawer" aria-label="Toggle navigation menu">
          <span id="mobile-menu-icon" aria-hidden="true">☰</span>
        </button>
      </div>
    </div>

    <nav id="mobile-nav-drawer" class="mobile-drawer" aria-label="Mobile navigation">
      <a href="/#how-it-works" data-close-nav>How it works</a>
      <a href="/#packages" data-close-nav>Packages</a>
      <a href="/#sample" data-close-nav>Sample</a>
      <a href="/#privacy-guarantee" data-close-nav>Privacy Guarantee</a>
      <a href="/#faq" data-close-nav>FAQ</a>
      <div class="divider"></div>
      <a href="/letter" data-close-nav>Letter to Santa</a>
      <a href="/certificate" data-close-nav>Nice List Certificate</a>
      <a href="/contact" data-close-nav>Contact</a>
      <a href="/order" class="btn btn-primary btn-full" style="margin-top:12px" data-close-nav>Order now</a>
    </nav>
  </header>

  <main id="main-content" style="flex:1">
    <?php
      if ($view === 'home') {
          require __DIR__ . '/home.php';
      } else {
          require __DIR__ . '/pages.php';
      }
    ?>
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="/" class="brand-logo"><img src="<?= h($logoUrl) ?>" alt="<?= h($siteName) ?>" style="height:36px" /></a>
          <p style="margin-top:14px;font-size:14px;color:var(--ink-muted)"><?= h($content['footer']['tagline'] ?? '') ?></p>
          <p style="margin-top:10px;font-size:12px;color:var(--ink-muted)"><?= h($content['footer']['note'] ?? '') ?></p>
        </div>

        <div>
          <h2 class="footer-h">Explore</h2>
          <ul class="footer-links">
            <li><a href="/order">Order now</a></li>
            <li><a href="/letter">Letter to Santa</a></li>
            <li><a href="/certificate">Nice List Certificate</a></li>
            <li><a href="/contact">Contact</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-h">Legal</h2>
          <ul class="footer-links">
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/refund">Refund Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
          </ul>
        </div>

        <div>
          <h2 class="footer-h">Contact</h2>
          <ul class="footer-links">
            <?php if (!empty($settings['contact_email'])): ?>
              <li><a href="mailto:<?= h($settings['contact_email']) ?>"><?= h($settings['contact_email']) ?></a></li>
            <?php endif; ?>
            <?php if (!empty($settings['contact_phone'])): ?>
              <li><?= h($settings['contact_phone']) ?></li>
            <?php endif; ?>
            <?php if (!empty($settings['contact_address'])): ?>
              <li><?= h($settings['contact_address']) ?></li>
            <?php endif; ?>
          </ul>
          <?php
            $socials = array_filter([
              'Instagram' => $settings['social_instagram'] ?? '',
              'Facebook' => $settings['social_facebook'] ?? '',
              'YouTube' => $settings['social_youtube'] ?? '',
              'TikTok' => $settings['social_tiktok'] ?? '',
            ]);
            if ($socials):
          ?>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
            <?php foreach ($socials as $sLabel => $sUrl): ?>
              <a href="<?= h($sUrl) ?>" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="padding:5px 10px;font-size:12px"><?= h($sLabel) ?></a>
            <?php endforeach; ?>
          </div>
          <?php endif; ?>
        </div>
      </div>

      <div class="footer-bottom">
        <span><?= h($copyright) ?></span>
        <span>Santaroo.com.au</span>
      </div>
    </div>
  </footer>

  <?php if ($view !== 'order'): ?>
  <div class="sticky-mobile-cta">
    <a href="/order" class="btn btn-primary btn-full">✨ Order your Santa video</a>
  </div>
  <?php endif; ?>

  <aside id="cookie-banner" class="cookie-banner" aria-label="Cookie preferences" hidden>
    <div style="font-size:14px;font-weight:700">We respect your family's privacy</div>
    <p style="font-size:12px;color:var(--ink-muted);margin-top:6px">
      We use essential cookies to keep the site working smoothly. Optional analytics cookies are only loaded if you accept them.
    </p>
    <div id="cookie-custom" hidden style="margin-top:12px;padding:12px;border-radius:10px;border:1px solid var(--border);background:var(--bg);font-size:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span><strong>Essential cookies</strong> (always active)</span>
        <input type="checkbox" checked disabled />
      </div>
      <label style="display:flex;justify-content:space-between;align-items:center;cursor:pointer">
        <span><strong>Analytics cookies</strong> (optional)</span>
        <input type="checkbox" id="cookie-analytics-chk" />
      </label>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
      <button type="button" class="btn btn-primary btn-sm" id="cookie-accept">Accept all</button>
      <button type="button" class="btn btn-secondary btn-sm" id="cookie-reject">Reject optional</button>
      <button type="button" class="btn btn-sm" id="cookie-customize" style="background:none;text-decoration:underline;color:var(--ink-muted)">Customize</button>
      <button type="button" class="btn btn-sm" id="cookie-save" hidden style="background:none;text-decoration:underline;color:var(--accent)">Save preferences</button>
    </div>
  </aside>

  <script>
    (function () {
      const header = document.getElementById('site-header');
      const mobileBtn = document.getElementById('mobile-menu-btn');
      const mobileIcon = document.getElementById('mobile-menu-icon');
      const drawer = document.getElementById('mobile-nav-drawer');
      const extrasBtn = document.getElementById('extras-btn');
      const extrasMenu = document.getElementById('extras-menu');

      function closeMenus() {
        if (drawer) drawer.classList.remove('open');
        if (mobileBtn) mobileBtn.setAttribute('aria-expanded', 'false');
        if (mobileIcon) mobileIcon.textContent = '☰';
        if (extrasMenu) extrasMenu.classList.remove('open');
        if (extrasBtn) extrasBtn.setAttribute('aria-expanded', 'false');
      }

      if (mobileBtn && drawer) {
        mobileBtn.addEventListener('click', function () {
          const next = !drawer.classList.contains('open');
          closeMenus();
          if (next) {
            drawer.classList.add('open');
            mobileBtn.setAttribute('aria-expanded', 'true');
            if (mobileIcon) mobileIcon.textContent = '✕';
          }
        });
      }

      if (extrasBtn && extrasMenu) {
        extrasBtn.addEventListener('click', function () {
          const next = !extrasMenu.classList.contains('open');
          closeMenus();
          if (next) {
            extrasMenu.classList.add('open');
            extrasBtn.setAttribute('aria-expanded', 'true');
          }
        });
      }

      document.querySelectorAll('[data-close-nav]').forEach(function (el) {
        el.addEventListener('click', closeMenus);
      });
      document.addEventListener('click', function (e) {
        if (header && !header.contains(e.target)) closeMenus();
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeMenus();
      });
      window.addEventListener('hashchange', closeMenus);

      // Cookie consent + gated analytics loader
      const CONSENT_KEY = 'sr_cookie_consent_v1';
      const analyticsId = <?= json_encode((string)($settings['analytics_id'] ?? '')) ?>;
      const banner = document.getElementById('cookie-banner');
      const customBox = document.getElementById('cookie-custom');
      const analyticsChk = document.getElementById('cookie-analytics-chk');

      function loadAnalyticsIfConsented(c) {
        if (!c || !c.analytics || !analyticsId || !/^[A-Za-z0-9-]+$/.test(analyticsId)) return;
        if (document.getElementById('sr-ga')) return;
        const s = document.createElement('script');
        s.id = 'sr-ga'; s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(analyticsId);
        document.head.appendChild(s);
        window.dataLayer = window.dataLayer || [];
        function gtag(){ window.dataLayer.push(arguments); }
        gtag('js', new Date()); gtag('config', analyticsId, { anonymize_ip: true });
      }

      try {
        const saved = localStorage.getItem(CONSENT_KEY);
        if (saved) {
          loadAnalyticsIfConsented(JSON.parse(saved));
        } else if (banner) {
          banner.hidden = false;
        }
      } catch (e) { if (banner) banner.hidden = false; }

      function saveConsent(allow) {
        const val = { essential: true, analytics: !!allow, decidedAt: new Date().toISOString() };
        try { localStorage.setItem(CONSENT_KEY, JSON.stringify(val)); } catch (e) {}
        if (banner) banner.hidden = true;
        loadAnalyticsIfConsented(val);
      }

      document.getElementById('cookie-accept')?.addEventListener('click', () => saveConsent(true));
      document.getElementById('cookie-reject')?.addEventListener('click', () => saveConsent(false));
      document.getElementById('cookie-customize')?.addEventListener('click', function () {
        if (customBox) customBox.hidden = false;
        this.hidden = true;
        const saveBtn = document.getElementById('cookie-save');
        if (saveBtn) saveBtn.hidden = false;
      });
      document.getElementById('cookie-save')?.addEventListener('click', () => saveConsent(analyticsChk?.checked));
    })();
  </script>
</body>
</html>
