<?php
declare(strict_types=1);
$session = get_admin_session();
$settings = get_settings();
$accentVars = build_accent_css_vars((string)($settings['accent_color'] ?? '#DD070F'));
$siteName = (string)($settings['site_name'] ?? 'Santaroo');
$logoUrl = (string)($settings['logo_url'] ?: '/brand/santaroo-logo.svg');
?>
<!DOCTYPE html>
<html lang="en" style="<?= h($accentVars) ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Admin — <?= h($siteName) ?></title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/assets/styles.css" />
  <style>
    .admin-wrap { display: flex; min-height: 100vh; }
    .admin-side {
      width: 256px; background: var(--surface); border-right: 1px solid var(--border);
      display: flex; flex-direction: column; position: fixed; inset: 0 auto 0 0; z-index: 50;
      transform: translateX(-100%); transition: transform 0.2s;
    }
    .admin-side.open { transform: translateX(0); }
    .admin-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 45; display: none; }
    .admin-backdrop.open { display: block; }
    @media (min-width: 1024px) {
      .admin-side { position: static; transform: none !important; }
      .admin-backdrop { display: none !important; }
      .admin-menu-btn { display: none !important; }
    }
    .side-nav { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 4px; }
    .side-btn {
      width: 100%; text-align: left; padding: 10px 14px; border-radius: 10px; border: 0;
      background: transparent; color: var(--ink-muted); font-size: 14px; font-weight: 500; cursor: pointer;
    }
    .side-btn:hover { background: var(--surface-alt); color: var(--ink); }
    .side-btn.active { background: var(--accent); color: var(--accent-contrast); font-weight: 600; }
    .admin-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .admin-top {
      height: 64px; border-bottom: 1px solid var(--border); background: rgba(255,255,255,0.92);
      padding: 0 20px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 30;
    }
    .admin-body { width: 100%; max-width: 1120px; margin: 0 auto; padding: 24px 16px; }
    @media (min-width: 768px) { .admin-body { padding: 28px; } }
    .kpi-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
    .tbl-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; text-align: left; }
    th { background: var(--bg); padding: 12px 14px; font-size: 11px; text-transform: uppercase; color: var(--ink-muted); border-bottom: 1px solid var(--border); }
    td { padding: 12px 14px; border-bottom: 1px solid var(--border); vertical-align: top; }
    .toast-box { position: fixed; right: 16px; bottom: 16px; z-index: 60; display: flex; flex-direction: column; gap: 8px; max-width: 340px; }
    .toast { background: var(--surface); border: 1px solid var(--border); padding: 12px 16px; border-radius: 12px; font-size: 13px; box-shadow: var(--shadow-md); }
    .toast.err { background: #FEF2F2; border-color: #FCA5A5; color: #991B1B; }
    .pill { display: inline-block; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: capitalize; background: var(--surface-alt); }
    .chat-admin-grid { display: grid; gap: 16px; grid-template-columns: 1fr; align-items: start; }
    @media (min-width: 900px) { .chat-admin-grid { grid-template-columns: 320px 1fr; } }
  </style>
</head>
<body>
<?php if (!$session): ?>
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px">
    <div class="card" style="width:100%;max-width:420px;padding:32px;box-shadow:var(--shadow-md)">
      <div style="text-align:center">
        <img src="<?= h($logoUrl) ?>" alt="<?= h($siteName) ?>" style="height:44px;margin:0 auto" />
        <h1 class="font-display" style="font-size:24px;font-weight:700;margin-top:14px"><?= h($siteName) ?> Admin</h1>
        <p style="font-size:13px;color:var(--ink-muted);margin-top:4px">Sign in to manage orders, content, Stripe, and email.</p>
      </div>
      <div id="login-err" class="alert alert-err" hidden style="margin-top:18px"></div>
      <form id="login-form" autocomplete="off" style="margin-top:20px;display:flex;flex-direction:column;gap:14px">
        <div><label class="label" for="lg-email">Username or Email</label><input id="lg-email" name="admin_login_id" class="input" type="text" required autocomplete="off" autocapitalize="none" spellcheck="false" /></div>
        <div><label class="label" for="lg-pass">Password</label><input id="lg-pass" name="admin_login_pass" class="input" type="password" required autocomplete="current-password" /></div>
        <button type="submit" class="btn btn-primary btn-full" style="margin-top:6px">🔒 Sign in</button>
      </form>
    </div>
  </div>
  <script>
    document.getElementById('login-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      const err = document.getElementById('login-err'); err.hidden = true;
      const res = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: document.getElementById('lg-email').value, password: document.getElementById('lg-pass').value })
      });
      const d = await res.json();
      if (!res.ok) { err.textContent = d.error || 'Login failed.'; err.hidden = false; return; }
      location.reload();
    });
  </script>
