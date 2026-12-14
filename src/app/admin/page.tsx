import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminSession } from "@/lib/auth";
import { getSiteSettings } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [session, settings] = await Promise.all([getAdminSession(), getSiteSettings()]);

  if (!session) {
    return <AdminLoginForm siteName={settings.siteName} logoUrl={settings.logoUrl} />;
  }

  return (
    <AdminShell
      siteName={settings.siteName}
      logoUrl={settings.logoUrl}
      userEmail={session.user.email}
      csrfToken={session.csrfToken}
    />
  );
}
