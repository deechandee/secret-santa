import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_EN_CONTENT,
  DEFAULT_FAQS,
  DEFAULT_PRODUCTS,
  DEFAULT_SI_CONTENT,
  type LocalizedContentBundle,
} from "../src/lib/default-content";

const prisma = new PrismaClient();

async function seedLanguageContent(langCode: string, bundle: LocalizedContentBundle) {
  const entries = Object.entries(bundle) as [keyof LocalizedContentBundle, unknown][];
  for (const [sectionKey, data] of entries) {
    await prisma.contentTranslation.upsert({
      where: {
        langCode_sectionKey: {
          langCode,
          sectionKey,
        },
      },
      update: {},
      create: {
        langCode,
        sectionKey,
        dataJson: JSON.stringify(data),
      },
    });
  }
}

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in your environment (.env) before seeding."
    );
  }

  // 1. Seed initial admin user
  const existingAdmin = await prisma.adminUser.findUnique({
    where: { email: adminEmail },
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.adminUser.create({
      data: {
        email: adminEmail,
        passwordHash,
      },
    });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  // 2. Seed languages (English default + Sinhala)
  await prisma.language.upsert({
    where: { code: "en" },
    update: {},
    create: {
      code: "en",
      name: "English",
      nativeName: "English",
      isDefault: true,
      isEnabled: true,
      sortOrder: 0,
    },
  });

  await prisma.language.upsert({
    where: { code: "si" },
    update: {},
    create: {
      code: "si",
      name: "Sinhala",
      nativeName: "සිංහල",
      isDefault: false,
      isEnabled: true,
      sortOrder: 1,
    },
  });

  // 3. Seed site settings (countdown set ~9 days ahead of Dec 14, 2026)
  const defaultDeadline = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000);
  defaultDeadline.setUTCHours(23, 59, 0, 0);

  await prisma.siteSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      siteName: "Secret Santa",
      logoUrl: "",
      accentColor: "#8B1E2D",
      checkoutUrl: "",
      analyticsId: "",
      countdownDeadline: defaultDeadline.toISOString(),
      announcementEnabled: true,
      sampleVideoUrl: "",
      contactEmail: "hello@example.com",
      contactPhone: "",
      contactAddress: "",
      socialInstagram: "",
      socialFacebook: "",
      socialYoutube: "",
      socialTiktok: "",
    },
  });

  // 4. Seed localized content bundles
  await seedLanguageContent("en", DEFAULT_EN_CONTENT);
  await seedLanguageContent("si", DEFAULT_SI_CONTENT);

  // 5. Seed placeholder products if none exist
  const productCount = await prisma.product.count();
  if (productCount === 0) {
    for (const prod of DEFAULT_PRODUCTS) {
      await prisma.product.create({
        data: {
          slug: prod.slug,
          price: prod.price,
          currency: prod.currency,
          visible: prod.visible,
          featured: prod.featured,
          sortOrder: prod.sortOrder,
          translationsJson: JSON.stringify(prod.translations),
        },
      });
    }
    console.log(`Seeded ${DEFAULT_PRODUCTS.length} placeholder products.`);
  }

  // 6. Seed generic honest FAQs if none exist
  const faqCount = await prisma.faqItem.count();
  if (faqCount === 0) {
    for (const faq of DEFAULT_FAQS) {
      await prisma.faqItem.create({
        data: {
          sortOrder: faq.sortOrder,
          visible: faq.visible,
          translationsJson: JSON.stringify(faq.translations),
        },
      });
    }
    console.log(`Seeded ${DEFAULT_FAQS.length} FAQ items.`);
  }

  // Note: Testimonials and StatItems are intentionally left empty so those sections remain hidden
  // on the public site until the admin adds real data.

  // 7. Create an initial content backup snapshot if none exist
  const backupCount = await prisma.contentBackup.count();
  if (backupCount === 0) {
    const [settings, languages, translations, products, faqs, testimonials, stats] =
      await Promise.all([
        prisma.siteSetting.findUnique({ where: { id: "singleton" } }),
        prisma.language.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.contentTranslation.findMany(),
        prisma.product.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
        prisma.statItem.findMany({ orderBy: { sortOrder: "asc" } }),
      ]);

    await prisma.contentBackup.create({
      data: {
        summary: "Initial seeded content",
        snapshotJson: JSON.stringify({
          settings,
          languages,
          translations,
          products,
          faqs,
          testimonials,
          stats,
        }),
      },
    });
    console.log("Created initial content backup snapshot.");
  }

  console.log("Database seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
