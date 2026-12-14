import nodemailer from "nodemailer";
import { decryptSecret } from "./crypto";
import { getSiteSettings } from "./content";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export interface SendMailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}

export interface SendMailResult {
  sent: boolean;
  skipped?: boolean;
  reason?: string;
  transport?: string;
}

export async function sendSiteEmail(
  input: SendMailInput,
  options: { forceEvenIfDisabled?: boolean } = {}
): Promise<SendMailResult> {
  const settings = await getSiteSettings();
  if (!settings.mailEnabled && !options.forceEvenIfDisabled) {
    return { sent: false, skipped: true, reason: "Email sending is disabled in Admin." };
  }

  const fromName = (settings.mailFromName || settings.siteName || "Santaroo").trim();
  const fromEmail = (settings.mailFromEmail || "noreply@santaroo.com.au").trim();
  const fromHeader = `${fromName} <${fromEmail}>`;
  const transportMode = settings.mailTransport || "smtp";

  try {
    if (transportMode === "php_relay") {
      const relayUrl = settings.phpMailRelayUrl?.trim();
      if (!relayUrl) {
        return { sent: false, reason: "PHP Mail Relay URL is not configured." };
      }
      const relaySecret = decryptSecret(settings.phpMailRelaySecEnc);
      const res = await fetch(relayUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(relaySecret ? { Authorization: `Bearer ${relaySecret}` } : {}),
        },
        body: JSON.stringify({
          from: fromHeader,
          fromEmail,
          fromName,
          to: input.to,
          replyTo: input.replyTo || "",
          subject: input.subject,
          text: input.text,
          html: input.html || "",
          attachments: (input.attachments || []).map((a) => ({
            filename: a.filename,
            contentType: a.contentType,
            contentBase64: a.content.toString("base64"),
          })),
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return {
          sent: false,
          transport: "php_relay",
          reason: `PHP Mail Relay returned HTTP ${res.status}: ${body.slice(0, 160)}`,
        };
      }
      return { sent: true, transport: "php_relay" };
    }

    if (transportMode === "sendmail") {
      const transporter = nodemailer.createTransport({
        sendmail: true,
        newline: "unix",
        path: "/usr/sbin/sendmail",
      });
      await transporter.sendMail({
        from: fromHeader,
        to: input.to,
        replyTo: input.replyTo,
        subject: input.subject,
        text: input.text,
        html: input.html,
        attachments: input.attachments,
      });
      return { sent: true, transport: "sendmail" };
    }

    // Default: SMTP
    const host = settings.smtpHost?.trim();
    if (!host) {
      return { sent: false, transport: "smtp", reason: "SMTP Host is not configured." };
    }
    const pass = decryptSecret(settings.smtpPassEnc);
    const transporter = nodemailer.createTransport({
      host,
      port: settings.smtpPort || 587,
      secure: Boolean(settings.smtpSecure),
      ...(settings.smtpUser
        ? {
            auth: {
              user: settings.smtpUser.trim(),
              pass,
            },
          }
        : {}),
    });

    await transporter.sendMail({
      from: fromHeader,
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      text: input.text,
      html: input.html,
      attachments: input.attachments,
    });
    return { sent: true, transport: "smtp" };
  } catch (err) {
    return {
      sent: false,
      transport: transportMode,
      reason: err instanceof Error ? err.message : "Failed to send email",
    };
  }
}

export const PHP_MAIL_RELAY_SNIPPET = `<?php
// Upload this file to your PHP hosting (e.g. https://santaroo.com.au/mail-relay.php)
// and set the matching Secret Token in Santaroo Admin -> Payments & Email.
header('Content-Type: application/json');

$SECRET = 'REPLACE_WITH_YOUR_RELAY_SECRET';
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
if ($SECRET !== '' && $auth !== 'Bearer ' . $SECRET) {
  http_response_code(401);
  echo json_encode(['error' => 'Unauthorized']);
  exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || empty($data['to']) || empty($data['subject'])) {
  http_response_code(400);
  echo json_encode(['error' => 'Missing required fields']);
  exit;
}

$fromEmail = filter_var($data['fromEmail'] ?? 'noreply@santaroo.com.au', FILTER_SANITIZE_EMAIL);
$fromName  = preg_replace('/[\\r\\n]+/', '', $data['fromName'] ?? 'Santaroo');
$to        = filter_var($data['to'], FILTER_SANITIZE_EMAIL);
$subject   = preg_replace('/[\\r\\n]+/', '', $data['subject']);
$boundary  = '==Santaroo_' . md5(uniqid((string)mt_rand(), true));

$headers  = "From: {$fromName} <{$fromEmail}>\\r\\n";
if (!empty($data['replyTo'])) {
  $replyTo = filter_var($data['replyTo'], FILTER_SANITIZE_EMAIL);
  $headers .= "Reply-To: {$replyTo}\\r\\n";
}
$headers .= "MIME-Version: 1.0\\r\\n";
$headers .= "Content-Type: multipart/mixed; boundary=\\"{$boundary}\\"\\r\\n";

$body  = "--{$boundary}\\r\\n";
$body .= "Content-Type: text/html; charset=UTF-8\\r\\n";
$body .= "Content-Transfer-Encoding: base64\\r\\n\\r\\n";
$html  = !empty($data['html']) ? $data['html'] : nl2br(htmlspecialchars($data['text'] ?? ''));
$body .= chunk_split(base64_encode($html)) . "\\r\\n";

foreach (($data['attachments'] ?? []) as $att) {
  $fname = preg_replace('/[^a-zA-Z0-9._-]/', '_', $att['filename'] ?? 'attachment');
  $ctype = preg_replace('/[\\r\\n]+/', '', $att['contentType'] ?? 'application/octet-stream');
  $body .= "--{$boundary}\\r\\n";
  $body .= "Content-Type: {$ctype}; name=\\"{$fname}\\"\\r\\n";
  $body .= "Content-Disposition: attachment; filename=\\"{$fname}\\"\\r\\n";
  $body .= "Content-Transfer-Encoding: base64\\r\\n\\r\\n";
  $body .= chunk_split($att['contentBase64'] ?? '') . "\\r\\n";
}
$body .= "--{$boundary}--";

$ok = mail($to, $subject, $body, $headers, "-f{$fromEmail}");
if (!$ok) {
  http_response_code(500);
  echo json_encode(['error' => 'PHP mail() returned false']);
  exit;
}
echo json_encode(['ok' => true]);
`;
