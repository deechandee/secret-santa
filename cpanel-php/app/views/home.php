<?php
declare(strict_types=1);
/** @var array $settings */
/** @var array $content */
/** @var array $products */
/** @var array $faqs */
/** @var array $testimonials */
/** @var array $stats */

$stepVisuals = [
    ['src' => '/images/step-1-book.webp', 'alt' => "Santa's weathered hands opening the gilded North Pole Nice List book by candlelight", 'bg' => '#DD070F', 'color' => '#FFFFFF'],
    ['src' => '/images/step-2-workshop.webp', 'alt' => "Santa's elves crafting wooden toys and wrapping gifts inside the cozy North Pole workshop", 'bg' => '#102C19', 'color' => '#FFFFFF'],
    ['src' => '/images/step-3-family.webp', 'alt' => 'Mother and child smiling together beside a glowing Christmas tree watching Santa on a tablet', 'bg' => '#1485B4', 'color' => '#FFFFFF'],
];
$pkgAccents = [
    ['bar' => 'linear-gradient(90deg,#DD070F,#EE1C25,#FCA100)', 'badgeBg' => '#DD070F', 'badgeFg' => '#FFFFFF', 'chk' => '#DD070F'],
    ['bar' => 'linear-gradient(90deg,#FCA100,#F5C000)', 'badgeBg' => '#FFF3D6', 'badgeFg' => '#9A5B00', 'chk' => '#C67B00'],
    ['bar' => 'linear-gradient(90deg,#102C19,#257A05)', 'badgeBg' => '#E6F4EA', 'badgeFg' => '#102C19', 'chk' => '#257A05'],
    ['bar' => 'linear-gradient(90deg,#1485B4,#5955A5)', 'badgeBg' => '#E8F4FB', 'badgeFg' => '#0E5E80', 'chk' => '#1485B4'],
];
$logoUrl = (string)($settings['logo_url'] ?: '/brand/santaroo-logo.svg');
$heroVideoUrl = trim((string)($settings['sample_video_url'] ?: 'https://www.youtube.com/watch?v=Zqv_6CjhDzg'));
$flashSale = get_flash_sale_state($settings);
?>

<!-- HERO -->
<section class="hero">
  <div class="container hero-grid">
    <div>
      <div class="hero-pill">
        <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" style="height:20px;width:auto" />
        <span><?= h($content['hero']['badge']) ?></span>
      </div>
      <h1 class="hero-title"><?= h($content['hero']['headline']) ?></h1>
      <p class="hero-sub"><?= h($content['hero']['subline']) ?></p>

      <?php if (!empty($flashSale['active'])): ?>
      <div class="hero-sale-strip">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="pulse-badge">🔥 <?= (int)$flashSale['percent'] ?>% OFF</span>
          <span style="font-size:13px;font-weight:700;color:#1C1917">24-Hour Flash Sale · Videos from <strong style="color:var(--accent)">A$7.50</strong>!</span>
        </div>
        <span class="flash-clock-pill" data-flash-clock>23h : 59m : 59s</span>
      </div>
      <?php endif; ?>

      <div class="hero-ctas">
        <a href="/order" class="btn btn-primary <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>"><?= !empty($flashSale['active']) ? '🔥 Claim 50% OFF Now' : h($content['hero']['primaryCta']) ?> →</a>
        <a href="#hero-video-card" id="hero-watch-cta" class="btn btn-secondary">▶ <?= h($content['hero']['secondaryCta']) ?></a>
      </div>
      <div class="trust-chips">
        <span class="chip" style="background:#FFF3D6;color:#8A5200"><span class="chip-dot" style="background:#FCA100"></span>Up to 5 children</span>
        <span class="chip" style="background:#E6F4EA;color:#102C19"><span class="chip-dot" style="background:#257A05"></span>Photos never saved on servers</span>
        <span class="chip" style="background:#E8F4FB;color:#0E5E80"><span class="chip-dot" style="background:#1485B4"></span>HD email delivery</span>
      </div>
    </div>

    <div id="hero-video-card">
      <div class="hero-card">
        <div class="hero-stage" id="hero-video-stage" data-video-url="<?= h($heroVideoUrl) ?>" role="button" tabindex="0" aria-label="Play Santaroo sample video" style="cursor:pointer">
          <img src="/images/hero-santa-real.webp" width="1200" height="675" fetchpriority="high" decoding="async" style="object-position:center 22%" alt="Ultra-realistic Santa Claus smiling warmly by his crackling North Pole cottage fireplace and glowing Christmas tree" />
          <div class="stage-logo-pill"><img src="<?= h($logoUrl) ?>" alt="" aria-hidden="true" /></div>
          <div class="stage-hd-pill">HD 1080p</div>
          <?php if (!empty($flashSale['active'])): ?>
            <div class="stage-sale-ribbon">🔥 50% OFF · 24H ONLY</div>
          <?php endif; ?>
          <div class="stage-overlay">
            <div>
              <div class="font-display" style="font-size:18px;font-weight:700"><?= h($content['hero']['sampleLabel']) ?></div>
              <div style="font-size:12px;opacity:0.9"><?= h($content['hero']['sampleCaption']) ?></div>
            </div>
            <span class="play-circle" aria-hidden="true">▶</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- HOW IT WORKS -->