<?php else: ?>
  <div class="admin-backdrop" id="side-bg"></div>
  <div class="admin-wrap">
    <aside class="admin-side" id="admin-side">
      <div style="height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;border-bottom:1px solid var(--border)">
        <img src="<?= h($logoUrl) ?>" alt="<?= h($siteName) ?>" style="height:32px;width:auto" />
        <button type="button" class="admin-menu-btn" id="close-side" style="background:none;border:0;font-size:18px;cursor:pointer">✕</button>
      </div>
      <nav class="side-nav" id="side-nav">
        <button type="button" class="side-btn active" data-tab="dashboard">📊 Dashboard</button>
        <button type="button" class="side-btn" data-tab="orders">🛍 Orders</button>
        <button type="button" class="side-btn" data-tab="chats" style="display:flex;align-items:center;justify-content:space-between;gap:6px"><span>💬 Santa &amp; Elves Chat</span><span id="chat-nav-badge" hidden style="background:#DD070F;color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px">0</span></button>
        <button type="button" class="side-btn" data-tab="content">📝 Content &amp; SEO</button>
        <button type="button" class="side-btn" data-tab="products">📦 Products &amp; Pricing</button>
        <button type="button" class="side-btn" data-tab="faqs">❓ FAQ Accordion</button>
        <button type="button" class="side-btn" data-tab="social">⭐ Reviews &amp; Stats</button>
        <button type="button" class="side-btn" data-tab="media">🖼 Media Library</button>
        <button type="button" class="side-btn" data-tab="payments">💳 Payments &amp; Email</button>
        <button type="button" class="side-btn" data-tab="settings">⚙ Site Settings</button>
        <button type="button" class="side-btn" data-tab="backups">↺ Backups &amp; Restore</button>
        <button type="button" class="side-btn" data-tab="inbox">✉ Messages &amp; Letters</button>
      </nav>
      <div style="padding:14px;border-top:1px solid var(--border)">
        <div style="font-size:12px;font-weight:600;overflow:hidden;text-overflow:ellipsis"><?= h($session['email']) ?></div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <a href="/" target="_blank" class="btn btn-secondary btn-sm" style="flex:1">View site ↗</a>
          <button type="button" id="logout-btn" class="btn btn-secondary btn-sm">Sign out</button>
        </div>
      </div>
    </aside>

    <div class="admin-main">
      <header class="admin-top">
        <div style="display:flex;align-items:center;gap:12px">
          <button type="button" class="menu-toggle admin-menu-btn" id="open-side" aria-label="Open menu">☰</button>
          <h1 id="tab-title" class="font-display" style="font-size:20px;font-weight:700">Dashboard</h1>
        </div>
        <a href="/" target="_blank" style="font-size:13px;color:var(--ink-muted)">Open public site ↗</a>
      </header>
      <main class="admin-body" id="admin-root">Loading...</main>
    </div>
  </div>
  <div class="toast-box" id="toast-box"></div>

  <script>
    (function () {
      const CSRF = <?= json_encode((string)$session['csrf_token']) ?>;
      const root = document.getElementById('admin-root');
      const side = document.getElementById('admin-side');
      const sideBg = document.getElementById('side-bg');
      let currentTab = 'dashboard';
      let chatPollTimer = null;
      let activeChatId = null;

      function updateChatBadge(n) {
        const b = document.getElementById('chat-nav-badge');
        if (!b) return;
        if (n > 0) { b.textContent = String(n); b.hidden = false; }
        else { b.hidden = true; }
      }

      function toast(msg, isErr) {
        const el = document.createElement('div');
        el.className = 'toast' + (isErr ? ' err' : '');
        el.textContent = msg;
        document.getElementById('toast-box').appendChild(el);
        setTimeout(() => el.remove(), 4000);
      }

      async function api(url, opts = {}) {
        const headers = new Headers(opts.headers || {});
        if (opts.method && !['GET','HEAD','OPTIONS'].includes(opts.method.toUpperCase())) {
          headers.set('X-CSRF-Token', CSRF);
        }
        const res = await fetch(url, { ...opts, headers });
        if (res.status === 401) { location.reload(); throw new Error('Unauthorized'); }
        const ct = res.headers.get('content-type') || '';
        const data = ct.includes('json') ? await res.json() : {};
        if (!res.ok) throw new Error(data.error || ('Request failed (' + res.status + ')'));
        return data;
      }

      function esc(s) {
        return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      }

      function closeSide() { side.classList.remove('open'); sideBg.classList.remove('open'); }
      document.getElementById('open-side').addEventListener('click', () => { side.classList.add('open'); sideBg.classList.add('open'); });
      document.getElementById('close-side').addEventListener('click', closeSide);
      sideBg.addEventListener('click', closeSide);
      document.getElementById('logout-btn').addEventListener('click', async () => { await api('/api/admin/logout', { method: 'POST' }); location.reload(); });

      document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
        currentTab = btn.getAttribute('data-tab');
        document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('tab-title').textContent = btn.textContent.replace(/^[^\w]+/, '').trim();
        closeSide();
        async function viewChats(keepSelected) {
        const listData = await api('/api/admin/chats');
        const chats = listData.chats || [];
        updateChatBadge(Number(listData.totalUnread || 0));
        if (!keepSelected && chats.length && !activeChatId) activeChatId = chats[0].id;
        if (activeChatId && !chats.some(c => c.id === activeChatId)) activeChatId = chats[0]?.id || null;

        let thread = null;
        if (activeChatId) {
          thread = await api('/api/admin/chats/' + activeChatId);
          const remainingUnread = chats.reduce((sum, c) => sum + (c.id === activeChatId ? 0 : Number(c.unread_admin || 0)), 0);
          updateChatBadge(remainingUnread);
        }

        const listHtml = chats.length ? chats.map(c => {
          const isSel = c.id === activeChatId;
          const unread = Number(c.unread_admin || 0);
          return `<button type="button" data-chat-id="${c.id}" style="width:100%;text-align:left;padding:14px 16px;border:0;border-bottom:1px solid var(--border);background:${isSel ? 'var(--accent-soft)' : 'transparent'};cursor:pointer;display:block">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-size:13.5px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.visitor_name || c.visitor_email)}</strong>
              ${unread > 0 && !isSel ? `<span style="background:#DD070F;color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px">${unread}</span>` : `<span style="font-size:10px;color:var(--ink-muted)">${new Date(c.last_message_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>`}
            </div>
            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.visitor_email)} · 📞 ${esc(c.visitor_phone)}</div>
            <div style="font-size:12px;color:#44403C;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.last_message || '')}</div>
          </button>`;
        }).join('') : '<div style="padding:28px 18px;text-align:center;color:var(--ink-muted);font-size:13px">No visitor chats yet. When someone opens "Chat with Santa &amp; Elves" on your website, it appears right here!</div>';

        let threadHtml = '<div style="padding:48px 20px;text-align:center;color:var(--ink-muted);font-size:14px">Select a chat on the left to reply as Santa &amp; Elves 🎅</div>';
        if (thread && thread.session) {
          const s = thread.session;
          const msgs = thread.messages || [];
          threadHtml = `
            <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#FFFDF9">
              <div>
                <div style="font-weight:700;font-size:15px">${esc(s.visitor_name)} <span class="pill" style="margin-left:6px;${s.status==='open'?'background:#ECFDF5;color:#166534':'background:#F3F4F6;color:#57534E'}">${esc(s.status)}</span></div>
                <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">
                  ✉ <a href="mailto:${esc(s.visitor_email)}" style="color:var(--accent);text-decoration:underline">${esc(s.visitor_email)}</a>
                  &nbsp;·&nbsp;
                  📞 <a href="tel:${esc(s.visitor_phone)}" style="color:var(--ink);font-weight:600;text-decoration:underline">${esc(s.visitor_phone)}</a>
                </div>
              </div>
              <div style="display:flex;gap:8px">
                <button type="button" id="ac-toggle-status" class="btn btn-secondary btn-sm">${s.status==='open'?'Close Chat':'Reopen Chat'}</button>
                <button type="button" id="ac-del" class="btn btn-secondary btn-sm" style="color:#B91C1C">Delete</button>
              </div>
            </div>
            <div id="ac-msgs" style="flex:1;overflow-y:auto;padding:18px;background:#FAF6EE;display:flex;flex-direction:column;gap:10px;min-height:300px;max-height:430px">
              ${msgs.map(m => {
                const isAdm = m.sender === 'admin';
                return `<div style="max-width:82%;align-self:${isAdm?'flex-end':'flex-start'};padding:10px 14px;border-radius:14px;font-size:13.5px;line-height:1.48;white-space:pre-wrap;${isAdm?'background:var(--accent);color:#fff;border-bottom-right-radius:4px':'background:#fff;color:#1C1917;border:1px solid #E7DFD3;border-bottom-left-radius:4px'}">
                  <div style="font-size:10px;font-weight:700;opacity:0.8;margin-bottom:3px">${isAdm?'🎅 Santa &amp; Elves (You)':'👤 ' + esc(s.visitor_name)}</div>
                  <div>${esc(m.body)}</div>
                  <div style="font-size:10px;opacity:0.7;margin-top:4px">${new Date(m.created_at).toLocaleString()}</div>
                </div>`;
              }).join('')}
            </div>
            <div style="padding:8px 14px;border-top:1px solid var(--border);background:#FFFDF9;display:flex;flex-wrap:wrap;gap:6px">
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Ho, ho, ho! 🎅 Thanks for reaching out — how can Santa's Elves help you today?">🎅 Greeting</button>
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Due to high holiday volume, video generation takes up to 24hrs after payment confirmation. Could you share your Order Reference so our Elves can check it right away?">⏱ 24hr Update</button>
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Your family photos stay 100% private and are never shared or saved publicly! Let us know if you need any help placing your order.">🔒 Privacy Note</button>
            </div>
            <form id="ac-reply-form" style="padding:12px 14px;border-top:1px solid var(--border);display:flex;gap:8px;background:#fff">
              <input id="ac-reply-input" class="input" type="text" placeholder="Type your reply as Santa & Elves..." autocomplete="off" style="flex:1" />
              <button type="submit" class="btn btn-primary btn-sm">Send as Santa 🎅</button>
            </form>`;
        }

        root.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">
            <div style="font-size:13px;color:var(--ink-muted)">Live visitor chats from the floating <strong>Chat with Santa &amp; Elves</strong> widget (auto-refreshes every 5s).</div>
            <button type="button" id="ac-refresh" class="btn btn-secondary btn-sm">↻ Refresh</button>
          </div>
          <div class="chat-admin-grid">
            <div class="card" style="overflow:hidden;max-height:600px;overflow-y:auto">
              <div style="padding:12px 16px;border-bottom:1px solid var(--border);font-weight:700;font-size:13px;background:var(--bg)">Conversations (${chats.length})</div>
              ${listHtml}
            </div>
            <div class="card" style="overflow:hidden;display:flex;flex-direction:column">
              ${threadHtml}
            </div>
          </div>`;

        const boxScroll = document.getElementById('ac-msgs');
        if (boxScroll) boxScroll.scrollTop = boxScroll.scrollHeight;

        document.getElementById('ac-refresh')?.addEventListener('click', () => viewChats(true));
        root.querySelectorAll('[data-chat-id]').forEach(btn => btn.addEventListener('click', () => {
          activeChatId = Number(btn.getAttribute('data-chat-id'));
          viewChats(true);
        }));
        root.querySelectorAll('[data-qreply]').forEach(btn => btn.addEventListener('click', () => {
          const inp = document.getElementById('ac-reply-input');
          if (inp) { inp.value = btn.getAttribute('data-qreply'); inp.focus(); }
        }));
        document.getElementById('ac-toggle-status')?.addEventListener('click', async () => {
          const next = thread.session.status === 'open' ? 'closed' : 'open';
          await api('/api/admin/chats/' + activeChatId, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
          toast('Chat marked ' + next);
          viewChats(true);
        });
        document.getElementById('ac-del')?.addEventListener('click', async () => {
          if (!confirm('Permanently delete this chat conversation?')) return;
          await api('/api/admin/chats/' + activeChatId, { method: 'DELETE' });
          toast('Chat deleted');
          activeChatId = null;
          viewChats(false);
        });
        document.getElementById('ac-reply-form')?.addEventListener('submit', async e => {
          e.preventDefault();
          const inp = document.getElementById('ac-reply-input');
          const txt = (inp.value || '').trim();
          if (!txt) return;
          inp.value = '';
          await api('/api/admin/chats/' + activeChatId + '/reply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: txt })
          });
          viewChats(true);
        });

        chatPollTimer = setInterval(async () => {
          if (currentTab !== 'chats') return;
          const inp = document.getElementById('ac-reply-input');
          if (inp && document.activeElement === inp && inp.value.trim() !== '') return;
          try { await viewChats(true); } catch (e) {}
        }, 5000);
      }

      renderTab();
      }));

      async function renderTab() {
        if (chatPollTimer) { clearInterval(chatPollTimer); chatPollTimer = null; }
        root.innerHTML = '<p style="font-size:14px;color:var(--ink-muted)">Loading...</p>';
        try {
          if (currentTab === 'dashboard') await viewDashboard();
          else if (currentTab === 'orders') await viewOrders();
          else if (currentTab === 'chats') await viewChats();
          else if (currentTab === 'content') await viewContent();
          else if (currentTab === 'products') await viewProducts();
          else if (currentTab === 'faqs') await viewFaqs();
          else if (currentTab === 'social') await viewSocial();
          else if (currentTab === 'media') await viewMedia();
          else if (currentTab === 'payments') await viewPayments();
          else if (currentTab === 'settings') await viewSettings();
          else if (currentTab === 'backups') await viewBackups();
          else if (currentTab === 'inbox') await viewInbox();
        } catch (e) { toast(e.message, true); }
      }

      async function viewDashboard() {
        const d = await api('/api/admin/dashboard');
        updateChatBadge(Number(d.unreadChats || 0));
        const rev = Object.entries(d.revenueByCurrency || {}).map(([c, a]) => `${c} ${Number(a).toFixed(2).replace(/\.00$/,'')}`).join(' · ') || 'A$0';
        const r = d.reach || { totalViews: 0, uniqueVisitors: 0, todayViews: 0, todayVisitors: 0, last7DaysViews: 0, last7DaysVisitors: 0, last30DaysViews: 0, last30DaysVisitors: 0, dailySeries: [], topPages: [], topSources: [] };
        const maxViews = Math.max(1, ...((r.dailySeries || []).map(x => x.views || 0)));
        const chartBars = (r.dailySeries || []).map(pt => {
          const vPct = Math.round(((pt.views || 0) / maxViews) * 100);
          const uPct = Math.round(((pt.visitors || 0) / maxViews) * 100);
          return `<div style="flex:1;min-width:16px;display:flex;flex-direction:column;align-items:center;gap:6px" title="${esc(pt.label)} (${esc(pt.date)}): ${pt.visitors} unique visitors · ${pt.views} page views">
            <div style="font-size:10px;font-weight:700;color:var(--ink-muted);height:14px">${pt.views > 0 ? pt.views : ''}</div>
            <div style="width:100%;max-width:28px;height:110px;background:var(--bg);border-radius:6px;display:flex;align-items:flex-end;justify-content:center;padding:2px;position:relative;overflow:hidden">
              <div style="width:100%;height:${Math.max(pt.views > 0 ? 6 : 0, vPct)}%;background:rgba(221,7,15,0.22);border-radius:4px;position:relative;display:flex;align-items:flex-end">
                <div style="width:100%;height:${pt.views > 0 ? Math.max(20, Math.round((uPct / Math.max(1, vPct)) * 100)) : 0}%;background:var(--accent);border-radius:4px"></div>
              </div>
            </div>
            <div style="font-size:10px;color:var(--ink-muted);white-space:nowrap">${esc(pt.label)}</div>
          </div>`;
        }).join('');
        const pageLabels = { '/': 'Home (/)', '/order': 'Order Page (/order)', '/certificate': 'Nice List Certificate', '/letter': 'Letter to Santa', '/contact': 'Contact Page', '/privacy': 'Privacy Policy', '/refund': 'Refund Policy', '/terms': 'Terms of Service' };
        root.innerHTML = `
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);margin-bottom:10px">📈 Site Reach &amp; Visitor Analytics</div>
          <div class="kpi-grid">
            <div class="card" style="padding:20px;border-top:3px solid var(--accent)"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Total Site Reach</div><div class="font-display" style="font-size:32px;font-weight:700;color:var(--accent);margin-top:8px">${r.uniqueVisitors.toLocaleString()}</div><div style="font-size:12px;color:var(--ink-muted)">Unique visitors · ${r.totalViews.toLocaleString()} total views</div></div>
            <div class="card" style="padding:20px;border-top:3px solid #257A05"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Today's Reach</div><div class="font-display" style="font-size:32px;font-weight:700;color:#102C19;margin-top:8px">${r.todayVisitors.toLocaleString()}</div><div style="font-size:12px;color:var(--ink-muted)">${r.todayViews.toLocaleString()} page views today</div></div>
            <div class="card" style="padding:20px;border-top:3px solid #FCA100"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Last 7 Days Reach</div><div class="font-display" style="font-size:32px;font-weight:700;color:#8A5200;margin-top:8px">${r.last7DaysVisitors.toLocaleString()}</div><div style="font-size:12px;color:var(--ink-muted)">${r.last7DaysViews.toLocaleString()} views in last 7 days</div></div>
            <div class="card" style="padding:20px;border-top:3px solid #1485B4"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Last 30 Days Reach</div><div class="font-display" style="font-size:32px;font-weight:700;color:#0E5E80;margin-top:8px">${r.last30DaysVisitors.toLocaleString()}</div><div style="font-size:12px;color:var(--ink-muted)">${r.last30DaysViews.toLocaleString()} views in last 30 days</div></div>
          </div>

          <div class="card" style="margin-top:16px;padding:20px">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px">
              <div>
                <div style="font-weight:700;font-size:14px">Daily Site Reach (Last 14 Days)</div>
                <div style="font-size:12px;color:var(--ink-muted)">Privacy-friendly server-side reach tracking (bots excluded · zero cookies required)</div>
              </div>
              <div style="display:flex;gap:14px;font-size:11px;color:var(--ink-muted)">
                <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:10px;height:10px;border-radius:3px;background:var(--accent);display:inline-block"></span>Unique Visitors</span>
                <span style="display:inline-flex;align-items:center;gap:5px"><span style="width:10px;height:10px;border-radius:3px;background:rgba(221,7,15,0.22);display:inline-block"></span>Page Views</span>
              </div>
            </div>
            <div style="display:flex;align-items:flex-end;gap:6px;overflow-x:auto;padding-bottom:4px">${chartBars}</div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:16px">
            <div class="card" style="overflow:hidden">
              <div style="padding:14px 18px;border-bottom:1px solid var(--border);font-weight:700;font-size:13px">Top Visited Pages (30d)</div>
              <div class="tbl-wrap"><table>
                <thead><tr><th>Page</th><th style="text-align:right">Visitors</th><th style="text-align:right">Views</th></tr></thead>
                <tbody>${(r.topPages || []).length ? r.topPages.map(p => `<tr><td><strong>${esc(pageLabels[p.path] || p.path)}</strong></td><td style="text-align:right">${p.visitors}</td><td style="text-align:right;font-weight:700">${p.views}</td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--ink-muted);padding:18px">Visits will appear here automatically as people open your site.</td></tr>'}</tbody>
              </table></div>
            </div>
            <div class="card" style="overflow:hidden">
              <div style="padding:14px 18px;border-bottom:1px solid var(--border);font-weight:700;font-size:13px">Top Traffic Sources (30d)</div>
              <div class="tbl-wrap"><table>
                <thead><tr><th>Source</th><th style="text-align:right">Visitors</th><th style="text-align:right">Views</th></tr></thead>
                <tbody>${(r.topSources || []).length ? r.topSources.map(s => `<tr><td><strong>${esc(s.source)}</strong></td><td style="text-align:right">${s.visitors}</td><td style="text-align:right;font-weight:700">${s.views}</td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--ink-muted);padding:18px">Referrer sources will appear here automatically.</td></tr>'}</tbody>
              </table></div>
            </div>
          </div>

          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);margin:26px 0 10px">🛍 Orders &amp; Store Overview</div>
          <div class="kpi-grid">
            <div class="card" style="padding:20px"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Total Orders</div><div class="font-display" style="font-size:32px;font-weight:700;margin-top:8px">${d.totalOrders}</div><div style="font-size:12px;color:var(--ink-muted)">${d.inProduction} in production · ${d.delivered} delivered</div></div>
            <div class="card" style="padding:20px"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">New Orders</div><div class="font-display" style="font-size:32px;font-weight:700;color:var(--accent);margin-top:8px">${d.newOrders}</div><div style="font-size:12px;color:var(--ink-muted)">Awaiting review</div></div>
            <div class="card" style="padding:20px"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Revenue Estimate</div><div class="font-display" style="font-size:32px;font-weight:700;margin-top:8px">${esc(rev)}</div><div style="font-size:12px;color:var(--ink-muted)">Excluding refunded</div></div>
            <div class="card" style="padding:20px"><div style="font-size:11px;color:var(--ink-muted);text-transform:uppercase">Inbox Activity</div><div class="font-display" style="font-size:32px;font-weight:700;margin-top:8px">${d.unreadMessages}</div><div style="font-size:12px;color:var(--ink-muted)">Unread messages · ${d.letterCount} Santa letters</div></div>
          </div>
          <div class="card" style="margin-top:20px;overflow:hidden">
            <div style="padding:16px 20px;border-bottom:1px solid var(--border);font-weight:700">Recent Orders</div>
            <div class="tbl-wrap"><table>
              <thead><tr><th>Order #</th><th>Parent</th><th>Package</th><th>Price</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>${d.recentOrders.length ? d.recentOrders.map(o => `<tr><td style="font-family:monospace;font-weight:700">${esc(o.order_number)}</td><td><strong>${esc(o.parent_name)}</strong><div style="font-size:11px;color:var(--ink-muted)">${esc(o.parent_email)}</div></td><td>${esc(o.product_name)}</td><td>${esc(o.currency)} ${o.price}</td><td><span class="pill">${esc(o.status.replace('_',' '))}</span></td><td>${new Date(o.created_at).toLocaleDateString()}</td></tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);padding:28px">No orders yet.</td></tr>'}</tbody>
            </table></div>
          </div>`;
      }

      async function viewOrders(search = '', status = 'all') {
        const qs = new URLSearchParams();
        if (search) qs.set('search', search);
        if (status !== 'all') qs.set('status', status);
        const d = await api('/api/admin/orders?' + qs.toString());
        const uploadMaxLabel = d.uploadMaxLabel || '32 MB';
        const zipSupported = !!d.zipSupported;
        const csvHref = '/api/admin/orders?format=csv' + (qs.toString() ? '&' + qs.toString() : '');
        root.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;margin-bottom:18px">
            <div style="display:flex;flex-wrap:wrap;gap:10px;flex:1">
              <input id="o-search" class="input" style="max-width:280px" placeholder="Search order #, name, email..." value="${esc(search)}" />
              <select id="o-status" class="select" style="width:auto">
                ${['all','new','in_production','delivered','refunded'].map(s => `<option value="${s}" ${s===status?'selected':''}>${s==='all'?'All statuses':s.replace('_',' ')}</option>`).join('')}
              </select>
              <button type="button" id="o-go" class="btn btn-secondary btn-sm">Filter</button>
            </div>
            <a href="${csvHref}" class="btn btn-secondary btn-sm">⬇ Export CSV</a>
          </div>
          <div class="card tbl-wrap"><table>
            <thead><tr><th>Order #</th><th>Parent</th><th>Package</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody>${d.orders.length ? d.orders.map(o => {
              const ph = JSON.parse(o.photos_meta_json || '[]').filter(x => x && x.storedName);
              return `<tr>
                <td style="font-family:monospace;font-weight:700">${esc(o.order_number)}</td>
                <td><strong>${esc(o.parent_name)}</strong><div style="font-size:11px;color:var(--ink-muted)">${esc(o.parent_email)}</div></td>
                <td>
                  ${esc(o.product_name)}
                  <div style="font-size:11px;color:var(--ink-muted)">${esc(o.currency)} ${o.price}${ph.length ? ` · 📷 ${ph.length} photo${ph.length>1?'s':''}` : ''}</div>
                </td>
                <td>
                  <span class="pill" style="${o.status==='delivered'?'background:#ECFDF5;color:#166534':''}">${esc(o.status.replace('_',' '))}</span>
                  ${o.payment_status === 'paid'
                    ? `<span class="pill" style="background:#ECFDF5;color:#166534">paid</span>`
                    : `<span class="pill" style="background:#FFF7DF;color:#9A5B00">${esc(o.payment_status || 'unpaid')}</span>`}
                  ${o.payment_reminder_sent_at ? `<div style="font-size:10px;color:var(--ink-muted);margin-top:3px">⏳ Reminder sent</div>` : ''}
                </td>
                <td>${new Date(o.created_at).toLocaleDateString()}</td>
                <td>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    <button type="button" class="btn btn-secondary btn-sm" data-inspect="${o.id}">Inspect</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-deliver="${o.id}" title="Deliver video & send 72h email">🎬 Deliver</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-email-client="${o.id}" title="Email client about missing details or updates">✉ Email Client</button>
                    ${o.payment_status !== 'paid' && o.status !== 'delivered' && o.status !== 'refunded' ? `<button type="button" class="btn btn-secondary btn-sm" data-pay-remind="${o.id}" style="border-color:#F3D999;color:#9A5B00" title="Send Waiting for Payment (Offer Ending Soon) email">⏳ Pay Reminder</button>` : ''}
                  </div>
                </td>
              </tr>`;
            }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);padding:28px">No matching orders.</td></tr>'}</tbody>
          </table></div>
          <div id="order-modal"></div>`;

        document.getElementById('o-go').addEventListener('click', () => viewOrders(document.getElementById('o-search').value.trim(), document.getElementById('o-status').value));

        function openEmailClientModal(o) {
          const kids = JSON.parse(o.children_json || '[]').map(k => k.name).join(', ');
          const presets = {
            photos: {
              subject: `Quick photo update needed for your Santaroo order (${o.order_number})`,
              body: `Hi ${o.parent_name},\n\nThank you for your Santaroo order (${o.order_number}) for ${kids || 'your child'}.\n\nTo make sure Santa's video looks amazing, could you please reply to this email with a clearer/brighter photo? Once we receive it, we will finish crafting your video right away.\n\nWarm holiday wishes,\nSantaroo Workshop`
            },
            details: {
              subject: `Quick question about your Santaroo order (${o.order_number})`,
              body: `Hi ${o.parent_name},\n\nWe are currently preparing your personalized Santa video (${o.order_number}) for ${kids || 'your child'}.\n\nCould you please confirm the following detail (e.g. name pronunciation / extra note) by replying directly to this email?\n\n[Write your question here]\n\nWarm holiday wishes,\nSantaroo Workshop`
            },
            custom: {
              subject: `Update regarding your Santaroo order (${o.order_number})`,
              body: `Hi ${o.parent_name},\n\n\n\nWarm holiday wishes,\nSantaroo Workshop`
            }
          };
          document.getElementById('order-modal').innerHTML = `
            <div style="position:fixed;inset:0;background:rgba(0,0,0,0.48);z-index:58;display:flex;align-items:center;justify-content:center;padding:16px">
              <div class="card" style="width:100%;max-width:560px;max-height:92dvh;display:flex;flex-direction:column;overflow:hidden;box-shadow:var(--shadow-lg)">
                <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
                  <div>
                    <strong>✉ Email Client — ${esc(o.order_number)}</strong>
                    <div style="font-size:12px;color:var(--ink-muted)">To: ${esc(o.parent_name)} &lt;${esc(o.parent_email)}&gt;</div>
                  </div>
                  <button type="button" id="em-close" style="width:36px;height:36px;border:0;background:none;font-size:18px;cursor:pointer">✕</button>
                </div>
                <div style="padding:18px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:12px">
                  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                    <span style="font-size:11px;font-weight:700;color:var(--ink-muted);text-transform:uppercase">Quick templates:</span>
                    <button type="button" class="btn btn-secondary btn-sm" data-preset="photos">Request clearer photos</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-preset="details">Missing details</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-preset="custom">Blank</button>
                  </div>
                  <div>
                    <label class="label" for="em-sub">Subject *</label>
                    <input id="em-sub" class="input" value="${esc(presets.details.subject)}" />
                  </div>
                  <div>
                    <label class="label" for="em-msg">Message *</label>
                    <textarea id="em-msg" class="textarea" rows="8">${esc(presets.details.body)}</textarea>
                  </div>
                  <p style="font-size:11.5px;color:var(--ink-muted)">Sent with the Santaroo logo from noreply@santaroo.com.au (Reply-To set to your contact email) and logged in internal notes.</p>
                </div>
                <div style="padding:14px 20px;border-top:1px solid var(--border);display:flex;justify-content:flex-end;gap:10px">
                  <button type="button" id="em-cancel" class="btn btn-secondary btn-sm">Cancel</button>
                  <button type="button" id="em-send" class="btn btn-primary btn-sm">✉ Send Email to Client</button>
                </div>
              </div>
            </div>`;
          const closeEm = () => { document.getElementById('order-modal').innerHTML = ''; };
          document.getElementById('em-close').onclick = closeEm;
          document.getElementById('em-cancel').onclick = closeEm;
          document.querySelectorAll('[data-preset]').forEach(pb => pb.addEventListener('click', () => {
            const p = presets[pb.getAttribute('data-preset')];
            if (!p) return;
            document.getElementById('em-sub').value = p.subject;
            document.getElementById('em-msg').value = p.body;
          }));
          document.getElementById('em-send').onclick = async function () {
            const btn = this;
            btn.disabled = true; btn.textContent = 'Sending...';
            try {
              await api('/api/admin/orders/' + o.id + '/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  subject: document.getElementById('em-sub').value.trim(),
                  message: document.getElementById('em-msg').value.trim(),
                }),
              });
              toast('Email sent to ' + o.parent_email);
              closeEm();
              viewOrders(search, status);
            } catch (err) {
              toast(err.message, true);
              btn.disabled = false; btn.textContent = '✉ Send Email to Client';
            }
          };
        }

        function openOrderDrawer(o, focusDeliver = false) {
          const kids = JSON.parse(o.children_json || '[]');
          const photos = JSON.parse(o.photos_meta_json || '[]');
          const downloadablePhotos = photos.filter(p => p && p.storedName);
          const initStatus = focusDeliver ? 'delivered' : o.status;
          const initMode = o.delivery_type === 'upload' ? 'upload' : 'link';

          document.getElementById('order-modal').innerHTML = `
            <div style="position:fixed;inset:0;background:rgba(0,0,0,0.48);z-index:55;display:flex;justify-content:flex-end">
              <div style="width:100%;max-width:580px;height:100dvh;background:var(--surface);display:flex;flex-direction:column;overflow:hidden">
                <div style="padding:16px 20px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px">
                  <div>
                    <strong style="font-family:monospace;font-size:15px">${esc(o.order_number)}</strong>
                    <div style="font-size:12px;color:var(--ink-muted)">${esc(o.parent_name)} · ${esc(o.parent_email)}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:8px">
                    <button type="button" id="m-email-client" class="btn btn-secondary btn-sm">✉ Email Client</button>
                    <button type="button" id="m-close" style="width:36px;height:36px;border:0;background:none;font-size:18px;cursor:pointer">✕</button>
                  </div>
                </div>
                <div style="padding:20px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:16px;font-size:13px">
                  <div class="card" style="padding:14px;background:var(--bg)">
                    <div><strong>Package:</strong> ${esc(o.product_name)} (${esc(o.currency)} ${o.price}) · <strong>Payment:</strong> <span class="pill" style="${o.payment_status==='paid'?'background:#ECFDF5;color:#166534':'background:#FFF7DF;color:#9A5B00'}">${esc(o.payment_status || 'unpaid')}</span></div>
                    ${o.payment_status !== 'paid' && o.status !== 'delivered' && o.status !== 'refunded' ? `
                      <div style="margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:10px;background:#FFF7DF;border:1px solid #F3D999">
                        <span style="font-size:12px;color:#8A5200">${o.payment_reminder_sent_at ? '⏳ Waiting-for-payment reminder sent ' + new Date(o.payment_reminder_sent_at).toLocaleString() : '⏳ Payment not processed yet'}</span>
                        <button type="button" id="m-pay-remind" class="btn btn-primary btn-sm" style="padding:6px 12px;font-size:12px">⏳ Send Waiting-for-Payment Email</button>
                      </div>
                    ` : ''}
                    <div style="margin-top:6px"><strong>Children:</strong><ul style="margin:4px 0 0 18px;padding:0">${kids.map(k => `<li>${esc(k.name)}${k.age ? ' (age '+esc(k.age)+')' : ''}${k.note ? ' — '+esc(k.note) : ''}</li>`).join('')}</ul></div>
                    ${o.special_message ? `<div style="margin-top:8px"><strong>Instructions:</strong><p style="margin-top:4px;white-space:pre-line">${esc(o.special_message)}</p></div>` : ''}
                  </div>

                  <!-- Private Uploaded Photos (Admin Downloadable) -->
                  <div class="card" style="padding:14px">
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
                      <strong>📷 Uploaded Family Photos (${downloadablePhotos.length})</strong>
                      ${downloadablePhotos.length ? `
                        <div style="display:flex;gap:6px;flex-wrap:wrap">
                          ${zipSupported ? `<a href="/api/admin/orders/${o.id}/photos-zip" class="btn btn-primary btn-sm">⬇ Download All (.zip)</a>` : ''}
                          <button type="button" id="m-del-photos" class="btn btn-secondary btn-sm" style="color:#B91C1C">🗑 Delete Photos</button>
                        </div>
                      ` : ''}
                    </div>
                    ${downloadablePhotos.length ? `
                      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">
                        ${photos.map((p, idx) => p && p.storedName ? `
                          <div style="border:1px solid var(--border);border-radius:10px;overflow:hidden;background:var(--bg)">
                            <a href="/api/admin/orders/${o.id}/photos/${idx}" target="_blank" rel="noopener">
                              <img src="/api/admin/orders/${o.id}/photos/${idx}" alt="${esc(p.originalName)}" style="width:100%;aspect-ratio:1/1;object-fit:cover" />
                            </a>
                            <div style="padding:8px;display:flex;flex-direction:column;gap:6px">
                              <div style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(p.originalName)}">${esc(p.originalName)}</div>
                              <a href="/api/admin/orders/${o.id}/photos/${idx}?download=1" class="btn btn-secondary btn-sm" style="padding:5px 8px;font-size:11px;width:100%">⬇ Download</a>
                            </div>
                          </div>
                        ` : '').join('')}
                      </div>
                    ` : `<p style="font-size:12px;color:var(--ink-muted)">${photos.length ? 'Photos for this order were already removed from the server.' : 'No photos were attached to this order.'}</p>`}
                  </div>

                  <!-- Status Selector -->
                  <div>
                    <label class="label" for="m-status">Order Status</label>
                    <select id="m-status" class="select">
                      ${['new','in_production','delivered','refunded'].map(s => `<option value="${s}" ${s===initStatus?'selected':''}>${s.replace('_',' ')}</option>`).join('')}
                    </select>
                  </div>

                  <!-- Video Delivery Panel (shown when Delivered is selected) -->
                  <div id="m-deliver-box" class="card" ${initStatus === 'delivered' ? '' : 'hidden'} style="padding:16px;background:#FFFDF7;border:2px solid #FCA100">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
                      <strong style="color:#9A1B1E">🎬 Deliver Santa Video (72-Hour Validity Email)</strong>
                    </div>

                    ${o.delivery_url ? `
                      <div class="alert alert-ok" style="margin-bottom:12px;font-size:12px">
                        <strong>Previously delivered (${esc(o.delivery_type || 'link')}):</strong><br/>
                        <a href="${esc(o.delivery_url)}" target="_blank" style="text-decoration:underline;word-break:break-all">${esc(o.delivery_url)}</a>
                        ${o.delivery_expires_at ? `<div style="margin-top:4px">72h expiry: ${new Date(o.delivery_expires_at).toLocaleString()}</div>` : ''}
                      </div>
                    ` : ''}

                    <p style="font-size:12px;color:var(--ink-muted);margin-bottom:12px">
                      Choose <strong>either</strong> Option 1 (upload video directly) <strong>or</strong> Option 2 (paste an external link). Saving will email the client with the Santaroo logo, video link, and a <strong>72-hour validity notice</strong>.
                    </p>

                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px">
                      <label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;cursor:pointer;background:#fff" id="lbl-mode-upload">
                        <input type="radio" name="m-deliv-mode" value="upload" ${initMode === 'upload' ? 'checked' : ''} />
                        <span><strong>Upload Video</strong></span>
                      </label>
                      <label style="display:flex;align-items:center;gap:8px;padding:10px 12px;border:1.5px solid var(--border);border-radius:10px;cursor:pointer;background:#fff" id="lbl-mode-link">
                        <input type="radio" name="m-deliv-mode" value="link" ${initMode !== 'upload' ? 'checked' : ''} />
                        <span><strong>External Link</strong></span>
                      </label>
                    </div>

                    <div id="m-pane-upload" ${initMode === 'upload' ? '' : 'hidden'} style="display:flex;flex-direction:column;gap:8px">
                      <label class="label" for="m-video-file">Select video file (MP4, MOV, WebM) *</label>
                      <input id="m-video-file" type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm,.m4v" class="input" style="padding:8px" />
                      <div style="font-size:11.5px;color:var(--ink-muted)">Server upload limit: <strong>${esc(uploadMaxLabel)}</strong>. Video auto-expires after 72 hours. For larger files, use External Link.</div>
                      <div id="m-upload-prog-wrap" hidden style="margin-top:4px">
                        <div style="height:8px;background:#E7DFD3;border-radius:999px;overflow:hidden"><div id="m-upload-prog" style="height:100%;width:0%;background:var(--accent);transition:width 0.15s"></div></div>
                        <div id="m-upload-pct" style="font-size:11px;color:var(--ink-muted);margin-top:4px">Uploading... 0%</div>
                      </div>
                    </div>

                    <div id="m-pane-link" ${initMode !== 'upload' ? '' : 'hidden'} style="display:flex;flex-direction:column;gap:8px">
                      <label class="label" for="m-video-url">External Video Link (Google Drive / Dropbox / Vimeo / etc.) *</label>
                      <input id="m-video-url" type="url" class="input" value="${esc(o.delivery_type === 'link' ? o.delivery_url : '')}" placeholder="https://drive.google.com/file/d/..." />
                      <div style="font-size:11.5px;color:var(--ink-muted)">The delivery email will include this link and clearly notify the parent that it is valid for 72 hours.</div>
                    </div>

                    <div style="margin-top:12px">
                      <label class="label" for="m-deliv-note">Optional personal note in delivery email</label>
                      <textarea id="m-deliv-note" class="textarea" rows="2" placeholder="e.g. Hope your family loves Santa's special surprise!"></textarea>
                    </div>
                  </div>

                  <div>
                    <label class="label" for="m-notes">Internal Notes</label>
                    <textarea id="m-notes" class="textarea" rows="3">${esc(o.internal_notes)}</textarea>
                  </div>
                </div>
                <div style="padding:14px 20px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:10px">
                  <button type="button" id="m-del" class="btn btn-sm" style="color:#B91C1C;background:none">Delete order</button>
                  <button type="button" id="m-save" class="btn btn-primary btn-sm">${initStatus === 'delivered' ? '🎬 Mark Delivered & Send 72h Email' : 'Save changes'}</button>
                </div>
              </div>
            </div>`;

          const statusEl = document.getElementById('m-status');
          const delivBox = document.getElementById('m-deliver-box');
          const saveBtn = document.getElementById('m-save');
          const paneUpload = document.getElementById('m-pane-upload');
          const paneLink = document.getElementById('m-pane-link');

          function syncDeliveryUI() {
            const isDeliv = statusEl.value === 'delivered';
            delivBox.hidden = !isDeliv;
            saveBtn.textContent = isDeliv ? '🎬 Mark Delivered & Send 72h Email' : 'Save changes';
            const mode = (document.querySelector('input[name="m-deliv-mode"]:checked') || {}).value || 'link';
            paneUpload.hidden = mode !== 'upload';
            paneLink.hidden = mode !== 'link';
            document.getElementById('lbl-mode-upload').style.borderColor = mode === 'upload' ? 'var(--accent)' : 'var(--border)';
            document.getElementById('lbl-mode-link').style.borderColor = mode === 'link' ? 'var(--accent)' : 'var(--border)';
          }
          statusEl.addEventListener('change', syncDeliveryUI);
          document.querySelectorAll('input[name="m-deliv-mode"]').forEach(r => r.addEventListener('change', syncDeliveryUI));
          syncDeliveryUI();

          document.getElementById('m-close').onclick = () => { document.getElementById('order-modal').innerHTML = ''; };
          document.getElementById('m-email-client').onclick = () => openEmailClientModal(o);
          const mPayBtn = document.getElementById('m-pay-remind');
          if (mPayBtn) {
            mPayBtn.onclick = async () => {
              mPayBtn.disabled = true; mPayBtn.textContent = 'Sending...';
              try {
                await api('/api/admin/orders/' + o.id + '/payment-reminder', { method: 'POST' });
                toast('Waiting-for-Payment (Offer Ending Soon) email sent to ' + o.parent_email);
                viewOrders(search, status);
              } catch (err) {
                toast(err.message, true);
                mPayBtn.disabled = false; mPayBtn.textContent = '⏳ Send Waiting-for-Payment Email';
              }
            };
          }

          const delPhotosBtn = document.getElementById('m-del-photos');
          if (delPhotosBtn) {
            delPhotosBtn.onclick = async () => {
              if (!confirm('Permanently delete uploaded photos for this order from the server?')) return;
              await api('/api/admin/orders/' + o.id + '/photos', { method: 'DELETE' });
              toast('Order photos deleted from server');
              viewOrders(search, status);
            };
          }

          saveBtn.onclick = async () => {
            const nextStatus = statusEl.value;
            const notesVal = document.getElementById('m-notes').value;

            if (nextStatus === 'delivered') {
              const mode = (document.querySelector('input[name="m-deliv-mode"]:checked') || {}).value || 'link';
              const delivNote = document.getElementById('m-deliv-note').value.trim();

              if (mode === 'upload') {
                const fileInput = document.getElementById('m-video-file');
                const file = fileInput.files && fileInput.files[0];
                if (!file) {
                  toast('Please select a video file to upload, or switch to External Link.', true);
                  return;
                }
                saveBtn.disabled = true;
                saveBtn.textContent = 'Uploading & sending email...';
                const progWrap = document.getElementById('m-upload-prog-wrap');
                const progBar = document.getElementById('m-upload-prog');
                const progPct = document.getElementById('m-upload-pct');
                progWrap.hidden = false;

                try {
                  const fd = new FormData();
                  fd.append('deliveryMode', 'upload');
                  fd.append('video', file);
                  fd.append('deliveryNote', delivNote);
                  fd.append('internal_notes', notesVal);

                  const respData = await new Promise((resolve, reject) => {
                    const xhr = new XMLHttpRequest();
                    xhr.open('POST', '/api/admin/orders/' + o.id + '/deliver');
                    xhr.setRequestHeader('X-CSRF-Token', CSRF);
                    xhr.upload.onprogress = (ev) => {
                      if (ev.lengthComputable) {
                        const pct = Math.round((ev.loaded / ev.total) * 100);
                        progBar.style.width = pct + '%';
                        progPct.textContent = 'Uploading... ' + pct + '%';
                      }
                    };
                    xhr.onload = () => {
                      let parsed = {};
                      try { parsed = JSON.parse(xhr.responseText || '{}'); } catch (_) {}
                      if (xhr.status >= 200 && xhr.status < 300) resolve(parsed);
                      else reject(new Error(parsed.error || ('Upload failed (HTTP ' + xhr.status + ')')));
                    };
                    xhr.onerror = () => reject(new Error('Network error while uploading video.'));
                    xhr.send(fd);
                  });
                  toast(respData.email && respData.email.sent
                    ? 'Video uploaded, order marked Delivered & 72h email sent!'
                    : 'Video uploaded & marked Delivered (check mail settings if email skipped).');
                  viewOrders(search, status);
                } catch (err) {
                  toast(err.message, true);
                  saveBtn.disabled = false;
                  saveBtn.textContent = '🎬 Mark Delivered & Send 72h Email';
                }
                return;
              } else {
                const extUrl = document.getElementById('m-video-url').value.trim();
                if (!extUrl) {
                  toast('Please enter the external video URL (or switch to Upload Video).', true);
                  return;
                }
                saveBtn.disabled = true;
                saveBtn.textContent = 'Delivering & emailing...';
                try {
                  const respData = await api('/api/admin/orders/' + o.id + '/deliver', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      deliveryMode: 'link',
                      externalUrl: extUrl,
                      deliveryNote: delivNote,
                      internal_notes: notesVal,
                    }),
                  });
                  toast(respData.email && respData.email.sent
                    ? 'Order marked Delivered & 72h video email sent!'
                    : 'Order marked Delivered (check mail settings if email skipped).');
                  viewOrders(search, status);
                } catch (err) {
                  toast(err.message, true);
                  saveBtn.disabled = false;
                  saveBtn.textContent = '🎬 Mark Delivered & Send 72h Email';
                }
                return;
              }
            }

            await api('/api/admin/orders/' + o.id, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: nextStatus, internal_notes: notesVal }),
            });
            toast('Order updated');
            viewOrders(search, status);
          };

          document.getElementById('m-del').onclick = async () => {
            if (!confirm('Delete this order permanently (including any stored photos/video)?')) return;
            await api('/api/admin/orders/' + o.id, { method: 'DELETE' });
            toast('Order deleted');
            viewOrders(search, status);
          };
        }

        root.querySelectorAll('[data-inspect]').forEach(btn => btn.addEventListener('click', () => {
          const o = d.orders.find(x => String(x.id) === btn.getAttribute('data-inspect'));
          if (o) openOrderDrawer(o, false);
        }));
        root.querySelectorAll('[data-deliver]').forEach(btn => btn.addEventListener('click', () => {
          const o = d.orders.find(x => String(x.id) === btn.getAttribute('data-deliver'));
          if (o) openOrderDrawer(o, true);
        }));
        root.querySelectorAll('[data-email-client]').forEach(btn => btn.addEventListener('click', () => {
          const o = d.orders.find(x => String(x.id) === btn.getAttribute('data-email-client'));
          if (o) openEmailClientModal(o);
        }));
        root.querySelectorAll('[data-pay-remind]').forEach(btn => btn.addEventListener('click', async () => {
          const o = d.orders.find(x => String(x.id) === btn.getAttribute('data-pay-remind'));
          if (!o) return;
          if (!confirm(`Send "Waiting for Payment — Hurry Up! Offer Ending Soon" email to ${o.parent_email} for order ${o.order_number}?`)) return;
          btn.disabled = true; btn.textContent = 'Sending...';
          try {
            await api('/api/admin/orders/' + o.id + '/payment-reminder', { method: 'POST' });
            toast('Waiting-for-Payment email sent to ' + o.parent_email);
            viewOrders(search, status);
          } catch (err) {
            toast(err.message, true);
            btn.disabled = false; btn.textContent = '⏳ Pay Reminder';
          }
        }));
      }

      async function viewContent() {
        const d = await api('/api/admin/content');
        const c = d.content;
        root.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:20px">
            <form class="card" style="padding:22px;display:flex;flex-direction:column;gap:12px" id="f-hero">
              <div style="display:flex;justify-content:space-between;align-items:center"><strong>Hero Section</strong><button class="btn btn-primary btn-sm">Save Hero</button></div>
              <div class="grid-2">
                <div><label class="label">Top Badge</label><input class="input" name="badge" value="${esc(c.hero.badge)}"/></div>
                <div><label class="label">Sample Card Label</label><input class="input" name="sampleLabel" value="${esc(c.hero.sampleLabel)}"/></div>
              </div>
              <div><label class="label">Headline</label><input class="input" name="headline" value="${esc(c.hero.headline)}"/></div>
              <div><label class="label">Subline</label><textarea class="textarea" rows="2" name="subline">${esc(c.hero.subline)}</textarea></div>
              <div class="grid-2">
                <div><label class="label">Primary CTA</label><input class="input" name="primaryCta" value="${esc(c.hero.primaryCta)}"/></div>
                <div><label class="label">Secondary CTA</label><input class="input" name="secondaryCta" value="${esc(c.hero.secondaryCta)}"/></div>
              </div>
              <input type="hidden" name="sampleCaption" value="${esc(c.hero.sampleCaption)}"/>
            </form>

            <form class="card" style="padding:22px;display:flex;flex-direction:column;gap:12px" id="f-ann">
              <div style="display:flex;justify-content:space-between;align-items:center"><strong>Announcement Bar</strong><button class="btn btn-primary btn-sm">Save Announcement</button></div>
              <div><label class="label">Banner Text</label><input class="input" name="text" value="${esc(c.announcement.text)}"/></div>
              <div class="grid-2">
                <div><label class="label">Link Label</label><input class="input" name="linkLabel" value="${esc(c.announcement.linkLabel)}"/></div>
                <div><label class="label">Link Path</label><input class="input" name="linkHref" value="${esc(c.announcement.linkHref)}"/></div>
              </div>
            </form>

            <form class="card" style="padding:22px;display:flex;flex-direction:column;gap:12px" id="f-seo">
              <div style="display:flex;justify-content:space-between;align-items:center"><strong>Homepage SEO Metadata</strong><button class="btn btn-primary btn-sm">Save SEO</button></div>
              <div><label class="label">Home Title</label><input class="input" id="seo-ht" value="${esc(c.seo.home.title)}"/></div>
              <div><label class="label">Home Meta Description</label><input class="input" id="seo-hd" value="${esc(c.seo.home.description)}"/></div>
            </form>

            ${['privacy','refund','terms'].map(k => `
              <form class="card" style="padding:22px;display:flex;flex-direction:column;gap:12px" data-legal="legal_${k}">
                <div style="display:flex;justify-content:space-between;align-items:center"><strong>${esc(c['legal_'+k].title)}</strong><button class="btn btn-primary btn-sm">Save Legal Page</button></div>
                <input class="input" name="title" value="${esc(c['legal_'+k].title)}"/>
                <input class="input" name="lastUpdated" value="${esc(c['legal_'+k].lastUpdated)}"/>
                <textarea class="textarea" rows="6" name="body" style="font-family:monospace;font-size:12px">${esc(c['legal_'+k].body)}</textarea>
              </form>`).join('')}
          </div>`;

        function bindSimple(id, key) {
          document.getElementById(id).addEventListener('submit', async e => {
            e.preventDefault();
            const fd = Object.fromEntries(new FormData(e.target).entries());
            await api('/api/admin/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sectionKey: key, data: fd }) });
            toast('Saved + backup created');
          });
        }
        bindSimple('f-hero', 'hero');
        bindSimple('f-ann', 'announcement');
        document.getElementById('f-seo').addEventListener('submit', async e => {
          e.preventDefault();
          c.seo.home = { title: document.getElementById('seo-ht').value, description: document.getElementById('seo-hd').value };
          await api('/api/admin/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sectionKey: 'seo', data: c.seo }) });
          toast('SEO saved + backup created');
        });
        root.querySelectorAll('[data-legal]').forEach(f => f.addEventListener('submit', async e => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          await api('/api/admin/content', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sectionKey: f.getAttribute('data-legal'), data: fd }) });
          toast('Legal text saved + backup created');
        }));
      }

      async function viewProducts() {
        const d = await api('/api/admin/content');
        root.innerHTML = `
          <div style="display:flex;justify-content:flex-end;margin-bottom:16px"><button id="add-prod" class="btn btn-primary btn-sm">+ Add product</button></div>
          <div style="display:flex;flex-direction:column;gap:16px">
            ${d.products.map(p => {
              const feats = JSON.parse(p.features_json || '[]').join('\n');
              return `<form class="card" style="padding:20px;display:flex;flex-direction:column;gap:12px" data-prod-form="${p.id}">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;align-items:center">
                  <strong>${esc(p.name)}</strong>
                  <div style="display:flex;gap:12px;align-items:center">
                    <label style="font-size:12px"><input type="checkbox" name="visible" ${p.visible?'checked':''}/> Visible</label>
                    <label style="font-size:12px"><input type="checkbox" name="featured" ${p.featured?'checked':''}/> Highlighted</label>
                    <button type="button" data-del-prod="${p.id}" style="background:none;border:0;color:#B91C1C;font-size:12px;cursor:pointer">Delete</button>
                    <button class="btn btn-primary btn-sm">Save</button>
                  </div>
                </div>
                <div class="grid-4" style="margin-top:0">
                  <div><label class="label">Slug</label><input class="input" name="slug" value="${esc(p.slug)}"/></div>
                  <div><label class="label">Price</label><input class="input" type="number" step="0.01" name="price" value="${p.price}"/></div>
                  <div><label class="label">Currency</label><input class="input" name="currency" value="${esc(p.currency)}"/></div>
                  <div><label class="label">Badge</label><input class="input" name="badge" value="${esc(p.badge)}"/></div>
                </div>
                <div class="grid-2">
                  <div><label class="label">Name</label><input class="input" name="name" value="${esc(p.name)}"/></div>
                  <div><label class="label">Description</label><input class="input" name="description" value="${esc(p.description)}"/></div>
                </div>
                <div><label class="label">Features (one per line)</label><textarea class="textarea" rows="3" name="features">${esc(feats)}</textarea></div>
              </form>`;
            }).join('')}
          </div>`;

        document.getElementById('add-prod').onclick = async () => {
          await api('/api/admin/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: 'package-' + Date.now().toString().slice(-4), name: 'New Holiday Package', description: 'Describe package', price: 19, currency: 'AUD', visible: true, features: ['HD digital delivery'] }) });
          toast('Product added'); viewProducts();
        };
        root.querySelectorAll('[data-prod-form]').forEach(f => f.addEventListener('submit', async e => {
          e.preventDefault();
          const fd = new FormData(e.target);
          await api('/api/admin/products', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
            id: Number(f.getAttribute('data-prod-form')), slug: fd.get('slug'), name: fd.get('name'), description: fd.get('description'),
            badge: fd.get('badge'), price: Number(fd.get('price')), currency: fd.get('currency'),
            visible: f.querySelector('[name="visible"]').checked, featured: f.querySelector('[name="featured"]').checked,
            features: String(fd.get('features') || '').split('\n').map(s=>s.trim()).filter(Boolean),
          }) });
          toast('Product saved + backup created');
        }));
        root.querySelectorAll('[data-del-prod]').forEach(b => b.addEventListener('click', async () => {
          if (!confirm('Delete this product?')) return;
          await api('/api/admin/products?id=' + b.getAttribute('data-del-prod'), { method: 'DELETE' });
          toast('Product deleted'); viewProducts();
        }));
      }

      async function viewFaqs() {
        const d = await api('/api/admin/content');
        let list = d.faqs;
        let dragIdx = null;
        root.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
            <span style="font-size:12px;color:var(--ink-muted)">Drag FAQ cards to reorder.</span>
            <button id="add-faq" class="btn btn-primary btn-sm">+ Add FAQ</button>
          </div>
          <div id="faq-wrap" style="display:flex;flex-direction:column;gap:14px">
            ${list.map((f, idx) => `
              <form class="card" draggable="true" data-faq-idx="${idx}" data-faq-id="${f.id}" style="padding:18px;display:flex;flex-direction:column;gap:10px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong style="cursor:grab">☰ FAQ #${idx+1}</strong>
                  <div style="display:flex;gap:12px;align-items:center">
                    <label style="font-size:12px"><input type="checkbox" name="visible" ${f.visible?'checked':''}/> Visible</label>
                    <button type="button" data-del-faq="${f.id}" style="background:none;border:0;color:#B91C1C;font-size:12px;cursor:pointer">Delete</button>
                    <button class="btn btn-primary btn-sm">Save</button>
                  </div>
                </div>
                <input class="input" name="question" value="${esc(f.question)}"/>
                <textarea class="textarea" rows="2" name="answer">${esc(f.answer)}</textarea>
              </form>`).join('')}
          </div>`;

        document.getElementById('add-faq').onclick = async () => {
          await api('/api/admin/faqs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: 'New question?', answer: 'Clear answer here.' }) });
          toast('FAQ added'); viewFaqs();
        };
        root.querySelectorAll('[data-faq-id]').forEach(el => {
          el.addEventListener('dragstart', () => { dragIdx = Number(el.getAttribute('data-faq-idx')); });
          el.addEventListener('dragover', e => e.preventDefault());
          el.addEventListener('drop', async () => {
            const targetIdx = Number(el.getAttribute('data-faq-idx'));
            if (dragIdx === null || dragIdx === targetIdx) return;
            const [moved] = list.splice(dragIdx, 1); list.splice(targetIdx, 0, moved);
            await api('/api/admin/faqs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderedIds: list.map(x => x.id) }) });
            toast('FAQ order saved'); viewFaqs();
          });
          el.addEventListener('submit', async e => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await api('/api/admin/faqs', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(el.getAttribute('data-faq-id')), question: fd.get('question'), answer: fd.get('answer'), visible: el.querySelector('[name="visible"]').checked }) });
            toast('FAQ saved + backup created');
          });
        });
        root.querySelectorAll('[data-del-faq]').forEach(b => b.addEventListener('click', async () => {
          if (!confirm('Delete this FAQ?')) return;
          await api('/api/admin/faqs?id=' + b.getAttribute('data-del-faq'), { method: 'DELETE' });
          toast('FAQ deleted'); viewFaqs();
        }));
      }

      async function viewSocial() {
        const d = await api('/api/admin/content');
        root.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:24px">
            <div class="card" style="padding:20px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
                <div><strong>Testimonials</strong><div style="font-size:12px;color:var(--ink-muted)">Hidden on homepage until you add real written reviews (never share customer photos/videos).</div></div>
                <button id="add-rev" class="btn btn-primary btn-sm">+ Add review</button>
              </div>
              ${d.testimonials.length ? d.testimonials.map(t => `
                <form data-rev="${t.id}" style="border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px;display:flex;flex-direction:column;gap:10px">
                  <div class="grid-2"><input class="input" name="author_name" value="${esc(t.author_name)}"/><input class="input" name="author_location" value="${esc(t.author_location)}" placeholder="City"/></div>
                  <textarea class="textarea" rows="2" name="quote">${esc(t.quote)}</textarea>
                  <div style="display:flex;justify-content:space-between"><label style="font-size:12px"><input type="checkbox" name="visible" ${t.visible?'checked':''}/> Visible</label><div><button type="button" data-del-rev="${t.id}" class="btn btn-sm" style="color:#B91C1C;background:none">Delete</button><button class="btn btn-primary btn-sm">Save</button></div></div>
                </form>`).join('') : '<p style="font-size:13px;color:var(--ink-muted)">No reviews — section hidden on public site.</p>'}
            </div>
            <div class="card" style="padding:20px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
                <div><strong>Statistics Bar</strong><div style="font-size:12px;color:var(--ink-muted)">Hidden on homepage until you enter real verified figures.</div></div>
                <button id="add-stat" class="btn btn-primary btn-sm">+ Add stat</button>
              </div>
              ${d.stats.length ? d.stats.map(s => `
                <form data-stat="${s.id}" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px">
                  <input class="input" name="value" value="${esc(s.value)}" style="width:120px"/>
                  <input class="input" name="label" value="${esc(s.label)}" style="flex:1"/>
                  <label style="font-size:12px"><input type="checkbox" name="visible" ${s.visible?'checked':''}/> Visible</label>
                  <button type="button" data-del-stat="${s.id}" class="btn btn-sm" style="color:#B91C1C;background:none">Delete</button>
                  <button class="btn btn-primary btn-sm">Save</button>
                </form>`).join('') : '<p style="font-size:13px;color:var(--ink-muted)">No statistics — bar hidden on public site.</p>'}
            </div>
          </div>`;

        document.getElementById('add-rev').onclick = async () => { await api('/api/admin/testimonials', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ author_name: 'Parent', quote: 'Real written feedback here.', rating: 5 }) }); toast('Added'); viewSocial(); };
        document.getElementById('add-stat').onclick = async () => { await api('/api/admin/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: '100%', label: 'Private & Secure' }) }); toast('Added'); viewSocial(); };
        root.querySelectorAll('[data-rev]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target); await api('/api/admin/testimonials', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(f.getAttribute('data-rev')), author_name: fd.get('author_name'), author_location: fd.get('author_location'), quote: fd.get('quote'), rating: 5, visible: f.querySelector('[name="visible"]').checked }) }); toast('Saved'); });
        root.querySelectorAll('[data-del-rev]').forEach(b => b.onclick = async () => { await api('/api/admin/testimonials?id=' + b.getAttribute('data-del-rev'), { method: 'DELETE' }); viewSocial(); });
        root.querySelectorAll('[data-stat]').forEach(f => f.onsubmit = async e => { e.preventDefault(); const fd = new FormData(e.target); await api('/api/admin/stats', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(f.getAttribute('data-stat')), value: fd.get('value'), label: fd.get('label'), visible: f.querySelector('[name="visible"]').checked }) }); toast('Saved'); });
        root.querySelectorAll('[data-del-stat]').forEach(b => b.onclick = async () => { await api('/api/admin/stats?id=' + b.getAttribute('data-del-stat'), { method: 'DELETE' }); viewSocial(); });
      }

      async function viewMedia() {
        const d = await api('/api/admin/media');
        root.innerHTML = `
          <div class="card" style="padding:24px;text-align:center;margin-bottom:20px">
            <label class="btn btn-primary" style="cursor:pointer">⬆ Upload Image (max 5 MB)<input id="med-up" type="file" accept="image/*" style="display:none"/></label>
          </div>
          <div class="grid-4" style="margin-top:0">
            ${d.files.map(f => `<div class="card" style="overflow:hidden"><img src="${esc(f.url)}" alt="${esc(f.original_name)}" style="height:140px;width:100%;object-fit:contain;background:var(--bg);padding:8px"/><div style="padding:12px;font-size:12px"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600">${esc(f.original_name)}</div><div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn btn-secondary btn-sm" data-use-logo="${esc(f.url)}">Use as logo</button><button type="button" class="btn btn-sm" data-del-med="${f.id}" style="color:#B91C1C;background:none">Delete</button></div></div></div>`).join('')}
          </div>`;
        document.getElementById('med-up').onchange = async e => {
          const f = e.target.files[0]; if (!f) return;
          const fd = new FormData(); fd.append('file', f);
          await api('/api/admin/media', { method: 'POST', body: fd });
          toast('Image uploaded'); viewMedia();
        };
        root.querySelectorAll('[data-use-logo]').forEach(b => b.onclick = async () => {
          const cur = (await api('/api/admin/settings')).settings;
          cur.logo_url = b.getAttribute('data-use-logo');
          await api('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cur) });
          toast('Logo updated');
        });
        root.querySelectorAll('[data-del-med]').forEach(b => b.onclick = async () => {
          await api('/api/admin/media?id=' + b.getAttribute('data-del-med'), { method: 'DELETE' });
          toast('Deleted'); viewMedia();
        });
      }

      async function viewPayments() {
        const d = await api('/api/admin/integrations');
        const st = d.stripe, ml = d.mail;
        root.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:24px">
            <form id="stripe-form" class="card" style="padding:24px;display:flex;flex-direction:column;gap:16px">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--border);padding-bottom:14px">
                <div><strong style="font-size:17px">💳 Stripe Payment Gateway</strong><div style="font-size:12px;color:var(--ink-muted)">Enter your Stripe keys and enable Checkout. Secret keys are AES-256-GCM encrypted at rest.</div></div>
                <label class="pill" style="padding:8px 14px;cursor:pointer"><input type="checkbox" id="st-en" ${st.stripeEnabled?'checked':''}/> Enable Stripe Gateway</label>
              </div>
              <div class="grid-2">
                <div><label class="label">Publishable Key (pk_test_... or pk_live_...)</label><input id="st-pk" class="input" style="font-family:monospace;font-size:12px" value="${esc(st.stripePublishableKey)}" placeholder="pk_live_..."/></div>
                <div><label class="label">Secret Key (sk_test_... or sk_live_...)</label><input id="st-sk" type="password" class="input" style="font-family:monospace;font-size:12px" placeholder="${st.hasStripeSecretKey ? 'Saved ('+esc(st.stripeSecretKeyMasked)+') — enter to replace' : 'sk_live_...'}"/></div>
              </div>
              <div class="grid-2">
                <div><label class="label">Webhook Signing Secret (whsec_...)</label><input id="st-wh" type="password" class="input" style="font-family:monospace;font-size:12px" placeholder="${st.hasStripeWebhookSecret ? 'Saved ('+esc(st.stripeWebhookSecretMasked)+') — enter to replace' : 'whsec_...'}"/></div>
                <div><label class="label">Webhook Endpoint URL (paste into Stripe Dashboard)</label><input class="input" readonly value="${esc(st.webhookEndpointUrl)}" style="background:var(--bg);font-family:monospace;font-size:12px"/></div>
              </div>
              <div><label class="label">Fallback Static Payment Link URL (used when Stripe Gateway is disabled)</label><input id="st-fb" type="url" class="input" value="${esc(st.checkoutUrl)}" placeholder="https://buy.stripe.com/..."/></div>
              <div style="display:flex;flex-wrap:wrap;gap:10px">
                <button type="submit" class="btn btn-primary btn-sm">Save Stripe Settings</button>
                <button type="button" id="st-test" class="btn btn-secondary btn-sm">⚡ Test Stripe Connection</button>
              </div>
            </form>

            <form id="mail-form" class="card" style="padding:24px;display:flex;flex-direction:column;gap:16px">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--border);padding-bottom:14px">
                <div><strong style="font-size:17px">✉ Native PHP mail() Setup</strong><div style="font-size:12px;color:var(--ink-muted)">Sends directly via cPanel PHP mail() from <strong>${esc(ml.mailFromEmail)}</strong> (including zero-storage photo attachments).</div></div>
                <label class="pill" style="padding:8px 14px;cursor:pointer"><input type="checkbox" id="ml-en" ${ml.mailEnabled?'checked':''}/> Enable PHP Mail</label>
              </div>
              <div class="grid-3" style="margin-top:0">
                <div><label class="label">Sender Name</label><input id="ml-name" class="input" value="${esc(ml.mailFromName)}"/></div>
                <div><label class="label">Sender Email (From)</label><input id="ml-from" type="email" class="input" value="${esc(ml.mailFromEmail)}"/></div>
                <div><label class="label">Production / Admin Inbox</label><input id="ml-admin" type="email" class="input" value="${esc(ml.mailAdminEmail)}"/></div>
              </div>
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px">
                <button type="submit" class="btn btn-primary btn-sm">Save Email Settings</button>
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <input id="ml-test-to" type="email" class="input" style="width:230px" value="${esc(ml.mailAdminEmail)}" placeholder="test@example.com"/>
                  <button type="button" id="ml-test" class="btn btn-secondary btn-sm">Send Test Email</button>
                </div>
              </div>
            </form>
          </div>`;

        document.getElementById('stripe-form').onsubmit = async e => {
          e.preventDefault();
          await api('/api/admin/integrations', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
            stripeEnabled: document.getElementById('st-en').checked,
            stripePublishableKey: document.getElementById('st-pk').value.trim(),
            stripeSecretKey: document.getElementById('st-sk').value.trim(),
            stripeWebhookSecret: document.getElementById('st-wh').value.trim(),
            checkoutUrl: document.getElementById('st-fb').value.trim(),
          }) });
          toast('Stripe settings saved (encrypted)'); viewPayments();
        };
        document.getElementById('st-test').onclick = async () => {
          const r = await api('/api/admin/test-stripe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stripeSecretKey: document.getElementById('st-sk').value.trim() }) });
          toast('Stripe connected (' + r.mode + ')!');
        };
        document.getElementById('mail-form').onsubmit = async e => {
          e.preventDefault();
          await api('/api/admin/integrations', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
            mailEnabled: document.getElementById('ml-en').checked,
            mailFromName: document.getElementById('ml-name').value.trim(),
            mailFromEmail: document.getElementById('ml-from').value.trim(),
            mailAdminEmail: document.getElementById('ml-admin').value.trim(),
          }) });
          toast('Email settings saved'); viewPayments();
        };
        document.getElementById('ml-test').onclick = async () => {
          const r = await api('/api/admin/test-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: document.getElementById('ml-test-to').value.trim() }) });
          toast('Test email sent from ' + r.from);
        };
      }

      async function viewSettings() {
        const s = (await api('/api/admin/settings')).settings;
        root.innerHTML = `
          <form id="set-form" class="card" style="padding:24px;display:flex;flex-direction:column;gap:16px">
            <div class="grid-2">
              <div><label class="label">Site Name</label><input class="input" name="site_name" value="${esc(s.site_name)}"/></div>
              <div><label class="label">Logo URL</label><input class="input" name="logo_url" value="${esc(s.logo_url)}"/></div>
            </div>
            <div>
              <label class="label">Accent Color</label>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
                <input type="color" id="ac-pick" value="${esc(s.accent_color)}" style="width:48px;height:40px;border-radius:8px;border:1px solid var(--border)"/>
                <input class="input" id="ac-hex" name="accent_color" value="${esc(s.accent_color)}" style="width:120px;font-family:monospace"/>
                ${[['Santaroo Red','#DD070F'],['Bright Red','#EE1C25'],['Forest Green','#102C19'],['Deep Black','#000000']].map(([n,hx]) => `<button type="button" data-preset="${hx}" class="btn btn-secondary btn-sm">${n}</button>`).join('')}
              </div>
            </div>
            <div class="grid-2">
              <div><label class="label">Sample Video URL (YouTube / Vimeo / MP4)</label><input class="input" name="sample_video_url" value="${esc(s.sample_video_url)}"/></div>
              <div><label class="label">Countdown Deadline (ISO UTC)</label><input class="input" name="countdown_deadline" value="${esc(s.countdown_deadline)}"/></div>
              <div><label class="label">Analytics Measurement ID (G-...)</label><input class="input" name="analytics_id" value="${esc(s.analytics_id)}"/></div>
              <div><label class="label">Contact Email</label><input class="input" name="contact_email" value="${esc(s.contact_email)}"/></div>
              <div><label class="label">Contact Phone</label><input class="input" name="contact_phone" value="${esc(s.contact_phone)}"/></div>
              <div><label class="label">Contact Address</label><input class="input" name="contact_address" value="${esc(s.contact_address)}"/></div>
              <div><label class="label">Instagram URL</label><input class="input" name="social_instagram" value="${esc(s.social_instagram)}"/></div>
              <div><label class="label">Facebook URL</label><input class="input" name="social_facebook" value="${esc(s.social_facebook)}"/></div>
              <div><label class="label">YouTube URL</label><input class="input" name="social_youtube" value="${esc(s.social_youtube)}"/></div>
              <div><label class="label">TikTok URL</label><input class="input" name="social_tiktok" value="${esc(s.social_tiktok)}"/></div>
            </div>
            <label style="font-size:13px"><input type="checkbox" name="announcement_enabled" ${s.announcement_enabled?'checked':''}/> Show top announcement bar</label>
            <input type="hidden" name="checkout_url" value="${esc(s.checkout_url)}"/>
            <div><button class="btn btn-primary">Save Settings</button></div>
          </form>`;
        const pk = document.getElementById('ac-pick'), hx = document.getElementById('ac-hex');
        pk.oninput = () => hx.value = pk.value.toUpperCase();
        hx.oninput = () => { if (/^#[0-9a-fA-F]{6}$/.test(hx.value)) pk.value = hx.value; };
        root.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => { pk.value = hx.value = b.getAttribute('data-preset'); });
        document.getElementById('set-form').onsubmit = async e => {
          e.preventDefault();
          const fd = Object.fromEntries(new FormData(e.target).entries());
          fd.announcement_enabled = e.target.querySelector('[name="announcement_enabled"]').checked;
          await api('/api/admin/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fd) });
          toast('Settings saved + backup created'); location.reload();
        };
      }

      async function viewBackups() {
        const d = await api('/api/admin/backups');
        root.innerHTML = `<div class="card" style="overflow:hidden">
          ${d.backups.map((b, i) => `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:16px 20px;border-bottom:1px solid var(--border)">
            <div><strong>${esc(b.summary)}</strong> ${i===0?'<span class="pill" style="background:var(--accent-soft);color:var(--accent)">Latest</span>':''}<div style="font-size:12px;color:var(--ink-muted)">${new Date(b.created_at).toLocaleString()}</div></div>
            <button type="button" class="btn btn-secondary btn-sm" data-restore="${b.id}">↺ Restore</button>
          </div>`).join('')}
        </div>`;
        root.querySelectorAll('[data-restore]').forEach(b => b.onclick = async () => {
          if (!confirm('Restore this content version? Current state will be backed up first.')) return;
          const r = await api('/api/admin/backups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ backupId: Number(b.getAttribute('data-restore')) }) });
          toast('Restored: ' + r.restoredSummary); viewBackups();
        });
      }

      async function viewInbox() {
        const d = await api('/api/admin/messages');
        root.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:24px">
            <div><h2 style="font-size:18px;margin-bottom:12px">Contact Messages (${d.messages.length})</h2>
              ${d.messages.length ? d.messages.map(m => `<div class="card" style="padding:18px;margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;gap:10px"><strong>${esc(m.subject || '(No subject)')}</strong><button type="button" class="btn btn-secondary btn-sm" data-read="${m.id}" data-cur="${m.is_read}">${m.is_read?'Mark unread':'Mark read'}</button></div>
                <div style="font-size:12px;color:var(--ink-muted)">${esc(m.name)} · ${esc(m.email)} · ${new Date(m.created_at).toLocaleString()}</div>
                <p style="font-size:14px;margin-top:8px;white-space:pre-line">${esc(m.message)}</p>
              </div>`).join('') : '<div class="card" style="padding:20px;color:var(--ink-muted)">No contact messages yet.</div>'}
            </div>
            <div><h2 style="font-size:18px;margin-bottom:12px">Free Letters to Santa (${d.letters.length})</h2>
              <div class="grid-2">${d.letters.length ? d.letters.map(l => `<div class="card" style="padding:18px;font-size:13px"><strong>${esc(l.child_name)} ${l.age?'(age '+esc(l.age)+')':''}</strong><p style="margin-top:6px">${esc(l.wishlist)}</p></div>`).join('') : '<div class="card" style="padding:20px;color:var(--ink-muted)">No letters yet.</div>'}</div>
            </div>
          </div>`;
        root.querySelectorAll('[data-read]').forEach(b => b.onclick = async () => {
          await api('/api/admin/messages', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: Number(b.getAttribute('data-read')), is_read: b.getAttribute('data-cur') !== '1' }) });
          viewInbox();
        });
      }

      async function viewChats(keepSelected) {
        const listData = await api('/api/admin/chats');
        const chats = listData.chats || [];
        updateChatBadge(Number(listData.totalUnread || 0));
        if (!keepSelected && chats.length && !activeChatId) activeChatId = chats[0].id;
        if (activeChatId && !chats.some(c => c.id === activeChatId)) activeChatId = chats[0]?.id || null;

        let thread = null;
        if (activeChatId) {
          thread = await api('/api/admin/chats/' + activeChatId);
          const remainingUnread = chats.reduce((sum, c) => sum + (c.id === activeChatId ? 0 : Number(c.unread_admin || 0)), 0);
          updateChatBadge(remainingUnread);
        }

        const listHtml = chats.length ? chats.map(c => {
          const isSel = c.id === activeChatId;
          const unread = Number(c.unread_admin || 0);
          return `<button type="button" data-chat-id="${c.id}" style="width:100%;text-align:left;padding:14px 16px;border:0;border-bottom:1px solid var(--border);background:${isSel ? 'var(--accent-soft)' : 'transparent'};cursor:pointer;display:block">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-size:13.5px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.visitor_name || c.visitor_email)}</strong>
              ${unread > 0 && !isSel ? `<span style="background:#DD070F;color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px">${unread}</span>` : `<span style="font-size:10px;color:var(--ink-muted)">${new Date(c.last_message_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span>`}
            </div>
            <div style="font-size:11.5px;color:var(--ink-muted);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.visitor_email)} · 📞 ${esc(c.visitor_phone)}</div>
            <div style="font-size:12px;color:#44403C;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.last_message || '')}</div>
          </button>`;
        }).join('') : '<div style="padding:28px 18px;text-align:center;color:var(--ink-muted);font-size:13px">No visitor chats yet. When someone opens "Chat with Santa &amp; Elves" on your website, it appears right here!</div>';

        let threadHtml = '<div style="padding:48px 20px;text-align:center;color:var(--ink-muted);font-size:14px">Select a chat on the left to reply as Santa &amp; Elves 🎅</div>';
        if (thread && thread.session) {
          const s = thread.session;
          const msgs = thread.messages || [];
          threadHtml = `
            <div style="padding:14px 18px;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#FFFDF9">
              <div>
                <div style="font-weight:700;font-size:15px">${esc(s.visitor_name)} <span class="pill" style="margin-left:6px;${s.status==='open'?'background:#ECFDF5;color:#166534':'background:#F3F4F6;color:#57534E'}">${esc(s.status)}</span></div>
                <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">
                  ✉ <a href="mailto:${esc(s.visitor_email)}" style="color:var(--accent);text-decoration:underline">${esc(s.visitor_email)}</a>
                  &nbsp;·&nbsp;
                  📞 <a href="tel:${esc(s.visitor_phone)}" style="color:var(--ink);font-weight:600;text-decoration:underline">${esc(s.visitor_phone)}</a>
                </div>
              </div>
              <div style="display:flex;gap:8px">
                <button type="button" id="ac-toggle-status" class="btn btn-secondary btn-sm">${s.status==='open'?'Close Chat':'Reopen Chat'}</button>
                <button type="button" id="ac-del" class="btn btn-secondary btn-sm" style="color:#B91C1C">Delete</button>
              </div>
            </div>
            <div id="ac-msgs" style="flex:1;overflow-y:auto;padding:18px;background:#FAF6EE;display:flex;flex-direction:column;gap:10px;min-height:300px;max-height:430px">
              ${msgs.map(m => {
                const isAdm = m.sender === 'admin';
                return `<div style="max-width:82%;align-self:${isAdm?'flex-end':'flex-start'};padding:10px 14px;border-radius:14px;font-size:13.5px;line-height:1.48;white-space:pre-wrap;${isAdm?'background:var(--accent);color:#fff;border-bottom-right-radius:4px':'background:#fff;color:#1C1917;border:1px solid #E7DFD3;border-bottom-left-radius:4px'}">
                  <div style="font-size:10px;font-weight:700;opacity:0.8;margin-bottom:3px">${isAdm?'🎅 Santa &amp; Elves (You)':'👤 ' + esc(s.visitor_name)}</div>
                  <div>${esc(m.body)}</div>
                  <div style="font-size:10px;opacity:0.7;margin-top:4px">${new Date(m.created_at).toLocaleString()}</div>
                </div>`;
              }).join('')}
            </div>
            <div style="padding:8px 14px;border-top:1px solid var(--border);background:#FFFDF9;display:flex;flex-wrap:wrap;gap:6px">
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Ho, ho, ho! 🎅 Thanks for reaching out — how can Santa's Elves help you today?">🎅 Greeting</button>
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Due to high holiday volume, video generation takes up to 24hrs after payment confirmation. Could you share your Order Reference so our Elves can check it right away?">⏱ 24hr Update</button>
              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;padding:4px 9px" data-qreply="Your family photos stay 100% private and are never shared or saved publicly! Let us know if you need any help placing your order.">🔒 Privacy Note</button>
            </div>
            <form id="ac-reply-form" style="padding:12px 14px;border-top:1px solid var(--border);display:flex;gap:8px;background:#fff">
              <input id="ac-reply-input" class="input" type="text" placeholder="Type your reply as Santa & Elves..." autocomplete="off" style="flex:1" />
              <button type="submit" class="btn btn-primary btn-sm">Send as Santa 🎅</button>
            </form>`;
        }

        root.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;flex-wrap:wrap;gap:8px">
            <div style="font-size:13px;color:var(--ink-muted)">Live visitor chats from the floating <strong>Chat with Santa &amp; Elves</strong> widget (auto-refreshes every 5s).</div>
            <button type="button" id="ac-refresh" class="btn btn-secondary btn-sm">↻ Refresh</button>
          </div>
          <div class="chat-admin-grid">
            <div class="card" style="overflow:hidden;max-height:600px;overflow-y:auto">
              <div style="padding:12px 16px;border-bottom:1px solid var(--border);font-weight:700;font-size:13px;background:var(--bg)">Conversations (${chats.length})</div>
              ${listHtml}
            </div>
            <div class="card" style="overflow:hidden;display:flex;flex-direction:column">
              ${threadHtml}
            </div>
          </div>`;

        const boxScroll = document.getElementById('ac-msgs');
        if (boxScroll) boxScroll.scrollTop = boxScroll.scrollHeight;

        document.getElementById('ac-refresh')?.addEventListener('click', () => viewChats(true));
        root.querySelectorAll('[data-chat-id]').forEach(btn => btn.addEventListener('click', () => {
          activeChatId = Number(btn.getAttribute('data-chat-id'));
          viewChats(true);
        }));
        root.querySelectorAll('[data-qreply]').forEach(btn => btn.addEventListener('click', () => {
          const inp = document.getElementById('ac-reply-input');
          if (inp) { inp.value = btn.getAttribute('data-qreply'); inp.focus(); }
        }));
        document.getElementById('ac-toggle-status')?.addEventListener('click', async () => {
          const next = thread.session.status === 'open' ? 'closed' : 'open';
          await api('/api/admin/chats/' + activeChatId, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: next }) });
          toast('Chat marked ' + next);
          viewChats(true);
        });
        document.getElementById('ac-del')?.addEventListener('click', async () => {
          if (!confirm('Permanently delete this chat conversation?')) return;
          await api('/api/admin/chats/' + activeChatId, { method: 'DELETE' });
          toast('Chat deleted');
          activeChatId = null;
          viewChats(false);
        });
        document.getElementById('ac-reply-form')?.addEventListener('submit', async e => {
          e.preventDefault();
          const inp = document.getElementById('ac-reply-input');
          const txt = (inp.value || '').trim();
          if (!txt) return;
          inp.value = '';
          await api('/api/admin/chats/' + activeChatId + '/reply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: txt })
          });
          viewChats(true);
        });

        chatPollTimer = setInterval(async () => {
          if (currentTab !== 'chats') return;
          const inp = document.getElementById('ac-reply-input');
          if (inp && document.activeElement === inp && inp.value.trim() !== '') return;
          try { await viewChats(true); } catch (e) {}
        }, 5000);
      }

      renderTab();
    })();
  </script>
<?php endif; ?>
</body>
</html>
