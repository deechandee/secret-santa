<?php
declare(strict_types=1);

require_once __DIR__ . '/app/bootstrap.php';
require_once __DIR__ . '/app/mailer.php';
require_once __DIR__ . '/app/stripe.php';
require_once __DIR__ . '/app/api.php';

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = '/' . trim($uriPath, '/');
if ($path !== '/') {
    $path = rtrim($path, '/');
}
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

// Serve static assets cleanly under PHP built-in dev server too
if (php_sapi_name() === 'cli-server' && $path !== '/' && is_file(__DIR__ . $path)) {
    return false;
}

// Block direct access to app/ or data/ even under PHP built-in server
if (str_starts_with($path, '/app/') || str_starts_with($path, '/data/')) {
    http_response_code(403);
    exit('Forbidden');
}

// API routes
if (str_starts_with($path, '/api/')) {
    handle_api_request($path, $method);
}

// 1-Click Resume Stripe Payment Route (/pay-order?order=SR-...&sig=...)
if ($path === '/pay-order') {
    $pdo = db();
    $settings = get_settings();
    $siteName = (string)($settings['site_name'] ?? 'Santaroo');
    $orderNum = trim((string)($_GET['order'] ?? ''));
    $sig = trim((string)($_GET['sig'] ?? ''));
    if (!verify_order_pay_sig($orderNum, $sig)) {
        http_response_code(400);
        echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invalid Payment Link — ' . h($siteName) . '</title><link rel="stylesheet" href="/assets/styles.css"></head><body><div class="section" style="text-align:center"><div class="container-sm"><div class="card" style="padding:36px;max-width:500px;margin:40px auto"><img src="/brand/santaroo-logo.png" alt="' . h($siteName) . '" style="height:46px;margin:0 auto 16px"><h1 class="section-title" style="font-size:24px">Invalid payment link</h1><p style="font-size:14px;color:var(--ink-muted);margin-top:12px">This payment link is invalid or incomplete. Please start a fresh order or contact our team.</p><a href="/order" class="btn btn-primary" style="margin-top:20px">Go to Order Page</a></div></div></div></body></html>';
        exit;
    }

    $st = $pdo->prepare('SELECT * FROM orders WHERE order_number = ? LIMIT 1');
    $st->execute([$orderNum]);
    $ord = $st->fetch();
    if (!$ord) {
        http_response_code(404);
        header('Location: /order');
        exit;
    }

    // Check if already paid (locally or live on Stripe)
    if ($ord['payment_status'] !== 'paid' && !empty($ord['stripe_session_id'])) {
        if (check_stripe_session_paid((string)$ord['stripe_session_id']) === true) {
            $pdo->prepare("UPDATE orders SET payment_status = 'paid' WHERE id = ?")->execute([$ord['id']]);
            $ord['payment_status'] = 'paid';
        }
    }

    if ($ord['payment_status'] === 'paid') {
        header('Location: /order?paid=1&order=' . urlencode($orderNum));
        exit;
    }

    $kids = json_decode((string)$ord['children_json'], true) ?: [];
    $childNames = implode(', ', array_map(static fn($c) => (string)($c['name'] ?? ''), $kids)) ?: 'your family';
    $stripeRes = create_stripe_checkout_session([
        'order_number' => $orderNum,
        'product_name' => $ord['product_name'],
        'price' => $ord['price'],
        'currency' => $ord['currency'],
        'parent_email' => $ord['parent_email'],
    ], $childNames);

    if (!empty($stripeRes['enabled']) && !empty($stripeRes['ok']) && !empty($stripeRes['url'])) {
        $pdo->prepare("UPDATE orders SET payment_status = 'pending', stripe_session_id = ?, stripe_checkout_url = ? WHERE id = ?")
            ->execute([$stripeRes['id'], $stripeRes['url'], $ord['id']]);
        header('Location: ' . $stripeRes['url'], true, 302);
        exit;
    }

    $fallbackUrl = trim((string)($settings['checkout_url'] ?? ''));
    if ($fallbackUrl !== '' && preg_match('#^https?://#i', $fallbackUrl)) {
        header('Location: ' . $fallbackUrl, true, 302);
        exit;
    }

    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Complete Your Order — ' . h($siteName) . '</title><link rel="stylesheet" href="/assets/styles.css"></head><body><div class="section" style="text-align:center"><div class="container-sm"><div class="card" style="padding:36px;max-width:520px;margin:40px auto"><img src="/brand/santaroo-logo.png" alt="' . h($siteName) . '" style="height:46px;margin:0 auto 16px"><h1 class="section-title" style="font-size:24px">Order ' . h($orderNum) . ' — Waiting for Payment</h1><p style="font-size:14px;color:var(--ink-muted);margin-top:12px">Online card checkout is temporarily unavailable. Please reach out to our team with your order number and we will send your direct payment link right away!</p><a href="/contact" class="btn btn-primary" style="margin-top:20px">Contact Santaroo</a></div></div></div></body></html>';
    exit;
}

