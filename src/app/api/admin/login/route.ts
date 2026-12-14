import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkLoginRateLimit,
  createAdminSession,
  getClientIp,
  recordLoginAttempt,
  setSessionCookie,
} from "@/lib/auth";

const LoginSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const rawInput = parsed.data.email.toLowerCase();
    const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
    const email = rawInput === "admin" && configuredEmail ? configuredEmail : rawInput;
    const ip = getClientIp(request);

    const rate = await checkLoginRateLimit(ip, email);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Too many failed login attempts. Please try again in ${Math.ceil(
            rate.retryAfterSeconds / 60
          )} minute(s).`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    const user = await prisma.adminUser.findUnique({ where: { email } });
    const passwordMatch = user
      ? await bcrypt.compare(parsed.data.password, user.passwordHash)
      : false;

    if (!user || !passwordMatch) {
      await recordLoginAttempt(ip, email, false);
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await recordLoginAttempt(ip, email, true);
    const { rawToken, csrfToken, expiresAt } = await createAdminSession(user.id);
    await setSessionCookie(rawToken, expiresAt);

    return NextResponse.json({
      user: { id: user.id, email: user.email },
      csrfToken,
    });
  } catch (err) {
    console.error("Admin login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
