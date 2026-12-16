<?php
declare(strict_types=1);

function csv_cell(string $v): string {
    if (preg_match('/^[=+\-@\t\r]/', $v)) $v = "'" . $v;
    if (preg_match('/[",\n\r]/', $v)) return '"' . str_replace('"', '""', $v) . '"';
    return $v;
}

function handle_api_request(string $path, string $method): never {
    $pdo = db();

    // ---- PUBLIC: POST /api/orders ----
    if ($path === '/api/orders' && $method === 'POST') {
        $rawPayload = $_POST['payload'] ?? null;
        $data = is_string($rawPayload) ? json_decode($rawPayload, true) : get_json_input();
        if (!is_array($data)) json_response(['error' => 'Invalid order payload'], 400);

        $productId = (int)($data['productId'] ?? 0);
        $parentName = trim((string)($data['parentName'] ?? ''));
        $parentEmail = trim((string)($data['parentEmail'] ?? ''));
        $specialMessage = trim((string)($data['specialMessage'] ?? ''));
        $childrenRaw = is_array($data['children'] ?? null) ? $data['children'] : [];

        $children = [];
        foreach ($childrenRaw as $c) {
            $name = trim((string)($c['name'] ?? ''));
            if ($name !== '') {
                $children[] = [
                    'name' => mb_substr($name, 0, 80),
                    'age' => mb_substr(trim((string)($c['age'] ?? '')), 0, 20),
                    'note' => mb_substr(trim((string)($c['note'] ?? '')), 0, 300),
                ];
            }
        }
        if (count($children) < 1 || count($children) > 5) {
            json_response(['error' => 'Please enter between 1 and 5 children.'], 400);
        }
        if ($parentName === '' || !filter_var($parentEmail, FILTER_VALIDATE_EMAIL)) {
            json_response(['error' => 'Please provide a valid parent name and email.'], 400);
        }

        $ps = $pdo->prepare('SELECT * FROM products WHERE id = ? AND visible = 1');
        $ps->execute([$productId]);
        $product = $ps->fetch();
        if (!$product) json_response(['error' => 'Selected package is unavailable.'], 400);

        $orderNumber = 'SR-' . gmdate('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));

        // Save uploaded order photos privately inside .htaccess-protected data/order_photos/{orderNumber}/
        // so Admin can securely download them from /admin -> Orders. Never publicly accessible or disclosed.
        $photoMeta = [];
        $attachments = [];
        $totalAttachBytes = 0;
        $extMap = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
        if (!empty($_FILES['photos']['tmp_name'])) {
            $tmpNames = (array)$_FILES['photos']['tmp_name'];
            $origNames = (array)$_FILES['photos']['name'];
            $sizes = (array)$_FILES['photos']['size'];
            if (count($tmpNames) > 6) {
                json_response(['error' => 'Maximum of 6 photos allowed.'], 400);
            }
            $orderDir = ORDER_PHOTOS_DIR . '/' . $orderNumber;
            foreach ($tmpNames as $idx => $tmpPath) {
                if (!$tmpPath || !is_uploaded_file($tmpPath)) continue;
                $size = (int)($sizes[$idx] ?? 0);
                if ($size <= 0 || $size > 5 * 1024 * 1024) {
                    delete_order_photos_on_disk($orderNumber);
                    json_response(['error' => 'Each photo must be under 5 MB.'], 400);
                }
                $bytes = file_get_contents($tmpPath);
                @unlink($tmpPath);
                $mime = detect_image_mime((string)$bytes);
                if (!$mime || !isset($extMap[$mime])) {
                    delete_order_photos_on_disk($orderNumber);
                    json_response(['error' => 'Only valid JPG, PNG, WebP, or GIF images are allowed.'], 400);
                }
                if (!is_dir($orderDir)) {
                    mkdir($orderDir, 0750, true);
                }
                $safeOrig = preg_replace('/[^\w.\- ]/', '_', basename((string)($origNames[$idx] ?? ('photo-' . ($idx + 1) . '.' . $extMap[$mime]))));
                $storedName = sprintf('photo-%d-%s.%s', count($photoMeta) + 1, bin2hex(random_bytes(4)), $extMap[$mime]);
                file_put_contents($orderDir . '/' . $storedName, $bytes);

                $photoMeta[] = [
                    'index' => count($photoMeta),
                    'storedName' => $storedName,
                    'originalName' => $safeOrig,
                    'mimeType' => $mime,
                    'sizeBytes' => strlen((string)$bytes),
                ];
                if ($totalAttachBytes + strlen((string)$bytes) <= 8 * 1024 * 1024) {
                    $attachments[] = ['filename' => $safeOrig, 'contentType' => $mime, 'content' => $bytes];
                    $totalAttachBytes += strlen((string)$bytes);
                }
            }
        }

        $settings = get_settings();
        $flashSale = get_flash_sale_state($settings);
        $pricing = calc_sale_price((float)$product['price'], $flashSale);
        $chargedPrice = $pricing['final'];
        $stripeProdName = $pricing['discounted']
            ? ($product['name'] . ' (' . $pricing['percent'] . '% OFF 24h Flash Sale)')
            : (string)$product['name'];

        $stmt = $pdo->prepare('INSERT INTO orders (order_number, product_id, product_name, price, currency, children_json, special_message, photos_meta_json, parent_name, parent_email, status, payment_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([
            $orderNumber, $product['id'], $product['name'], $chargedPrice, $product['currency'],
            json_encode($children, JSON_UNESCAPED_UNICODE), $specialMessage,
            json_encode($photoMeta, JSON_UNESCAPED_UNICODE), $parentName, $parentEmail,
            'new', 'unpaid', gmdate('c'),
        ]);
        $orderId = (int)$pdo->lastInsertId();

        $checkoutUrl = trim((string)($settings['checkout_url'] ?? ''));
        $stripeMode = false;

        $childNamesList = implode(', ', array_map(static fn($c) => $c['name'], $children));
        $stripeRes = create_stripe_checkout_session([
            'order_number' => $orderNumber,
            'product_name' => $stripeProdName,
            'price' => $chargedPrice,
            'currency' => $product['currency'],
            'parent_email' => $parentEmail,
        ], $childNamesList);

        // Ensure emails reflect the actual discounted price charged
        $product['price'] = $chargedPrice;

        if (!empty($stripeRes['enabled'])) {
            if (empty($stripeRes['ok'])) {
                json_response(['error' => 'Payment gateway error: ' . ($stripeRes['error'] ?? 'Could not start Stripe Checkout.')], 502);
            }
            $checkoutUrl = $stripeRes['url'];
            $stripeMode = true;
            $pdo->prepare("UPDATE orders SET payment_status = 'pending', stripe_session_id = ?, stripe_checkout_url = ? WHERE id = ?")
                ->execute([$stripeRes['id'], $stripeRes['url'], $orderId]);
        }

        // Send branded HTML emails (with Santaroo logo) via native PHP mail() from noreply@santaroo.com.au
        $childrenText = implode("\n", array_map(
            static fn($c) => '- ' . $c['name'] . ($c['age'] ? " (age {$c['age']})" : '') . ($c['note'] ? " — {$c['note']}" : ''),
            $children
        ));
        $adminInbox = trim((string)($settings['mail_admin_email'] ?: $settings['contact_email']));
        $baseUrl = rtrim(get_base_url(), '/');
        if ($adminInbox !== '') {
            send_santaroo_mail(
                $adminInbox,
                "[{$settings['site_name']}] New Order {$orderNumber} — {$product['name']}",
                "A new Santaroo order has been placed!\n\nOrder #: {$orderNumber}\nPackage: {$product['name']} (" . format_money((float)$product['price'], (string)$product['currency']) . ")\nParent: {$parentName} <{$parentEmail}>\n\nChildren:\n{$childrenText}\n\nSpecial Instructions:\n" . ($specialMessage ?: '(none)') . "\n\nUploaded Photos: " . count($photoMeta) . " photo(s) — available to view and download privately inside Admin → Orders.",
                $parentEmail,
                $attachments,
                false,
                [
                    'badge' => 'New Order Alert',
                    'heading' => "New Order {$orderNumber}",
                    'ctaUrl' => $baseUrl . '/admin',
                    'ctaLabel' => 'Open Admin Panel →',
                ]
            );
        }
        $parentContactReply = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));
        if ($stripeMode) {
            $resumePayUrl = build_order_pay_url($orderNumber);
            send_santaroo_mail(
                $parentEmail,
                "⏳ Waiting for Payment — Hurry Up! Complete Your {$settings['site_name']} Order ({$orderNumber})",
                "Hi {$parentName},\n\nThank you for starting your order with {$settings['site_name']}! Your personalization details for {$childNamesList} are saved, and your order is currently waiting for payment.\n\nOrder Reference: {$orderNumber}\nPackage: {$product['name']} (" . format_money((float)$product['price'], (string)$product['currency']) . ")\nChildren: {$childNamesList}\nUploaded Photos: " . count($photoMeta) . "\n\nHurry up! Our holiday offer is ending soon and North Pole video slots are filling up fast. If you haven't finished paying on Stripe yet, click the button below to complete your payment right away.\n\n(If you already completed your Stripe payment a moment ago, you can safely ignore this message — your confirmation is on the way!)\n\nWarm holiday wishes,\nThe {$settings['site_name']} Team",
                $parentContactReply ?: null,
                [],
                false,
                [
                    'badge' => '⏳ Waiting for Payment · Offer Ending Soon',
                    'heading' => "Hurry Up — Complete Your {$settings['site_name']} Order!",
                    'ctaUrl' => $resumePayUrl,
                    'ctaLabel' => '💳 Complete Payment Now →',
                    'highlightTitle' => '🔥 Hurry Up — Holiday Offer Ending Soon!',
                    'highlightBox' => 'Your personalization details are reserved, and your video enters production the moment payment is confirmed. Complete your payment before our seasonal holiday offer closes!',
                ]
            );
        } else {
            send_santaroo_mail(
                $parentEmail,
                "We received your {$settings['site_name']} order ({$orderNumber})",
                "Hi {$parentName},\n\nThank you for ordering from {$settings['site_name']}! Santa's workshop has received your personalization details.\n\nOrder Reference: {$orderNumber}\nPackage: {$product['name']} (" . format_money((float)$product['price'], (string)$product['currency']) . ")\nChildren: {$childNamesList}\nUploaded Photos: " . count($photoMeta) . "\n\nWhat happens next?\nOnce your order is confirmed, our team crafts your personalized Santa greeting and emails you a private video link as soon as it is ready.\n\nPlease note: Due to high volume, the video generation will take up to 24hrs.\n\nWarm holiday wishes,\nThe {$settings['site_name']} Team",
                $parentContactReply ?: null,
                [],
                false,
                [
                    'badge' => 'Order Confirmed',
                    'heading' => "Thank you for your order, {$parentName}!",
                    'highlightTitle' => '⏱ Video Generation Notice',
                    'highlightBox' => "Due to high volume, the video generation will take up to 24hrs.\n\n100% Family Privacy Promise: Your family photos and videos are kept strictly private and are NEVER publicly disclosed.",
                ]
            );
        }
        unset($attachments);

        json_response(['id' => $orderId, 'orderNumber' => $orderNumber, 'checkoutUrl' => $checkoutUrl, 'stripeMode' => $stripeMode], 201);
    }

    // ---- PUBLIC: POST /api/letters ----
    if ($path === '/api/letters' && $method === 'POST') {
        $d = get_json_input();
        $childName = trim((string)($d['childName'] ?? ''));
        $wishlist = trim((string)($d['wishlist'] ?? ''));
        $age = trim((string)($d['age'] ?? ''));
        $goodDeed = trim((string)($d['goodDeed'] ?? ''));
        $parentEmail = trim((string)($d['parentEmail'] ?? ''));
        if ($childName === '' || $wishlist === '') {
            json_response(['error' => "Please enter the child's name and Christmas wishes."], 400);
        }
        if ($parentEmail !== '' && !filter_var($parentEmail, FILTER_VALIDATE_EMAIL)) {
            json_response(['error' => 'Please enter a valid parent email address.'], 400);
        }
        $pdo->prepare('INSERT INTO letters (child_name, age, good_deed, wishlist, parent_email, created_at) VALUES (?, ?, ?, ?, ?, ?)')
            ->execute([$childName, $age, $goodDeed, $wishlist, $parentEmail, gmdate('c')]);

        if ($parentEmail !== '') {
            $s = get_settings();
            send_santaroo_mail(
                $parentEmail,
                "{$childName}'s Letter to Santa — {$s['site_name']}",
                "Here is a keepsake copy of {$childName}'s letter sent to Santa via {$s['site_name']}:\n\nGood deed: " . ($goodDeed ?: 'Spreading holiday cheer!') . "\nChristmas wishes:\n{$wishlist}\n\nWarm holiday wishes,\n{$s['site_name']}"
            );
        }
        json_response(['ok' => true], 201);
    }

    // ---- PUBLIC: LIVE CHAT WITH SANTA & ELVES ----
    if ($path === '/api/chat/start' && $method === 'POST') {
        $d = get_json_input();
        $name = trim((string)($d['name'] ?? ''));
        $email = strtolower(trim((string)($d['email'] ?? '')));
        $phone = trim((string)($d['phone'] ?? ''));
        $firstMsg = trim((string)($d['message'] ?? ''));

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            json_response(['error' => 'Please enter a valid email address so Santa & the Elves can reach you.'], 400);
        }
        $phoneDigits = preg_replace('/\D+/', '', $phone);
        if (strlen($phoneDigits) < 6 || strlen($phone) > 32) {
            json_response(['error' => 'Please enter a valid phone number (at least 6 digits).'], 400);
        }
        if ($name === '') {
            $name = explode('@', $email)[0];
        }
        $name = substr($name, 0, 80);
        $phone = substr($phone, 0, 32);

        $token = bin2hex(random_bytes(24));
        $now = gmdate('c');
        $welcome = "Ho, ho, ho! 🎅 Welcome to the North Pole Workshop, {$name}! One of Santa's friendly Elves is right here — ask us anything about your personalized Santa video, photos, or order!";
        $lastText = $firstMsg !== '' ? substr($firstMsg, 0, 240) : 'Started a new chat';

        $pdo->prepare('INSERT INTO chat_sessions (session_token, visitor_name, visitor_email, visitor_phone, status, unread_admin, unread_visitor, last_message, last_message_at, created_at) VALUES (?, ?, ?, ?, ?, 1, 0, ?, ?, ?)')
            ->execute([$token, $name, $email, $phone, 'open', $lastText, $now, $now]);
        $sid = (int)$pdo->lastInsertId();

        $pdo->prepare('INSERT INTO chat_messages (session_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
            ->execute([$sid, 'admin', $welcome, $now]);
        if ($firstMsg !== '') {
            $pdo->prepare('INSERT INTO chat_messages (session_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
                ->execute([$sid, 'visitor', substr($firstMsg, 0, 1500), $now]);
        }

        // Notify admin inbox so they can jump straight into live chat
        $s = get_settings();
        $adminInbox = trim((string)($s['mail_admin_email'] ?: $s['contact_email']));
        if ($adminInbox !== '') {
            $baseUrl = rtrim(get_base_url(), '/');
            send_santaroo_mail(
                $adminInbox,
                "💬 New Santa & Elves Chat from {$name}",
                "A visitor just started a live chat on {$s['site_name']}!\n\nName: {$name}\nEmail: {$email}\nPhone: {$phone}\n" . ($firstMsg !== '' ? "\nFirst message:\n{$firstMsg}\n" : '') . "\nOpen your Admin Panel → Santa & Elves Chat to reply right away!",
                $email,
                [],
                false,
                [
                    'badge' => '💬 Live Chat Started',
                    'heading' => "New Chat from {$name}",
                    'ctaUrl' => $baseUrl . '/admin',
                    'ctaLabel' => 'Open Live Chat in Admin →',
                ]
            );
        }

        $sess = $pdo->query("SELECT id, visitor_name, visitor_email, visitor_phone, status, created_at FROM chat_sessions WHERE id = {$sid}")->fetch();
        $msgs = $pdo->query("SELECT id, sender, body, created_at FROM chat_messages WHERE session_id = {$sid} ORDER BY id ASC")->fetchAll();
        json_response(['token' => $token, 'session' => $sess, 'messages' => $msgs], 201);
    }

    if ($path === '/api/chat/poll' && $method === 'GET') {
        $token = trim((string)($_GET['token'] ?? ''));
        $after = max(0, (int)($_GET['after'] ?? 0));
        $peek = (($_GET['peek'] ?? '') === '1');
        if ($token === '') json_response(['error' => 'Missing chat token.'], 400);

        $st = $pdo->prepare('SELECT * FROM chat_sessions WHERE session_token = ? LIMIT 1');
        $st->execute([$token]);
        $sess = $st->fetch();
        if (!$sess) json_response(['error' => 'Chat session not found.'], 404);

        $mst = $pdo->prepare('SELECT id, sender, body, created_at FROM chat_messages WHERE session_id = ? AND id > ? ORDER BY id ASC');
        $mst->execute([(int)$sess['id'], $after]);
        $msgs = $mst->fetchAll();

        if (!$peek && (int)$sess['unread_visitor'] > 0) {
            $pdo->prepare('UPDATE chat_sessions SET unread_visitor = 0 WHERE id = ?')->execute([(int)$sess['id']]);
            $sess['unread_visitor'] = 0;
        }
        json_response([
            'session' => [
                'id' => (int)$sess['id'],
                'visitor_name' => $sess['visitor_name'],
                'visitor_email' => $sess['visitor_email'],
                'visitor_phone' => $sess['visitor_phone'],
                'status' => $sess['status'],
                'unread_visitor' => (int)$sess['unread_visitor'],
            ],
            'messages' => $msgs,
        ]);
    }

    if ($path === '/api/chat/message' && $method === 'POST') {
        $d = get_json_input();
        $token = trim((string)($d['token'] ?? ''));
        $body = trim((string)($d['message'] ?? ''));
        if ($token === '') json_response(['error' => 'Missing chat token.'], 400);
        if ($body === '') json_response(['error' => 'Please enter a message.'], 400);
        $body = substr($body, 0, 1500);

        $st = $pdo->prepare('SELECT * FROM chat_sessions WHERE session_token = ? LIMIT 1');
        $st->execute([$token]);
        $sess = $st->fetch();
        if (!$sess) json_response(['error' => 'Chat session expired. Please start a new chat.'], 404);

        $now = gmdate('c');
        $pdo->prepare('INSERT INTO chat_messages (session_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
            ->execute([(int)$sess['id'], 'visitor', $body, $now]);
        $mid = (int)$pdo->lastInsertId();
        $pdo->prepare("UPDATE chat_sessions SET status = 'open', unread_admin = unread_admin + 1, last_message = ?, last_message_at = ? WHERE id = ?")
            ->execute([substr($body, 0, 240), $now, (int)$sess['id']]);

        json_response(['message' => ['id' => $mid, 'sender' => 'visitor', 'body' => $body, 'created_at' => $now]], 201);
    }

    // ---- PUBLIC: POST /api/contact ----
    if ($path === '/api/contact' && $method === 'POST') {
        $d = get_json_input();
        $name = trim((string)($d['name'] ?? ''));
        $email = trim((string)($d['email'] ?? ''));
        $subject = trim((string)($d['subject'] ?? ''));
        $message = trim((string)($d['message'] ?? ''));
        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($message) < 5) {
            json_response(['error' => 'Please enter your name, valid email, and message.'], 400);
        }
        $pdo->prepare('INSERT INTO contact_messages (name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?)')
            ->execute([$name, $email, $subject, $message, gmdate('c')]);

        $s = get_settings();
        $adminInbox = trim((string)($s['mail_admin_email'] ?: $s['contact_email']));
        if ($adminInbox !== '') {
            send_santaroo_mail($adminInbox, "[{$s['site_name']} Contact] " . ($subject ?: 'New message'), "From: {$name} <{$email}>\n\n{$message}", $email);
        }
        json_response(['ok' => true], 201);
    }

    // ---- STRIPE WEBHOOK: POST /api/webhooks/stripe ----
    if ($path === '/api/webhooks/stripe' && $method === 'POST') {
        $settings = get_settings();
        $whSec = decrypt_secret($settings['stripe_webhook_sec_enc'] ?? '');
        $payload = file_get_contents('php://input') ?: '';
        $sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
        $event = verify_stripe_webhook($payload, $sig, $whSec);
        if (!$event) json_response(['error' => 'Invalid Stripe webhook signature'], 400);

        $type = $event['type'] ?? '';
        if ($type === 'checkout.session.completed') {
            $obj = $event['data']['object'] ?? [];
            $orderNum = $obj['metadata']['orderNumber'] ?? $obj['client_reference_id'] ?? '';
            if ($orderNum !== '') {
                $pdo->prepare("UPDATE orders SET payment_status = 'paid', stripe_session_id = ? WHERE order_number = ?")
                    ->execute([(string)($obj['id'] ?? ''), $orderNum]);
                $o = $pdo->prepare('SELECT * FROM orders WHERE order_number = ?');
                $o->execute([$orderNum]);
                if ($ord = $o->fetch()) {
                    $replyTo = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));
                    send_santaroo_mail(
                        (string)$ord['parent_email'],
                        "🎉 Payment Confirmed — {$settings['site_name']} ({$orderNum})",
                        "Hi {$ord['parent_name']},\n\nYour payment for order {$orderNum} ({$ord['product_name']}) has been confirmed! Santa's workshop will begin crafting your personalized greeting right away.\n\nPlease note: Due to high volume, the video generation will take up to 24hrs.\n\nWe will email you your private video link as soon as it's ready.\n\nWarm holiday wishes,\nThe {$settings['site_name']} Team",
                        $replyTo ?: null,
                        [],
                        false,
                        [
                            'badge' => 'Payment Confirmed',
                            'heading' => "Thank you — your payment is confirmed!",
                            'highlightTitle' => '⏱ Video Generation Notice',
                            'highlightBox' => "Due to high volume, the video generation will take up to 24hrs. We will send your private HD video link straight to this email as soon as it is ready!",
                        ]
                    );
                }
            }
        } elseif ($type === 'checkout.session.expired') {
            $obj = $event['data']['object'] ?? [];
            $orderNum = $obj['metadata']['orderNumber'] ?? $obj['client_reference_id'] ?? '';
            if ($orderNum !== '') {
                $o = $pdo->prepare('SELECT * FROM orders WHERE order_number = ?');
                $o->execute([$orderNum]);
                if ($ord = $o->fetch()) {
                    if ($ord['payment_status'] !== 'paid') {
                        $pdo->prepare("UPDATE orders SET payment_status = 'unpaid' WHERE id = ?")->execute([$ord['id']]);
                        $ord['payment_status'] = 'unpaid';
                        send_waiting_for_payment_email($pdo, $ord, false);
                    }
                }
            }
        }
        json_response(['received' => true]);
    }

    // ---- CRON / ON-DEMAND SWEEP: GET /api/cron/payment-reminders ----
    if ($path === '/api/cron/payment-reminders' && $method === 'GET') {
        $sent = process_pending_payment_reminders($pdo, false);
        json_response(['ok' => true, 'remindersSent' => $sent]);
    }

    // ---- ADMIN AUTH: POST /api/admin/login ----
    if ($path === '/api/admin/login' && $method === 'POST') {
        $d = get_json_input();
        $rawIdentifier = strtolower(trim((string)($d['email'] ?? $d['username'] ?? '')));
        $email = ($rawIdentifier === strtolower(trim((string)SANTAROO_ADMIN_USERNAME)))
            ? strtolower(trim((string)SANTAROO_ADMIN_EMAIL))
            : $rawIdentifier;
        $password = (string)($d['password'] ?? '');
        $ip = get_client_ip();

        $windowStart = time() - 900;
        $rl = $pdo->prepare('SELECT COUNT(*) FROM login_attempts WHERE success = 0 AND attempted_at >= ? AND (ip = ? OR email = ?)');
        $rl->execute([$windowStart, $ip, $email]);
        if ((int)$rl->fetchColumn() >= 5) {
            header('Retry-After: 900');
            json_response(['error' => 'Too many failed login attempts. Please wait 15 minutes.'], 429);
        }

        $uStmt = $pdo->prepare('SELECT * FROM admin_users WHERE email = ?');
        $uStmt->execute([$email]);
        $user = $uStmt->fetch();
        $valid = $user && password_verify($password, (string)$user['password_hash']);

        $pdo->prepare('INSERT INTO login_attempts (ip, email, success, attempted_at) VALUES (?, ?, ?, ?)')
            ->execute([$ip, $email, $valid ? 1 : 0, time()]);

        if (!$valid) json_response(['error' => 'Invalid email or password.'], 401);

        $rawToken = bin2hex(random_bytes(32));
        $csrf = bin2hex(random_bytes(24));
        $tokenHash = hash_hmac('sha256', $rawToken, SANTAROO_APP_SECRET);
        $expires = time() + 7 * 86400;

        $pdo->prepare('INSERT INTO admin_sessions (token_hash, csrf_token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
            ->execute([$tokenHash, $csrf, $user['id'], $expires, gmdate('c')]);
        set_admin_cookie($rawToken, $expires);

        json_response(['ok' => true, 'email' => $user['email'], 'csrfToken' => $csrf]);
    }

    if ($path === '/api/admin/logout' && $method === 'POST') {
        $sess = require_admin_api(true);
        $pdo->prepare('DELETE FROM admin_sessions WHERE id = ?')->execute([$sess['id']]);
        set_admin_cookie('', time() - 3600);
        json_response(['ok' => true]);
    }

    // ---- ADMIN DASHBOARD ----
    if ($path === '/api/admin/dashboard' && $method === 'GET') {
        require_admin_api(false);
        $orders = $pdo->query('SELECT status, price, currency FROM orders')->fetchAll();
        $recent = $pdo->query('SELECT * FROM orders ORDER BY id DESC LIMIT 8')->fetchAll();
        $unread = (int)$pdo->query('SELECT COUNT(*) FROM contact_messages WHERE is_read = 0')->fetchColumn();
        $letters = (int)$pdo->query('SELECT COUNT(*) FROM letters')->fetchColumn();

        $rev = [];
        $newCount = 0; $prodCount = 0; $delivCount = 0;
        foreach ($orders as $o) {
            if ($o['status'] === 'new') $newCount++;
            if ($o['status'] === 'in_production') $prodCount++;
            if ($o['status'] === 'delivered') $delivCount++;
            if ($o['status'] !== 'refunded') {
                $c = $o['currency'] ?: 'AUD';
                $rev[$c] = ($rev[$c] ?? 0) + (float)$o['price'];
            }
        }
        $unreadChats = (int)$pdo->query('SELECT COALESCE(SUM(unread_admin), 0) FROM chat_sessions')->fetchColumn();
        json_response([
            'totalOrders' => count($orders),
            'newOrders' => $newCount,
            'inProduction' => $prodCount,
            'delivered' => $delivCount,
            'revenueByCurrency' => $rev,
            'unreadMessages' => $unread,
            'unreadChats' => $unreadChats,
            'letterCount' => $letters,
            'recentOrders' => $recent,
            'reach' => get_site_reach_stats($pdo),
        ]);
    }

    // ---- ADMIN ORDERS ----
    if ($path === '/api/admin/orders' && $method === 'GET') {
        require_admin_api(false);
        $status = trim((string)($_GET['status'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));
        $format = trim((string)($_GET['format'] ?? 'json'));

        $where = [];
        $params = [];
        if ($status !== '' && $status !== 'all') {
            $where[] = 'status = ?';
            $params[] = $status;
        }
        if ($search !== '') {
            $where[] = '(order_number LIKE ? OR parent_name LIKE ? OR parent_email LIKE ? OR product_name LIKE ? OR children_json LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like, $like, $like);
        }
        $sql = 'SELECT * FROM orders' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY id DESC';
        $st = $pdo->prepare($sql);
        $st->execute($params);
        $orders = $st->fetchAll();

        if ($format === 'csv') {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="santaroo-orders-' . gmdate('Y-m-d') . '.csv"');
            echo "Order Number,Date,Status,Payment Status,Package,Price,Currency,Parent Name,Parent Email,Children,Special Message,Internal Notes\r\n";
            foreach ($orders as $o) {
                $kids = json_decode((string)$o['children_json'], true) ?: [];
                $kidStr = implode('; ', array_map(static fn($c) => $c['name'] . (!empty($c['age']) ? " ({$c['age']})" : ''), $kids));
                echo implode(',', array_map('csv_cell', [
                    $o['order_number'], $o['created_at'], $o['status'], $o['payment_status'],
                    $o['product_name'], (string)$o['price'], $o['currency'], $o['parent_name'],
                    $o['parent_email'], $kidStr, $o['special_message'], $o['internal_notes'],
                ])) . "\r\n";
            }
            exit;
        }
        $limitBytes = get_effective_upload_limit_bytes();
        json_response([
            'orders' => $orders,
            'uploadMaxBytes' => $limitBytes,
            'uploadMaxLabel' => format_bytes_human($limitBytes),
            'zipSupported' => class_exists('ZipArchive'),
        ]);
    }

    // ---- ADMIN ORDER PHOTOS: DOWNLOAD / PREVIEW / ZIP / DELETE ----
    if (preg_match('#^/api/admin/orders/(\d+)/photos/(\d+)$#', $path, $m) && $method === 'GET') {
        require_admin_api(false);
        $orderId = (int)$m[1];
        $photoIdx = (int)$m[2];
        $st = $pdo->prepare('SELECT order_number, photos_meta_json FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);
        $photos = json_decode((string)$ord['photos_meta_json'], true) ?: [];
        $item = $photos[$photoIdx] ?? null;
        if (!$item || empty($item['storedName'])) json_response(['error' => 'Photo not available on server.'], 404);
        $safeOrder = preg_replace('/[^A-Za-z0-9_-]/', '', (string)$ord['order_number']);
        $filePath = ORDER_PHOTOS_DIR . '/' . $safeOrder . '/' . basename((string)$item['storedName']);
        if (!is_file($filePath)) json_response(['error' => 'Photo file has been deleted or is missing.'], 404);

        $mime = (string)($item['mimeType'] ?? 'image/jpeg');
        $dlName = preg_replace('/[^\w.\- ]/', '_', (string)($item['originalName'] ?? basename($filePath)));
        $forceDl = (($_GET['download'] ?? '') === '1');
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . (string)filesize($filePath));
        header('Cache-Control: private, max-age=300');
        header('Content-Disposition: ' . ($forceDl ? 'attachment' : 'inline') . '; filename="' . $dlName . '"');
        readfile($filePath);
        exit;
    }

    if (preg_match('#^/api/admin/orders/(\d+)/photos-zip$#', $path, $m) && $method === 'GET') {
        require_admin_api(false);
        if (!class_exists('ZipArchive')) json_response(['error' => 'ZIP extension is not enabled on this server.'], 500);
        $orderId = (int)$m[1];
        $st = $pdo->prepare('SELECT order_number, photos_meta_json FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);
        $photos = json_decode((string)$ord['photos_meta_json'], true) ?: [];
        $safeOrder = preg_replace('/[^A-Za-z0-9_-]/', '', (string)$ord['order_number']);

        $tmpZip = tempnam(sys_get_temp_dir(), 'sr_photos_');
        $zip = new ZipArchive();
        if ($zip->open($tmpZip, ZipArchive::OVERWRITE) !== true) {
            json_response(['error' => 'Could not create ZIP archive.'], 500);
        }
        $added = 0;
        foreach ($photos as $idx => $p) {
            if (empty($p['storedName'])) continue;
            $fp = ORDER_PHOTOS_DIR . '/' . $safeOrder . '/' . basename((string)$p['storedName']);
            if (is_file($fp)) {
                $entryName = sprintf('%02d-%s', $idx + 1, preg_replace('/[^\w.\- ]/', '_', (string)($p['originalName'] ?? basename($fp))));
                $zip->addFile($fp, $entryName);
                $added++;
            }
        }
        $zip->close();
        if ($added === 0) {
            @unlink($tmpZip);
            json_response(['error' => 'No downloadable photos found for this order.'], 404);
        }
        header('Content-Type: application/zip');
        header('Content-Disposition: attachment; filename="' . $safeOrder . '-photos.zip"');
        header('Content-Length: ' . (string)filesize($tmpZip));
        readfile($tmpZip);
        @unlink($tmpZip);
        exit;
    }

    if (preg_match('#^/api/admin/orders/(\d+)/photos$#', $path, $m) && $method === 'DELETE') {
        require_admin_api();
        $orderId = (int)$m[1];
        $st = $pdo->prepare('SELECT order_number, photos_meta_json FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);
        delete_order_photos_on_disk((string)$ord['order_number']);
        $photos = json_decode((string)$ord['photos_meta_json'], true) ?: [];
        foreach ($photos as &$p) {
            unset($p['storedName']);
            $p['deletedFromServer'] = true;
        }
        $pdo->prepare('UPDATE orders SET photos_meta_json = ? WHERE id = ?')
            ->execute([json_encode($photos, JSON_UNESCAPED_UNICODE), $orderId]);
        json_response(['ok' => true]);
    }

    // ---- ADMIN DELIVER ORDER (UPLOAD VIDEO OR EXTERNAL LINK + 72H EXPIRING EMAIL) ----
    if (preg_match('#^/api/admin/orders/(\d+)/deliver$#', $path, $m) && $method === 'POST') {
        require_admin_api();
        cleanup_expired_deliveries($pdo);
        $orderId = (int)$m[1];
        $st = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);

        $isMultipart = str_contains(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data');
        $d = $isMultipart ? $_POST : get_json_input();
        $mode = trim((string)($d['deliveryMode'] ?? ''));
        $externalUrl = trim((string)($d['externalUrl'] ?? ''));
        $customNote = trim((string)($d['deliveryNote'] ?? ''));
        $internalNotes = isset($d['internal_notes']) ? (string)$d['internal_notes'] : (string)$ord['internal_notes'];

        if (!in_array($mode, ['upload', 'link'], true)) {
            $mode = !empty($_FILES['video']['tmp_name']) ? 'upload' : 'link';
        }

        $deliveryUrl = '';
        $deliveryFile = '';
        $deliveryToken = '';
        $nowTs = time();
        $expiresTs = $nowTs + 72 * 3600;
        $deliveredAtIso = gmdate('c', $nowTs);
        $expiresAtIso = gmdate('c', $expiresTs);
        $baseUrl = rtrim(get_base_url(), '/');

        if ($mode === 'upload') {
            if (empty($_FILES['video']['tmp_name']) || !is_uploaded_file($_FILES['video']['tmp_name'])) {
                $errCode = (int)($_FILES['video']['error'] ?? -1);
                if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
                    json_response(['error' => 'Video file exceeds server upload limit (' . format_bytes_human(get_effective_upload_limit_bytes()) . '). Use the External Video Link option for larger files.'], 400);
                }
                json_response(['error' => 'Please select a video file to upload, or switch to External Video Link.'], 400);
            }
            $origName = (string)($_FILES['video']['name'] ?? 'video.mp4');
            $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
            $allowedExt = ['mp4', 'mov', 'webm', 'm4v'];
            if (!in_array($ext, $allowedExt, true)) {
                json_response(['error' => 'Only MP4, MOV, WebM, or M4V video files are supported.'], 400);
            }
            if (!is_dir(DELIVERIES_DIR)) {
                mkdir(DELIVERIES_DIR, 0750, true);
            }
            // Remove any previous uploaded video for this order
            if (!empty($ord['delivery_file'])) {
                $oldFile = DELIVERIES_DIR . '/' . basename((string)$ord['delivery_file']);
                if (is_file($oldFile)) @unlink($oldFile);
            }
            $deliveryToken = bin2hex(random_bytes(24));
            $safeOrder = preg_replace('/[^A-Za-z0-9_-]/', '', (string)$ord['order_number']);
            $deliveryFile = $safeOrder . '-' . substr($deliveryToken, 0, 12) . '.' . $ext;
            if (!move_uploaded_file($_FILES['video']['tmp_name'], DELIVERIES_DIR . '/' . $deliveryFile)) {
                json_response(['error' => 'Failed to save uploaded video on server.'], 500);
            }
            $deliveryUrl = $baseUrl . '/video-download?token=' . $deliveryToken;
        } else {
            if ($externalUrl === '' || !filter_var($externalUrl, FILTER_VALIDATE_URL) || !preg_match('#^https?://#i', $externalUrl)) {
                json_response(['error' => 'Please enter a valid video URL starting with https:// or http:// (or upload a video file).'], 400);
            }
            $deliveryUrl = $externalUrl;
        }

        $logLine = '[' . gmdate('Y-m-d H:i') . ' UTC] Delivered via ' . ($mode === 'upload' ? 'uploaded video' : 'external link') . ': ' . $deliveryUrl . ' (72h valid until ' . gmdate('Y-m-d H:i', $expiresTs) . ' UTC)';
        $nextNotes = trim($internalNotes) !== '' ? (trim($internalNotes) . "\n" . $logLine) : $logLine;

        $pdo->prepare('UPDATE orders SET status = ?, delivery_type = ?, delivery_url = ?, delivery_file = ?, delivery_token = ?, delivery_expires_at = ?, delivered_at = ?, internal_notes = ? WHERE id = ?')
            ->execute(['delivered', $mode, $deliveryUrl, $deliveryFile, $deliveryToken, $expiresAtIso, $deliveredAtIso, $nextNotes, $orderId]);

        $settings = get_settings();
        $kids = json_decode((string)$ord['children_json'], true) ?: [];
        $childNames = implode(', ', array_map(static fn($c) => (string)($c['name'] ?? ''), $kids));
        $expiresPretty = gmdate('D, j M Y · H:i', $expiresTs) . ' UTC';
        $replyTo = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));

        $msgBody = "Hi {$ord['parent_name']},\n\n"
            . "Ho! Ho! Ho! Great news — your personalized Santa video for {$childNames} (Order {$ord['order_number']}) is ready!\n\n"
            . ($customNote !== '' ? "A note from our workshop:\n{$customNote}\n\n" : '')
            . "Click the button below to watch and download your video:\n{$deliveryUrl}\n\n"
            . "Warm Christmas wishes,\nThe {$settings['site_name']} Team";

        $mailRes = send_santaroo_mail(
            (string)$ord['parent_email'],
            "🎅 Your {$settings['site_name']} Santa Video Is Ready! ({$ord['order_number']})",
            $msgBody,
            $replyTo ?: null,
            [],
            false,
            [
                'badge' => 'Order Delivered',
                'heading' => "Your Santa Video for {$childNames} Is Ready!",
                'ctaUrl' => $deliveryUrl,
                'ctaLabel' => '🎬 Watch & Download Your Santa Video →',
                'highlightTitle' => '⏰ Important: Video Link Valid for 72 Hours Only',
                'highlightBox' => "For your family's privacy, this video link is valid for 72 hours (until {$expiresPretty}). Please download and save the video to your device before the 72-hour window ends.",
            ]
        );

        $st->execute([$orderId]);
        json_response([
            'ok' => true,
            'order' => $st->fetch(),
            'deliveryUrl' => $deliveryUrl,
            'expiresAt' => $expiresAtIso,
            'email' => $mailRes,
        ]);
    }

    // ---- ADMIN SEND "WAITING FOR PAYMENT (OFFER ENDING SOON)" EMAIL ----
    if (preg_match('#^/api/admin/orders/(\d+)/payment-reminder$#', $path, $m) && $method === 'POST') {
        require_admin_api();
        $orderId = (int)$m[1];
        $st = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);
        if (($ord['payment_status'] ?? '') === 'paid') {
            json_response(['error' => 'This order is already marked as paid.'], 400);
        }
        $mailRes = send_waiting_for_payment_email($pdo, $ord, true);
        if (empty($mailRes['sent'])) {
            json_response(['error' => $mailRes['reason'] ?? 'Could not send Waiting for Payment email.'], 500);
        }
        $st->execute([$orderId]);
        json_response(['ok' => true, 'order' => $st->fetch(), 'email' => $mailRes]);
    }

    // ---- ADMIN SEND CUSTOM EMAIL TO CLIENT (MISSING DETAILS / FOLLOW-UP) ----
    if (preg_match('#^/api/admin/orders/(\d+)/email$#', $path, $m) && $method === 'POST') {
        require_admin_api();
        $orderId = (int)$m[1];
        $st = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
        $st->execute([$orderId]);
        $ord = $st->fetch();
        if (!$ord) json_response(['error' => 'Order not found.'], 404);

        $d = get_json_input();
        $subject = trim((string)($d['subject'] ?? ''));
        $message = trim((string)($d['message'] ?? ''));
        if ($subject === '' || strlen($message) < 5) {
            json_response(['error' => 'Please enter a subject and message for the client.'], 400);
        }

        $settings = get_settings();
        $replyTo = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));
        $mailRes = send_santaroo_mail(
            (string)$ord['parent_email'],
            $subject,
            $message,
            $replyTo ?: null,
            [],
            true,
            [
                'badge' => 'Order ' . $ord['order_number'],
                'heading' => $subject,
                'highlightTitle' => 'Need to reply with extra details or photos?',
                'highlightBox' => $replyTo
                    ? "Simply reply directly to this email (or write to {$replyTo}) with your order reference {$ord['order_number']}."
                    : "Please reply with your order reference {$ord['order_number']}.",
            ]
        );
        if (empty($mailRes['sent'])) {
            json_response(['error' => $mailRes['reason'] ?? 'Could not send email via PHP mail().'], 500);
        }

        $logLine = '[' . gmdate('Y-m-d H:i') . ' UTC] Emailed client (' . $ord['parent_email'] . ') — Subject: ' . $subject;
        $nextNotes = trim((string)$ord['internal_notes']) !== '' ? (trim((string)$ord['internal_notes']) . "\n" . $logLine) : $logLine;
        $pdo->prepare('UPDATE orders SET internal_notes = ? WHERE id = ?')->execute([$nextNotes, $orderId]);

        $st->execute([$orderId]);
        json_response(['ok' => true, 'order' => $st->fetch(), 'email' => $mailRes]);
    }

    if (preg_match('#^/api/admin/orders/(\d+)$#', $path, $m)) {
        require_admin_api();
        $id = (int)$m[1];
        if ($method === 'PATCH') {
            $d = get_json_input();
            $allowed = ['new', 'in_production', 'delivered', 'refunded'];
            $status = in_array($d['status'] ?? '', $allowed, true) ? $d['status'] : null;
            $notes = isset($d['internal_notes']) ? (string)$d['internal_notes'] : null;
            if ($status !== null) {
                $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$status, $id]);
            }
            if ($notes !== null) {
                $pdo->prepare('UPDATE orders SET internal_notes = ? WHERE id = ?')->execute([$notes, $id]);
            }
            $st = $pdo->prepare('SELECT * FROM orders WHERE id = ?');
            $st->execute([$id]);
            json_response(['order' => $st->fetch()]);
        }
        if ($method === 'DELETE') {
            $st = $pdo->prepare('SELECT order_number, delivery_file FROM orders WHERE id = ?');
            $st->execute([$id]);
            if ($ord = $st->fetch()) {
                delete_order_photos_on_disk((string)$ord['order_number']);
                if (!empty($ord['delivery_file'])) {
                    $df = DELIVERIES_DIR . '/' . basename((string)$ord['delivery_file']);
                    if (is_file($df)) @unlink($df);
                }
            }
            $pdo->prepare('DELETE FROM orders WHERE id = ?')->execute([$id]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN CONTENT ----
    if ($path === '/api/admin/content') {
        require_admin_api();
        if ($method === 'GET') {
            json_response([
                'content' => get_content_bundle(),
                'products' => $pdo->query('SELECT * FROM products ORDER BY sort_order ASC, id ASC')->fetchAll(),
                'faqs' => $pdo->query('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC')->fetchAll(),
                'testimonials' => $pdo->query('SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC')->fetchAll(),
                'stats' => $pdo->query('SELECT * FROM stats ORDER BY sort_order ASC, id ASC')->fetchAll(),
            ]);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            $key = (string)($d['sectionKey'] ?? '');
            $defaults = default_content_en();
            if (!isset($defaults[$key]) || !is_array($d['data'] ?? null)) {
                json_response(['error' => 'Invalid content section'], 400);
            }
            create_content_backup($pdo, "Before editing {$key}");
            $pdo->prepare('INSERT INTO content_sections (section_key, data_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(section_key) DO UPDATE SET data_json=excluded.data_json, updated_at=excluded.updated_at')
                ->execute([$key, json_encode($d['data'], JSON_UNESCAPED_UNICODE), gmdate('c')]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN PRODUCTS ----
    if ($path === '/api/admin/products') {
        require_admin_api();
        if ($method === 'POST') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before adding product');
            $count = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
            $slug = preg_replace('/[^a-z0-9-]+/', '-', strtolower(trim((string)($d['slug'] ?? 'pkg-' . time()))));
            $pdo->prepare('INSERT INTO products (slug, name, description, badge, features_json, price, currency, visible, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([
                    $slug, trim((string)($d['name'] ?? 'New Package')), trim((string)($d['description'] ?? '')),
                    trim((string)($d['badge'] ?? '')), json_encode($d['features'] ?? [], JSON_UNESCAPED_UNICODE),
                    (float)($d['price'] ?? 19), strtoupper(trim((string)($d['currency'] ?? 'AUD'))),
                    !empty($d['visible']) ? 1 : 0, !empty($d['featured']) ? 1 : 0, $count,
                ]);
            json_response(['ok' => true], 201);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            if (isset($d['orderedIds']) && is_array($d['orderedIds'])) {
                create_content_backup($pdo, 'Before reordering products');
                $st = $pdo->prepare('UPDATE products SET sort_order = ? WHERE id = ?');
                foreach (array_values($d['orderedIds']) as $idx => $pid) $st->execute([$idx, (int)$pid]);
                json_response(['ok' => true]);
            }
            create_content_backup($pdo, 'Before editing product ' . ($d['name'] ?? ''));
            $pdo->prepare('UPDATE products SET slug=?, name=?, description=?, badge=?, features_json=?, price=?, currency=?, visible=?, featured=? WHERE id=?')
                ->execute([
                    trim((string)$d['slug']), trim((string)$d['name']), trim((string)$d['description']),
                    trim((string)($d['badge'] ?? '')), json_encode($d['features'] ?? [], JSON_UNESCAPED_UNICODE),
                    (float)$d['price'], strtoupper(trim((string)$d['currency'])),
                    !empty($d['visible']) ? 1 : 0, !empty($d['featured']) ? 1 : 0, (int)$d['id'],
                ]);
            json_response(['ok' => true]);
        }
        if ($method === 'DELETE') {
            $id = (int)($_GET['id'] ?? 0);
            create_content_backup($pdo, 'Before deleting product');
            $pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN FAQS ----
    if ($path === '/api/admin/faqs') {
        require_admin_api();
        if ($method === 'POST') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before adding FAQ');
            $count = (int)$pdo->query('SELECT COUNT(*) FROM faqs')->fetchColumn();
            $pdo->prepare('INSERT INTO faqs (question, answer, visible, sort_order) VALUES (?, ?, ?, ?)')
                ->execute([trim((string)($d['question'] ?? 'New question?')), trim((string)($d['answer'] ?? 'Answer here.')), 1, $count]);
            json_response(['ok' => true], 201);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            if (isset($d['orderedIds']) && is_array($d['orderedIds'])) {
                create_content_backup($pdo, 'Before reordering FAQs');
                $st = $pdo->prepare('UPDATE faqs SET sort_order = ? WHERE id = ?');
                foreach (array_values($d['orderedIds']) as $idx => $fid) $st->execute([$idx, (int)$fid]);
                json_response(['ok' => true]);
            }
            create_content_backup($pdo, 'Before editing FAQ');
            $pdo->prepare('UPDATE faqs SET question=?, answer=?, visible=? WHERE id=?')
                ->execute([trim((string)$d['question']), trim((string)$d['answer']), !empty($d['visible']) ? 1 : 0, (int)$d['id']]);
            json_response(['ok' => true]);
        }
        if ($method === 'DELETE') {
            $id = (int)($_GET['id'] ?? 0);
            create_content_backup($pdo, 'Before deleting FAQ');
            $pdo->prepare('DELETE FROM faqs WHERE id = ?')->execute([$id]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN TESTIMONIALS & STATS ----
    if ($path === '/api/admin/testimonials') {
        require_admin_api();
        if ($method === 'POST') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before adding testimonial');
            $count = (int)$pdo->query('SELECT COUNT(*) FROM testimonials')->fetchColumn();
            $pdo->prepare('INSERT INTO testimonials (author_name, author_location, rating, quote, visible, sort_order) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([trim((string)($d['author_name'] ?? 'Parent')), trim((string)($d['author_location'] ?? '')), max(1, min(5, (int)($d['rating'] ?? 5))), trim((string)($d['quote'] ?? '')), 1, $count]);
            json_response(['ok' => true], 201);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before editing testimonial');
            $pdo->prepare('UPDATE testimonials SET author_name=?, author_location=?, rating=?, quote=?, visible=? WHERE id=?')
                ->execute([trim((string)$d['author_name']), trim((string)($d['author_location'] ?? '')), max(1, min(5, (int)$d['rating'])), trim((string)$d['quote']), !empty($d['visible']) ? 1 : 0, (int)$d['id']]);
            json_response(['ok' => true]);
        }
        if ($method === 'DELETE') {
            create_content_backup($pdo, 'Before deleting testimonial');
            $pdo->prepare('DELETE FROM testimonials WHERE id = ?')->execute([(int)($_GET['id'] ?? 0)]);
            json_response(['ok' => true]);
        }
    }

    if ($path === '/api/admin/stats') {
        require_admin_api();
        if ($method === 'POST') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before adding stat');
            $count = (int)$pdo->query('SELECT COUNT(*) FROM stats')->fetchColumn();
            $pdo->prepare('INSERT INTO stats (value, label, visible, sort_order) VALUES (?, ?, ?, ?)')
                ->execute([trim((string)($d['value'] ?? '100%')), trim((string)($d['label'] ?? 'Label')), 1, $count]);
            json_response(['ok' => true], 201);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before editing stat');
            $pdo->prepare('UPDATE stats SET value=?, label=?, visible=? WHERE id=?')
                ->execute([trim((string)$d['value']), trim((string)$d['label']), !empty($d['visible']) ? 1 : 0, (int)$d['id']]);
            json_response(['ok' => true]);
        }
        if ($method === 'DELETE') {
            create_content_backup($pdo, 'Before deleting stat');
            $pdo->prepare('DELETE FROM stats WHERE id = ?')->execute([(int)($_GET['id'] ?? 0)]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN MEDIA LIBRARY ----
    if ($path === '/api/admin/media') {
        require_admin_api();
        if ($method === 'GET') {
            json_response(['files' => $pdo->query('SELECT * FROM media_files ORDER BY id DESC')->fetchAll()]);
        }
        if ($method === 'POST') {
            if (empty($_FILES['file']['tmp_name']) || !is_uploaded_file($_FILES['file']['tmp_name'])) {
                json_response(['error' => 'Please choose an image file.'], 400);
            }
            $size = (int)$_FILES['file']['size'];
            if ($size <= 0 || $size > 5 * 1024 * 1024) json_response(['error' => 'Image exceeds 5 MB limit.'], 400);
            $bytes = file_get_contents($_FILES['file']['tmp_name']);
            $mime = detect_image_mime((string)$bytes);
            $extMap = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
            if (!$mime || !isset($extMap[$mime])) json_response(['error' => 'Only valid JPG, PNG, WebP, or GIF images allowed.'], 400);

            $safeName = time() . '-' . bin2hex(random_bytes(6)) . '.' . $extMap[$mime];
            if (!is_dir(UPLOADS_DIR)) mkdir(UPLOADS_DIR, 0755, true);
            file_put_contents(UPLOADS_DIR . '/' . $safeName, $bytes);
            $url = '/uploads/' . $safeName;
            $orig = preg_replace('/[^\w.\- ]/', '_', basename((string)$_FILES['file']['name']));
            $pdo->prepare('INSERT INTO media_files (filename, original_name, mime_type, size_bytes, url, created_at) VALUES (?, ?, ?, ?, ?, ?)')
                ->execute([$safeName, $orig, $mime, $size, $url, gmdate('c')]);
            if (($_POST['setAsLogo'] ?? '') === 'true') {
                create_content_backup($pdo, 'Before updating logo');
                $pdo->prepare("UPDATE site_settings SET logo_url = ?, updated_at = ? WHERE id = 'singleton'")->execute([$url, gmdate('c')]);
            }
            json_response(['ok' => true, 'url' => $url], 201);
        }
        if ($method === 'DELETE') {
            $id = (int)($_GET['id'] ?? 0);
            $st = $pdo->prepare('SELECT * FROM media_files WHERE id = ?');
            $st->execute([$id]);
            if ($f = $st->fetch()) {
                @unlink(UPLOADS_DIR . '/' . basename((string)$f['filename']));
                $pdo->prepare('DELETE FROM media_files WHERE id = ?')->execute([$id]);
            }
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN SETTINGS ----
    if ($path === '/api/admin/settings') {
        require_admin_api();
        if ($method === 'GET') {
            $s = get_settings();
            unset($s['stripe_secret_key_enc'], $s['stripe_webhook_sec_enc']);
            json_response(['settings' => $s]);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            create_content_backup($pdo, 'Before updating site settings');
            $pdo->prepare("UPDATE site_settings SET site_name=?, logo_url=?, accent_color=?, checkout_url=?, analytics_id=?, countdown_deadline=?, announcement_enabled=?, sample_video_url=?, contact_email=?, contact_phone=?, contact_address=?, social_instagram=?, social_facebook=?, social_youtube=?, social_tiktok=?, updated_at=? WHERE id='singleton'")
                ->execute([
                    trim((string)($d['site_name'] ?? 'Santaroo')),
                    trim((string)($d['logo_url'] ?? '/brand/santaroo-logo.svg')),
                    normalize_hex((string)($d['accent_color'] ?? '#DD070F')),
                    trim((string)($d['checkout_url'] ?? '')),
                    trim((string)($d['analytics_id'] ?? '')),
                    trim((string)($d['countdown_deadline'] ?? '')),
                    !empty($d['announcement_enabled']) ? 1 : 0,
                    trim((string)($d['sample_video_url'] ?? '')),
                    trim((string)($d['contact_email'] ?? '')),
                    trim((string)($d['contact_phone'] ?? '')),
                    trim((string)($d['contact_address'] ?? '')),
                    trim((string)($d['social_instagram'] ?? '')),
                    trim((string)($d['social_facebook'] ?? '')),
                    trim((string)($d['social_youtube'] ?? '')),
                    trim((string)($d['social_tiktok'] ?? '')),
                    gmdate('c'),
                ]);
            json_response(['ok' => true]);
        }
    }

    // ---- ADMIN INTEGRATIONS (STRIPE + NATIVE PHP MAIL) ----
    if ($path === '/api/admin/integrations') {
        require_admin_api();
        if ($method === 'GET') {
            $s = get_settings();
            json_response([
                'stripe' => [
                    'stripeEnabled' => (bool)$s['stripe_enabled'],
                    'stripePublishableKey' => $s['stripe_publishable_key'],
                    'hasStripeSecretKey' => !empty($s['stripe_secret_key_enc']),
                    'stripeSecretKeyMasked' => mask_secret($s['stripe_secret_key_enc']),
                    'hasStripeWebhookSecret' => !empty($s['stripe_webhook_sec_enc']),
                    'stripeWebhookSecretMasked' => mask_secret($s['stripe_webhook_sec_enc']),
                    'checkoutUrl' => $s['checkout_url'],
                    'webhookEndpointUrl' => get_base_url() . '/api/webhooks/stripe',
                ],
                'mail' => [
                    'mailEnabled' => (bool)$s['mail_enabled'],
                    'mailFromName' => $s['mail_from_name'] ?: 'Santaroo',
                    'mailFromEmail' => $s['mail_from_email'] ?: 'noreply@santaroo.com.au',
                    'mailAdminEmail' => $s['mail_admin_email'] ?: $s['contact_email'],
                ],
            ]);
        }
        if ($method === 'PUT') {
            $d = get_json_input();
            $cur = get_settings();

            $pk = isset($d['stripePublishableKey']) ? trim((string)$d['stripePublishableKey']) : $cur['stripe_publishable_key'];
            if ($pk !== '' && !str_starts_with($pk, 'pk_test_') && !str_starts_with($pk, 'pk_live_')) {
                json_response(['error' => 'Publishable key must start with pk_test_ or pk_live_.'], 400);
            }
            $skPlain = trim((string)($d['stripeSecretKey'] ?? ''));
            if ($skPlain !== '' && !str_starts_with($skPlain, 'sk_test_') && !str_starts_with($skPlain, 'sk_live_') && !str_starts_with($skPlain, 'rk_')) {
                json_response(['error' => 'Secret key must start with sk_test_, sk_live_, or rk_.'], 400);
            }
            $nextSkEnc = !empty($d['clearStripeSecretKey']) ? '' : ($skPlain !== '' ? encrypt_secret($skPlain) : $cur['stripe_secret_key_enc']);
            $whPlain = trim((string)($d['stripeWebhookSecret'] ?? ''));
            $nextWhEnc = !empty($d['clearStripeWebhookSecret']) ? '' : ($whPlain !== '' ? encrypt_secret($whPlain) : $cur['stripe_webhook_sec_enc']);

            $stripeEnabled = isset($d['stripeEnabled']) ? (bool)$d['stripeEnabled'] : (bool)$cur['stripe_enabled'];
            if ($stripeEnabled && $nextSkEnc === '') {
                json_response(['error' => 'Please enter a Stripe Secret Key before enabling Stripe Gateway.'], 400);
            }

            $mailFromEmail = isset($d['mailFromEmail']) ? trim((string)$d['mailFromEmail']) : $cur['mail_from_email'];
            if (!filter_var($mailFromEmail, FILTER_VALIDATE_EMAIL)) {
                json_response(['error' => 'Please enter a valid Sender Email address.'], 400);
            }

            $pdo->prepare("UPDATE site_settings SET stripe_enabled=?, stripe_publishable_key=?, stripe_secret_key_enc=?, stripe_webhook_sec_enc=?, checkout_url=?, mail_enabled=?, mail_from_name=?, mail_from_email=?, mail_admin_email=?, updated_at=? WHERE id='singleton'")
                ->execute([
                    $stripeEnabled ? 1 : 0,
                    $pk,
                    $nextSkEnc,
                    $nextWhEnc,
                    isset($d['checkoutUrl']) ? trim((string)$d['checkoutUrl']) : $cur['checkout_url'],
                    isset($d['mailEnabled']) ? ((bool)$d['mailEnabled'] ? 1 : 0) : (int)$cur['mail_enabled'],
                    isset($d['mailFromName']) ? trim((string)$d['mailFromName']) : $cur['mail_from_name'],
                    $mailFromEmail,
                    isset($d['mailAdminEmail']) ? trim((string)$d['mailAdminEmail']) : $cur['mail_admin_email'],
                    gmdate('c'),
                ]);
            json_response(['ok' => true]);
        }
    }

    if ($path === '/api/admin/test-stripe' && $method === 'POST') {
        require_admin_api();
        $d = get_json_input();
        $cur = get_settings();
        $key = trim((string)($d['stripeSecretKey'] ?? '')) ?: decrypt_secret($cur['stripe_secret_key_enc'] ?? '');
        if ($key === '') json_response(['error' => 'No Stripe Secret Key configured to test.'], 400);
        $res = stripe_request('GET', '/v1/balance', $key);
        if (!$res['ok']) json_response(['error' => 'Stripe rejected key: ' . $res['error']], 400);
        $mode = str_starts_with($key, 'sk_live_') ? 'Live Mode' : 'Test Mode';
        json_response(['ok' => true, 'mode' => $mode]);
    }

    if ($path === '/api/admin/test-email' && $method === 'POST') {
        require_admin_api();
        $d = get_json_input();
        $to = trim((string)($d['to'] ?? ''));
        $s = get_settings();
        $res = send_santaroo_mail(
            $to,
            "[{$s['site_name']}] Test email from " . ($s['mail_from_email'] ?: 'noreply@santaroo.com.au'),
            "Hello!\n\nThis test email confirms native PHP mail() is working on your hosting server.\nSender: {$s['mail_from_name']} <{$s['mail_from_email']}>\nTime: " . gmdate('c'),
            null,
            [],
            true
        );
        if (!$res['sent']) json_response(['error' => $res['reason'] ?? 'Failed to send email'], 400);
        json_response(['ok' => true, 'from' => $res['from']]);
    }

    // ---- ADMIN BACKUPS ----
    if ($path === '/api/admin/backups') {
        require_admin_api();
        if ($method === 'GET') {
            json_response(['backups' => $pdo->query('SELECT id, summary, created_at FROM content_backups ORDER BY id DESC LIMIT 20')->fetchAll()]);
        }
        if ($method === 'POST') {
            $d = get_json_input();
            $restored = restore_content_backup($pdo, (int)($d['backupId'] ?? 0));
            json_response(['ok' => true, 'restoredSummary' => $restored]);
        }
    }

    // ---- ADMIN LIVE CHATS (SANTA & ELVES) ----
    if ($path === '/api/admin/chats' && $method === 'GET') {
        require_admin_api(false);
        $chats = $pdo->query('SELECT id, visitor_name, visitor_email, visitor_phone, status, unread_admin, last_message, last_message_at, created_at FROM chat_sessions ORDER BY last_message_at DESC, id DESC LIMIT 100')->fetchAll();
        $totalUnread = 0;
        foreach ($chats as $c) $totalUnread += (int)$c['unread_admin'];
        json_response(['chats' => $chats, 'totalUnread' => $totalUnread]);
    }

    if (preg_match('#^/api/admin/chats/(\d+)$#', $path, $m)) {
        $cid = (int)$m[1];
        if ($method === 'GET') {
            require_admin_api(false);
            $st = $pdo->prepare('SELECT id, visitor_name, visitor_email, visitor_phone, status, unread_admin, last_message, last_message_at, created_at FROM chat_sessions WHERE id = ?');
            $st->execute([$cid]);
            $sess = $st->fetch();
            if (!$sess) json_response(['error' => 'Chat not found'], 404);
            $pdo->prepare('UPDATE chat_sessions SET unread_admin = 0 WHERE id = ?')->execute([$cid]);
            $sess['unread_admin'] = 0;
            $mst = $pdo->prepare('SELECT id, sender, body, created_at FROM chat_messages WHERE session_id = ? ORDER BY id ASC');
            $mst->execute([$cid]);
            json_response(['session' => $sess, 'messages' => $mst->fetchAll()]);
        }
        if ($method === 'PATCH') {
            require_admin_api();
            $d = get_json_input();
            $status = ($d['status'] ?? 'open') === 'closed' ? 'closed' : 'open';
            $pdo->prepare('UPDATE chat_sessions SET status = ? WHERE id = ?')->execute([$status, $cid]);
            json_response(['ok' => true, 'status' => $status]);
        }
        if ($method === 'DELETE') {
            require_admin_api();
            $pdo->prepare('DELETE FROM chat_messages WHERE session_id = ?')->execute([$cid]);
            $pdo->prepare('DELETE FROM chat_sessions WHERE id = ?')->execute([$cid]);
            json_response(['ok' => true]);
        }
    }

    if (preg_match('#^/api/admin/chats/(\d+)/reply$#', $path, $m) && $method === 'POST') {
        require_admin_api();
        $cid = (int)$m[1];
        $d = get_json_input();
        $body = trim((string)($d['message'] ?? ''));
        if ($body === '') json_response(['error' => 'Reply message cannot be empty.'], 400);
        $body = substr($body, 0, 2000);

        $st = $pdo->prepare('SELECT id, session_token, visitor_name, visitor_email, visitor_phone FROM chat_sessions WHERE id = ?');
        $st->execute([$cid]);
        $sess = $st->fetch();
        if (!$sess) json_response(['error' => 'Chat not found'], 404);

        $now = gmdate('c');
        $pdo->prepare('INSERT INTO chat_messages (session_id, sender, body, created_at) VALUES (?, ?, ?, ?)')
            ->execute([$cid, 'admin', $body, $now]);
        $mid = (int)$pdo->lastInsertId();
        $pdo->prepare("UPDATE chat_sessions SET status = 'open', unread_admin = 0, unread_visitor = unread_visitor + 1, last_message = ?, last_message_at = ? WHERE id = ?")
            ->execute([substr($body, 0, 240), $now, $cid]);

        // Also send a branded email notification to the client with Santa & Elves' reply + resume chat link
        $mailSent = false;
        $visitorEmail = trim((string)($sess['visitor_email'] ?? ''));
        if ($visitorEmail !== '' && filter_var($visitorEmail, FILTER_VALIDATE_EMAIL)) {
            $s = get_settings();
            $siteName = (string)($s['site_name'] ?: 'Santaroo');
            $replyTo = trim((string)($s['contact_email'] ?: $s['mail_admin_email']));
            $vName = trim((string)($sess['visitor_name'] ?: 'there'));
            $resumeChatUrl = rtrim(get_base_url(), '/') . '/?chat=' . urlencode((string)$sess['session_token']);
            $mailRes = send_santaroo_mail(
                $visitorEmail,
                "🎅 Santa & the Elves replied to your chat — {$siteName}",
                "Hi {$vName},\n\nHo, ho, ho! Santa's Elves just replied to your live chat on {$siteName}:\n\n\"{$body}\"\n\nClick the button below to continue chatting right on our website, or simply reply to this email.\n\nWarm holiday wishes,\nSanta & the Elves at {$siteName}",
                $replyTo ?: null,
                [],
                false,
                [
                    'badge' => '🎅 Reply from Santa & Elves',
                    'heading' => "You have a new reply from the North Pole!",
                    'highlightTitle' => '💬 Message from Santa & Elves',
                    'highlightBox' => $body,
                    'ctaUrl' => $resumeChatUrl,
                    'ctaLabel' => '💬 Continue Chatting with Santa & Elves →',
                ]
            );
            $mailSent = !empty($mailRes['sent']);
        }

        json_response([
            'message' => ['id' => $mid, 'sender' => 'admin', 'body' => $body, 'created_at' => $now],
            'emailSent' => $mailSent,
        ], 201);
    }

    // ---- ADMIN MESSAGES & LETTERS ----
    if ($path === '/api/admin/messages') {
        require_admin_api();
        if ($method === 'GET') {
            json_response([
                'messages' => $pdo->query('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50')->fetchAll(),
                'letters' => $pdo->query('SELECT * FROM letters ORDER BY id DESC LIMIT 50')->fetchAll(),
            ]);
        }
        if ($method === 'PATCH') {
            $d = get_json_input();
            $pdo->prepare('UPDATE contact_messages SET is_read = ? WHERE id = ?')->execute([!empty($d['is_read']) ? 1 : 0, (int)($d['id'] ?? 0)]);
            json_response(['ok' => true]);
        }
    }

    json_response(['error' => 'Not found'], 404);
}
