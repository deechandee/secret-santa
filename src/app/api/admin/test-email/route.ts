import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/auth";
import { getSiteSettings } from "@/lib/content";
import { sendSiteEmail } from "@/lib/mailer";

const TestEmailSchema = z.object({
  to: z.string().trim().email("Please enter a valid recipient email address."),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => ({}));
  const parsed = TestEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email" },
      { status: 400 }
    );
  }

  const settings = await getSiteSettings();
  const result = await sendSiteEmail(
    {
      to: parsed.data.to,
      subject: `[${settings.siteName}] Test email from ${settings.mailFromEmail || "noreply@santaroo.com.au"}`,
      text: `Hello!\n\nThis is a test email from your ${settings.siteName} website.\nSender: ${settings.mailFromName} <${settings.mailFromEmail}>\nTransport: ${settings.mailTransport}\nTimestamp: ${new Date().toISOString()}\n\nYour email setup is working properly!`,
    },
    { forceEvenIfDisabled: true }
  );

  if (!result.sent) {
    return NextResponse.json(
      { error: result.reason || "Test email failed to send." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    transport: result.transport,
    from: `${settings.mailFromName} <${settings.mailFromEmail}>`,
  });
}
