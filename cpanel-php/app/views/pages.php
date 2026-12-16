<?php
declare(strict_types=1);
/** @var string $view */
/** @var array $settings */
/** @var array $content */
/** @var array $products */
$siteName = (string)($settings['site_name'] ?? 'Santaroo');
$accentColor = (string)($settings['accent_color'] ?? '#DD070F');
$flashSale = get_flash_sale_state($settings);
?>

<?php if ($view === 'order'):
  $paidOrder = (($_GET['paid'] ?? '') === '1') ? trim((string)($_GET['order'] ?? '')) : '';
  $paidSessionId = trim((string)($_GET['session_id'] ?? ''));
  $cancelledOrder = (($_GET['cancelled'] ?? '') === '1') ? trim((string)($_GET['order'] ?? '')) : '';
  $cancelledPayUrl = '';
  if ($paidOrder !== '' && $paidSessionId !== '') {
    $pdoOrd = db();
    $stOrd = $pdoOrd->prepare('SELECT * FROM orders WHERE order_number = ? LIMIT 1');
    $stOrd->execute([$paidOrder]);
    if ($ordRow = $stOrd->fetch()) {
      if ($ordRow['payment_status'] !== 'paid' && check_stripe_session_paid($paidSessionId) === true) {
        $pdoOrd->prepare("UPDATE orders SET payment_status = 'paid', stripe_session_id = ? WHERE id = ?")
          ->execute([$paidSessionId, $ordRow['id']]);
        $replyTo = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));
        send_santaroo_mail(
          (string)$ordRow['parent_email'],
          "🎉 Payment Confirmed — {$siteName} ({$paidOrder})",
          "Hi {$ordRow['parent_name']},\n\nYour payment for order {$paidOrder} ({$ordRow['product_name']}) has been confirmed! Santa's workshop will begin crafting your personalized greeting right away.\n\nPlease note: Due to high volume, the video generation will take up to 24hrs.\n\nWe will email you your private video link as soon as it's ready.\n\nWarm holiday wishes,\nThe {$siteName} Team",
          $replyTo ?: null,
          [],
          false,
          [
            'badge' => 'Payment Confirmed',
            'heading' => 'Thank you — your payment is confirmed!',
            'highlightTitle' => '⏱ Video Generation Notice',
            'highlightBox' => 'Due to high volume, the video generation will take up to 24hrs. We will send your private HD video link straight to this email as soon as it is ready!',
          ]
        );
      }
    }
  }
  if ($cancelledOrder !== '') {
    $pdoOrd = db();
    $stOrd = $pdoOrd->prepare('SELECT * FROM orders WHERE order_number = ? LIMIT 1');
    $stOrd->execute([$cancelledOrder]);
    if ($ordRow = $stOrd->fetch()) {
      if ($ordRow['payment_status'] !== 'paid') {
        send_waiting_for_payment_email($pdoOrd, $ordRow, false);
        $cancelledPayUrl = build_order_pay_url($cancelledOrder);
      }
    }
  }
  $initProdId = (int)($_GET['product'] ?? ($products[0]['id'] ?? 0));
