import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  DEFAULT_EN_CONTENT,
  DEFAULT_FAQS,
  DEFAULT_PRODUCTS,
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

  // 1. Seed or sync admin user from env vars (ADMIN_EMAIL + ADMIN_PASSWORD)
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      passwordHash,
    },
  });
  // Remove old placeholder demo admin if replaced by a new ADMIN_EMAIL
  if (adminEmail !== "admin@secretsanta.local") {
    await prisma.adminUser.deleteMany({
      where: { email: "admin@secretsanta.local" },
    });
  }
  console.log(`Synced admin user: ${adminEmail}`);

  // 2. Seed default language (English; additional languages can be added anytime in Admin)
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

  // 3. Seed site settings (countdown set ~9 days ahead)
  const defaultDeadline = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000);
  defaultDeadline.setUTCHours(23, 59, 0, 0);

  const settings = await prisma.siteSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      siteName: "Santaroo",
      logoUrl: "/brand/santaroo-logo.svg",
      accentColor: "#DD070F",
      checkoutUrl: "",
      analyticsId: "",
      countdownDeadline: defaultDeadline.toISOString(),
      announcementEnabled: true,
      sampleVideoUrl: "",
      contactEmail: "hello@santaroo.com.au",
      mailFromName: "Santaroo",
      mailFromEmail: "noreply@santaroo.com.au",
      mailAdminEmail: "hello@santaroo.com.au",
      contactPhone: "",
      contactAddress: "",
      socialInstagram: "",
      socialFacebook: "",
      socialYoutube: "",
      socialTiktok: "",
    },
  });

  // One-time idempotent rebrand upgrade for existing DBs that still have the initial "Secret Santa" seed
  if (settings.siteName === "Secret Santa") {
    await prisma.siteSetting.update({
      where: { id: "singleton" },
      data: {
        siteName: "Santaroo",
        logoUrl: settings.logoUrl || "/brand/santaroo-logo.svg",
        accentColor:
          settings.accentColor === "#8B1E2D" ? "#DD070F" : settings.accentColor,
        contactEmail:
          settings.contactEmail === "hello@example.com"
            ? "hello@santaroo.com"
            : settings.contactEmail,
      },
    });

    const existingTranslations = await prisma.contentTranslation.findMany();
    for (const tr of existingTranslations) {
      if (tr.dataJson.includes("Secret Santa")) {
        await prisma.contentTranslation.update({
          where: { id: tr.id },
          data: { dataJson: tr.dataJson.replaceAll("Secret Santa", "Santaroo") },
        });
      }
    }
    console.log("Upgraded existing site settings & content translations to Santaroo brand.");
  }

  // Ensure sender email default is set to noreply@santaroo.com.au and privacy copy is synced
  if (!settings.mailFromEmail || settings.mailFromEmail === "noreply@santaroo.com") {
    await prisma.siteSetting.update({
      where: { id: "singleton" },
      data: {
        mailFromEmail: "noreply@santaroo.com.au",
        mailFromName: settings.mailFromName || "Santaroo",
        mailAdminEmail:
          settings.mailAdminEmail || settings.contactEmail || "hello@santaroo.com.au",
      },
    });
  }

  // Sync FAQ #3 and privacy helper text for zero-server-storage guarantee if still on old text
  const allFaqs = await prisma.faqItem.findMany();
  for (const faq of allFaqs) {
    if (faq.translationsJson.includes("stored in private, access-restricted storage")) {
      await prisma.faqItem.update({
        where: { id: faq.id },
        data: {
          translationsJson: JSON.stringify(DEFAULT_FAQS[2].translations),
        },
      });
    }
  }
  const enUi = await prisma.contentTranslation.findUnique({
    where: { langCode_sectionKey: { langCode: "en", sectionKey: "ui" } },
  });
  if (enUi && enUi.dataJson.includes("Stored privately for your video only.")) {
    await prisma.contentTranslation.update({
      where: { id: enUi.id },
      data: {
        dataJson: enUi.dataJson.replace(
          "Stored privately for your video only.",
          "Never saved on our servers and never publicly disclosed — not even as testimonials."
        ),
      },
    });
  }
  const enPrivacy = await prisma.contentTranslation.findUnique({
    where: { langCode_sectionKey: { langCode: "en", sectionKey: "legal_privacy" } },
  });
  if (enPrivacy && enPrivacy.dataJson.includes("3. Children's Privacy & Photo Handling")) {
    await prisma.contentTranslation.update({
      where: { id: enPrivacy.id },
      data: { dataJson: JSON.stringify(DEFAULT_EN_CONTENT.legal_privacy) },
    });
  }

  // 4. Seed default English content bundle
  await seedLanguageContent("en", DEFAULT_EN_CONTENT);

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