<section id="how-it-works" class="section scroll-section">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow" style="background:#FFF3D6;color:#9A5B00"><?= h($content['howItWorks']['eyebrow']) ?></span>
      <h2 class="section-title"><?= h($content['howItWorks']['title']) ?></h2>
      <p class="section-sub"><?= h($content['howItWorks']['subtitle']) ?></p>
    </div>

    <div class="grid-3">
      <?php foreach (array_slice($content['howItWorks']['steps'], 0, 3) as $idx => $step): $v = $stepVisuals[$idx] ?? $stepVisuals[0]; ?>
      <article class="card step-card">
        <div class="step-media">
          <img src="<?= h($v['src']) ?>" width="800" height="450" alt="<?= h($v['alt']) ?>" loading="lazy" decoding="async" />
          <span class="step-num" style="background:<?= $v['bg'] ?>;color:<?= $v['color'] ?>"><?= $idx + 1 ?></span>
        </div>
        <div class="step-body">
          <h3><?= h($step['title']) ?></h3>
          <p><?= h($step['description']) ?></p>
        </div>
      </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- PACKAGES -->
<section id="packages" class="section scroll-section packages-bg">
  <div class="container">
    <div class="section-head">
      <?php if (!empty($flashSale['active'])): ?>
        <div style="display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin-bottom:6px">
          <span class="pulse-badge">🔥 <?= (int)$flashSale['percent'] ?>% OFF FLASH SALE</span>
          <span class="flash-clock-pill" style="background:#1C1917;color:#FFE066;border-color:#FCA100" data-flash-clock>23h : 59m : 59s</span>
        </div>
      <?php else: ?>
        <span class="eyebrow" style="background:var(--accent-soft);color:var(--accent)"><?= h($content['sectionHeadings']['productsEyebrow']) ?></span>
      <?php endif; ?>
      <h2 class="section-title"><?= h($content['sectionHeadings']['productsTitle']) ?></h2>
      <p class="section-sub"><?= !empty($flashSale['active']) ? 'Limited 24-hour 50% OFF offer automatically applied to every package below!' : h($content['sectionHeadings']['productsSubtitle']) ?></p>
    </div>

    <div class="<?= count($products) === 3 ? 'grid-3' : 'grid-4' ?>">
      <?php foreach ($products as $idx => $prod):
        $pal = $pkgAccents[$idx % count($pkgAccents)];
        $feats = json_decode((string)$prod['features_json'], true) ?: [];
        $pr = calc_sale_price((float)$prod['price'], $flashSale);
      ?>
      <article class="card pkg-card <?= !empty($prod['featured']) ? 'featured' : '' ?>">
        <div class="pkg-bar" style="background:<?= $pal['bar'] ?>"></div>
        <div class="pkg-body">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <?php if (!empty($prod['badge'])): ?>
              <span class="pkg-badge" style="background:<?= !empty($prod['featured']) ? 'var(--accent)' : $pal['badgeBg'] ?>;color:<?= !empty($prod['featured']) ? 'var(--accent-contrast)' : $pal['badgeFg'] ?>"><?= h($prod['badge']) ?></span>
            <?php endif; ?>
            <?php if ($pr['discounted']): ?>
              <span class="pulse-badge">🔥 <?= (int)$pr['percent'] ?>% OFF</span>
            <?php endif; ?>
          </div>
          <h3 style="font-size:20px;font-weight:700;margin-top:12px"><?= h($prod['name']) ?></h3>
          <?php if ($pr['discounted']): ?>
            <div class="price-row-sale">
              <span class="price-was"><?= h(format_money($pr['original'], (string)$prod['currency'])) ?></span>
              <span class="price-now pulse-price"><?= h(format_money($pr['final'], (string)$prod['currency'])) ?></span>
              <span class="price-save-chip">Save <?= h(format_money($pr['saved'], (string)$prod['currency'])) ?></span>
            </div>
            <div style="font-size:11.5px;font-weight:700;color:#9A1B1E;margin-top:5px">⏳ 24-Hour Limited Offer · Ends in <span data-flash-clock>23h : 59m : 59s</span></div>
          <?php else: ?>
            <div class="pkg-price"><?= h(format_money((float)$prod['price'], (string)$prod['currency'])) ?></div>
          <?php endif; ?>
          <p style="font-size:13px;color:var(--ink-muted);margin-top:10px"><?= h($prod['description']) ?></p>
          <ul class="pkg-features">
            <?php foreach ($feats as $f): ?>
              <li><span style="color:<?= $pal['chk'] ?>;font-weight:700">✓</span><span><?= h((string)$f) ?></span></li>
            <?php endforeach; ?>
          </ul>
          <a href="/order?product=<?= (int)$prod['id'] ?>" class="btn <?= !empty($prod['featured']) ? 'btn-primary pulse-cta' : 'btn-secondary' ?> btn-full">
            <?= $pr['discounted'] ? '🔥 Claim 50% Off →' : h($content['sectionHeadings']['productsCta']) ?>
          </a>
        </div>
      </article>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- SAMPLE VIDEO -->
