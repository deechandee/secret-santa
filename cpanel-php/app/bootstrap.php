<?php
declare(strict_types=1);

define('APP_ROOT', dirname(__DIR__));
define('DATA_DIR', APP_ROOT . '/data');
define('ORDER_PHOTOS_DIR', DATA_DIR . '/order_photos');
define('DELIVERIES_DIR', DATA_DIR . '/deliveries');
define('UPLOADS_DIR', APP_ROOT . '/uploads');
define('DB_PATH', DATA_DIR . '/santaroo.sqlite');

// Optional local overrides file (config.php)
if (file_exists(APP_ROOT . '/config.php')) {
    require_once APP_ROOT . '/config.php';
}

if (!defined('SANTAROO_ADMIN_EMAIL')) {
    define('SANTAROO_ADMIN_EMAIL', getenv('ADMIN_EMAIL') ?: 'noreply@santaroo.com.au');
}
if (!defined('SANTAROO_ADMIN_USERNAME')) {
    define('SANTAROO_ADMIN_USERNAME', getenv('ADMIN_USERNAME') ?: 'admin');
}
if (!defined('SANTAROO_ADMIN_PASSWORD')) {
    define('SANTAROO_ADMIN_PASSWORD', getenv('ADMIN_PASSWORD') ?: '');
}
if (!defined('SANTAROO_APP_SECRET')) {
    define('SANTAROO_APP_SECRET', getenv('SESSION_SECRET') ?: hash('sha256', __DIR__ . php_uname()));
}

function get_base_url(): string {
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (int)($_SERVER['SERVER_PORT'] ?? 80) === 443;
    $scheme = $https ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'santaroo.com.au';
    return $scheme . '://' . $host;
}

