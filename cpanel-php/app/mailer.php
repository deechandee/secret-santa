<?php
declare(strict_types=1);

/**
 * Sends transactional email using native PHP mail() with sender noreply@santaroo.com.au
 * Supports optional binary attachments (e.g. in-memory order photos never saved to server disk).
 */
function send_santaroo_mail(
    string $to,
    string $subject,
    string $textBody,
    ?string $replyTo = null,
    array $attachments = [],
    bool $forceEvenIfDisabled = false
): array {
    $settings = get_settings();
    if (empty($settings['mail_enabled']) && !$forceEvenIfDisabled) {
        return ['sent' => false, 'skipped' => true, 'reason' => 'Email sending is disabled in Admin.'];
    }

    $fromEmail = filter_var(trim((string)($settings['mail_from_email'] ?: 'noreply@santaroo.com.au')), FILTER_SANITIZE_EMAIL);
    $fromName = preg_replace('/[\r\n]+/', '', trim((string)($settings['mail_from_name'] ?: 'Santaroo')));
    $toClean = filter_var(trim($to), FILTER_SANITIZE_EMAIL);
    $subjectClean = preg_replace('/[\r\n]+/', '', trim($subject));

    if (!$toClean || !filter_var($toClean, FILTER_VALIDATE_EMAIL)) {
        return ['sent' => false, 'reason' => 'Invalid recipient email address.'];
    }

    $boundary = '==Santaroo_' . bin2hex(random_bytes(8));
    $headers = [
        "From: {$fromName} <{$fromEmail}>",
        'MIME-Version: 1.0',
        "Content-Type: multipart/mixed; boundary=\"{$boundary}\"",
        'X-Mailer: Santaroo-PHP',
    ];
    if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) {
        $headers[] = 'Reply-To: ' . filter_var($replyTo, FILTER_SANITIZE_EMAIL);
    }

    $htmlSafe = nl2br(htmlspecialchars($textBody, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
    $htmlWrapped = "<div style=\"font-family:Inter,Arial,sans-serif;color:#1C1917;max-width:600px;margin:0 auto;padding:24px;border:1px solid #E7DFD3;border-radius:12px;background:#FFFFFF;\">"
        . "<div style=\"border-bottom:3px solid #DD070F;padding-bottom:12px;margin-bottom:18px;font-size:20px;font-weight:700;color:#DD070F;\">{$fromName}</div>"
        . "<div style=\"font-size:14px;line-height:1.65;\">{$htmlSafe}</div>"
        . "<div style=\"margin-top:24px;padding-top:14px;border-top:1px solid #E7DFD3;font-size:12px;color:#57534E;\">Sent from {$fromEmail} · 100% Family Privacy Guarantee (photos are never saved on our servers).</div>"
        . "</div>";

    $body = "--{$boundary}\r\n";
    $body .= "Content-Type: text/html; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
    $body .= chunk_split(base64_encode($htmlWrapped)) . "\r\n";

    foreach ($attachments as $att) {
        $fname = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string)($att['filename'] ?? 'photo.jpg'));
        $ctype = preg_replace('/[\r\n]+/', '', (string)($att['contentType'] ?? 'application/octet-stream'));
        $content = (string)($att['content'] ?? '');
        $body .= "--{$boundary}\r\n";
        $body .= "Content-Type: {$ctype}; name=\"{$fname}\"\r\n";
        $body .= "Content-Disposition: attachment; filename=\"{$fname}\"\r\n";
        $body .= "Content-Transfer-Encoding: base64\r\n\r\n";
        $body .= chunk_split(base64_encode($content)) . "\r\n";
    }
    $body .= "--{$boundary}--";

    $headerStr = implode("\r\n", $headers);
    $ok = @mail($toClean, $subjectClean, $body, $headerStr, "-f{$fromEmail}");
    if (!$ok) {
        // Fallback without -f flag if host restricts sendmail flags
        $ok = @mail($toClean, $subjectClean, $body, $headerStr);
    }

    return [
        'sent' => (bool)$ok,
        'from' => "{$fromName} <{$fromEmail}>",
        'reason' => $ok ? null : 'PHP mail() returned false — verify hosting mail service is enabled for ' . $fromEmail,
    ];
}