<section id="sample" class="section scroll-section">
  <div class="container-md">
    <div class="section-head">
      <span class="eyebrow" style="background:#E6F4EA;color:#102C19"><?= h($content['sample']['eyebrow']) ?></span>
      <h2 class="section-title"><?= h($content['sample']['title']) ?></h2>
      <p class="section-sub"><?= h($content['sample']['subtitle']) ?></p>
    </div>

    <div class="sample-box">
      <div class="sample-stage" id="sample-player" data-video-url="<?= h((string)$settings['sample_video_url']) ?>">
        <img src="/images/sample-cottage-real.webp" width="1200" height="675" alt="" aria-hidden="true" class="bg" loading="lazy" decoding="async" />
        <div class="sample-scrim"></div>
        <?php if (!empty($settings['sample_video_url'])): ?>
          <div class="sample-inner">
            <button type="button" id="play-sample-btn" class="btn btn-white" style="border-radius:999px;padding:14px 28px">
              <span style="color:var(--accent)">▶</span> <?= h($content['sample']['watchLabel']) ?>
            </button>
          </div>
        <?php else: ?>
          <div class="sample-inner" style="background:rgba(0,0,0,0.55);border-radius:16px;color:#fff">
            <div style="width:56px;height:56px;border-radius:50%;background:#fff;margin:0 auto 12px;padding:8px;display:flex;align-items:center;justify-content:center">
              <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" style="height:100%;width:auto" />
            </div>
            <div class="font-display" style="font-size:20px;font-weight:700"><?= h($content['sample']['placeholderTitle']) ?></div>
            <p style="font-size:13px;opacity:0.9;margin-top:8px"><?= h($content['sample']['placeholderNote']) ?></p>
          </div>
        <?php endif; ?>
      </div>
      <div class="sample-footer">
        <span><?= h($content['hero']['sampleCaption']) ?></span>
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;color:var(--ink)">
          <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" style="height:16px;width:auto" /> Santaroo Studio
        </span>
      </div>
    </div>
  </div>
</section>

