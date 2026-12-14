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
    $pageTitle = $content['seo'][$seoKey]['title'] ?? $settings['site_name'];
    $pageDescription = $content['seo'][$seoKey]['description'] ?? '';
    $view = $seoKey;
}

require __DIR__ . '/app/views/layout.php';
