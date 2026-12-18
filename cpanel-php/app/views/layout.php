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
$flashSale = get_flash_sale_state($settings);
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
  <link rel="stylesheet" href="/assets/styles.css?v=7" />
</head>
<body>
  <a href="#main-content" class="sr-only">Skip to content</a>

  <?php if (!empty($flashSale['active'])): ?>
  <div class="flash-bar" data-flash-deadline="<?= h($flashSale['deadline']) ?>">
    <span class="flash-live-dot" aria-hidden="true"></span>
    <span class="flash-pill-gold">🔥 <?= (int)$flashSale['percent'] ?>% OFF · 24H FLASH SALE</span>
    <span>Limited Time Offer — Ends in</span>
    <span class="flash-clock-pill" data-flash-clock>23:59:59</span>
    <a href="/order" class="flash-bar-cta">Claim <?= (int)$flashSale['percent'] ?>% Off →</a>
  </div>
  <?php elseif (!empty($settings['announcement_enabled']) && !empty($content['announcement']['text'])): ?>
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
        <a href="/order" class="btn btn-primary btn-sm header-order-btn <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>" data-close-nav><?= !empty($flashSale['active']) ? '🔥 50% OFF · Order' : 'Order now' ?></a>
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
      <a href="/order" class="btn btn-primary btn-full <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>" style="margin-top:12px" data-close-nav><?= !empty($flashSale['active']) ? '🔥 Claim 50% OFF — Order Now' : 'Order now' ?></a>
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
    <a href="/order" class="btn btn-primary btn-full <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>"><?= !empty($flashSale['active']) ? '🔥 50% OFF (24h Only) — Order Now →' : '✨ Order your Santa video' ?></a>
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

  <!-- FLOATING CHAT WITH SANTA & ELVES -->
  <button type="button" id="santa-chat-fab" class="santa-chat-fab" aria-label="Chat with Santa and Elves" aria-expanded="false">
    <span class="santa-chat-fab-ico">
      <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" />
      <span class="santa-online-dot" aria-hidden="true"></span>
    </span>
    <span class="santa-chat-fab-txt-full">Chat with Santa &amp; Elves</span>
    <span class="santa-chat-fab-txt-short">Santa Chat</span>
    <span id="santa-chat-badge" class="santa-chat-badge" hidden>0</span>
  </button>

  <section id="santa-chat-box" class="santa-chat-box" aria-label="Chat with Santa and Elves" hidden>
    <div class="santa-chat-hdr">
      <div class="santa-chat-hdr-left">
        <div class="santa-chat-avatar">
          <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" />
          <span class="santa-online-dot" aria-hidden="true"></span>
        </div>
        <div style="min-width:0">
          <div class="font-display" style="font-size:15px;font-weight:700;line-height:1.2">Chat with Santa &amp; Elves</div>
          <div style="font-size:11px;opacity:0.9;margin-top:2px">✨ North Pole Workshop · Elves Online</div>
        </div>
      </div>
      <button type="button" id="santa-chat-close" class="santa-chat-close" aria-label="Minimize chat">✕</button>
    </div>

    <!-- Pre-chat Start View (Email + Phone required) -->
    <div id="sc-start-view" class="santa-chat-body">
      <div class="santa-chat-welcome-card">
        <strong>🎅 Ho, ho, ho! Welcome to the North Pole!</strong><br/>
        Need help choosing a package, adding extra children, or checking your video? Pop in your email &amp; phone number below to chat directly with Santa's Elves!
      </div>
      <div id="sc-start-err" class="alert alert-err" style="font-size:12px;padding:9px 12px" hidden></div>
      <form id="sc-start-form" style="display:flex;flex-direction:column;gap:11px">
        <div>
          <label class="label" for="sc-name" style="font-size:12px">Your Name (optional)</label>
          <input id="sc-name" class="input" type="text" placeholder="e.g. Sarah" style="padding:9px 12px;font-size:13.5px" />
        </div>
        <div>
          <label class="label" for="sc-email" style="font-size:12px">Email Address *</label>
          <input id="sc-email" class="input" type="email" required placeholder="you@example.com" style="padding:9px 12px;font-size:13.5px" />
        </div>
        <div>
          <label class="label" for="sc-phone" style="font-size:12px">Phone Number *</label>
          <input id="sc-phone" class="input" type="tel" required placeholder="e.g. +61 4XX XXX XXX" style="padding:9px 12px;font-size:13.5px" />
        </div>
        <div>
          <label class="label" for="sc-first-msg" style="font-size:12px">How can Santa &amp; the Elves help? (optional)</label>
          <input id="sc-first-msg" class="input" type="text" placeholder="Ask a quick question..." style="padding:9px 12px;font-size:13.5px" />
        </div>
        <button type="submit" id="sc-start-btn" class="btn btn-primary btn-full" style="margin-top:4px;padding:11px 16px">🎄 Start Chat with Santa &amp; Elves →</button>
      </form>
    </div>

    <!-- Active Live Chat View -->
    <div id="sc-chat-view" hidden style="display:none;flex-direction:column;flex:1;min-height:0">
      <div style="padding:7px 14px;background:#FFF7DF;border-bottom:1px solid #EFE4D0;font-size:11.5px;color:#6B4616;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span id="sc-user-meta" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Connected to North Pole</span>
        <button type="button" id="sc-reset-btn" style="background:none;border:0;color:var(--accent);font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;text-decoration:underline">New chat</button>
      </div>
      <div id="sc-msgs-scroll" class="santa-chat-body">
        <div id="sc-msgs" class="santa-chat-msgs"></div>
      </div>
      <form id="sc-send-form" class="santa-chat-foot">
        <input id="sc-msg-input" type="text" placeholder="Write a message to Santa & Elves..." autocomplete="off" maxlength="1500" />
        <button type="submit" id="sc-send-btn" class="btn btn-primary btn-sm" style="padding:9px 14px;border-radius:10px">Send ❄</button>
      </form>
    </div>
  </section>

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

      // Global synced 24-hour Flash Sale countdown clocks (auto-rolls +24h seamlessly on expiry)
      const flashDeadlineIso = <?= json_encode((string)($flashSale['active'] ? $flashSale['deadline'] : '')) ?>;
      const flashClocks = document.querySelectorAll('[data-flash-clock]');
      if (flashDeadlineIso && flashClocks.length) {
        let endTs = Date.parse(flashDeadlineIso);
        function tickFlashClocks() {
          const now = Date.now();
          while (!isNaN(endTs) && endTs <= now) { endTs += 86400000; }
          const diff = Math.max(0, endTs - now);
          const totalSec = Math.floor(diff / 1000);
          const hrs = Math.floor(totalSec / 3600);
          const mins = Math.floor((totalSec % 3600) / 60);
          const secs = totalSec % 60;
          const txt = String(hrs).padStart(2, '0') + 'h : ' + String(mins).padStart(2, '0') + 'm : ' + String(secs).padStart(2, '0') + 's';
          flashClocks.forEach(el => { el.textContent = txt; });
        }
        tickFlashClocks();
        setInterval(tickFlashClocks, 1000);
      }

      // Floating Chat with Santa & Elves
      const CHAT_KEY = 'sr_santa_chat_token_v1';
      const fab = document.getElementById('santa-chat-fab');
      const box = document.getElementById('santa-chat-box');
      const closeBtn = document.getElementById('santa-chat-close');
      const badgeEl = document.getElementById('santa-chat-badge');
      const startView = document.getElementById('sc-start-view');
      const chatView = document.getElementById('sc-chat-view');
      const startForm = document.getElementById('sc-start-form');
      const startErr = document.getElementById('sc-start-err');
      const msgsEl = document.getElementById('sc-msgs');
      const msgsScroll = document.getElementById('sc-msgs-scroll');
      const userMeta = document.getElementById('sc-user-meta');
      const sendForm = document.getElementById('sc-send-form');
      const msgInput = document.getElementById('sc-msg-input');
      const resetBtn = document.getElementById('sc-reset-btn');

      let chatToken = '';
      let lastMsgId = 0;
      let chatOpen = false;
      let pollTimer = null;
      let openFromEmailLink = false;

      try {
        const qp = new URLSearchParams(window.location.search);
        const urlToken = (qp.get('chat') || '').trim();
        if (urlToken && /^[a-f0-9]{24,64}$/i.test(urlToken)) {
          chatToken = urlToken;
          openFromEmailLink = true;
          localStorage.setItem(CHAT_KEY, chatToken);
        } else {
          chatToken = localStorage.getItem(CHAT_KEY) || '';
        }
      } catch (e) {}

      function escHtml(s) {
        return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      }
      function fmtTime(iso) {
        try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
      }

      function setChatMode(active) {
        if (active) {
          startView.hidden = true;
          startView.style.display = 'none';
          chatView.hidden = false;
          chatView.style.display = 'flex';
        } else {
          chatView.hidden = true;
          chatView.style.display = 'none';
          startView.hidden = false;
          startView.style.display = '';
        }
      }

      function appendMessages(list) {
        if (!Array.isArray(list) || !list.length) return;
        list.forEach(function (m) {
          const id = Number(m.id || 0);
          if (id <= lastMsgId) return;
          lastMsgId = id;
          const isAdmin = m.sender === 'admin';
          const div = document.createElement('div');
          div.className = 'sc-bubble ' + (isAdmin ? 'admin' : 'visitor');
          div.innerHTML = (isAdmin ? '<div class="sc-bubble-who">🎅 Santa &amp; Elves</div>' : '')
            + '<div>' + escHtml(m.body) + '</div>'
            + '<div class="sc-bubble-meta">' + escHtml(fmtTime(m.created_at)) + '</div>';
          msgsEl.appendChild(div);
        });
        if (msgsScroll) msgsScroll.scrollTop = msgsScroll.scrollHeight;
      }

      function setBadge(n) {
        if (!badgeEl) return;
        if (n > 0 && !chatOpen) {
          badgeEl.textContent = String(n);
          badgeEl.hidden = false;
        } else {
          badgeEl.hidden = true;
        }
      }

      async function pollChat(peek) {
        if (!chatToken) return;
        try {
          const res = await fetch('/api/chat/poll?token=' + encodeURIComponent(chatToken) + '&after=' + lastMsgId + (peek ? '&peek=1' : ''));
          if (res.status === 404) {
            chatToken = ''; lastMsgId = 0;
            try { localStorage.removeItem(CHAT_KEY); } catch (e) {}
            msgsEl.innerHTML = '';
            setChatMode(false);
            return;
          }
          if (!res.ok) return;
          const d = await res.json();
          if (d.session && userMeta) {
            userMeta.textContent = '🎄 ' + d.session.visitor_email + ' · ' + d.session.visitor_phone;
          }
          if (d.messages && d.messages.length) appendMessages(d.messages);
          if (peek && d.session) setBadge(Number(d.session.unread_visitor || 0));
          else setBadge(0);
        } catch (e) {}
      }

      function syncPolling() {
        if (pollTimer) clearInterval(pollTimer);
        if (!chatToken) return;
        pollTimer = setInterval(function () { pollChat(!chatOpen); }, chatOpen ? 4000 : 15000);
      }

      function openChat() {
        chatOpen = true;
        box.hidden = false;
        fab.hidden = true;
        fab.setAttribute('aria-expanded', 'true');
        setBadge(0);
        if (chatToken) {
          setChatMode(true);
          pollChat(false);
          syncPolling();
          setTimeout(() => msgInput?.focus(), 120);
        } else {
          setChatMode(false);
        }
      }

      function closeChat() {
        chatOpen = false;
        box.hidden = true;
        fab.hidden = false;
        fab.setAttribute('aria-expanded', 'false');
        syncPolling();
      }

      fab?.addEventListener('click', openChat);
      closeBtn?.addEventListener('click', closeChat);

      startForm?.addEventListener('submit', async function (e) {
        e.preventDefault();
        startErr.hidden = true;
        const btn = document.getElementById('sc-start-btn');
        btn.disabled = true; btn.textContent = 'Connecting to North Pole...';
        try {
          const res = await fetch('/api/chat/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: document.getElementById('sc-name').value.trim(),
              email: document.getElementById('sc-email').value.trim(),
              phone: document.getElementById('sc-phone').value.trim(),
              message: document.getElementById('sc-first-msg').value.trim(),
            })
          });
          const d = await res.json();
          if (!res.ok) {
            startErr.textContent = d.error || 'Please check your email and phone number.';
            startErr.hidden = false;
            btn.disabled = false; btn.textContent = '🎄 Start Chat with Santa & Elves →';
            return;
          }
          chatToken = d.token;
          lastMsgId = 0;
          msgsEl.innerHTML = '';
          try { localStorage.setItem(CHAT_KEY, chatToken); } catch (ex) {}
          if (d.session && userMeta) {
            userMeta.textContent = '🎄 ' + d.session.visitor_email + ' · ' + d.session.visitor_phone;
          }
          setChatMode(true);
          appendMessages(d.messages || []);
          syncPolling();
          msgInput?.focus();
        } catch (err) {
          startErr.textContent = 'Connection error. Please try again.';
          startErr.hidden = false;
        } finally {
          btn.disabled = false; btn.textContent = '🎄 Start Chat with Santa & Elves →';
        }
      });

      sendForm?.addEventListener('submit', async function (e) {
        e.preventDefault();
        const text = (msgInput.value || '').trim();
        if (!text || !chatToken) return;
        msgInput.value = '';
        try {
          const res = await fetch('/api/chat/message', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token: chatToken, message: text })
          });
          const d = await res.json();
          if (res.ok && d.message) appendMessages([d.message]);
        } catch (err) {}
      });

      resetBtn?.addEventListener('click', function () {
        if (!confirm('Start a new chat with Santa & Elves?')) return;
        chatToken = ''; lastMsgId = 0;
        try { localStorage.removeItem(CHAT_KEY); } catch (e) {}
        msgsEl.innerHTML = '';
        if (pollTimer) clearInterval(pollTimer);
        setChatMode(false);
      });

      if (chatToken) {
        if (openFromEmailLink) {
          openChat();
        } else {
          pollChat(true);
          syncPolling();
        }
      }
    })();
  </script>
</body>
</html>