<!-- 100% FAMILY PRIVACY GUARANTEE -->
<section id="privacy-guarantee" class="scroll-section" style="padding:8px 0 36px">
  <div class="container">
    <div class="privacy-card">
      <div style="height:6px;background:linear-gradient(90deg,#102C19,#257A05,#FCA100)"></div>
      <div style="padding:28px 24px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
          <div>
            <span class="eyebrow" style="background:#E6F4EA;color:#102C19">🛡 100% Family Privacy Guarantee</span>
            <h2 class="section-title" style="font-size:26px;margin-top:10px">Your child's photos and videos stay strictly private — always.</h2>
          </div>
          <img src="/brand/santaroo-icon.svg" alt="" aria-hidden="true" style="height:52px;width:auto" />
        </div>

        <div class="grid-2" style="margin-top:22px">
          <div class="privacy-item">
            <span class="icon-circle" style="background:var(--accent-soft);color:var(--accent)" aria-hidden="true">🚫</span>
            <div>
              <h3 style="font-size:16px;font-weight:700">Never Publicly Disclosed — Not Even as Testimonials</h3>
              <p style="font-size:14px;color:var(--ink-muted);margin-top:6px">
                We never publish, showcase, or disclose anyone's real photos or videos anywhere — not on our website, not on social media, and never even as customer testimonials.
              </p>
            </div>
          </div>

          <div class="privacy-item">
            <span class="icon-circle" style="background:#E6F4EA;color:#102C19" aria-hidden="true">🔒</span>
            <div>
              <h3 style="font-size:16px;font-weight:700">Never Saved on Our Servers</h3>
              <p style="font-size:14px;color:var(--ink-muted);margin-top:6px">
                Any photos or videos you send us are never saved or stored on our servers. They are forwarded privately only to craft your family's personal greeting and are never kept on our web servers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<!-- TESTIMONIALS (HIDDEN until admin adds real ones) -->
<?php if (count($testimonials) > 0): ?>
<section class="section packages-bg">
  <div class="container">
    <div class="section-head">
      <span class="eyebrow" style="background:#FFF3D6;color:#9A5B00"><?= h($content['sectionHeadings']['testimonialsEyebrow']) ?></span>
      <h2 class="section-title"><?= h($content['sectionHeadings']['testimonialsTitle']) ?></h2>
    </div>
    <div class="grid-3">
      <?php foreach ($testimonials as $t): ?>
      <figure class="card" style="padding:24px;margin:0">
        <div style="color:#FCA100;font-size:15px"><?= str_repeat('★', (int)$t['rating']) ?></div>
        <blockquote style="margin:12px 0 0;font-size:14px">“<?= h($t['quote']) ?>”</blockquote>
        <figcaption style="margin-top:16px;padding-top:12px;border-top:1px solid var(--border);font-size:12px;color:var(--ink-muted)">
          <strong style="color:var(--ink)"><?= h($t['author_name']) ?></strong><?= !empty($t['author_location']) ? ' · ' . h($t['author_location']) : '' ?>
        </figcaption>
      </figure>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- STATS BAR (HIDDEN until admin adds real numbers) -->
<?php if (count($stats) > 0): ?>
<section style="background:var(--accent);color:var(--accent-contrast);padding:44px 0">
  <div class="container" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:24px;text-align:center">
    <?php foreach ($stats as $st): ?>
      <div>
        <div class="font-display" style="font-size:34px;font-weight:700"><?= h($st['value']) ?></div>
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;margin-top:4px"><?= h($st['label']) ?></div>
      </div>
    <?php endforeach; ?>
  </div>
</section>
<?php endif; ?>

