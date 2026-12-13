import { prisma } from "./prisma";

const MAX_BACKUPS = 20;

interface ContentSnapshot {
  settings: {
    id: string;
    siteName: string;
    logoUrl: string;
    accentColor: string;
    checkoutUrl: string;
    analyticsId: string;
    countdownDeadline: string;
    announcementEnabled: boolean;
    sampleVideoUrl: string;
    contactEmail: string;
    contactPhone: string;
    contactAddress: string;
    socialInstagram: string;
    socialFacebook: string;
    socialYoutube: string;
    socialTiktok: string;
  } | null;
  languages: Array<{
    code: string;
    name: string;
    nativeName: string;
    isDefault: boolean;
    isEnabled: boolean;
    sortOrder: number;
  }>;
  translations: Array<{
    langCode: string;
    sectionKey: string;
    dataJson: string;
  }>;
  products: Array<{
    id: string;
    slug: string;
    price: number;
    currency: string;
    visible: boolean;
    featured: boolean;
    sortOrder: number;
    translationsJson: string;
  }>;
  faqs: Array<{
    id: string;
    sortOrder: number;
    visible: boolean;
    translationsJson: string;
  }>;
  testimonials: Array<{
    id: string;
    authorName: string;
    authorLocation: string;
    rating: number;
    visible: boolean;
    sortOrder: number;
    translationsJson: string;
  }>;
  stats: Array<{
    id: string;
    value: string;
    visible: boolean;
    sortOrder: number;
    translationsJson: string;
  }>;
}

export async function captureCurrentSnapshot(): Promise<ContentSnapshot> {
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

  return {
    settings,
    languages,
    translations,
    products,
    faqs,
    testimonials,
    stats,
  };
}

export async function createContentBackup(summary: string) {
  const snapshot = await captureCurrentSnapshot();
  const created = await prisma.contentBackup.create({
    data: {
      summary,
      snapshotJson: JSON.stringify(snapshot),
    },
  });

  // Retain only the latest 20 versions
  const allBackups = await prisma.contentBackup.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });

  if (allBackups.length > MAX_BACKUPS) {
    const idsToDelete = allBackups.slice(MAX_BACKUPS).map((b) => b.id);
    await prisma.contentBackup.deleteMany({
      where: { id: { in: idsToDelete } },
    });
  }

  return created;
}

export async function restoreContentBackup(backupId: string) {
  const backup = await prisma.contentBackup.findUnique({
    where: { id: backupId },
  });
  if (!backup) {
    throw new Error("Backup version not found");
  }

  const snapshot = JSON.parse(backup.snapshotJson) as ContentSnapshot;

  // Save a safety snapshot of current state before restoring
  await createContentBackup(`Auto-backup before restoring "${backup.summary}"`);

  await prisma.$transaction(async (tx) => {
    // 1. Restore languages
    await tx.contentTranslation.deleteMany({});
    await tx.language.deleteMany({});
    for (const lang of snapshot.languages) {
      await tx.language.create({
        data: {
          code: lang.code,
          name: lang.name,
          nativeName: lang.nativeName,
          isDefault: lang.isDefault,
          isEnabled: lang.isEnabled,
          sortOrder: lang.sortOrder,
        },
      });
    }

    // 2. Restore site settings
    if (snapshot.settings) {
      const s = snapshot.settings;
      await tx.siteSetting.upsert({
        where: { id: "singleton" },
        update: {
          siteName: s.siteName,
          logoUrl: s.logoUrl,
          accentColor: s.accentColor,
          checkoutUrl: s.checkoutUrl,
          analyticsId: s.analyticsId,
          countdownDeadline: s.countdownDeadline,
          announcementEnabled: s.announcementEnabled,
          sampleVideoUrl: s.sampleVideoUrl,
          contactEmail: s.contactEmail,
          contactPhone: s.contactPhone,
          contactAddress: s.contactAddress,
          socialInstagram: s.socialInstagram,
          socialFacebook: s.socialFacebook,
          socialYoutube: s.socialYoutube,
          socialTiktok: s.socialTiktok,
        },
        create: {
          id: "singleton",
          siteName: s.siteName,
          logoUrl: s.logoUrl,
          accentColor: s.accentColor,
          checkoutUrl: s.checkoutUrl,
          analyticsId: s.analyticsId,
          countdownDeadline: s.countdownDeadline,
          announcementEnabled: s.announcementEnabled,
          sampleVideoUrl: s.sampleVideoUrl,
          contactEmail: s.contactEmail,
          contactPhone: s.contactPhone,
          contactAddress: s.contactAddress,
          socialInstagram: s.socialInstagram,
          socialFacebook: s.socialFacebook,
          socialYoutube: s.socialYoutube,
          socialTiktok: s.socialTiktok,
        },
      });
    }

    // 3. Restore content translations
    for (const tr of snapshot.translations) {
      await tx.contentTranslation.create({
        data: {
          langCode: tr.langCode,
          sectionKey: tr.sectionKey,
          dataJson: tr.dataJson,
        },
      });
    }

    // 4. Restore products (keep existing product IDs so orders keep FK references intact where possible)
    const snapshotIds = new Set(snapshot.products.map((p) => p.id));
    await tx.product.deleteMany({
      where: { id: { notIn: Array.from(snapshotIds) } },
    });
    for (const p of snapshot.products) {
      await tx.product.upsert({
        where: { id: p.id },
        update: {
          slug: p.slug,
          price: p.price,
          currency: p.currency,
          visible: p.visible,
          featured: p.featured,
          sortOrder: p.sortOrder,
          translationsJson: p.translationsJson,
        },
        create: {
          id: p.id,
          slug: p.slug,
          price: p.price,
          currency: p.currency,
          visible: p.visible,
          featured: p.featured,
          sortOrder: p.sortOrder,
          translationsJson: p.translationsJson,
        },
      });
    }

    // 5. Restore FAQs
    await tx.faqItem.deleteMany({});
    for (const f of snapshot.faqs) {
      await tx.faqItem.create({
        data: {
          id: f.id,
          sortOrder: f.sortOrder,
          visible: f.visible,
          translationsJson: f.translationsJson,
        },
      });
    }

    // 6. Restore Testimonials
    await tx.testimonial.deleteMany({});
    for (const t of snapshot.testimonials) {
      await tx.testimonial.create({
        data: {
          id: t.id,
          authorName: t.authorName,
          authorLocation: t.authorLocation,
          rating: t.rating,
          visible: t.visible,
          sortOrder: t.sortOrder,
          translationsJson: t.translationsJson,
        },
      });
    }

    // 7. Restore Stats
    await tx.statItem.deleteMany({});
    for (const st of snapshot.stats) {
      await tx.statItem.create({
        data: {
          id: st.id,
          value: st.value,
          visible: st.visible,
          sortOrder: st.sortOrder,
          translationsJson: st.translationsJson,
        },
      });
    }
  });

  return backup;
}