?>
<div class="section">
  <div class="container-md">
    <div class="section-head" style="margin-bottom:36px">
      <h1 class="section-title">Create your personalized Santa order</h1>
      <p class="section-sub">Follow the 5 quick steps below. Your photos stay strictly private and are never publicly disclosed.</p>
    </div>

    <?php if ($paidOrder): ?>
      <div class="card" style="padding:36px;text-align:center;max-width:560px;margin:0 auto">
        <div style="font-size:40px">🎉</div>
        <h2 class="section-title" style="font-size:26px">Payment Confirmed — Thank You!</h2>
        <p style="margin-top:14px;font-size:14px">Order Reference: <strong style="font-family:monospace"><?= h($paidOrder) ?></strong></p>
        <p style="margin-top:12px;font-size:14px;color:var(--ink-muted)">We have received your payment and sent a confirmation email. Santa's workshop will start crafting your video right away!</p>
        <div style="margin-top:20px;padding:16px 18px;border-radius:12px;background:#FFF7DF;border:1px solid #F3D999;border-left:4px solid var(--accent);text-align:left">
          <div style="font-size:13px;font-weight:700;color:#9A1B1E;margin-bottom:4px">⏱ High-Volume Notice</div>
          <div style="font-size:14px;line-height:1.5;color:#292524"><strong>Due to high volume, the video generation will take up to 24hrs.</strong> We will email your private HD video link as soon as it is ready.</div>
        </div>
        <div style="margin-top:24px">
          <a href="/" class="btn btn-secondary">← Back to Home</a>
        </div>
      </div>
    <?php else: ?>
      <div id="order-wizard-root">
        <?php if (!empty($flashSale['active'])): ?>
          <div class="hero-sale-strip" style="margin-top:0;margin-bottom:22px">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <span class="pulse-badge">🔥 <?= (int)$flashSale['percent'] ?>% OFF APPLIED</span>
              <span style="font-size:13.5px;font-weight:700;color:#1C1917">24-Hour Limited Flash Sale — Half price automatically applied at checkout!</span>
            </div>
            <span class="flash-clock-pill" data-flash-clock>23h : 59m : 59s</span>
          </div>
        <?php endif; ?>
        <?php if ($cancelledOrder): ?>
          <div class="alert alert-warn" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <strong>⏳ Waiting for Payment — Hurry Up! Offer Ending Soon!</strong><br/>
              Order <strong><?= h($cancelledOrder) ?></strong> is saved and waiting for payment. We also sent you a payment link by email so you can finish anytime before the holiday offer ends.
            </div>
            <?php if ($cancelledPayUrl): ?>
              <a href="<?= h($cancelledPayUrl) ?>" class="btn btn-primary btn-sm">💳 Complete Payment Now →</a>
            <?php endif; ?>
          </div>
        <?php endif; ?>

        <ol id="step-dots" style="list-style:none;padding:0;margin:0 0 28px;display:grid;grid-template-columns:repeat(5,1fr);gap:8px;text-align:center">
          <?php foreach (['Package','Children','Photos','Your Email','Review'] as $i => $lbl): ?>
            <li>
              <span data-dot="<?= $i ?>" style="display:inline-flex;width:32px;height:32px;border-radius:50%;align-items:center;justify-content:center;font-size:12px;font-weight:700;border:2px solid var(--border);background:var(--surface)"><?= $i + 1 ?></span>
              <div style="font-size:11px;color:var(--ink-muted);margin-top:4px"><?= $lbl ?></div>
            </li>
          <?php endforeach; ?>
        </ol>

        <div class="card" style="padding:28px">
          <div id="ord-err" class="alert alert-err" hidden></div>

          <!-- Step 0: Package -->
          <div data-step="0">
            <h2 style="font-size:22px;font-weight:700;margin-bottom:18px">Choose a package</h2>
            <div class="grid-2">
              <?php foreach ($products as $p):
                $pr = calc_sale_price((float)$p['price'], $flashSale);
                $priceLabel = $pr['discounted']
                  ? (format_money($pr['final'], (string)$p['currency']) . ' (50% OFF — was ' . format_money($pr['original'], (string)$p['currency']) . ')')
                  : format_money((float)$p['price'], (string)$p['currency']);
              ?>
                <button type="button" data-prod-card="<?= (int)$p['id'] ?>" data-prod-name="<?= h($p['name']) ?>" data-prod-price="<?= h($priceLabel) ?>" class="card" style="padding:18px;text-align:left;cursor:pointer">
                  <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap">
                    <strong class="font-display" style="font-size:16px"><?= h($p['name']) ?></strong>
                    <?php if ($pr['discounted']): ?>
                      <span style="display:inline-flex;align-items:baseline;gap:7px;flex-wrap:wrap">
                        <span class="pulse-badge" style="font-size:10px;padding:2px 8px">50% OFF</span>
                        <span class="price-was" style="font-size:13px"><?= h(format_money($pr['original'], (string)$p['currency'])) ?></span>
                        <strong class="font-display pulse-price" style="font-size:20px;color:var(--accent)"><?= h(format_money($pr['final'], (string)$p['currency'])) ?></strong>
                      </span>
                    <?php else: ?>
                      <strong class="font-display" style="font-size:17px;color:var(--accent)"><?= h(format_money((float)$p['price'], (string)$p['currency'])) ?></strong>
                    <?php endif; ?>
                  </div>
                  <p style="font-size:12px;color:var(--ink-muted);margin-top:8px"><?= h($p['description']) ?></p>
                </button>
              <?php endforeach; ?>
            </div>
          </div>

          <!-- Step 1: Children -->
          <div data-step="1" hidden>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px">
              <h2 style="font-size:22px;font-weight:700">Children (1–5)</h2>
              <button type="button" id="add-child-btn" class="btn btn-secondary btn-sm">+ Add another child</button>
            </div>
            <div id="children-list" style="display:flex;flex-direction:column;gap:14px"></div>
            <div style="margin-top:16px">
              <label class="label" for="ord-special">Extra instructions for Santa (optional)</label>
              <textarea id="ord-special" class="textarea" rows="3" placeholder="Pronunciation tips or special details..."></textarea>
            </div>
          </div>

          <!-- Step 2: Photos -->
          <div data-step="2" hidden>
            <h2 style="font-size:22px;font-weight:700">Share family photos (optional, up to 6)</h2>
            <p style="font-size:13px;color:var(--ink-muted);margin-top:6px">
              JPG, PNG, or WebP up to 5 MB each. <strong>Strict Family Privacy Guarantee:</strong> Photos are kept strictly private for crafting your greeting and are never publicly disclosed — not even as testimonials.
            </p>
            <label for="ord-photos" style="display:flex;flex-direction:column;align-items:center;justify-content:center;margin-top:18px;padding:32px 16px;border:2px dashed var(--border);border-radius:14px;background:var(--bg);cursor:pointer;text-align:center">
              <span style="font-size:24px">📷</span>
              <strong style="font-size:14px;margin-top:8px" id="photo-count-lbl">Click to choose photos (0/6)</strong>
              <span style="font-size:12px;color:var(--ink-muted);margin-top:4px">Optional — you can continue without photos</span>
              <input id="ord-photos" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple style="display:none" />
            </label>
            <div id="photo-previews" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:12px;margin-top:16px"></div>
          </div>

          <!-- Step 3: Contact -->
          <div data-step="3" hidden>
            <h2 style="font-size:22px;font-weight:700;margin-bottom:18px">Parent details</h2>
            <div style="display:flex;flex-direction:column;gap:16px">
              <div>
                <label class="label" for="ord-pname">Parent or guardian name *</label>
                <input id="ord-pname" class="input" type="text" required placeholder="Your full name" />
              </div>
              <div>
                <label class="label" for="ord-pemail">Email for video delivery *</label>
                <input id="ord-pemail" class="input" type="email" required placeholder="parent@example.com" />
              </div>
            </div>
          </div>

          <!-- Step 4: Review -->
          <div data-step="4" hidden>
            <h2 style="font-size:22px;font-weight:700;margin-bottom:18px">Review your order</h2>
            <div id="ord-review" style="background:var(--bg);border:1px solid var(--border);border-radius:12px;padding:18px;font-size:14px;display:flex;flex-direction:column;gap:12px"></div>
          </div>

          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;margin-top:28px;padding-top:20px;border-top:1px solid var(--border)">
            <button type="button" id="ord-back" class="btn btn-secondary" hidden style="display:none">← Back</button>
            <button type="button" id="ord-next" class="btn btn-primary" style="margin-left:auto">Continue →</button>
            <button type="button" id="ord-submit" class="btn btn-primary" hidden style="display:none;margin-left:auto">Confirm &amp; save order ✓</button>
          </div>
        </div>
      </div>

      <div id="ord-done" class="card" hidden style="padding:36px;text-align:center;max-width:560px;margin:0 auto">
        <div style="font-size:40px">✅</div>
        <h2 class="section-title" style="font-size:26px">Your order has been received!</h2>
        <p style="margin-top:14px;font-size:14px">Order Reference: <strong id="done-ref" style="font-family:monospace"></strong></p>
        <p id="done-msg" style="margin-top:14px;font-size:14px;color:var(--ink-muted)"></p>
        <div style="margin-top:18px;padding:14px 16px;border-radius:12px;background:#FFF7DF;border:1px solid #F3D999;border-left:4px solid var(--accent);text-align:left;font-size:13.5px;color:#292524">
          <strong>⏱ Please note:</strong> Due to high volume, the video generation will take up to 24hrs once payment is confirmed.
        </div>
        <a id="done-pay-btn" href="#" class="btn btn-primary" hidden style="margin-top:20px">Proceed to Payment →</a>
      </div>

      <script>
        (function () {
          let step = 0;
          let selectedProdId = <?= (int)$initProdId ?>;
          let selectedProdName = '';
          let selectedProdPrice = '';
          let children = [{ name: '', age: '', note: '' }];
          let files = [];

          const cards = document.querySelectorAll('[data-prod-card]');
          function syncProductUI() {
            cards.forEach(function (c) {
              const id = Number(c.getAttribute('data-prod-card'));
              const active = id === selectedProdId;
              c.style.borderColor = active ? 'var(--accent)' : 'var(--border)';
              c.style.background = active ? 'var(--accent-soft)' : 'var(--surface)';
              if (active) {
                selectedProdName = c.getAttribute('data-prod-name') || '';
                selectedProdPrice = c.getAttribute('data-prod-price') || '';
              }
            });
          }
          cards.forEach(c => c.addEventListener('click', () => { selectedProdId = Number(c.getAttribute('data-prod-card')); syncProductUI(); }));
          if (!selectedProdId && cards[0]) selectedProdId = Number(cards[0].getAttribute('data-prod-card'));
          syncProductUI();

          const childWrap = document.getElementById('children-list');
          function renderChildren() {
            childWrap.innerHTML = children.map((c, idx) => `
              <div style="border:1px solid var(--border);border-radius:12px;padding:16px;background:var(--bg)">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
                  <strong style="font-size:12px;color:var(--gold);text-transform:uppercase">Child #${idx+1}</strong>
                  ${children.length > 1 ? `<button type="button" data-rm-child="${idx}" style="background:none;border:0;color:var(--accent);font-size:12px;cursor:pointer">Remove</button>` : ''}
                </div>
                <div class="grid-2">
                  <div><label class="label">Child's first name *</label><input class="input" data-ch-f="name" data-ch-i="${idx}" value="${c.name.replace(/"/g,'&quot;')}" placeholder="e.g. Maya" /></div>
                  <div><label class="label">Age (optional)</label><input class="input" data-ch-f="age" data-ch-i="${idx}" value="${c.age.replace(/"/g,'&quot;')}" placeholder="e.g. 6" /></div>
                </div>
                <div style="margin-top:10px"><label class="label">Special note or achievement (optional)</label><input class="input" data-ch-f="note" data-ch-i="${idx}" value="${c.note.replace(/"/g,'&quot;')}" placeholder="e.g. Learned to swim" /></div>
              </div>`).join('');
            childWrap.querySelectorAll('[data-ch-f]').forEach(inp => inp.addEventListener('input', e => {
              children[Number(inp.getAttribute('data-ch-i'))][inp.getAttribute('data-ch-f')] = e.target.value;
            }));
            childWrap.querySelectorAll('[data-rm-child]').forEach(btn => btn.addEventListener('click', () => {
              children.splice(Number(btn.getAttribute('data-rm-child')), 1); renderChildren();
            }));
            document.getElementById('add-child-btn').hidden = children.length >= 5;
          }
          renderChildren();
          document.getElementById('add-child-btn').addEventListener('click', () => {
            if (children.length < 5) { children.push({ name: '', age: '', note: '' }); renderChildren(); }
          });

          const photoInput = document.getElementById('ord-photos');
          const previews = document.getElementById('photo-previews');
          function renderPhotos() {
            document.getElementById('photo-count-lbl').textContent = `Click to choose photos (${files.length}/6)`;
            previews.innerHTML = files.map((f, i) => `
              <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;position:relative;background:#fff">
                <img src="${URL.createObjectURL(f)}" alt="Preview" style="width:100%;aspect-ratio:1/1;object-fit:cover" />
                <button type="button" data-rm-ph="${i}" style="position:absolute;top:6px;right:6px;background:rgba(0,0,0,0.75);color:#fff;border:0;border-radius:50%;width:24px;height:24px;cursor:pointer">✕</button>
              </div>`).join('');
            previews.querySelectorAll('[data-rm-ph]').forEach(b => b.addEventListener('click', () => {
              files.splice(Number(b.getAttribute('data-rm-ph')), 1); renderPhotos();
            }));
          }
          photoInput.addEventListener('change', e => {
            showErr('');
            const incoming = Array.from(e.target.files || []);
            if (files.length + incoming.length > 6) { showErr('Maximum 6 photos allowed.'); return; }
            for (const f of incoming) {
              if (!['image/jpeg','image/png','image/webp','image/gif'].includes(f.type)) { showErr('Only JPG, PNG, WebP, or GIF allowed.'); return; }
              if (f.size > 5 * 1024 * 1024) { showErr('Each photo must be under 5 MB.'); return; }
              files.push(f);
            }
            photoInput.value = ''; renderPhotos();
          });

          const errEl = document.getElementById('ord-err');
          function showErr(msg) { errEl.textContent = msg; errEl.hidden = !msg; }

          function renderStep() {
            showErr('');
            document.querySelectorAll('[data-step]').forEach(el => { el.hidden = Number(el.getAttribute('data-step')) !== step; });
            document.querySelectorAll('[data-dot]').forEach(dot => {
              const i = Number(dot.getAttribute('data-dot'));
              dot.style.background = i < step ? 'var(--accent)' : 'var(--surface)';
              dot.style.color = i < step ? 'var(--accent-contrast)' : (i === step ? 'var(--accent)' : 'var(--ink-muted)');
              dot.style.borderColor = i <= step ? 'var(--accent)' : 'var(--border)';
            });
            const backBtn = document.getElementById('ord-back');
            const nextBtn = document.getElementById('ord-next');
            const subBtn = document.getElementById('ord-submit');
            backBtn.hidden = step === 0;
            backBtn.style.display = step === 0 ? 'none' : '';
            nextBtn.hidden = step === 4;
            nextBtn.style.display = step === 4 ? 'none' : '';
            subBtn.hidden = step !== 4;
            subBtn.style.display = step !== 4 ? 'none' : '';
            if (step === 4) {
              const kids = children.filter(c => c.name.trim()).map(c => c.name + (c.age ? ` (age ${c.age})` : '')).join(', ');
              document.getElementById('ord-review').innerHTML = `
                <div><strong>Package:</strong> ${selectedProdName} (${selectedProdPrice})</div>
                <div><strong>Children:</strong> ${kids}</div>
                <div><strong>Photos:</strong> ${files.length} photo(s) (private fulfillment only — never publicly disclosed)</div>
                <div><strong>Parent:</strong> ${document.getElementById('ord-pname').value} (${document.getElementById('ord-pemail').value})</div>`;
            }
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }

          document.getElementById('ord-back').addEventListener('click', () => { step = Math.max(0, step - 1); renderStep(); });
          document.getElementById('ord-next').addEventListener('click', () => {
            if (step === 1 && !children.some(c => c.name.trim())) { showErr("Please enter at least one child's first name."); return; }
            if (step === 3) {
              if (!document.getElementById('ord-pname').value.trim()) { showErr('Please enter your name.'); return; }
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('ord-pemail').value.trim())) { showErr('Please enter a valid email.'); return; }
            }
            step = Math.min(4, step + 1); renderStep();
          });

          document.getElementById('ord-submit').addEventListener('click', async function () {
            this.disabled = true; this.textContent = 'Saving...'; showErr('');
            try {
              const fd = new FormData();
              fd.append('payload', JSON.stringify({
                productId: selectedProdId,
                children: children.filter(c => c.name.trim()),
                specialMessage: document.getElementById('ord-special').value.trim(),
                parentName: document.getElementById('ord-pname').value.trim(),
                parentEmail: document.getElementById('ord-pemail').value.trim(),
              }));
              files.forEach(f => fd.append('photos[]', f));
              const res = await fetch('/api/orders', { method: 'POST', body: fd });
              const data = await res.json();
              if (!res.ok) { showErr(data.error || 'Could not save order.'); this.disabled = false; this.textContent = 'Confirm & save order ✓'; return; }

              document.getElementById('order-wizard-root').hidden = true;
              const done = document.getElementById('ord-done'); done.hidden = false;
              document.getElementById('done-ref').textContent = data.orderNumber;
              if (data.checkoutUrl) {
                document.getElementById('done-msg').textContent = 'Your order is saved! Redirecting you to secure payment...';
                const payBtn = document.getElementById('done-pay-btn');
                payBtn.href = data.checkoutUrl; payBtn.hidden = false;
                setTimeout(() => { window.location.href = data.checkoutUrl; }, 1000);
              } else {
                document.getElementById('done-msg').textContent = 'Thank you! We have saved your personalization details and will email you payment instructions shortly.';
              }
            } catch (e) {
              showErr('Network error. Please try again.');
              this.disabled = false; this.textContent = 'Confirm & save order ✓';
            }
          });
          renderStep();
        })();
      </script>
    <?php endif; ?>
  </div>