// Expiring 72-hour Video Delivery Page & Stream/Download (/video-download?token=...)
if ($path === '/video-download') {
    $pdo = db();
    cleanup_expired_deliveries($pdo);
    $token = preg_replace('/[^a-f0-9]/i', '', (string)($_GET['token'] ?? ''));
    $settings = get_settings();
    $siteName = (string)($settings['site_name'] ?? 'Santaroo');
    $ord = null;
    if ($token !== '') {
        $st = $pdo->prepare('SELECT * FROM orders WHERE delivery_token = ? LIMIT 1');
        $st->execute([$token]);
        $ord = $st->fetch() ?: null;
    }

    $expiresTs = ($ord && !empty($ord['delivery_expires_at'])) ? strtotime((string)$ord['delivery_expires_at']) : false;
    $isExpired = (!$ord || $expiresTs === false || time() > $expiresTs);
    $filePath = ($ord && !empty($ord['delivery_file'])) ? (DELIVERIES_DIR . '/' . basename((string)$ord['delivery_file'])) : '';

    if ($isExpired || !is_file($filePath)) {
        if ($filePath !== '' && is_file($filePath)) {
            @unlink($filePath);
        }
        http_response_code(410);
        echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Video Link Expired — ' . h($siteName) . '</title><link rel="stylesheet" href="/assets/styles.css"></head><body><div class="section" style="text-align:center"><div class="container-sm"><div class="card" style="padding:36px;max-width:520px;margin:40px auto"><img src="/brand/santaroo-logo.png" alt="' . h($siteName) . '" style="height:48px;margin:0 auto 18px"><div style="font-size:36px">⏰</div><h1 class="section-title" style="font-size:24px;margin-top:10px">This video link has expired</h1><p style="font-size:14px;color:var(--ink-muted);margin-top:12px">For your family\'s privacy, delivered Santaroo videos remain available for 72 hours and are automatically removed after expiry. Need a fresh link? Contact our workshop with your order number.</p><a href="/contact" class="btn btn-primary" style="margin-top:22px">Contact Santaroo</a></div></div></div></body></html>';
        exit;
    }

    // Stream / download actual video file with HTTP Range support
    if (($_GET['file'] ?? '') === '1') {
        $ext = strtolower(pathinfo($filePath, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'mov' => 'video/quicktime',
            'webm' => 'video/webm',
            'm4v' => 'video/x-m4v',
            default => 'video/mp4',
        };
        $size = (int)filesize($filePath);
        $dlName = preg_replace('/[^A-Za-z0-9_-]/', '', (string)$ord['order_number']) . '-santa-video.' . $ext;
        $forceDl = (($_GET['dl'] ?? '') === '1');
        header('Content-Type: ' . $mime);
        header('Accept-Ranges: bytes');
        header('Cache-Control: private, no-store');
        header('Content-Disposition: ' . ($forceDl ? 'attachment' : 'inline') . '; filename="' . $dlName . '"');

        $start = 0;
        $end = $size - 1;
        if (!empty($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'], $rm)) {
            if ($rm[1] !== '') $start = (int)$rm[1];
            if ($rm[2] !== '') $end = min($end, (int)$rm[2]);
            if ($start > $end || $start >= $size) {
                http_response_code(416);
                header("Content-Range: bytes */{$size}");
                exit;
            }
            http_response_code(206);
            header("Content-Range: bytes {$start}-{$end}/{$size}");
        }
        $length = $end - $start + 1;
        header('Content-Length: ' . (string)$length);
        $fp = fopen($filePath, 'rb');
        if ($fp) {
            fseek($fp, $start);
            $remaining = $length;
            while ($remaining > 0 && !feof($fp)) {
                $chunk = fread($fp, min(65536, $remaining));
                if ($chunk === false) break;
                echo $chunk;
                $remaining -= strlen($chunk);
            }
            fclose($fp);
        }
        exit;
    }

    // Branded Watch & Download landing page
    $hoursLeft = max(1, (int)ceil(($expiresTs - time()) / 3600));
    $kids = json_decode((string)$ord['children_json'], true) ?: [];
    $childNames = implode(', ', array_map(static fn($c) => (string)($c['name'] ?? ''), $kids));
    $streamUrl = '/video-download?token=' . urlencode($token) . '&file=1';
    $dlUrl = $streamUrl . '&dl=1';
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Your Santa Video — ' . h($siteName) . '</title><link rel="stylesheet" href="/assets/styles.css"></head><body><div class="section"><div class="container-sm"><div class="card" style="padding:28px;text-align:center"><img src="/brand/santaroo-logo.png" alt="' . h($siteName) . '" style="height:46px;margin:0 auto 14px"><span class="eyebrow" style="background:#FFF3D6;color:#9A5B00">🎅 Special North Pole Delivery</span><h1 class="section-title" style="font-size:26px;margin-top:10px">Your Santa Video for ' . h($childNames ?: 'Your Family') . '</h1><p style="font-size:13px;color:var(--ink-muted);margin-top:6px">Order Reference: <strong style="font-family:monospace">' . h((string)$ord['order_number']) . '</strong></p><div style="margin:20px auto;border-radius:14px;overflow:hidden;background:#000;border:1px solid var(--border)"><video controls playsinline preload="metadata" style="width:100%;max-height:520px;display:block" src="' . h($streamUrl) . '"></video></div><a href="' . h($dlUrl) . '" class="btn btn-primary" style="font-size:15px;padding:13px 28px">⬇ Download Video to Your Device</a><div class="alert alert-warn" style="margin-top:20px;margin-bottom:0;text-align:left"><strong>⏰ 72-Hour Validity Notice:</strong> For your family\'s privacy, this private link expires in approximately <strong>' . $hoursLeft . ' hour(s)</strong> (on ' . h(gmdate('D, j M Y · H:i', $expiresTs)) . ' UTC). Please download and save your video before it expires.</div></div></div></div></body></html>';
    exit;
}

// robots.txt
if ($path === '/robots.txt') {
    header('Content-Type: text/plain; charset=utf-8');
    $base = get_base_url();
    echo "User-Agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/\nDisallow: /api/admin/\n\nSitemap: {$base}/sitemap.xml\n";
    exit;
}

// sitemap.xml
if ($path === '/sitemap.xml') {
    header('Content-Type: application/xml; charset=utf-8');
    $base = get_base_url();
    $routes = ['/', '/order', '/letter', '/certificate', '/contact', '/privacy', '/refund', '/terms'];
    $now = gmdate('c');
    echo "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
    foreach ($routes as $r) {
        $loc = $base . ($r === '/' ? '/' : $r);
        echo "  <url><loc>" . h($loc) . "</loc><lastmod>{$now}</lastmod></url>\n";
    }
    echo "</urlset>\n";
    exit;
}

// Admin panel
if ($path === '/admin') {
    require __DIR__ . '/app/views/admin.php';
    exit;
}

// Public pages
$settings = get_settings();
$content = get_content_bundle();
$pdo = db();
// Throttled sweep (max once every 5 minutes) to auto-email unpaid orders after 15+ minutes
process_pending_payment_reminders($pdo, false);
$products = $pdo->query('SELECT * FROM products WHERE visible = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
$faqs = $pdo->query('SELECT * FROM faqs WHERE visible = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
$testimonials = $pdo->query('SELECT * FROM testimonials WHERE visible = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
$stats = $pdo->query('SELECT * FROM stats WHERE visible = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();

$seoKey = match ($path) {
    '/' => 'home',
    '/order' => 'order',
    '/letter' => 'letter',
    '/certificate' => 'certificate',
    '/contact' => 'contact',
    '/privacy' => 'privacy',
    '/refund' => 'refund',
    '/terms' => 'terms',
    default => null,
};

if ($seoKey === null) {
    http_response_code(404);
    $pageTitle = 'Page not found — ' . $settings['site_name'];
    $pageDescription = '';
    $view = '404';
} else {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
        record_site_visit($pdo, $path);
    }
    $pageTitle = $content['seo'][$seoKey]['title'] ?? $settings['site_name'];
    $pageDescription = $content['seo'][$seoKey]['description'] ?? '';
    $view = $seoKey;
}

require __DIR__ . '/app/views/layout.php';