function h(?string $val): string {
    return htmlspecialchars((string)$val, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function json_response(array $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_json_input(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function encrypt_secret(string $plain): string {
    $plain = trim($plain);
    if ($plain === '') return '';
    $key = hash('sha256', SANTAROO_APP_SECRET, true);
    $iv = random_bytes(12);
    $tag = '';
    $cipher = openssl_encrypt($plain, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    if ($cipher === false) return '';
    return 'v1:' . base64_encode($iv) . ':' . base64_encode($tag) . ':' . base64_encode($cipher);
}

function decrypt_secret(?string $stored): string {
    if (!$stored) return '';
    if (!str_starts_with($stored, 'v1:')) return $stored;
    $parts = explode(':', $stored);
    if (count($parts) !== 4) return '';
    $key = hash('sha256', SANTAROO_APP_SECRET, true);
    $iv = base64_decode($parts[1], true);
    $tag = base64_decode($parts[2], true);
    $cipher = base64_decode($parts[3], true);
    if ($iv === false || $tag === false || $cipher === false) return '';
    $plain = openssl_decrypt($cipher, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
    return $plain === false ? '' : $plain;
}

function mask_secret(?string $stored): string {
    $plain = decrypt_secret($stored);
    if ($plain === '') return '';
    if (strlen($plain) <= 8) return '••••••••';
    return substr($plain, 0, 7) . '••••' . substr($plain, -4);
}

function normalize_hex(?string $hex, string $fallback = '#DD070F'): string {
    $hex = trim((string)$hex);
    return preg_match('/^#[0-9a-fA-F]{6}$/', $hex) ? strtoupper($hex) : $fallback;
}

function build_accent_css_vars(string $accentHex): string {
    $base = normalize_hex($accentHex);
    $r = hexdec(substr($base, 1, 2));
    $g = hexdec(substr($base, 3, 2));
    $b = hexdec(substr($base, 5, 2));

    $hr = (int)max(0, min(255, round($r * 0.84)));
    $hg = (int)max(0, min(255, round($g * 0.84)));
    $hb = (int)max(0, min(255, round($b * 0.84)));
    $hover = sprintf('#%02X%02X%02X', $hr, $hg, $hb);

    $sr = (int)max(0, min(255, round($r * 0.1 + 250 * 0.9)));
    $sg = (int)max(0, min(255, round($g * 0.1 + 247 * 0.9)));
    $sb = (int)max(0, min(255, round($b * 0.1 + 242 * 0.9)));
    $soft = sprintf('#%02X%02X%02X', $sr, $sg, $sb);

    $toLin = static fn(int $c): float => ($c / 255 <= 0.03928) ? ($c / 255) / 12.92 : pow((($c / 255) + 0.055) / 1.055, 2.4);
    $lum = 0.2126 * $toLin($r) + 0.7152 * $toLin($g) + 0.0722 * $toLin($b);
    $contrast = $lum > 0.36 ? '#1C1917' : '#FFFFFF';

    return "--accent:{$base};--accent-hover:{$hover};--accent-soft:{$soft};--accent-contrast:{$contrast};";
}

function format_money(float $price, string $currency = 'AUD'): string {
    $sym = match (strtoupper($currency)) {
        'USD' => '$',
        'AUD' => 'A$',
        'GBP' => '£',
        'EUR' => '€',
        default => strtoupper($currency) . ' ',
    };
    $formatted = (fmod($price, 1.0) === 0.0) ? number_format($price, 0) : number_format($price, 2);
    return $sym . $formatted;
}

function get_flash_sale_state(array $settings): array {
    $pct = (int)($settings['flash_sale_percent'] ?? 0);
    if ($pct <= 0 || $pct >= 100) {
        return [
            'active' => false,
            'percent' => 0,
            'deadline' => trim((string)($settings['countdown_deadline'] ?? '')),
            'remainingSeconds' => 0,
        ];
    }

    $now = time();
    $deadline = trim((string)($settings['countdown_deadline'] ?? ''));
    $ts = $deadline !== '' ? strtotime($deadline) : false;

    // Evergreen 24-hour auto-roll: whenever the 24h window ends, automatically start the next 24h cycle
    if ($ts === false || $ts <= $now) {
        if ($ts !== false && $ts > 0) {
            $elapsed = $now - $ts;
            $nextTs = $now + (86400 - ($elapsed % 86400));
        } else {
            $nextTs = $now + 86400;
        }
        $deadline = gmdate('Y-m-d\TH:i:s\Z', $nextTs);
        $ts = $nextTs;
        try {
            db()->prepare("UPDATE site_settings SET countdown_deadline = ?, updated_at = ? WHERE id = 'singleton'")
                ->execute([$deadline, gmdate('c')]);
        } catch (Throwable $e) {
            // Non-fatal if DB is briefly busy
        }
    }

    $remaining = max(1, (int)($ts - $now));
    return [
        'active' => true,
        'percent' => $pct,
        'deadline' => $deadline,
        'remainingSeconds' => $remaining,
    ];
}

function calc_sale_price(float $basePrice, array $sale): array {
    if (!empty($sale['active']) && !empty($sale['percent'])) {
        $final = round($basePrice * (100 - (int)$sale['percent']) / 100, 2);
        return [
            'original' => $basePrice,
            'final' => $final,
            'saved' => round(max(0.0, $basePrice - $final), 2),
            'discounted' => true,
            'percent' => (int)$sale['percent'],
        ];
    }
    return [
        'original' => $basePrice,
        'final' => $basePrice,
        'saved' => 0.0,
        'discounted' => false,
        'percent' => 0,
    ];
}

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;

    if (!is_dir(DATA_DIR)) mkdir(DATA_DIR, 0755, true);
    if (!is_dir(UPLOADS_DIR)) mkdir(UPLOADS_DIR, 0755, true);

    $pdo = new PDO('sqlite:' . DB_PATH, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

    init_schema_and_seed($pdo);
    return $pdo;
}

function default_content_en(): array {
    return [
        'hero' => [
            'badge' => 'Handcrafted Holiday Keepsakes',
            'headline' => 'A warm, personal video message from Santa — made just for your child.',
            'subline' => 'Share a few details and photos, and receive a bespoke Christmas video greeting that brings quiet wonder to your family celebration.',
            'primaryCta' => 'Order your video',
            'secondaryCta' => 'Watch a sample',
            'sampleLabel' => 'Preview greeting',
            'sampleCaption' => 'HD digital delivery · Private family link',
        ],
        'howItWorks' => [
            'eyebrow' => 'How it works',
            'title' => 'Three simple steps to Christmas magic',
            'subtitle' => "Thoughtfully prepared from your family's story in just a few minutes of your time.",
            'steps' => [
                [
                    'title' => "Share your child's details",
                    'description' => "Choose your greeting package, add up to five children's names, and share a few favorite photos for Santa to mention.",
                ],
                [
                    'title' => 'We craft your personal video',
                    'description' => 'Our studio carefully weaves your names, notes, and photos into a warm, studio-quality holiday message from Santa.',
                ],
                [
                    'title' => 'Receive it straight by email',
                    'description' => 'Your finished video arrives via a private download link in your inbox — ready to play on TV, tablet, or phone.',
                ],
            ],
        ],
        'sectionHeadings' => [
            'productsEyebrow' => 'Packages & Keepsakes',
            'productsTitle' => 'Choose your Christmas greeting',
            'productsSubtitle' => 'Simple, transparent packages crafted for families. Placeholder pricing below can be updated anytime in the admin panel.',
            'productsCta' => 'Select package',
            'productsPlaceholderNote' => '',
            'testimonialsEyebrow' => 'From Families',
            'testimonialsTitle' => 'Warm words from parents',
            'faqEyebrow' => 'Questions & Answers',
            'faqTitle' => 'Everything you need to know',
            'faqSubtitle' => 'Clear, honest answers before you place your order.',
        ],
        'sample' => [
            'eyebrow' => 'See the quality',
            'title' => 'Watch a sample Santa greeting',
            'subtitle' => 'Get a feel for the lighting, warmth, and pacing of a Santaroo video before ordering for your own family.',
            'placeholderTitle' => 'Sample video coming soon',
            'placeholderNote' => 'The store owner can attach a sample video URL (YouTube, Vimeo, or direct MP4) in the Admin Panel.',
            'watchLabel' => 'Play sample video',
        ],
        'countdown' => [
            'eyebrow' => 'Holiday Delivery Cutoff',
            'title' => 'Order in time for Christmas Eve',
            'subtitle' => 'Reserve your personalized greeting before our seasonal studio deadline closes.',
            'ctaText' => 'Reserve your video now',
            'expiredText' => 'The seasonal deadline has passed — check back soon for upcoming holiday slots.',
        ],
        'finalCta' => [
            'title' => 'Ready to light up their Christmas morning?',
            'subtitle' => 'Takes less than five minutes to personalize. Keep the video forever as a family memory.',
            'buttonText' => 'Order your video',
            'secondaryText' => 'Or create a free Nice List certificate',
        ],
        'announcement' => [
            'text' => 'Holiday bookings are now open — personalized videos delivered right to your inbox.',
            'linkLabel' => 'Order now',
            'linkHref' => '/order',
        ],
        'footer' => [
            'tagline' => 'Personalized video messages from Santa, crafted with care for joyful family moments.',
            'note' => 'Zero server photo storage · Never disclosed publicly.',
            'copyright' => '© {year} Santaroo.com.au. All rights reserved.',
        ],
        'legal_privacy' => [
            'title' => 'Privacy Policy',
            'lastUpdated' => '2026-12-14',
            'body' => "[TEMPLATE — review with a lawyer]\n\n1. Overview\nThis Privacy Policy explains how Santaroo (\"we\", \"us\") handles personal information provided when you order a personalized Santa greeting or use our free tools.\n\n2. Information We Collect\n- Parent or guardian contact details (name and email address).\n- Child details you voluntarily provide (first names, optional ages, and notes) solely to personalize your greeting.\n- Optional analytics data, collected only if you explicitly accept analytics cookies.\n\n3. Children's Privacy & Zero Server Photo Storage\nOrders may only be placed by a parent or legal guardian. Any photos or videos you send us are NEVER saved or stored on our web servers, and we NEVER publicly disclose, showcase, or share anyone's real photos or videos anywhere — not on social media, not on our website, and never even as customer testimonials. Photos submitted through the order form are validated in memory and forwarded privately only to create your ordered greeting.\n\n4. Data Sharing & Rights\nWe do not sell personal data. You may request access to or deletion of your order details at any time via our Contact page. [TEMPLATE — review with a lawyer for Australian Privacy Act, GDPR, and local compliance.]",
        ],
        'legal_refund' => [
            'title' => 'Refund Policy',
            'lastUpdated' => '2026-12-14',
            'body' => "1. Personalized Digital Products\nBecause each Santaroo video is custom-made using your child's details, orders enter production shortly after payment confirmation.\n\n2. Cancellations Before Production\nYou may request a full refund before production begins by contacting us with your order reference number.\n\n3. Corrections & Re-Edits\nIf we make a spelling or pronunciation error compared to the details submitted in your order form, we will correct and redeliver your video at no extra charge.\n\n4. After Delivery\nOnce a personalized video has been produced and delivered, refunds are generally unavailable unless the file is defective and cannot be resolved.",
        ],
        'legal_terms' => [
            'title' => 'Terms of Service',
            'lastUpdated' => '2026-12-14',
            'body' => "[TEMPLATE — review with a lawyer]\n\n1. Acceptance of Terms\nBy placing an order or using the Santaroo website, you agree to these Terms of Service and confirm that you are at least 18 years old.\n\n2. Personal Use License\nAll videos, calls, and printable letters are provided for personal, non-commercial family use only.\n\n3. Content Guidelines\nYou confirm that you have permission to share any photos submitted with your order and that all submitted notes are family-friendly and lawful.\n\n4. Limitation of Liability\nTo the maximum extent permitted by law, our liability is limited to the amount paid for the specific order in question. [TEMPLATE — add Australian governing law and ABN details with a lawyer.]",
        ],
        'seo' => [
            'home' => ['title' => 'Santaroo — Personalized Video Messages from Santa', 'description' => "Order a warm, personalized video message from Santa made just for your child. Zero server photo storage and 100% family privacy."],
            'order' => ['title' => 'Order Your Personalized Santa Video — Santaroo', 'description' => 'Customize your Santa greeting in minutes: choose a package, enter your children\'s names, and receive your video by email.'],
            'letter' => ['title' => 'Free Letter to Santa — Santaroo', 'description' => 'Write a fun, free digital letter to Santa with your child\'s Christmas wishes.'],
            'certificate' => ['title' => 'Free Printable Nice List Certificate — Santaroo', 'description' => 'Generate and download a free personalized PDF Nice List Certificate featuring your child\'s name.'],
            'contact' => ['title' => 'Contact Us — Santaroo', 'description' => 'Have a question about your Santaroo order? Reach out to our team.'],
            'privacy' => ['title' => 'Privacy Policy — Santaroo', 'description' => 'Santaroo zero-server-storage and zero-disclosure family privacy policy.'],
            'refund' => ['title' => 'Refund Policy — Santaroo', 'description' => 'Cancellation, correction, and refund terms for personalized Santaroo orders.'],
            'terms' => ['title' => 'Terms of Service — Santaroo', 'description' => 'Terms and conditions for using Santaroo.'],
        ],
    ];
}

function init_schema_and_seed(PDO $pdo): void {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token_hash TEXT UNIQUE NOT NULL,
            csrf_token TEXT NOT NULL,
            user_id INTEGER NOT NULL,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS login_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            ip TEXT NOT NULL,
            email TEXT NOT NULL,
            success INTEGER NOT NULL DEFAULT 0,
            attempted_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS site_settings (
            id TEXT PRIMARY KEY,
            site_name TEXT NOT NULL DEFAULT 'Santaroo',
            logo_url TEXT NOT NULL DEFAULT '/brand/santaroo-logo.svg',
            accent_color TEXT NOT NULL DEFAULT '#DD070F',
            checkout_url TEXT NOT NULL DEFAULT '',
            analytics_id TEXT NOT NULL DEFAULT '',
            countdown_deadline TEXT NOT NULL DEFAULT '',
            announcement_enabled INTEGER NOT NULL DEFAULT 1,
            sample_video_url TEXT NOT NULL DEFAULT '',
            contact_email TEXT NOT NULL DEFAULT 'hello@santaroo.com.au',
            contact_phone TEXT NOT NULL DEFAULT '',
            contact_address TEXT NOT NULL DEFAULT '',
            social_instagram TEXT NOT NULL DEFAULT '',
            social_facebook TEXT NOT NULL DEFAULT '',
            social_youtube TEXT NOT NULL DEFAULT '',
            social_tiktok TEXT NOT NULL DEFAULT '',
            stripe_enabled INTEGER NOT NULL DEFAULT 0,
            stripe_publishable_key TEXT NOT NULL DEFAULT '',
            stripe_secret_key_enc TEXT NOT NULL DEFAULT '',
            stripe_webhook_sec_enc TEXT NOT NULL DEFAULT '',
            mail_enabled INTEGER NOT NULL DEFAULT 1,
            mail_from_name TEXT NOT NULL DEFAULT 'Santaroo',
            mail_from_email TEXT NOT NULL DEFAULT 'noreply@santaroo.com.au',
            mail_admin_email TEXT NOT NULL DEFAULT 'hello@santaroo.com.au',
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS content_sections (
            section_key TEXT PRIMARY KEY,
            data_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            badge TEXT NOT NULL DEFAULT '',
            features_json TEXT NOT NULL DEFAULT '[]',
            price REAL NOT NULL DEFAULT 0,
            currency TEXT NOT NULL DEFAULT 'AUD',
            visible INTEGER NOT NULL DEFAULT 1,
            featured INTEGER NOT NULL DEFAULT 0,
            sort_order INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS faqs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            visible INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS testimonials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            author_name TEXT NOT NULL,
            author_location TEXT NOT NULL DEFAULT '',
            rating INTEGER NOT NULL DEFAULT 5,
            quote TEXT NOT NULL,
            visible INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS stats (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            value TEXT NOT NULL,
            label TEXT NOT NULL,
            visible INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            product_id INTEGER,
            product_name TEXT NOT NULL,
            price REAL NOT NULL,
            currency TEXT NOT NULL DEFAULT 'AUD',
            children_json TEXT NOT NULL,
            special_message TEXT NOT NULL DEFAULT '',
            photos_meta_json TEXT NOT NULL DEFAULT '[]',
            parent_name TEXT NOT NULL,
            parent_email TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'new',
            payment_status TEXT NOT NULL DEFAULT 'unpaid',
            stripe_session_id TEXT NOT NULL DEFAULT '',
            internal_notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS letters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            child_name TEXT NOT NULL,
            age TEXT NOT NULL DEFAULT '',
            good_deed TEXT NOT NULL DEFAULT '',
            wishlist TEXT NOT NULL,
            parent_email TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS contact_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            subject TEXT NOT NULL DEFAULT '',
            message TEXT NOT NULL,
            is_read INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS media_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT UNIQUE NOT NULL,
            original_name TEXT NOT NULL,
            mime_type TEXT NOT NULL,
            size_bytes INTEGER NOT NULL,
            url TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS content_backups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            summary TEXT NOT NULL,
            snapshot_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS kv_meta (
            k TEXT PRIMARY KEY,
            v TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS page_views (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date_key TEXT NOT NULL,
            path TEXT NOT NULL,
            visitor_hash TEXT NOT NULL,
            referrer_host TEXT NOT NULL DEFAULT 'Direct',
            created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_pv_date ON page_views(date_key);
        CREATE INDEX IF NOT EXISTS idx_pv_visitor ON page_views(visitor_hash);
        CREATE TABLE IF NOT EXISTS chat_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_token TEXT UNIQUE NOT NULL,
            visitor_name TEXT NOT NULL DEFAULT '',
            visitor_email TEXT NOT NULL,
            visitor_phone TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'open',
            unread_admin INTEGER NOT NULL DEFAULT 1,
            unread_visitor INTEGER NOT NULL DEFAULT 0,
            last_message TEXT NOT NULL DEFAULT '',
            last_message_at TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS chat_messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id INTEGER NOT NULL,
            sender TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_chat_msg_sess ON chat_messages(session_id, id);
    ");

    $now = gmdate('c');

    // Sync admin user from config.php / env (cached via HMAC fingerprint in kv_meta so normal requests have zero bcrypt overhead)
    $configuredEmail = strtolower(trim((string)SANTAROO_ADMIN_EMAIL));
    $configuredPass  = (string)SANTAROO_ADMIN_PASSWORD;
    if ($configuredEmail !== '' && $configuredPass !== '') {
        $fingerprint = hash_hmac('sha256', $configuredEmail . "\0" . $configuredPass, SANTAROO_APP_SECRET);
        $metaStmt = $pdo->prepare('SELECT v FROM kv_meta WHERE k = ?');
        $metaStmt->execute(['admin_sync_hash']);
        $currentSync = (string)($metaStmt->fetchColumn() ?: '');
        $adminCount = (int)$pdo->query('SELECT COUNT(*) FROM admin_users')->fetchColumn();

        if ($adminCount === 0 || !hash_equals($currentSync, $fingerprint)) {
            $hash = password_hash($configuredPass, PASSWORD_BCRYPT, ['cost' => 12]);
            $existing = $pdo->prepare('SELECT id FROM admin_users WHERE email = ?');
            $existing->execute([$configuredEmail]);
            if ($existing->fetchColumn()) {
                $pdo->prepare('UPDATE admin_users SET password_hash = ? WHERE email = ?')
                    ->execute([$hash, $configuredEmail]);
            } else {
                $pdo->prepare('INSERT INTO admin_users (email, password_hash, created_at) VALUES (?, ?, ?)')
                    ->execute([$configuredEmail, $hash, $now]);
            }
            if ($configuredEmail !== 'admin@santaroo.com.au') {
                $pdo->prepare('DELETE FROM admin_users WHERE email = ?')->execute(['admin@santaroo.com.au']);
            }
            if ($configuredEmail !== 'admin@secretsanta.local') {
                $pdo->prepare('DELETE FROM admin_users WHERE email = ?')->execute(['admin@secretsanta.local']);
            }
            $pdo->exec('DELETE FROM admin_sessions');
            $pdo->exec('DELETE FROM login_attempts');
            $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
                ->execute(['admin_sync_hash', $fingerprint]);
        }
    }

    // Seed settings
    $setCount = (int)$pdo->query("SELECT COUNT(*) FROM site_settings WHERE id = 'singleton'")->fetchColumn();
    if ($setCount === 0) {
        $deadline = gmdate('Y-m-d\T23:59:00\Z', time() + 9 * 86400);
        $stmt = $pdo->prepare("INSERT INTO site_settings (id, site_name, logo_url, accent_color, countdown_deadline, sample_video_url, contact_email, mail_enabled, mail_from_name, mail_from_email, mail_admin_email, updated_at) VALUES ('singleton', 'Santaroo', '/brand/santaroo-logo.svg', '#DD070F', ?, 'https://www.youtube.com/watch?v=Zqv_6CjhDzg', 'hello@santaroo.com.au', 1, 'Santaroo', 'noreply@santaroo.com.au', 'hello@santaroo.com.au', ?)");
        $stmt->execute([$deadline, $now]);
    }

    // Seed content sections
    $defaults = default_content_en();
    $secStmt = $pdo->prepare('INSERT OR IGNORE INTO content_sections (section_key, data_json, updated_at) VALUES (?, ?, ?)');
    foreach ($defaults as $key => $val) {
        $secStmt->execute([$key, json_encode($val, JSON_UNESCAPED_UNICODE), $now]);
    }

    // Seed placeholder products
    if ((int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn() === 0) {
        $prods = [
            ['personalized-video', 'Personalized Santa Video', "A magical 45-second to 1-minute ultra-realistic HD video greeting from Santa and his elves mentioning your children's names, photos, and personal notes.", 'Most Popular', ['45 sec – 1 min cinema-quality HD video', "Up to 5 children's names included", 'Up to 6 family photos shown by Santa', 'HD digital download link via email (keep forever)'], 29, 'AUD', 1, 1, 0],
            ['short-reel-video', 'Short Reel Video', 'A snappy 30-second vertical greeting from Santa — ideal for quick Christmas Eve surprises on phone or tablet.', 'Quick Surprise', ['30-second vertical 9:16 mobile-friendly format', "Includes child's name & one custom note", 'Up to 2 photos featured', 'Fast digital delivery by email'], 15, 'AUD', 1, 0, 1],
            ['printable-santa-letter', 'Printable Santa Letter', 'A beautifully illustrated, personalized keepsake letter from Santa delivered as a print-ready high-resolution PDF.', 'Keepsake PDF', ["Custom-written with your child's name & notes", 'Print-ready A4 & US Letter PDF files', 'North Pole seal & festive calligraphy styling', 'Matching Nice List keepsake included'], 9, 'AUD', 1, 0, 2],
        ];
        $ps = $pdo->prepare('INSERT INTO products (slug, name, description, badge, features_json, price, currency, visible, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($prods as $p) {
            $p[4] = json_encode($p[4], JSON_UNESCAPED_UNICODE);
            $ps->execute($p);
        }
    }

    // Safe schema migration: add delivery & payment reminder columns to existing orders tables
    $orderCols = array_column($pdo->query('PRAGMA table_info(orders)')->fetchAll(), 'name');
    $addCols = [
        'delivery_type' => "TEXT NOT NULL DEFAULT ''",
        'delivery_url' => "TEXT NOT NULL DEFAULT ''",
        'delivery_file' => "TEXT NOT NULL DEFAULT ''",
        'delivery_token' => "TEXT NOT NULL DEFAULT ''",
        'delivery_expires_at' => "TEXT NOT NULL DEFAULT ''",
        'delivered_at' => "TEXT NOT NULL DEFAULT ''",
        'stripe_checkout_url' => "TEXT NOT NULL DEFAULT ''",
        'payment_reminder_sent_at' => "TEXT NOT NULL DEFAULT ''",
    ];
    foreach ($addCols as $col => $def) {
        if (!in_array($col, $orderCols, true)) {
            $pdo->exec("ALTER TABLE orders ADD COLUMN {$col} {$def}");
        }
    }

    // One-time live DB migration: remove Live Santa Video Call package
    $migStmt = $pdo->prepare('SELECT v FROM kv_meta WHERE k = ?');
    $migStmt->execute(['migration_v2_remove_live_call']);
    if (!$migStmt->fetchColumn()) {
        $pdo->prepare("DELETE FROM products WHERE slug = 'live-santa-call' OR LOWER(name) LIKE '%live santa%call%'")->execute();
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['migration_v2_remove_live_call', $now]);
    }

    // One-time live DB migration: strip "[TEMPLATE — review with a lawyer]" from Refund Policy
    $migStmt->execute(['migration_v2_clean_refund_policy']);
    if (!$migStmt->fetchColumn()) {
        $refRow = $pdo->query("SELECT data_json FROM content_sections WHERE section_key = 'legal_refund'")->fetchColumn();
        if ($refRow) {
            $refData = json_decode((string)$refRow, true);
            if (is_array($refData) && isset($refData['body'])) {
                $cleaned = preg_replace('/\[TEMPLATE[^\]]*\]\s*/i', '', (string)$refData['body']);
                $refData['body'] = trim((string)$cleaned);
                $pdo->prepare("UPDATE content_sections SET data_json = ?, updated_at = ? WHERE section_key = 'legal_refund'")
                    ->execute([json_encode($refData, JSON_UNESCAPED_UNICODE), $now]);
            }
        }
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['migration_v2_clean_refund_policy', $now]);
    }

    // One-time live DB migration: update video package durations ($29 -> 45s-1 min, $15 -> 30s)
    $migStmt->execute(['migration_v3_package_durations']);
    if (!$migStmt->fetchColumn()) {
        $pdo->prepare('UPDATE products SET description = ?, features_json = ?, price = 29 WHERE slug = ?')->execute([
            "A magical 45-second to 1-minute ultra-realistic HD video greeting from Santa and his elves mentioning your children's names, photos, and personal notes.",
            json_encode([
                '45 sec – 1 min cinema-quality HD video',
                "Up to 5 children's names included",
                'Up to 6 family photos shown by Santa',
                'HD digital download link via email (keep forever)',
            ], JSON_UNESCAPED_UNICODE),
            'personalized-video',
        ]);
        $pdo->prepare('UPDATE products SET description = ?, features_json = ?, price = 15 WHERE slug = ?')->execute([
            'A snappy 30-second vertical greeting from Santa — ideal for quick Christmas Eve surprises on phone or tablet.',
            json_encode([
                '30-second vertical 9:16 mobile-friendly format',
                "Includes child's name & one custom note",
                'Up to 2 photos featured',
                'Fast digital delivery by email',
            ], JSON_UNESCAPED_UNICODE),
            'short-reel-video',
        ]);
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['migration_v3_package_durations', $now]);
    }

    // One-time live DB migration: set default Hero & Sample YouTube video URL
    $migStmt->execute(['migration_v4_hero_sample_video']);
    if (!$migStmt->fetchColumn()) {
        $pdo->prepare("UPDATE site_settings SET sample_video_url = ?, updated_at = ? WHERE id = 'singleton'")
            ->execute(['https://www.youtube.com/watch?v=Zqv_6CjhDzg', $now]);
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['migration_v4_hero_sample_video', $now]);
    }

    // Safe schema migration: add flash_sale_percent column to site_settings
    $setCols = array_column($pdo->query('PRAGMA table_info(site_settings)')->fetchAll(), 'name');
    if (!in_array('flash_sale_percent', $setCols, true)) {
        $pdo->exec('ALTER TABLE site_settings ADD COLUMN flash_sale_percent INTEGER NOT NULL DEFAULT 50');
    }

    // One-time live DB migration: launch 24-hour 50% OFF Flash Sale with live 24h countdown
    $migStmt->execute(['migration_v5_flash_sale_50_24h']);
    if (!$migStmt->fetchColumn()) {
        $saleDeadline = gmdate('Y-m-d\TH:i:s\Z', time() + 86400);
        $pdo->prepare("UPDATE site_settings SET flash_sale_percent = 50, countdown_deadline = ?, announcement_enabled = 1, updated_at = ? WHERE id = 'singleton'")
            ->execute([$saleDeadline, $now]);
        $cdRow = $pdo->query("SELECT data_json FROM content_sections WHERE section_key = 'countdown'")->fetchColumn();
        $cdData = is_string($cdRow) ? (json_decode($cdRow, true) ?: []) : [];
        $cdData['eyebrow'] = '🔥 24-Hour Flash Sale · 50% OFF Everything';
        $cdData['title'] = '50% OFF Ends In 24 Hours!';
        $cdData['subtitle'] = 'Half-price personalized Santa videos, short reels, and rustic Santa letters for the next 24 hours only — lock in your 50% discount before the timer hits zero!';
        $cdData['ctaText'] = '🔥 Claim 50% OFF Now →';
        $pdo->prepare("UPDATE content_sections SET data_json = ?, updated_at = ? WHERE section_key = 'countdown'")
            ->execute([json_encode($cdData, JSON_UNESCAPED_UNICODE), $now]);
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['migration_v5_flash_sale_50_24h', $now]);
    }

    // Seed generic honest FAQs
    if ((int)$pdo->query('SELECT COUNT(*) FROM faqs')->fetchColumn() === 0) {
        $faqs = [
            ['How long does it take to receive my personalized video?', 'Standard orders are typically crafted and delivered to your email within 2–3 business days after payment confirmation. During peak December weeks, turnaround may take slightly longer, so ordering early is always recommended.', 1, 0],
            ['How many children can be included in one video?', 'You can include between 1 and 5 children in a single order so siblings or cousins can enjoy Santa greeting each of them by name together.', 1, 1],
            ["Are my family's photos or videos saved on your servers or shared publicly?", "Never. We never publicly disclose or share anyone's real photos or videos anywhere — not on social media, not on our homepage, and never even as testimonials. In addition, any photos or videos you send us are never saved on our web servers; they are forwarded privately only to create your child's personal greeting.", 1, 2],
            ['What is your refund and correction policy?', 'You can cancel for a full refund anytime before production starts. Because each video is custom-made for your child, delivered videos are generally non-refundable — however, if we ever make a mistake with a name or detail you submitted, we will fix and redeliver it free of charge.', 1, 3],
        ];
        $fs = $pdo->prepare('INSERT INTO faqs (question, answer, visible, sort_order) VALUES (?, ?, ?, ?)');
        foreach ($faqs as $f) {
            $fs->execute($f);
        }
    }

    // Seed initial backup snapshot
    if ((int)$pdo->query('SELECT COUNT(*) FROM content_backups')->fetchColumn() === 0) {
        create_content_backup($pdo, 'Initial seeded content');
    }
}

function get_settings(): array {
    return db()->query("SELECT * FROM site_settings WHERE id = 'singleton'")->fetch() ?: [];
}

function get_content_bundle(): array {
    $defaults = default_content_en();
    $rows = db()->query('SELECT section_key, data_json FROM content_sections')->fetchAll();
    foreach ($rows as $r) {
        $parsed = json_decode($r['data_json'], true);
        if (is_array($parsed) && isset($defaults[$r['section_key']])) {
            $defaults[$r['section_key']] = array_replace_recursive($defaults[$r['section_key']], $parsed);
        }
    }
    return $defaults;
}

function create_content_backup(PDO $pdo, string $summary): void {
    $settings = $pdo->query("SELECT site_name, logo_url, accent_color, checkout_url, analytics_id, countdown_deadline, announcement_enabled, sample_video_url, contact_email, contact_phone, contact_address, social_instagram, social_facebook, social_youtube, social_tiktok FROM site_settings WHERE id = 'singleton'")->fetch();
    $snapshot = [
        'settings' => $settings,
        'content' => $pdo->query('SELECT section_key, data_json FROM content_sections')->fetchAll(),
        'products' => $pdo->query('SELECT * FROM products ORDER BY sort_order ASC')->fetchAll(),
        'faqs' => $pdo->query('SELECT * FROM faqs ORDER BY sort_order ASC')->fetchAll(),
        'testimonials' => $pdo->query('SELECT * FROM testimonials ORDER BY sort_order ASC')->fetchAll(),
        'stats' => $pdo->query('SELECT * FROM stats ORDER BY sort_order ASC')->fetchAll(),
    ];
    $stmt = $pdo->prepare('INSERT INTO content_backups (summary, snapshot_json, created_at) VALUES (?, ?, ?)');
    $stmt->execute([$summary, json_encode($snapshot, JSON_UNESCAPED_UNICODE), gmdate('c')]);

    // Retain only last 20 versions
    $pdo->exec('DELETE FROM content_backups WHERE id NOT IN (SELECT id FROM content_backups ORDER BY id DESC LIMIT 20)');
}

function restore_content_backup(PDO $pdo, int $backupId): string {
    $stmt = $pdo->prepare('SELECT * FROM content_backups WHERE id = ?');
    $stmt->execute([$backupId]);
    $row = $stmt->fetch();
    if (!$row) throw new RuntimeException('Backup not found');

    $snap = json_decode($row['snapshot_json'], true);
    if (!is_array($snap)) throw new RuntimeException('Invalid backup snapshot');

    create_content_backup($pdo, 'Auto-backup before restoring: ' . $row['summary']);

    $pdo->beginTransaction();
    try {
        if (!empty($snap['settings'])) {
            $s = $snap['settings'];
            $u = $pdo->prepare("UPDATE site_settings SET site_name=?, logo_url=?, accent_color=?, checkout_url=?, analytics_id=?, countdown_deadline=?, announcement_enabled=?, sample_video_url=?, contact_email=?, contact_phone=?, contact_address=?, social_instagram=?, social_facebook=?, social_youtube=?, social_tiktok=?, updated_at=? WHERE id='singleton'");
            $u->execute([
                $s['site_name'], $s['logo_url'], $s['accent_color'], $s['checkout_url'], $s['analytics_id'],
                $s['countdown_deadline'], (int)$s['announcement_enabled'], $s['sample_video_url'],
                $s['contact_email'], $s['contact_phone'], $s['contact_address'],
                $s['social_instagram'], $s['social_facebook'], $s['social_youtube'], $s['social_tiktok'], gmdate('c'),
            ]);
        }

        $pdo->exec('DELETE FROM content_sections');
        $cs = $pdo->prepare('INSERT INTO content_sections (section_key, data_json, updated_at) VALUES (?, ?, ?)');
        foreach ($snap['content'] ?? [] as $c) {
            $cs->execute([$c['section_key'], $c['data_json'], gmdate('c')]);
        }

        $pdo->exec('DELETE FROM products');
        $ps = $pdo->prepare('INSERT INTO products (id, slug, name, description, badge, features_json, price, currency, visible, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($snap['products'] ?? [] as $p) {
            $ps->execute([$p['id'], $p['slug'], $p['name'], $p['description'], $p['badge'], $p['features_json'], $p['price'], $p['currency'], $p['visible'], $p['featured'], $p['sort_order']]);
        }

        $pdo->exec('DELETE FROM faqs');
        $fs = $pdo->prepare('INSERT INTO faqs (id, question, answer, visible, sort_order) VALUES (?, ?, ?, ?, ?)');
        foreach ($snap['faqs'] ?? [] as $f) {
            $fs->execute([$f['id'], $f['question'], $f['answer'], $f['visible'], $f['sort_order']]);
        }

        $pdo->exec('DELETE FROM testimonials');
        $ts = $pdo->prepare('INSERT INTO testimonials (id, author_name, author_location, rating, quote, visible, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)');
        foreach ($snap['testimonials'] ?? [] as $t) {
            $ts->execute([$t['id'], $t['author_name'], $t['author_location'], $t['rating'], $t['quote'], $t['visible'], $t['sort_order']]);
        }

        $pdo->exec('DELETE FROM stats');
        $ss = $pdo->prepare('INSERT INTO stats (id, value, label, visible, sort_order) VALUES (?, ?, ?, ?, ?)');
        foreach ($snap['stats'] ?? [] as $st) {
            $ss->execute([$st['id'], $st['value'], $st['label'], $st['visible'], $st['sort_order']]);
        }

        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }

    return (string)$row['summary'];
}

// --- Admin Auth, Sessions, CSRF, Rate Limit ---
function get_client_ip(): string {
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        return trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'])[0]);
    }
    return $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
}

function get_admin_session(): ?array {
    $rawToken = $_COOKIE['sr_admin_session'] ?? '';
    if (!$rawToken) return null;
    $tokenHash = hash_hmac('sha256', $rawToken, SANTAROO_APP_SECRET);
    $stmt = db()->prepare('SELECT s.id, s.csrf_token, s.expires_at, u.id AS user_id, u.email FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = ?');
    $stmt->execute([$tokenHash]);
    $row = $stmt->fetch();
    if (!$row) return null;
    if ((int)$row['expires_at'] < time()) {
        db()->prepare('DELETE FROM admin_sessions WHERE id = ?')->execute([$row['id']]);
        return null;
    }
    return $row;
}

function require_admin_api(bool $checkCsrf = true): array {
    $session = get_admin_session();
    if (!$session) {
        json_response(['error' => 'Unauthorized'], 401);
    }
    $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if ($checkCsrf && !in_array($method, ['GET', 'HEAD', 'OPTIONS'], true)) {
        $sent = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
        if (!hash_equals((string)$session['csrf_token'], $sent)) {
            json_response(['error' => 'Invalid CSRF token'], 403);
        }
    }
    return $session;
}

function set_admin_cookie(string $rawToken, int $expiresAt): void {
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    setcookie('sr_admin_session', $rawToken, [
        'expires' => $expiresAt,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $secure,
    ]);
}

function detect_image_mime(string $bytes): ?string {
    if (strlen($bytes) < 12) return null;
    if (str_starts_with($bytes, "\xFF\xD8\xFF")) return 'image/jpeg';
    if (str_starts_with($bytes, "\x89PNG\r\n\x1A\n")) return 'image/png';
    if (str_starts_with($bytes, 'GIF8')) return 'image/gif';
    if (substr($bytes, 0, 4) === 'RIFF' && substr($bytes, 8, 4) === 'WEBP') return 'image/webp';
    return null;
}

function parse_php_size_bytes(string $val): int {
    $val = trim($val);
    if ($val === '') return 0;
    $unit = strtolower(substr($val, -1));
    $num = (float)$val;
    return match ($unit) {
        'g' => (int)($num * 1024 * 1024 * 1024),
        'm' => (int)($num * 1024 * 1024),
        'k' => (int)($num * 1024),
        default => (int)$num,
    };
}

function get_effective_upload_limit_bytes(): int {
    $u = parse_php_size_bytes((string)ini_get('upload_max_filesize'));
    $p = parse_php_size_bytes((string)ini_get('post_max_size'));
    if ($u > 0 && $p > 0) return min($u, $p);
    return max($u, $p, 32 * 1024 * 1024);
}

function format_bytes_human(int $bytes): string {
    if ($bytes >= 1024 * 1024 * 1024) return round($bytes / (1024 * 1024 * 1024), 1) . ' GB';
    if ($bytes >= 1024 * 1024) return round($bytes / (1024 * 1024), 1) . ' MB';
    if ($bytes >= 1024) return round($bytes / 1024, 1) . ' KB';
    return $bytes . ' B';
}

function delete_order_photos_on_disk(string $orderNumber): void {
    $safe = preg_replace('/[^A-Za-z0-9_-]/', '', $orderNumber);
    if ($safe === '') return;
    $dir = ORDER_PHOTOS_DIR . '/' . $safe;
    if (!is_dir($dir)) return;
    foreach (glob($dir . '/*') ?: [] as $f) {
        if (is_file($f)) @unlink($f);
    }
    @rmdir($dir);
}

function cleanup_expired_deliveries(PDO $pdo): void {
    $rows = $pdo->query("SELECT id, delivery_file, delivery_expires_at FROM orders WHERE delivery_file != '' AND delivery_expires_at != ''")->fetchAll();
    $now = time();
    foreach ($rows as $r) {
        $exp = strtotime((string)$r['delivery_expires_at']);
        if ($exp !== false && $exp < $now) {
            $path = DELIVERIES_DIR . '/' . basename((string)$r['delivery_file']);
            if (is_file($path)) @unlink($path);
            $pdo->prepare("UPDATE orders SET delivery_file = '' WHERE id = ?")->execute([$r['id']]);
        }
    }
}

function build_order_pay_url(string $orderNumber): string {
    $sig = hash_hmac('sha256', 'pay:' . $orderNumber, SANTAROO_APP_SECRET);
    return rtrim(get_base_url(), '/') . '/pay-order?order=' . urlencode($orderNumber) . '&sig=' . $sig;
}

function verify_order_pay_sig(string $orderNumber, string $sig): bool {
    if ($orderNumber === '' || $sig === '') return false;
    $expected = hash_hmac('sha256', 'pay:' . $orderNumber, SANTAROO_APP_SECRET);
    return hash_equals($expected, $sig);
}

function record_site_visit(PDO $pdo, string $path): void {
    try {
        $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
        if ($ua === '' || preg_match('/bot|crawl|spider|slurp|bingpreview|facebookexternalhit|lighthouse|headless|curl|wget|python|uptime|pingdom|monitoring/i', $ua)) {
            return;
        }
        $ip = (string)($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '');
        if (str_contains($ip, ',')) {
            $ip = trim(explode(',', $ip)[0]);
        }
        $dateKey = gmdate('Y-m-d');
        $visitorHash = substr(hash_hmac('sha256', $dateKey . '|' . $ip . '|' . substr($ua, 0, 120), SANTAROO_APP_SECRET), 0, 24);

        $refHost = 'Direct';
        $ref = trim((string)($_SERVER['HTTP_REFERER'] ?? ''));
        if ($ref !== '') {
            $parsed = parse_url($ref, PHP_URL_HOST);
            if (is_string($parsed) && $parsed !== '') {
                $cleanHost = strtolower(preg_replace('/^www\./i', '', $parsed));
                $selfHost = strtolower(preg_replace('/^www\./i', '', (string)($_SERVER['HTTP_HOST'] ?? 'santaroo.com.au')));
                if ($cleanHost !== '' && $cleanHost !== $selfHost) {
                    $refHost = substr($cleanHost, 0, 80);
                }
            }
        }

        $cleanPath = $path === '' ? '/' : substr($path, 0, 120);
        $pdo->prepare('INSERT INTO page_views (date_key, path, visitor_hash, referrer_host, created_at) VALUES (?, ?, ?, ?, ?)')
            ->execute([$dateKey, $cleanPath, $visitorHash, $refHost, gmdate('c')]);
    } catch (Throwable $e) {
        // Never interrupt public page rendering
    }
}

function get_site_reach_stats(PDO $pdo): array {
    $today = gmdate('Y-m-d');
    $d7 = gmdate('Y-m-d', time() - 6 * 86400);
    $d14 = gmdate('Y-m-d', time() - 13 * 86400);
    $d30 = gmdate('Y-m-d', time() - 29 * 86400);

    $totals = $pdo->query('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views')->fetch() ?: ['views' => 0, 'visitors' => 0];

    $stToday = $pdo->prepare('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key = ?');
    $stToday->execute([$today]);
    $todayRow = $stToday->fetch() ?: ['views' => 0, 'visitors' => 0];

    $st7 = $pdo->prepare('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key >= ?');
    $st7->execute([$d7]);
    $row7 = $st7->fetch() ?: ['views' => 0, 'visitors' => 0];

    $st30 = $pdo->prepare('SELECT COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key >= ?');
    $st30->execute([$d30]);
    $row30 = $st30->fetch() ?: ['views' => 0, 'visitors' => 0];

    $stDaily = $pdo->prepare('SELECT date_key, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key >= ? GROUP BY date_key ORDER BY date_key ASC');
    $stDaily->execute([$d14]);
    $byDate = [];
    foreach ($stDaily->fetchAll() as $r) {
        $byDate[(string)$r['date_key']] = ['views' => (int)$r['views'], 'visitors' => (int)$r['visitors']];
    }
    $dailySeries = [];
    for ($i = 13; $i >= 0; $i--) {
        $ts = time() - $i * 86400;
        $dk = gmdate('Y-m-d', $ts);
        $dailySeries[] = [
            'date' => $dk,
            'label' => gmdate('M j', $ts),
            'views' => $byDate[$dk]['views'] ?? 0,
            'visitors' => $byDate[$dk]['visitors'] ?? 0,
        ];
    }

    $stPages = $pdo->prepare('SELECT path, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key >= ? GROUP BY path ORDER BY views DESC LIMIT 6');
    $stPages->execute([$d30]);
    $topPages = array_map(static fn($r) => [
        'path' => (string)$r['path'],
        'views' => (int)$r['views'],
        'visitors' => (int)$r['visitors'],
    ], $stPages->fetchAll());

    $stSrc = $pdo->prepare('SELECT referrer_host, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS visitors FROM page_views WHERE date_key >= ? GROUP BY referrer_host ORDER BY views DESC LIMIT 6');
    $stSrc->execute([$d30]);
    $topSources = array_map(static fn($r) => [
        'source' => (string)$r['referrer_host'],
        'views' => (int)$r['views'],
        'visitors' => (int)$r['visitors'],
    ], $stSrc->fetchAll());

    return [
        'totalViews' => (int)$totals['views'],
        'uniqueVisitors' => (int)$totals['visitors'],
        'todayViews' => (int)$todayRow['views'],
        'todayVisitors' => (int)$todayRow['visitors'],
        'last7DaysViews' => (int)$row7['views'],
        'last7DaysVisitors' => (int)$row7['visitors'],
        'last30DaysViews' => (int)$row30['views'],
        'last30DaysVisitors' => (int)$row30['visitors'],
        'dailySeries' => $dailySeries,
        'topPages' => $topPages,
        'topSources' => $topSources,
    ];
}
