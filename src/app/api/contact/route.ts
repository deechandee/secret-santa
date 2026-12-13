import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const ContactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").max(180),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(5, "Please write a message").max(2500),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = ContactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact form" },
        { status: 400 }
      );
    }

    const created = await prisma.contactMessage.create({
      data: parsed.data,
    });

    return NextResponse.json({ id: created.id, ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send message" }, { status: 500 });
  }
}