</div>

<?php elseif ($view === 'letter'): ?>
<div class="section">
  <div class="container-sm">
    <div class="section-head" style="margin-bottom:32px">
      <h1 class="section-title">Write a Free Letter to Santa</h1>
      <p class="section-sub">Sit down together and send a joyful note straight to the North Pole workshop.</p>
    </div>

    <form id="letter-form" class="card" style="padding:28px">
      <div id="letter-err" class="alert alert-err" hidden></div>
      <div class="grid-2">
        <div><label class="label" for="lt-name">Child's name *</label><input id="lt-name" class="input" required placeholder="e.g. Leo" /></div>
        <div><label class="label" for="lt-age">Age (optional)</label><input id="lt-age" class="input" placeholder="e.g. 7" /></div>
      </div>
      <div style="margin-top:16px"><label class="label" for="lt-deed">Something kind you did this year</label><input id="lt-deed" class="input" placeholder="e.g. Helped my sister with homework" /></div>
      <div style="margin-top:16px"><label class="label" for="lt-wish">Your Christmas wishes *</label><textarea id="lt-wish" class="textarea" rows="4" required placeholder="Dear Santa, this Christmas I am wishing for..."></textarea></div>
      <div style="margin-top:16px"><label class="label" for="lt-email">Parent email (optional, for a keepsake copy)</label><input id="lt-email" class="input" type="email" placeholder="parent@example.com" /></div>
      <button type="submit" class="btn btn-primary btn-full" style="margin-top:22px">✉ Send letter to the North Pole</button>
    </form>

    <div id="letter-done" class="card" hidden style="padding:36px;text-align:center">
      <div style="font-size:42px">🎅✨</div>
      <h2 class="section-title" style="font-size:26px">Off to the North Pole!</h2>
      <p id="letter-done-txt" style="margin-top:12px;font-size:14px;color:var(--ink-muted)"></p>
      <button type="button" id="letter-again" class="btn btn-secondary" style="margin-top:22px">Write another letter</button>
    </div>
  </div>
