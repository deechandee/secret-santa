<?php
declare(strict_types=1);

function stripe_request(string $method, string $path, string $secretKey, array $params = []): array {
    $ch = curl_init('https://api.stripe.com' . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
        CURLOPT_USERPWD => $secretKey . ':',
        CURLOPT_HTTPHEADER => ['Stripe-Version: 2024-06-20'],
    ]);
    if (strtoupper($method) === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
    }
    $raw = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);

    if ($raw === false) {
        return ['ok' => false, 'status' => 0, 'error' => $err ?: 'Network error connecting to Stripe'];
    }
    $data = json_decode($raw, true);
    if ($code >= 200 && $code < 300 && is_array($data)) {
        return ['ok' => true, 'status' => $code, 'data' => $data];
    }
    $msg = $data['error']['message'] ?? ('Stripe API HTTP ' . $code);
    return ['ok' => false, 'status' => $code, 'error' => $msg];
}

function to_stripe_amount(float $price, string $currency): int {
    $zero = ['BIF','CLP','DJF','GNF','JPY','KMF','KRW','MGA','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF'];
    return in_array(strtoupper($currency), $zero, true) ? (int)round($price) : (int)round($price * 100);
}

function create_stripe_checkout_session(array $order, string $childrenList): array {
    $settings = get_settings();
    if (empty($settings['stripe_enabled'])) {
        return ['enabled' => false];
    }
    $secret = decrypt_secret($settings['stripe_secret_key_enc'] ?? '');
    if ($secret === '') {
        return ['enabled' => false];
    }

    $baseUrl = get_base_url();
    $orderNum = $order['order_number'];
    $params = [
        'mode' => 'payment',
        'customer_email' => $order['parent_email'],
        'client_reference_id' => $orderNum,
        'line_items[0][price_data][currency]' => strtolower($order['currency'] ?: 'aud'),
        'line_items[0][price_data][unit_amount]' => to_stripe_amount((float)$order['price'], (string)$order['currency']),
        'line_items[0][price_data][product_data][name]' => $order['product_name'],
        'line_items[0][price_data][product_data][description]' => 'Personalized Santa greeting for ' . $childrenList,
        'line_items[0][quantity]' => 1,
        'metadata[orderNumber]' => $orderNum,
        'success_url' => $baseUrl . '/order?paid=1&order=' . urlencode($orderNum) . '&session_id={CHECKOUT_SESSION_ID}',
        'cancel_url' => $baseUrl . '/order?cancelled=1&order=' . urlencode($orderNum),
    ];

    $res = stripe_request('POST', '/v1/checkout/sessions', $secret, $params);
    if (!$res['ok']) {
        return ['enabled' => true, 'ok' => false, 'error' => $res['error']];
    }
    return [
        'enabled' => true,
        'ok' => true,
        'id' => $res['data']['id'] ?? '',
        'url' => $res['data']['url'] ?? '',
    ];
}

function verify_stripe_webhook(string $payload, string $sigHeader, string $webhookSecret): ?array {
    if (!$sigHeader || !$webhookSecret) return null;
    $parts = [];
    foreach (explode(',', $sigHeader) as $item) {
        $kv = explode('=', trim($item), 2);
        if (count($kv) === 2) $parts[$kv[0]][] = $kv[1];
    }
    $timestamp = $parts['t'][0] ?? '';
    $sigs = $parts['v1'] ?? [];
    if (!$timestamp || empty($sigs)) return null;
    if (abs(time() - (int)$timestamp) > 300) return null;

    $expected = hash_hmac('sha256', $timestamp . '.' . $payload, $webhookSecret);
    $valid = false;
    foreach ($sigs as $sig) {
        if (hash_equals($expected, $sig)) {
            $valid = true;
            break;
        }
    }
    if (!$valid) return null;
    $event = json_decode($payload, true);
    return is_array($event) ? $event : null;
}

/**
 * Verifies a Stripe Checkout Session directly with Stripe API.
 * Useful on /order?paid=1 return (works even without a webhook configured) and before sending payment reminders.
 */
function check_stripe_session_paid(string $sessionId): ?bool {
    $sessionId = trim($sessionId);
    if ($sessionId === '') return null;
    $settings = get_settings();
    if (empty($settings['stripe_enabled'])) return null;
    $secret = decrypt_secret((string)($settings['stripe_secret_key_enc'] ?? ''));
    if ($secret === '') return null;
    $res = stripe_request('GET', '/v1/checkout/sessions/' . rawurlencode($sessionId), $secret);
    if (!$res['ok']) return null;
    $pStatus = (string)($res['data']['payment_status'] ?? '');
    return $pStatus === 'paid' || $pStatus === 'no_payment_required';
}

/**
 * Sends the branded "Waiting for Payment — Hurry Up! Offer Ending Soon" email to the client
 * and marks payment_reminder_sent_at on the order.
 */