<!-- COUNTDOWN -->
<?php $cdDeadline = !empty($flashSale['active']) ? $flashSale['deadline'] : (string)($settings['countdown_deadline'] ?? ''); ?>
<?php if ($cdDeadline !== ''): ?>
<section class="section">
  <div class="container">
    <div class="card" style="overflow:hidden;box-shadow:var(--shadow-md)">
      <div style="height:7px;background:linear-gradient(90deg,#DD070F,#FCA100,#257A05)"></div>
      <div style="padding:40px 24px;text-align:center">
        <span class="eyebrow" style="background:#FFF3D6;color:#9A5B00">⏱ <?= h($content['countdown']['eyebrow']) ?></span>
        <h2 class="section-title"><?= h($content['countdown']['title']) ?></h2>
        <p class="section-sub" style="max-width:560px;margin:12px auto 0"><?= h($content['countdown']['subtitle']) ?></p>

        <div class="countdown-grid" id="countdown-grid" data-deadline="<?= h($cdDeadline) ?>" data-rolling="<?= !empty($flashSale['active']) ? '1' : '0' ?>">
          <div class="cd-tile" style="background:#FFF5F5;border-color:rgba(221,7,15,0.28)"><div class="cd-num" id="cd-d" style="color:#DD070F">00</div><div class="cd-lbl">Days</div></div>
          <div class="cd-tile" style="background:#FFF9EB;border-color:rgba(252,161,0,0.4)"><div class="cd-num" id="cd-h" style="color:#B36B00">23</div><div class="cd-lbl">Hours</div></div>
          <div class="cd-tile" style="background:#EEF9F1;border-color:rgba(37,122,5,0.28)"><div class="cd-num" id="cd-m" style="color:#102C19">59</div><div class="cd-lbl">Mins</div></div>
          <div class="cd-tile pulse-tile" style="background:#FFF5F5;border-color:#DD070F"><div class="cd-num" id="cd-s" style="color:#DD070F">59</div><div class="cd-lbl">Secs</div></div>
        </div>
        <p id="cd-expired" hidden style="margin-top:20px;font-size:14px;color:var(--ink-muted)"><?= h($content['countdown']['expiredText']) ?></p>

        <div style="margin-top:28px">
          <a href="/order" class="btn btn-primary <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>"><?= h($content['countdown']['ctaText']) ?></a>
        </div>
      </div>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- FAQ ACCORDION -->
<?php if (count($faqs) > 0): ?>
<section id="faq" class="section scroll-section">
  <div class="container-sm">
    <div class="section-head">
      <span class="eyebrow" style="background:#E8F4FB;color:#0E5E80"><?= h($content['sectionHeadings']['faqEyebrow']) ?></span>
      <h2 class="section-title"><?= h($content['sectionHeadings']['faqTitle']) ?></h2>
      <p class="section-sub"><?= h($content['sectionHeadings']['faqSubtitle']) ?></p>
    </div>

    <div class="faq-list">
      <?php foreach ($faqs as $idx => $f): $open = $idx === 0; ?>
      <div class="faq-item">
        <button type="button" class="faq-btn" aria-expanded="<?= $open ? 'true' : 'false' ?>" data-faq-toggle="faq-p-<?= (int)$f['id'] ?>">
          <span><?= h($f['question']) ?></span>
          <span aria-hidden="true" data-chevron><?= $open ? '▲' : '▼' ?></span>
        </button>
        <div id="faq-p-<?= (int)$f['id'] ?>" class="faq-panel" <?= $open ? '' : 'hidden' ?>>
          <?= h($f['answer']) ?>
        </div>
      </div>
      <?php endforeach; ?>
    </div>
  </div>
</section>
<?php endif; ?>

<!-- FINAL CTA -->
<section style="padding:16px 0 84px">
  <div class="container">
    <div class="final-cta">
      <div class="final-cta-pattern"></div>
      <div class="final-cta-inner">
        <div>
          <img src="/brand/santaroo-logo-white.svg" alt="" aria-hidden="true" style="height:36px;width:auto" />
          <?php if (!empty($flashSale['active'])): ?>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px">
              <span class="flash-pill-gold">🔥 50% OFF · 24H FLASH SALE</span>
              <span class="flash-clock-pill" data-flash-clock>23h : 59m : 59s</span>
            </div>
          <?php endif; ?>
          <h2 class="section-title" style="color:inherit;margin-top:14px"><?= h($content['finalCta']['title']) ?></h2>
          <p style="margin-top:14px;font-size:15px;opacity:0.94;max-width:520px"><?= h($content['finalCta']['subtitle']) ?></p>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:16px;margin-top:26px">
            <a href="/order" class="btn btn-white <?= !empty($flashSale['active']) ? 'pulse-cta' : '' ?>"><?= !empty($flashSale['active']) ? '🔥 Claim 50% OFF Now' : h($content['finalCta']['buttonText']) ?> →</a>
            <a href="/certificate" style="font-size:14px;font-weight:600;text-decoration:underline"><?= h($content['finalCta']['secondaryText']) ?></a>
          </div>
        </div>
        <div style="width:100%;max-width:420px;margin:0 auto">
          <img src="/images/cta-sleigh-real.webp" alt="Santa waving from his sleigh pulled by reindeer beneath the full moon and Northern Lights outside his North Pole cottage" loading="lazy" decoding="async" style="width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;display:block;border-radius:16px;box-shadow:0 18px 40px rgba(0,0,0,0.38);border:2px solid rgba(255,255,255,0.28)" />
        </div>
      </div>
    </div>
  </div>
