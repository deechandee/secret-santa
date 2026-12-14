"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";

export function AdminLoginForm({
  siteName,
  logoUrl,
}: {
  siteName: string;
  logoUrl?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="card-minimal w-full max-w-md p-8 shadow-card">
        <div className="flex flex-col items-center text-center">
          <img
            src={logoUrl || "/brand/santaroo-logo.svg"}
            alt={siteName}
            className="h-11 w-auto max-w-[200px] object-contain"
          />
          <h1 className="mt-4 font-display text-2xl font-semibold text-ink">
            {siteName} Admin
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Sign in to manage orders, content, and site settings.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-control border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-ink">
              Username or Email
            </label>
            <input
              id="admin-email"
              type="text"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin or noreply@santaroo.com.au"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-ink">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-2 w-full py-3"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? "Signing in..." : "Sign in"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
