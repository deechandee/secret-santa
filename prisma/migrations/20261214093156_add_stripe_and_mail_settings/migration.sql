-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Order" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderNumber" TEXT NOT NULL,
    "productId" TEXT,
    "productNameSnapshot" TEXT NOT NULL,
    "priceSnapshot" REAL NOT NULL,
    "currencySnapshot" TEXT NOT NULL DEFAULT 'USD',
    "languageCode" TEXT NOT NULL DEFAULT 'en',
    "childrenJson" TEXT NOT NULL,
    "specialMessage" TEXT NOT NULL DEFAULT '',
    "photosJson" TEXT NOT NULL DEFAULT '[]',
    "parentName" TEXT NOT NULL,
    "parentEmail" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'new',
    "paymentStatus" TEXT NOT NULL DEFAULT 'unpaid',
    "stripeSessionId" TEXT NOT NULL DEFAULT '',
    "internalNotes" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Order_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Order" ("childrenJson", "createdAt", "currencySnapshot", "id", "internalNotes", "languageCode", "orderNumber", "parentEmail", "parentName", "photosJson", "priceSnapshot", "productId", "productNameSnapshot", "specialMessage", "status", "updatedAt") SELECT "childrenJson", "createdAt", "currencySnapshot", "id", "internalNotes", "languageCode", "orderNumber", "parentEmail", "parentName", "photosJson", "priceSnapshot", "productId", "productNameSnapshot", "specialMessage", "status", "updatedAt" FROM "Order";
DROP TABLE "Order";
ALTER TABLE "new_Order" RENAME TO "Order";
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");
CREATE INDEX "Order_status_idx" ON "Order"("status");
CREATE INDEX "Order_createdAt_idx" ON "Order"("createdAt");
CREATE TABLE "new_SiteSetting" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'singleton',
    "siteName" TEXT NOT NULL DEFAULT 'Santaroo',
    "logoUrl" TEXT NOT NULL DEFAULT '/brand/santaroo-logo.svg',
    "accentColor" TEXT NOT NULL DEFAULT '#DD070F',
    "checkoutUrl" TEXT NOT NULL DEFAULT '',
    "analyticsId" TEXT NOT NULL DEFAULT '',
    "countdownDeadline" TEXT NOT NULL DEFAULT '',
    "announcementEnabled" BOOLEAN NOT NULL DEFAULT true,
    "sampleVideoUrl" TEXT NOT NULL DEFAULT '',
    "contactEmail" TEXT NOT NULL DEFAULT 'hello@santaroo.com.au',
    "contactPhone" TEXT NOT NULL DEFAULT '',
    "contactAddress" TEXT NOT NULL DEFAULT '',
    "socialInstagram" TEXT NOT NULL DEFAULT '',
    "socialFacebook" TEXT NOT NULL DEFAULT '',
    "socialYoutube" TEXT NOT NULL DEFAULT '',
    "socialTiktok" TEXT NOT NULL DEFAULT '',
    "stripeEnabled" BOOLEAN NOT NULL DEFAULT false,
    "stripePublishableKey" TEXT NOT NULL DEFAULT '',
    "stripeSecretKeyEnc" TEXT NOT NULL DEFAULT '',
    "stripeWebhookSecEnc" TEXT NOT NULL DEFAULT '',
    "mailEnabled" BOOLEAN NOT NULL DEFAULT false,
    "mailTransport" TEXT NOT NULL DEFAULT 'smtp',
    "mailFromName" TEXT NOT NULL DEFAULT 'Santaroo',
    "mailFromEmail" TEXT NOT NULL DEFAULT 'noreply@santaroo.com.au',
    "mailAdminEmail" TEXT NOT NULL DEFAULT 'hello@santaroo.com.au',
    "smtpHost" TEXT NOT NULL DEFAULT '',
    "smtpPort" INTEGER NOT NULL DEFAULT 587,
    "smtpSecure" BOOLEAN NOT NULL DEFAULT false,
    "smtpUser" TEXT NOT NULL DEFAULT '',
    "smtpPassEnc" TEXT NOT NULL DEFAULT '',
    "phpMailRelayUrl" TEXT NOT NULL DEFAULT '',
    "phpMailRelaySecEnc" TEXT NOT NULL DEFAULT '',
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_SiteSetting" ("accentColor", "analyticsId", "announcementEnabled", "checkoutUrl", "contactAddress", "contactEmail", "contactPhone", "countdownDeadline", "id", "logoUrl", "sampleVideoUrl", "siteName", "socialFacebook", "socialInstagram", "socialTiktok", "socialYoutube", "updatedAt") SELECT "accentColor", "analyticsId", "announcementEnabled", "checkoutUrl", "contactAddress", "contactEmail", "contactPhone", "countdownDeadline", "id", "logoUrl", "sampleVideoUrl", "siteName", "socialFacebook", "socialInstagram", "socialTiktok", "socialYoutube", "updatedAt" FROM "SiteSetting";
DROP TABLE "SiteSetting";
ALTER TABLE "new_SiteSetting" RENAME TO "SiteSetting";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
