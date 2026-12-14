<?php
declare(strict_types=1);

/**
 * Sends branded HTML transactional email using native PHP mail() from noreply@santaroo.com.au
 * Includes the official Santaroo PNG logo in the email header, optional CTA button,
 * optional highlighted callout box (e.g. 72-hour video validity notice), and optional binary attachments.
 */
function send_santaroo_mail(
    string $to,
    string $subject,
    string $textBody,
    ?string $replyTo = null,
    array $attachments = [],
    bool $forceEvenIfDisabled = false,
    array $options = []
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

    $baseUrl = rtrim(get_base_url(), '/');
    // Use PNG logo for universal email client support (Gmail, Apple Mail, Outlook, Yahoo)
    $logoUrl = $baseUrl . '/brand/santaroo-logo.png';
    $accent = (string)($settings['accent_color'] ?: '#DD070F');
    $safeFromName = htmlspecialchars($fromName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeFromEmail = htmlspecialchars($fromEmail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeLogoUrl = htmlspecialchars($logoUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $safeBaseUrl = htmlspecialchars($baseUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    $badgeHtml = '';
    if (!empty($options['badge'])) {
        $badgeText = htmlspecialchars((string)$options['badge'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $badgeHtml = "<div style=\"display:inline-block;margin-bottom:14px;padding:5px 14px;border-radius:999px;background:#FFF3D6;color:#9A5B00;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;\">{$badgeText}</div>";
    }

    $headingHtml = '';
    if (!empty($options['heading'])) {
        $headingText = htmlspecialchars((string)$options['heading'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $headingHtml = "<h1 style=\"margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;color:#1C1917;\">{$headingText}</h1>";
    }

    $bodyHtml = !empty($options['htmlBody'])
        ? (string)$options['htmlBody']
        : nl2br(htmlspecialchars($textBody, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));

    $ctaHtml = '';
    if (!empty($options['ctaUrl']) && !empty($options['ctaLabel'])) {
        $cUrl = htmlspecialchars((string)$options['ctaUrl'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $cLbl = htmlspecialchars((string)$options['ctaLabel'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $ctaHtml = "<div style=\"margin:24px 0 18px;text-align:center;\">"
            . "<a href=\"{$cUrl}\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"display:inline-block;padding:14px 28px;border-radius:12px;background:{$accent};color:#FFFFFF;font-size:15px;font-weight:700;text-decoration:none;\">{$cLbl}</a>"
            . "<div style=\"margin-top:10px;font-size:12px;color:#57534E;word-break:break-all;\">Direct link: <a href=\"{$cUrl}\" style=\"color:{$accent};text-decoration:underline;\">{$cUrl}</a></div>"
            . "</div>";
    }

    $highlightHtml = '';
    if (!empty($options['highlightBox'])) {
        $hlTitle = htmlspecialchars((string)($options['highlightTitle'] ?? 'Important Notice'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $hlText = nl2br(htmlspecialchars((string)$options['highlightBox'], ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
        $highlightHtml = "<div style=\"margin:20px 0;padding:16px 18px;border-radius:12px;background:#FFF7DF;border:1px solid #F3D999;border-left:4px solid #DD070F;\">"
            . "<div style=\"font-size:13px;font-weight:700;color:#9A1B1E;margin-bottom:4px;\">{$hlTitle}</div>"
            . "<div style=\"font-size:13px;line-height:1.55;color:#44403C;\">{$hlText}</div>"
            . "</div>";
    }

    $footerNote = htmlspecialchars(
        (string)($options['footerNote'] ?? 'Sent from ' . $fromEmail . ' · Your family\'s photos and videos are never publicly disclosed — never used as testimonials or marketing.'),
        ENT_QUOTES | ENT_SUBSTITUTE,
        'UTF-8'
    );

    $htmlWrapped = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\"></head>"
        . "<body style=\"margin:0;padding:24px 12px;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1C1917;\">"
        . "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E7DFD3;border-radius:16px;overflow:hidden;\">"
        . "<tr><td style=\"height:6px;background:{$accent};font-size:0;line-height:0;\">&nbsp;</td></tr>"
        . "<tr><td style=\"padding:26px 28px 18px;text-align:center;border-bottom:1px solid #F3EDE3;background:#FFFDF9;\">"
        . "<a href=\"{$safeBaseUrl}\" target=\"_blank\" style=\"text-decoration:none;\">"
        . "<img src=\"{$safeLogoUrl}\" alt=\"{$safeFromName}\" width=\"180\" style=\"display:inline-block;max-width:180px;height:auto;border:0;\" />"
        . "</a>"
        . "</td></tr>"
        . "<tr><td style=\"padding:28px 28px 24px;\">"
        . $badgeHtml
        . $headingHtml
        . "<div style=\"font-size:14.5px;line-height:1.68;color:#292524;\">{$bodyHtml}</div>"
        . $ctaHtml
        . $highlightHtml
        . "</td></tr>"
        . "<tr><td style=\"padding:18px 28px;background:#FAF7F2;border-top:1px solid #E7DFD3;text-align:center;\">"
        . "<div style=\"font-size:12px;font-weight:700;color:#1C1917;\">Santaroo.com.au</div>"
        . "<div style=\"margin-top:6px;font-size:11.5px;line-height:1.5;color:#57534E;\">{$footerNote}</div>"
        . "</td></tr>"
        . "</table></body></html>";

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
        $ok = @mail($toClean, $subjectClean, $body, $headerStr);
    }

    return [
        'sent' => (bool)$ok,
        'from' => "{$fromName} <{$fromEmail}>",
        'reason' => $ok ? null : 'PHP mail() returned false — verify hosting mail service is enabled for ' . $fromEmail,
    ];
}