</section>

<script>
  (function () {
    // FAQ Accordion
    document.querySelectorAll('[data-faq-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const panel = document.getElementById(btn.getAttribute('data-faq-toggle'));
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        if (panel) panel.hidden = isOpen;
        const chev = btn.querySelector('[data-chevron]');
        if (chev) chev.textContent = isOpen ? '▼' : '▲';
      });
    });

    // Countdown (auto-rolls every 24h when rolling flash sale is active)
    const grid = document.getElementById('countdown-grid');
    if (grid) {
      let target = Date.parse(grid.getAttribute('data-deadline') || '');
      const isRolling = grid.getAttribute('data-rolling') === '1';
      function tick() {
        const now = Date.now();
        if (isRolling && !isNaN(target)) {
          while (target <= now) { target += 86400000; }
        }
        const diff = target - now;
        if (isNaN(target) || diff <= 0) {
          grid.hidden = true;
          const exp = document.getElementById('cd-expired');
          if (exp) exp.hidden = false;
          return;
        }
        document.getElementById('cd-d').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
        document.getElementById('cd-h').textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
        document.getElementById('cd-m').textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
        document.getElementById('cd-s').textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
      }
      tick();
      setInterval(tick, 1000);
    }

    // Lazy-load YouTube/Vimeo/MP4 players on click (Hero + Sample Section)
    function buildEmbedUrl(raw, autoplay) {
      try {
        const u = new URL(raw);
        const host = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
        const ap = autoplay ? '&autoplay=1' : '';
        if (host === 'youtube.com') {
          if (u.searchParams.get('v')) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(u.searchParams.get('v')) + '?rel=0' + ap;
          const m = u.pathname.match(/^\/(?:shorts|embed)\/([^/?]+)/);
          if (m) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(m[1]) + '?rel=0' + ap;
        } else if (host === 'youtu.be') {
          const id = u.pathname.replace(/^\//, '').split('/')[0];
          if (id) return 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?rel=0' + ap;
        } else if (host === 'vimeo.com') {
          const id = u.pathname.split('/').filter(Boolean)[0];
          if (id) return 'https://player.vimeo.com/video/' + encodeURIComponent(id) + '?dnt=1' + (autoplay ? '&autoplay=1' : '');
        }
      } catch (e) {}
      return '';
    }

    function mountVideo(container, rawUrl, title) {
      if (!container || container.getAttribute('data-mounted') === '1') return;
      const raw = (rawUrl || '').trim();
      if (!raw) return;
      container.setAttribute('data-mounted', '1');
      container.style.cursor = 'default';
      const embed = buildEmbedUrl(raw, true);
      if (embed) {
        container.innerHTML = '<iframe src="' + embed + '" title="' + title + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
      } else {
        container.innerHTML = '<video src="' + raw.replace(/"/g, '&quot;') + '" controls autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000"></video>';
      }
    }

    const heroStage = document.getElementById('hero-video-stage');
    if (heroStage) {
      const playHero = function () {
        mountVideo(heroStage, heroStage.getAttribute('data-video-url'), 'Santaroo Personalized Santa Video Sample');
      };
      heroStage.addEventListener('click', playHero);
      heroStage.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playHero(); }
      });
      const heroWatchCta = document.getElementById('hero-watch-cta');
      if (heroWatchCta) {
        heroWatchCta.addEventListener('click', function (e) {
          e.preventDefault();
          heroStage.scrollIntoView({ behavior: 'smooth', block: 'center' });
          playHero();
        });
      }
    }

    const playBtn = document.getElementById('play-sample-btn');
    const stage = document.getElementById('sample-player');
    if (playBtn && stage) {
      playBtn.addEventListener('click', function () {
        mountVideo(stage, stage.getAttribute('data-video-url'), 'Sample video');
      });
    }
  })();
</script>