</div>
<script>
  document.getElementById('letter-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('letter-err'); err.hidden = true;
    const childName = document.getElementById('lt-name').value.trim();
    const res = await fetch('/api/letters', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        childName, age: document.getElementById('lt-age').value.trim(),
        goodDeed: document.getElementById('lt-deed').value.trim(),
        wishlist: document.getElementById('lt-wish').value.trim(),
        parentEmail: document.getElementById('lt-email').value.trim(),
      })
    });
    const d = await res.json();
    if (!res.ok) { err.textContent = d.error || 'Could not send letter.'; err.hidden = false; return; }
    this.hidden = true; this.reset();
    document.getElementById('letter-done').hidden = false;
    document.getElementById('letter-done-txt').textContent = `Dear ${childName} — Santa's workshop has received your letter safely. Keep being kind and cheerful this season!`;
  });
  document.getElementById('letter-again').addEventListener('click', function () {
    document.getElementById('letter-done').hidden = true;
    document.getElementById('letter-form').hidden = false;
  });
</script>

<?php elseif ($view === 'certificate'):
  $certLogo = '/brand/santaroo-logo.png';
?>
<div class="section">
  <div class="container">
    <div class="section-head" style="margin-bottom:36px">
      <span class="eyebrow" style="background:#FFF3D6;color:#9A5B00">🏅 Free Christmas Keepsake</span>
      <h1 class="section-title">Official Nice List Certificate</h1>
      <p class="section-sub">Personalize and download a high-resolution, print-ready A4 PDF certificate stamped by Santa's North Pole Workshop.</p>
    </div>

    <div class="grid-2" style="align-items:start;grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <div class="card" style="padding:26px">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px">
          <img src="/brand/santaroo-icon.svg" alt="" style="height:26px;width:auto" />
          <div style="font-size:12px;font-weight:700;color:var(--gold);text-transform:uppercase;letter-spacing:0.08em">Instant Printable A4 PDF</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div><label class="label" for="cert-name">Child's full name *</label><input id="cert-name" class="input" placeholder="e.g. Maya Silva" maxlength="60" /></div>
          <div><label class="label" for="cert-year">Year</label><input id="cert-year" class="input" value="<?= gmdate('Y') ?>" maxlength="8" /></div>
          <div><label class="label" for="cert-note">Optional custom praise line</label><input id="cert-note" class="input" placeholder="e.g. For always sharing, smiling, and helping at home" maxlength="110" /></div>
          <button type="button" id="cert-download" class="btn btn-primary btn-full" style="margin-top:4px">⬇ Download Print-Ready PDF Certificate</button>
          <p style="font-size:12px;color:var(--ink-muted);text-align:center">Free forever · High-resolution A4 landscape · Ready to print or frame</p>
        </div>
      </div>

      <!-- Luxury Live Certificate Preview -->
      <div class="card" style="padding:14px;background:linear-gradient(135deg,#F3E6C8,#FAF7F2,#F3E6C8);box-shadow:var(--shadow-lg)">
        <div style="position:relative;border:6px solid #DD070F;border-radius:10px;background:radial-gradient(circle at 50% 35%,#FFFFFF 0%,#FFFDF7 62%,#FAF0DC 100%);padding:12px;overflow:hidden">
          <!-- Ornate inner gold frame -->
          <div style="position:relative;border:2px solid #D4A017;border-radius:6px;padding:24px 18px 20px;text-align:center;box-shadow:inset 0 0 0 4px #FFFDF8, inset 0 0 0 5px rgba(212,160,23,0.55)">
            <!-- Decorative corner ornaments -->
            <span aria-hidden="true" style="position:absolute;top:8px;left:10px;color:#D4A017;font-size:16px;line-height:1">✦</span>
            <span aria-hidden="true" style="position:absolute;top:8px;right:10px;color:#D4A017;font-size:16px;line-height:1">✦</span>
            <span aria-hidden="true" style="position:absolute;bottom:8px;left:10px;color:#D4A017;font-size:16px;line-height:1">✦</span>
            <span aria-hidden="true" style="position:absolute;bottom:8px;right:10px;color:#D4A017;font-size:16px;line-height:1">✦</span>

            <!-- Official Santaroo Logo -->
            <img src="<?= h($certLogo) ?>" alt="<?= h($siteName) ?>" style="height:44px;width:auto;margin:0 auto 10px;object-fit:contain" />

            <!-- Crimson & Gold Ribbon -->
            <div style="display:inline-block;background:linear-gradient(90deg,#B8050C,#DD070F,#B8050C);color:#FFF7DF;font-size:9px;font-weight:700;letter-spacing:0.14em;padding:5px 14px;border-radius:999px;border:1px solid #FCA100;text-transform:uppercase;white-space:nowrap">
              ★ North Pole Official Registry ★
            </div>

            <h2 class="font-display" style="font-size:25px;font-weight:800;color:#102C19;margin-top:12px;letter-spacing:-0.01em">
              Official Nice List Certificate
            </h2>

            <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin:10px auto 12px">
              <span style="height:1.5px;width:54px;background:linear-gradient(90deg,transparent,#D4A017)"></span>
              <span style="color:#DD070F;font-size:13px">❄</span>
              <span style="height:1.5px;width:54px;background:linear-gradient(90deg,#D4A017,transparent)"></span>
            </div>

            <p style="font-size:12px;text-transform:uppercase;letter-spacing:0.14em;color:#8A6518;font-weight:600">This Proudly Certifies That</p>
            <div id="cert-prev-name" class="font-display" style="font-size:32px;font-weight:800;color:#DD070F;margin-top:6px;line-height:1.15">Emma</div>
            <div style="height:2px;width:200px;background:linear-gradient(90deg,transparent,#D4A017,transparent);margin:8px auto 12px"></div>

            <p style="font-size:12.5px;color:#44403C;max-width:410px;margin:0 auto;line-height:1.55">
              has shown wonderful kindness, joy, and Christmas spirit throughout the year and is hereby awarded a place of honour on <strong>Santa Claus's Official Nice List</strong>.
            </p>
            <p id="cert-prev-note" style="font-size:12.5px;font-style:italic;font-weight:600;color:#102C19;margin-top:8px;background:#FFF7DF;padding:4px 12px;border-radius:999px;border:1px solid #F3D999;display:none" hidden></p>

            <!-- Signatures + Gold Embossed Seal -->
            <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin-top:20px;padding-top:14px;border-top:1px solid rgba(212,160,23,0.4)">
              <div>
                <div class="font-display" style="font-style:italic;font-weight:800;font-size:17px;color:#DD070F">Santa Claus</div>
                <div style="height:1px;width:90px;background:#D4A017;margin:4px auto"></div>
                <div style="font-size:9.5px;color:#57534E;text-transform:uppercase;letter-spacing:0.08em">North Pole Workshop</div>
              </div>

              <div style="width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#EE1C25,#B4050B);color:#FFF7DF;border:3px solid #FCA100;box-shadow:0 0 0 3px #DD070F, 0 4px 10px rgba(180,5,11,0.3);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;line-height:1.1">
                <span style="font-size:8px;letter-spacing:0.12em;color:#FFE28A">★ NICE ★</span>
                <span id="cert-prev-year" style="font-size:14px"><?= gmdate('Y') ?></span>
                <span style="font-size:7px;letter-spacing:0.1em;opacity:0.95">VERIFIED</span>
              </div>

              <div>
                <div class="font-display" style="font-size:13px;font-weight:700;color:#102C19">December <span id="cert-prev-year2"><?= gmdate('Y') ?></span></div>
                <div style="height:1px;width:90px;background:#D4A017;margin:4px auto"></div>
                <div style="font-size:9.5px;color:#57534E;text-transform:uppercase;letter-spacing:0.08em">Santaroo.com.au</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<script>
  (function () {
    const nameIn = document.getElementById('cert-name');
    const yearIn = document.getElementById('cert-year');
    const noteIn = document.getElementById('cert-note');
    const accent = <?= json_encode($accentColor) ?>;
    const logoSrc = <?= json_encode($certLogo) ?>;

    function sync() {
      document.getElementById('cert-prev-name').textContent = nameIn.value.trim() || 'Emma';
      const y = yearIn.value.trim() || String(new Date().getFullYear());
      document.getElementById('cert-prev-year').textContent = y;
      document.getElementById('cert-prev-year2').textContent = y;
      const n = noteIn.value.trim();
      const ne = document.getElementById('cert-prev-note');
      ne.textContent = n ? `“${n}”` : '';
      ne.hidden = !n;
      ne.style.display = n ? 'inline-block' : 'none';
    }
    [nameIn, yearIn, noteIn].forEach(el => el.addEventListener('input', sync));

    function loadImage(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    }

    function jpegBytesToPdfBlob(jpegUint8, imgW, imgH) {
      const pageW = 841.89, pageH = 595.28;
      const enc = new TextEncoder();
      const chunks = [];
      let offset = 0;
      const offsets = [];
      function pushStr(s) { const b = enc.encode(s); chunks.push(b); offset += b.length; }
      function pushBytes(b) { chunks.push(b); offset += b.length; }

      pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');
      offsets.push(offset); pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
      offsets.push(offset); pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
      offsets.push(offset); pushStr(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`);
      offsets.push(offset);
      pushStr(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegUint8.length} >>\nstream\n`);
      pushBytes(jpegUint8);
      pushStr('\nendstream\nendobj\n');
      const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets.push(offset); pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

      const xrefOffset = offset;
      pushStr(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
      for (const off of offsets) pushStr(String(off).padStart(10, '0') + ' 00000 n \n');
      pushStr(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
      return new Blob(chunks, { type: 'application/pdf' });
    }

    function drawCornerFlourish(ctx, x, y, dx, dy) {
      ctx.save();
      ctx.strokeStyle = '#D4A017';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + dy * 58);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dx * 58, y);
      ctx.stroke();
      ctx.fillStyle = '#DD070F';
      ctx.beginPath();
      ctx.arc(x + dx * 18, y + dy * 18, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#102C19';
      ctx.beginPath();
      ctx.arc(x + dx * 32, y + dy * 12, 4, 0, Math.PI * 2);
      ctx.arc(x + dx * 12, y + dy * 32, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawStarburstSeal(ctx, cx, cy, year) {
      ctx.save();
      // Scalloped gold outer starburst
      const spikes = 24, outerR = 82, innerR = 71;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / spikes;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const goldGrad = ctx.createLinearGradient(cx - 80, cy - 80, cx + 80, cy + 80);
      goldGrad.addColorStop(0, '#FFE082');
      goldGrad.addColorStop(0.5, '#D4A017');
      goldGrad.addColorStop(1, '#9A6B00');
      ctx.fillStyle = goldGrad;
      ctx.fill();

      // Crimson inner wax seal
      const redGrad = ctx.createRadialGradient(cx - 18, cy - 20, 10, cx, cy, 62);
      redGrad.addColorStop(0, '#F42A32');
      redGrad.addColorStop(1, '#A8040A');
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.fillStyle = redGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFE082';
      ctx.stroke();

      // Dashed inner ring
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,224,130,0.85)';
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE28A';
      ctx.font = '700 15px "Inter Variable", sans-serif';
      ctx.fillText('★ NICE LIST ★', cx, cy - 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px "Montserrat Variable", sans-serif';
      ctx.fillText(year, cx, cy + 14);
      ctx.fillStyle = '#FFE28A';
      ctx.font = '700 12px "Inter Variable", sans-serif';
      ctx.fillText('OFFICIAL SEAL', cx, cy + 36);
      ctx.restore();
    }

    document.getElementById('cert-download').addEventListener('click', async function () {
      const btn = this;
      btn.disabled = true;
      btn.textContent = 'Generating high-res PDF...';
      try {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const logoImg = await loadImage(logoSrc);
        const displayName = nameIn.value.trim() || 'Emma';
        const year = yearIn.value.trim() || String(new Date().getFullYear());
        const note = noteIn.value.trim();

        const W = 1754, H = 1240;
        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');

        // Rich warm parchment backdrop
        const bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 120, W / 2, H / 2, W * 0.65);
        bgGrad.addColorStop(0, '#FFFFFF');
        bgGrad.addColorStop(0.6, '#FFFDF7');
        bgGrad.addColorStop(1, '#F6E8CC');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Outer crimson & gold certificate frames
        ctx.strokeStyle = '#DD070F';
        ctx.lineWidth = 16;
        ctx.strokeRect(48, 48, W - 96, H - 96);

        ctx.strokeStyle = '#D4A017';
        ctx.lineWidth = 5;
        ctx.strokeRect(72, 72, W - 144, H - 144);

        ctx.strokeStyle = 'rgba(212,160,23,0.45)';
        ctx.lineWidth = 2;
        ctx.strokeRect(86, 86, W - 172, H - 172);

        // Corner decorative flourishes
        drawCornerFlourish(ctx, 108, 108, 1, 1);
        drawCornerFlourish(ctx, W - 108, 108, -1, 1);
        drawCornerFlourish(ctx, 108, H - 108, 1, -1);
        drawCornerFlourish(ctx, W - 108, H - 108, -1, -1);

        // Subtle decorative stars on sides
        ctx.fillStyle = 'rgba(212,160,23,0.35)';
        ctx.font = '700 28px sans-serif';
        ctx.textAlign = 'center';
        [280, 560, 860].forEach(sy => {
          ctx.fillText('✦', 142, sy);
          ctx.fillText('✦', W - 142, sy);
        });

        // Official Santaroo Logo centered at top
        if (logoImg) {
          const targetH = 104;
          const targetW = (logoImg.naturalWidth / logoImg.naturalHeight) * targetH;
          ctx.drawImage(logoImg, (W - targetW) / 2, 124, targetW, targetH);
        }

        // Crimson pill ribbon
        const ribW = 540, ribH = 44, ribX = (W - ribW) / 2, ribY = 252;
        const ribGrad = ctx.createLinearGradient(ribX, ribY, ribX + ribW, ribY);
        ribGrad.addColorStop(0, '#B0040B');
        ribGrad.addColorStop(0.5, '#DD070F');
        ribGrad.addColorStop(1, '#B0040B');
        ctx.fillStyle = ribGrad;
        ctx.beginPath();
        ctx.roundRect(ribX, ribY, ribW, ribH, 22);
        ctx.fill();
        ctx.strokeStyle = '#FCA100';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFF7DF';
        ctx.font = '700 18px "Inter Variable", sans-serif';
        ctx.fillText('★   NORTH POLE OFFICIAL REGISTRY   ★', W / 2, ribY + 29);

        // Main Title
        ctx.fillStyle = '#102C19';
        ctx.font = '800 68px "Montserrat Variable", sans-serif';
        ctx.fillText('Official Nice List Certificate', W / 2, 384);

        // Gold divider with center snowflake
        ctx.strokeStyle = '#D4A017';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(W / 2 - 220, 418); ctx.lineTo(W / 2 - 34, 418); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W / 2 + 34, 418); ctx.lineTo(W / 2 + 220, 418); ctx.stroke();
        ctx.fillStyle = '#DD070F';
        ctx.font = '700 28px sans-serif';
        ctx.fillText('❄', W / 2, 428);

        // Subtitle
        ctx.fillStyle = '#8A6518';
        ctx.font = '700 22px "Inter Variable", sans-serif';
        ctx.fillText('THIS PROUDLY CERTIFIES THAT', W / 2, 492);

        // Child Name (auto-scale for long names)
        let nameSize = 86;
        ctx.font = `800 ${nameSize}px "Montserrat Variable", sans-serif`;
        while (ctx.measureText(displayName).width > W - 360 && nameSize > 44) {
          nameSize -= 4;
          ctx.font = `800 ${nameSize}px "Montserrat Variable", sans-serif`;
        }
        ctx.fillStyle = accent || '#DD070F';
        ctx.fillText(displayName, W / 2, 594);

        // Gold name underline
        const ulGrad = ctx.createLinearGradient(W / 2 - 380, 622, W / 2 + 380, 622);
        ulGrad.addColorStop(0, 'rgba(212,160,23,0)');
        ulGrad.addColorStop(0.5, '#D4A017');
        ulGrad.addColorStop(1, 'rgba(212,160,23,0)');
        ctx.strokeStyle = ulGrad;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(W / 2 - 380, 622); ctx.lineTo(W / 2 + 380, 622); ctx.stroke();

        // Proclamation body
        ctx.fillStyle = '#44403C';
        ctx.font = '500 28px "Inter Variable", sans-serif';
        ctx.fillText('has shown wonderful kindness, joy, and Christmas spirit throughout the year', W / 2, 692);
        ctx.fillText("and is hereby awarded a place of honour on Santa Claus's Official Nice List.", W / 2, 736);

        // Optional custom praise pill
        if (note) {
          ctx.font = 'italic 600 28px "Montserrat Variable", sans-serif';
          const quoteTxt = `“${note}”`;
          const qw = Math.min(W - 340, ctx.measureText(quoteTxt).width + 72);
          ctx.fillStyle = '#FFF7DF';
          ctx.beginPath();
          ctx.roundRect((W - qw) / 2, 774, qw, 54, 27);
          ctx.fill();
          ctx.strokeStyle = '#E8C56E';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#102C19';
          ctx.fillText(quoteTxt, W / 2, 811);
        }

        // Bottom signature bar divider
        ctx.strokeStyle = 'rgba(212,160,23,0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(180, 886); ctx.lineTo(W - 180, 886); ctx.stroke();

        // Center Starburst Seal
        drawStarburstSeal(ctx, W / 2, 998, year);

        // Left Signature
        ctx.fillStyle = '#DD070F';
        ctx.font = 'italic 800 44px "Montserrat Variable", sans-serif';
        ctx.fillText('Santa Claus', 440, 996);
        ctx.strokeStyle = '#D4A017';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(290, 1018); ctx.lineTo(590, 1018); ctx.stroke();
        ctx.fillStyle = '#57534E';
        ctx.font = '600 19px "Inter Variable", sans-serif';
        ctx.fillText('CHIEF TOYMAKER · NORTH POLE WORKSHOP', 440, 1052);

        // Right Date & Brand
        ctx.fillStyle = '#102C19';
        ctx.font = '700 32px "Montserrat Variable", sans-serif';
        ctx.fillText('December ' + year, W - 440, 996);
        ctx.strokeStyle = '#D4A017';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(W - 590, 1018); ctx.lineTo(W - 290, 1018); ctx.stroke();
        ctx.fillStyle = '#57534E';
        ctx.font = '600 19px "Inter Variable", sans-serif';
        ctx.fillText('VERIFIED BY SANTAROO.COM.AU', W - 440, 1052);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
        const binStr = atob(dataUrl.split(',')[1]);
        const jpegBytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) jpegBytes[i] = binStr.charCodeAt(i);

        const pdfBlob = jpegBytesToPdfBlob(jpegBytes, W, H);
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'santaroo-nice-list-' + (displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'child') + '.pdf';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } finally {
        btn.disabled = false;
        btn.textContent = '⬇ Download Print-Ready PDF Certificate';
      }
    });
  })();
