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