function send_waiting_for_payment_email(PDO $pdo, array $ord, bool $forceResend = false): array {
    if (($ord['payment_status'] ?? '') === 'paid') {
        return ['sent' => false, 'skipped' => true, 'reason' => 'Order is already paid.'];
    }
    if (in_array((string)($ord['status'] ?? ''), ['delivered', 'refunded'], true)) {
        return ['sent' => false, 'skipped' => true, 'reason' => 'Order is already delivered or refunded.'];
    }
    if (!$forceResend && !empty($ord['payment_reminder_sent_at'])) {
        return ['sent' => false, 'skipped' => true, 'reason' => 'Payment reminder was already sent.'];
    }

    // Double-check live Stripe session before nudging, so paid customers never get a reminder
    if (!empty($ord['stripe_session_id'])) {
        $isPaidOnStripe = check_stripe_session_paid((string)$ord['stripe_session_id']);
        if ($isPaidOnStripe === true) {
            $pdo->prepare("UPDATE orders SET payment_status = 'paid' WHERE id = ?")->execute([$ord['id']]);
            return ['sent' => false, 'skipped' => true, 'reason' => 'Verified as paid on Stripe.'];
        }
    }

    $settings = get_settings();
    $siteName = (string)($settings['site_name'] ?: 'Santaroo');
    $orderNum = (string)$ord['order_number'];
    $parentName = (string)$ord['parent_name'];
    $parentEmail = (string)$ord['parent_email'];
    $kids = json_decode((string)($ord['children_json'] ?? '[]'), true) ?: [];
    $childNames = implode(', ', array_map(static fn($c) => (string)($c['name'] ?? ''), $kids)) ?: 'your child';
    $priceStr = format_money((float)$ord['price'], (string)$ord['currency']);
    $payUrl = build_order_pay_url($orderNum);
    $replyTo = trim((string)($settings['contact_email'] ?: $settings['mail_admin_email']));

    $body = "Hi {$parentName},\n\n"
        . "We noticed your payment for {$ord['product_name']} (Order {$orderNum}) hasn't been completed yet — your order is currently waiting for payment.\n\n"
        . "Hurry up! Our special holiday offer is ending soon, and Santa's studio spots are filling up fast. Complete your payment now so we can start crafting {$childNames}'s personalized Santa greeting right away!\n\n"
        . "Order Summary:\n"
        . "• Order Reference: {$orderNum}\n"
        . "• Package: {$ord['product_name']} ({$priceStr})\n"
        . "• Children: {$childNames}\n\n"
        . "Click the button below to complete your secure payment in seconds.\n\n"
        . "Warm holiday wishes,\nThe {$siteName} Team";

    $mailRes = send_santaroo_mail(
        $parentEmail,
        "⏳ Waiting for Payment — Hurry Up! {$siteName} Holiday Offer Ending Soon ({$orderNum})",
        $body,
        $replyTo ?: null,
        [],
        $forceResend,
        [
            'badge' => '⏳ Waiting for Payment · Offer Ending Soon',
            'heading' => "Hurry Up — Complete Your {$siteName} Order!",
            'ctaUrl' => $payUrl,
            'ctaLabel' => '💳 Complete Payment Now →',
            'highlightTitle' => '🔥 Hurry Up — Festive Offer Ending Soon!',
            'highlightBox' => "Your personalization details for {$childNames} are saved and waiting. Complete your payment today before our seasonal holiday offer closes and slots fill up!",
        ]
    );

    if (!empty($mailRes['sent'])) {
        $nowIso = gmdate('c');
        $logLine = '[' . gmdate('Y-m-d H:i') . ' UTC] Sent "Waiting for Payment (Offer Ending Soon)" email to ' . $parentEmail;
        $notes = trim((string)($ord['internal_notes'] ?? ''));
        $nextNotes = $notes !== '' ? ($notes . "\n" . $logLine) : $logLine;
        $pdo->prepare('UPDATE orders SET payment_reminder_sent_at = ?, internal_notes = ? WHERE id = ?')
            ->execute([$nowIso, $nextNotes, $ord['id']]);
    }

    return $mailRes;
}

/**
 * Throttled background sweep (runs at most once every 5 minutes on public requests, or on demand via /api/cron/payment-reminders).
 * Automatically sends the "Waiting for Payment — Hurry Up! Offer Ending Soon" email to any unpaid/pending Stripe orders
 * that have remained unprocessed for 15+ minutes (within the last 7 days).
 */
function process_pending_payment_reminders(PDO $pdo, bool $forceRun = false): int {
    if (!$forceRun) {
        $st = $pdo->prepare('SELECT v FROM kv_meta WHERE k = ?');
        $st->execute(['last_pay_reminder_sweep']);
        $last = (int)($st->fetchColumn() ?: 0);
        if (time() - $last < 300) return 0;
        $pdo->prepare('INSERT INTO kv_meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')
            ->execute(['last_pay_reminder_sweep', (string)time()]);
    }

    $cutoffOlder = gmdate('c', time() - 15 * 60);      // at least 15 minutes old
    $cutoffNewest = gmdate('c', time() - 7 * 86400);   // within last 7 days
    $stmt = $pdo->prepare(
        "SELECT * FROM orders
         WHERE payment_status IN ('pending', 'unpaid')
           AND status = 'new'
           AND payment_reminder_sent_at = ''
           AND created_at <= ?
           AND created_at >= ?
         ORDER BY id ASC
         LIMIT 10"
    );
    $stmt->execute([$cutoffOlder, $cutoffNewest]);
    $due = $stmt->fetchAll();

    $sentCount = 0;
    foreach ($due as $ord) {
        $res = send_waiting_for_payment_email($pdo, $ord, false);
        if (!empty($res['sent'])) $sentCount++;
    }
    return $sentCount;
}