</script>

<?php elseif ($view === 'contact'): ?>
<div class="section">
  <div class="container-md">
    <div class="section-head" style="margin-bottom:36px">
      <h1 class="section-title">Get in touch</h1>
      <p class="section-sub">Questions about an order, pronunciation, or custom requests? Send us a message.</p>
    </div>

    <div class="grid-2" style="align-items:start">
      <div class="card" style="padding:24px">
        <h2 class="font-display" style="font-size:20px;font-weight:700"><?= h($siteName) ?></h2>
        <div style="margin-top:16px;font-size:14px;color:var(--ink-muted);display:flex;flex-direction:column;gap:10px">
          <?php if (!empty($settings['contact_email'])): ?><div>✉ <a href="mailto:<?= h($settings['contact_email']) ?>"><?= h($settings['contact_email']) ?></a></div><?php endif; ?>
          <?php if (!empty($settings['contact_phone'])): ?><div>☎ <?= h($settings['contact_phone']) ?></div><?php endif; ?>
          <?php if (!empty($settings['contact_address'])): ?><div>📍 <?= h($settings['contact_address']) ?></div><?php endif; ?>
        </div>
      </div>

      <form id="contact-form" class="card" style="padding:26px">
        <div id="ct-err" class="alert alert-err" hidden></div>
        <div id="ct-ok" class="alert alert-ok" hidden>Thank you! We've received your message and will reply soon.</div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div><label class="label" for="ct-name">Your name *</label><input id="ct-name" class="input" required /></div>
          <div><label class="label" for="ct-email">Your email *</label><input id="ct-email" class="input" type="email" required /></div>
          <div><label class="label" for="ct-sub">Subject</label><input id="ct-sub" class="input" /></div>
          <div><label class="label" for="ct-msg">Message *</label><textarea id="ct-msg" class="textarea" rows="4" required></textarea></div>
          <button type="submit" class="btn btn-primary">Send message</button>
        </div>
      </form>
    </div>
  </div>
