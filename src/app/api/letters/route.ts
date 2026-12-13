import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const LetterSchema = z.object({
  childName: z.string().trim().min(1, "Please enter the child's name").max(80),
  age: z.string().trim().max(20).optional().default(""),
  goodDeed: z.string().trim().max(500).optional().default(""),
  wishlist: z.string().trim().min(1, "Please share at least one wish").max(1000),
  parentEmail: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .optional()
    .or(z.literal("")),
  languageCode: z.string().trim().max(10).optional().default("en"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = LetterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid letter submission" },
        { status: 400 }
      );
    }

    const created = await prisma.letterSubmission.create({
      data: {
        childName: parsed.data.childName,
        age: parsed.data.age,
        goodDeed: parsed.data.goodDeed,
        wishlist: parsed.data.wishlist,
        parentEmail: parsed.data.parentEmail || "",
        languageCode: parsed.data.languageCode,
      },
    });

    return NextResponse.json({ id: created.id, ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not send letter" }, { status: 500 });
  }
}
