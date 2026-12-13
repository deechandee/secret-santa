import crypto from "crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "ss_admin_session";
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_FAILURES = 5;

function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET || "local-dev-fallback-secret";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

export function isSecureCookieEnv(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  return process.env.NODE_ENV === "production" && siteUrl.startsWith("https://");
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

export async function checkLoginRateLimit(
  ip: string,
  email: string
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
  const recentFailures = await prisma.loginAttempt.findMany({
    where: {
      success: false,
      attemptedAt: { gte: windowStart },
      OR: [{ ip }, { email: email.toLowerCase() }],
    },
    orderBy: { attemptedAt: "asc" },
  });

  if (recentFailures.length >= RATE_LIMIT_MAX_FAILURES) {
    const oldestRelevant = recentFailures[recentFailures.length - RATE_LIMIT_MAX_FAILURES];
    const unlockTime = oldestRelevant.attemptedAt.getTime() + RATE_LIMIT_WINDOW_MS;
    const retryAfterSeconds = Math.max(1, Math.ceil((unlockTime - Date.now()) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export async function recordLoginAttempt(ip: string, email: string, success: boolean) {
  await prisma.loginAttempt.create({
    data: {
      ip,
      email: email.toLowerCase(),
      success,
    },
  });

  // Periodically prune attempts older than 24h
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.loginAttempt.deleteMany({
    where: { attemptedAt: { lt: cutoff } },
  });
}

export async function createAdminSession(userId: string) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const csrfToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.adminSession.create({
    data: {
      tokenHash,
      csrfToken,
      userId,
      expiresAt,
    },
  });

  // Clean up expired sessions
  await prisma.adminSession.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });

  return { rawToken, csrfToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await prisma.adminSession.deleteMany({
      where: { tokenHash: hashToken(token) },
    });
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookieEnv(),
    path: "/",
    maxAge: 0,
  });
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.adminSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await prisma.adminSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }

  return {
    sessionId: session.id,
    csrfToken: session.csrfToken,
    user: {
      id: session.user.id,
      email: session.user.email,
    },
  };
}

export async function requireAdminApi(
  request: NextRequest,
  options: { checkCsrf?: boolean } = {}
): Promise<
  | { ok: true; session: NonNullable<Awaited<ReturnType<typeof getAdminSession>>> }
  | { ok: false; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const method = request.method.toUpperCase();
  const isMutation = !["GET", "HEAD", "OPTIONS"].includes(method);
  const shouldCheckCsrf = options.checkCsrf ?? isMutation;

  if (shouldCheckCsrf) {
    // 1. Verify Origin matches Host when Origin header is sent
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return {
            ok: false,
            response: NextResponse.json({ error: "Invalid origin" }, { status: 403 }),
          };
        }
      } catch {
        return {
          ok: false,
          response: NextResponse.json({ error: "Invalid origin" }, { status: 403 }),
        };
      }
    }

    // 2. Verify synchronizer CSRF token header
    const sentCsrf = request.headers.get("x-csrf-token") || "";
    const expectedBuf = Buffer.from(session.csrfToken);
    const sentBuf = Buffer.from(sentCsrf);
    if (
      expectedBuf.length !== sentBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, sentBuf)
    ) {
      return {
        ok: false,
        response: NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 }),
      };
    }
  }

  return { ok: true, session };
}