</div>
<script>
  document.getElementById('contact-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('ct-err'), ok = document.getElementById('ct-ok');
    err.hidden = true; ok.hidden = true;
    const res = await fetch('/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('ct-name').value.trim(),
        email: document.getElementById('ct-email').value.trim(),
        subject: document.getElementById('ct-sub').value.trim(),
        message: document.getElementById('ct-msg').value.trim(),
      })
    });
    const d = await res.json();
    if (!res.ok) { err.textContent = d.error || 'Could not send message.'; err.hidden = false; return; }
    ok.hidden = false; this.reset();
  });
</script>

<?php elseif (in_array($view, ['privacy', 'refund', 'terms'], true)):
  $doc = $content['legal_' . $view];
  $isTemplate = str_contains((string)$doc['body'], '[TEMPLATE');
?>
<article class="section">
  <div class="container-sm">
    <div style="border-bottom:1px solid var(--border);padding-bottom:20px;margin-bottom:24px">
      <h1 class="section-title"><?= h($doc['title']) ?></h1>
      <?php if (!empty($doc['lastUpdated'])): ?><p style="font-size:12px;color:var(--ink-muted);margin-top:8px">Last updated: <?= h($doc['lastUpdated']) ?></p><?php endif; ?>
      <?php if ($isTemplate): ?>
        <div class="alert alert-warn" style="margin-top:16px;margin-bottom:0">
          Notice: This page contains placeholder template text marked <strong>[TEMPLATE — review with a lawyer]</strong>. Customize it in the Admin Panel and review with a lawyer before going live.
        </div>
      <?php endif; ?>
    </div>
    <div style="font-size:15px;color:var(--ink-muted);line-height:1.75;white-space:pre-line"><?= h($doc['body']) ?></div>
  </div>
</article>

<?php else: ?>
<div class="section" style="text-align:center">
  <div class="container-sm">
    <img src="/brand/santaroo-icon.svg" alt="" style="height:64px;margin:0 auto 18px" />
    <h1 class="section-title">Page not found</h1>
    <p class="section-sub">The page you are looking for doesn't exist or has been moved.</p>
    <a href="/" class="btn btn-primary" style="margin-top:24px">Return to homepage</a>
  </div>
</div>
<?php endif; ?>
