<?php
declare(strict_types=1);
/** @var string $view */
/** @var array $settings */
/** @var array $content */
/** @var array $products */
$siteName = (string)($settings['site_name'] ?? 'Santaroo');
$accentColor = (string)($settings['accent_color'] ?? '#DD070F');
?>

<?php if ($view === 'order'):
  $paidOrder = (($_GET['paid'] ?? '') === '1') ? trim((string)($_GET['order'] ?? '')) : '';
  $cancelledOrder = (($_GET['cancelled'] ?? '') === '1') ? trim((string)($_GET['order'] ?? '')) : '';
  $initProdId = (int)($_GET['product'] ?? ($products[0]['id'] ?? 0));
?>
<div class="section">
  <div class="container-md">
    <div class="section-head" style="margin-bottom:36px">
      <h1 class="section-title">Create your personalized Santa order</h1>
      <p class="section-sub">Follow the 5 quick steps below. Any photos shared are never saved on our servers.</p>
    </div>

    <?php if ($paidOrder): ?>
      <div class="card" style="padding:36px;text-align:center;max-width:560px;margin:0 auto">
        <div style="font-size:40px">🎉</div>
        <h2 class="section-title" style="font-size:26px">Payment Confirmed — Thank You!</h2>
        <p style="margin-top:14px;font-size:14px">Order Reference: <strong style="font-family:monospace"><?= h($paidOrder) ?></strong></p>
        <p style="margin-top:12px;font-size:14px;color:var(--ink-muted)">We have received your payment and sent a confirmation email. Santa's workshop will start crafting your video right away!</p>
      </div>
    <?php else: ?>
      <div id="order-wizard-root">
        <?php if ($cancelledOrder): ?>
          <div class="alert alert-warn">Payment for order <strong><?= h($cancelledOrder) ?></strong> was cancelled. You can place a new order below or contact us.</div>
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
              <?php foreach ($products as $p): ?>
                <button type="button" data-prod-card="<?= (int)$p['id'] ?>" data-prod-name="<?= h($p['name']) ?>" data-prod-price="<?= h(format_money((float)$p['price'], (string)$p['currency'])) ?>" class="card" style="padding:18px;text-align:left;cursor:pointer">
                  <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline">
                    <strong class="font-display" style="font-size:16px"><?= h($p['name']) ?></strong>
                    <strong class="font-display" style="font-size:17px;color:var(--accent)"><?= h(format_money((float)$p['price'], (string)$p['currency'])) ?></strong>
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
              JPG, PNG, or WebP up to 5 MB each. <strong>Zero-Storage Privacy Guarantee:</strong> Photos are never saved on our servers and never publicly disclosed — not even as testimonials.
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
            <button type="button" id="ord-back" class="btn btn-secondary" hidden>← Back</button>
            <button type="button" id="ord-next" class="btn btn-primary" style="margin-left:auto">Continue →</button>
            <button type="button" id="ord-submit" class="btn btn-primary" hidden style="margin-left:auto">Confirm &amp; save order ✓</button>
          </div>
        </div>
      </div>

      <div id="ord-done" class="card" hidden style="padding:36px;text-align:center;max-width:560px;margin:0 auto">
        <div style="font-size:40px">✅</div>
        <h2 class="section-title" style="font-size:26px">Your order has been received!</h2>
        <p style="margin-top:14px;font-size:14px">Order Reference: <strong id="done-ref" style="font-family:monospace"></strong></p>
        <p id="done-msg" style="margin-top:14px;font-size:14px;color:var(--ink-muted)"></p>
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
            document.getElementById('ord-back').hidden = step === 0;
            document.getElementById('ord-next').hidden = step === 4;
            document.getElementById('ord-submit').hidden = step !== 4;
            if (step === 4) {
              const kids = children.filter(c => c.name.trim()).map(c => c.name + (c.age ? ` (age ${c.age})` : '')).join(', ');
              document.getElementById('ord-review').innerHTML = `
                <div><strong>Package:</strong> ${selectedProdName} (${selectedProdPrice})</div>
                <div><strong>Children:</strong> ${kids}</div>
                <div><strong>Photos:</strong> ${files.length} photo(s) (forwarded privately, never saved on servers)</div>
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

<?php elseif ($view === 'certificate'): ?>
<div class="section">
  <div class="container">
    <div class="section-head" style="margin-bottom:36px">
      <h1 class="section-title">Free Official Nice List Certificate</h1>
      <p class="section-sub">Enter your child's name to preview and download a print-ready PDF certificate in seconds.</p>
    </div>

    <div class="grid-2" style="align-items:start">
      <div class="card" style="padding:26px">
        <div style="font-size:12px;font-weight:700;color:var(--gold);text-transform:uppercase;margin-bottom:16px">🏅 Instant Printable PDF</div>
        <div style="display:flex;flex-direction:column;gap:14px">
          <div><label class="label" for="cert-name">Child's full name *</label><input id="cert-name" class="input" placeholder="e.g. Maya Silva" /></div>
          <div><label class="label" for="cert-year">Year</label><input id="cert-year" class="input" value="<?= gmdate('Y') ?>" /></div>
          <div><label class="label" for="cert-note">Optional custom praise line</label><input id="cert-note" class="input" placeholder="e.g. For always sharing and helping" /></div>
          <button type="button" id="cert-download" class="btn btn-primary btn-full">⬇ Download PDF Certificate</button>
        </div>
      </div>

      <div class="card" style="padding:16px;background:var(--bg)">
        <div style="border:4px solid var(--accent);border-radius:10px;background:#fff;padding:20px;text-align:center">
          <div style="border:1px solid #FCA100;border-radius:6px;padding:24px 16px">
            <div style="font-size:10px;font-weight:700;letter-spacing:0.18em;color:var(--gold)">★ NORTH POLE DEPARTMENT OF HOLIDAY CHEER ★</div>
            <h2 class="font-display" style="font-size:26px;font-weight:700;color:var(--accent);margin-top:10px">Official Nice List Certificate</h2>
            <div style="height:1px;width:96px;background:#FCA100;margin:12px auto"></div>
            <p style="font-size:13px;color:var(--ink-muted)">This certifies that</p>
            <div id="cert-prev-name" class="font-display" style="font-size:32px;font-weight:700;margin-top:6px">Emma</div>
            <div style="height:1px;width:180px;background:var(--border);margin:8px auto"></div>
            <p style="font-size:13px;color:var(--ink-muted);max-width:380px;margin:10px auto">has demonstrated kindness, joy, and holiday spirit throughout the year and is officially recorded on Santa's Nice List.</p>
            <p id="cert-prev-note" style="font-size:13px;font-style:italic;color:var(--accent);margin-top:8px" hidden></p>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-around;align-items:center;gap:14px;margin-top:22px;padding-top:16px;border-top:1px solid var(--border)">
              <div><div class="font-display" style="font-style:italic;font-weight:700;color:var(--accent)">Santa Claus</div><div style="font-size:10px;color:var(--ink-muted)">North Pole Workshop</div></div>
              <div style="width:52px;height:52px;border-radius:50%;background:var(--accent);color:#fff;border:2px solid #FCA100;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:700;font-size:11px"><span id="cert-prev-year"><?= gmdate('Y') ?></span><span style="font-size:8px">SEAL</span></div>
              <div><div class="font-display" style="font-size:13px;font-weight:700">December <span id="cert-prev-year2"><?= gmdate('Y') ?></span></div><div style="font-size:10px;color:var(--ink-muted)"><?= h($siteName) ?></div></div>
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
    const siteName = <?= json_encode($siteName) ?>;
    const accent = <?= json_encode($accentColor) ?>;

    function sync() {
      document.getElementById('cert-prev-name').textContent = nameIn.value.trim() || 'Emma';
      const y = yearIn.value.trim() || String(new Date().getFullYear());
      document.getElementById('cert-prev-year').textContent = y;
      document.getElementById('cert-prev-year2').textContent = y;
      const n = noteIn.value.trim();
      const ne = document.getElementById('cert-prev-note');
      ne.textContent = n ? `“${n}”` : ''; ne.hidden = !n;
    }
    [nameIn, yearIn, noteIn].forEach(el => el.addEventListener('input', sync));

    // Minimal zero-dependency A4 Landscape PDF builder embedding high-res JPEG canvas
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

    document.getElementById('cert-download').addEventListener('click', async function () {
      const displayName = nameIn.value.trim() || 'Emma';
      const year = yearIn.value.trim() || String(new Date().getFullYear());
      const note = noteIn.value.trim();
      const W = 1754, H = 1240;
      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FAF7F2'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(72, 72, W - 144, H - 144);
      ctx.strokeStyle = accent; ctx.lineWidth = 8; ctx.strokeRect(72, 72, W - 144, H - 144);
      ctx.strokeStyle = '#FCA100'; ctx.lineWidth = 3; ctx.strokeRect(96, 96, W - 192, H - 192);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8A6518'; ctx.font = '700 24px "Inter Variable", sans-serif';
      ctx.fillText('★  NORTH POLE DEPARTMENT OF HOLIDAY CHEER  ★', W / 2, 220);
      ctx.fillStyle = accent; ctx.font = '700 70px "Montserrat Variable", sans-serif';
      ctx.fillText('Official Nice List Certificate', W / 2, 325);
      ctx.fillStyle = '#57534E'; ctx.font = '500 28px "Inter Variable", sans-serif';
      ctx.fillText('This certifies that', W / 2, 445);
      ctx.fillStyle = '#1C1917'; ctx.font = '700 84px "Montserrat Variable", sans-serif';
      ctx.fillText(displayName, W / 2, 565);
      ctx.strokeStyle = '#E7DFD3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W/2-360,600); ctx.lineTo(W/2+360,600); ctx.stroke();
      ctx.fillStyle = '#57534E'; ctx.font = '400 28px "Inter Variable", sans-serif';
      ctx.fillText("has demonstrated kindness, joy, and holiday spirit throughout the year", W / 2, 680);
      ctx.fillText("and is officially recorded on Santa's Nice List.", W / 2, 724);
      if (note) { ctx.fillStyle = accent; ctx.font = 'italic 600 30px "Montserrat Variable", sans-serif'; ctx.fillText(`“${note}”`, W / 2, 815); }
      ctx.beginPath(); ctx.arc(W/2, 980, 64, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = '#FCA100'; ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px "Montserrat Variable", sans-serif'; ctx.fillText(year, W/2, 976);
      ctx.font = '600 14px "Inter Variable", sans-serif'; ctx.fillText('OFFICIAL SEAL', W/2, 1004);
      ctx.fillStyle = accent; ctx.font = 'italic 700 34px "Montserrat Variable", sans-serif'; ctx.fillText('Santa Claus', 430, 1002);
      ctx.fillStyle = '#57534E'; ctx.font = '500 20px "Inter Variable", sans-serif'; ctx.fillText('North Pole Workshop', 430, 1045);
      ctx.fillStyle = '#1C1917'; ctx.font = '700 26px "Montserrat Variable", sans-serif'; ctx.fillText('December ' + year, W - 430, 1002);
      ctx.fillStyle = '#57534E'; ctx.font = '500 20px "Inter Variable", sans-serif'; ctx.fillText(siteName, W - 430, 1045);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      const binStr = atob(dataUrl.split(',')[1]);
      const jpegBytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) jpegBytes[i] = binStr.charCodeAt(i);

      const pdfBlob = jpegBytesToPdfBlob(jpegBytes, W, H);
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nice-list-certificate-' + (displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'child') + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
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
