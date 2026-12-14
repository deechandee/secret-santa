export interface HeroContent {
  badge: string;
  headline: string;
  subline: string;
  primaryCta: string;
  secondaryCta: string;
  sampleLabel: string;
  sampleCaption: string;
}

export interface HowItWorksStep {
  title: string;
  description: string;
}

export interface HowItWorksContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  steps: HowItWorksStep[];
}

export interface SampleSectionContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  placeholderTitle: string;
  placeholderNote: string;
  watchLabel: string;
}

export interface CountdownContent {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaText: string;
  expiredText: string;
}

export interface FinalCtaContent {
  title: string;
  subtitle: string;
  buttonText: string;
  secondaryText: string;
}

export interface AnnouncementContent {
  text: string;
  linkLabel: string;
  linkHref: string;
}

export interface FooterContent {
  tagline: string;
  note: string;
  copyright: string;
}

export interface SectionHeadingsContent {
  productsEyebrow: string;
  productsTitle: string;
  productsSubtitle: string;
  productsCta: string;
  productsPlaceholderNote: string;
  testimonialsEyebrow: string;
  testimonialsTitle: string;
  faqEyebrow: string;
  faqTitle: string;
  faqSubtitle: string;
}

export interface LegalPageContent {
  title: string;
  lastUpdated: string;
  body: string;
}

export interface SeoEntry {
  title: string;
  description: string;
}

export interface SeoMap {
  home: SeoEntry;
  order: SeoEntry;
  letter: SeoEntry;
  certificate: SeoEntry;
  contact: SeoEntry;
  privacy: SeoEntry;
  refund: SeoEntry;
  terms: SeoEntry;
}

export interface UiStrings {
  navHome: string;
  navHowItWorks: string;
  navPricing: string;
  navSample: string;
  navFaq: string;
  navExtras: string;
  navLetter: string;
  navCertificate: string;
  navContact: string;
  navOrderNow: string;
  stickyOrderCta: string;
  footerExplore: string;
  footerLegal: string;
  footerContact: string;
  privacyPolicy: string;
  refundPolicy: string;
  termsOfService: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  cookieTitle: string;
  cookieDescription: string;
  cookieAccept: string;
  cookieReject: string;
  cookieCustomize: string;
  cookieSave: string;
  cookieEssentialLabel: string;
  cookieEssentialDesc: string;
  cookieAnalyticsLabel: string;
  cookieAnalyticsDesc: string;
  // Order flow
  orderPageTitle: string;
  orderPageSubtitle: string;
  stepProduct: string;
  stepChildren: string;
  stepPhotos: string;
  stepContact: string;
  stepReview: string;
  selectProduct: string;
  addChild: string;
  removeChild: string;
  childNameLabel: string;
  childAgeLabel: string;
  childNoteLabel: string;
  specialMessageLabel: string;
  photosLabel: string;
  photosHelper: string;
  parentNameLabel: string;
  parentEmailLabel: string;
  backButton: string;
  nextButton: string;
  submitOrderButton: string;
  orderSuccessTitle: string;
  orderSuccessNoPayment: string;
  orderSuccessRedirect: string;
  orderRefLabel: string;
  // Letter page
  letterTitle: string;
  letterSubtitle: string;
  letterChildName: string;
  letterAge: string;
  letterGoodDeed: string;
  letterWishlist: string;
  letterParentEmail: string;
  letterSendButton: string;
  letterSentTitle: string;
  letterSentBody: string;
  letterSendAnother: string;
  // Certificate page
  certTitle: string;
  certSubtitle: string;
  certChildNameLabel: string;
  certYearLabel: string;
  certNoteLabel: string;
  certDownloadButton: string;
  certPreviewTitle: string;
  certOfficialLine: string;
  certAwardedTo: string;
  certBodyText: string;
  certSignedBy: string;
  // Contact page
  contactTitle: string;
  contactSubtitle: string;
  contactName: string;
  contactEmail: string;
  contactSubject: string;
  contactMessage: string;
  contactSend: string;
  contactSuccess: string;
}

export interface ProductTranslation {
  name: string;
  description: string;
  badge?: string;
  features: string[];
}

export interface FaqTranslation {
  question: string;
  answer: string;
}

export interface TestimonialTranslation {
  quote: string;
}

export interface StatTranslation {
  label: string;
}

export interface LocalizedContentBundle {
  hero: HeroContent;
  howItWorks: HowItWorksContent;
  sectionHeadings: SectionHeadingsContent;
  sample: SampleSectionContent;
  countdown: CountdownContent;
  finalCta: FinalCtaContent;
  announcement: AnnouncementContent;
  footer: FooterContent;
  legal_privacy: LegalPageContent;
  legal_refund: LegalPageContent;
  legal_terms: LegalPageContent;
  seo: SeoMap;
  ui: UiStrings;
}

export const DEFAULT_EN_CONTENT: LocalizedContentBundle = {
  hero: {
    badge: "Handcrafted Holiday Keepsakes",
    headline: "A warm, personal video message from Santa — made just for your child.",
    subline:
      "Share a few details and photos, and receive a bespoke Christmas video greeting that brings quiet wonder to your family celebration.",
    primaryCta: "Order your video",
    secondaryCta: "Watch a sample",
    sampleLabel: "Preview greeting",
    sampleCaption: "HD digital delivery · Private family link",
  },
  howItWorks: {
    eyebrow: "How it works",
    title: "Three simple steps to Christmas magic",
    subtitle: "Thoughtfully prepared from your family's story in just a few minutes of your time.",
    steps: [
      {
        title: "Share your child's details",
        description:
          "Choose your greeting package, add up to five children's names, and upload a few favorite photos for Santa to mention.",
      },
      {
        title: "We craft your personal video",
        description:
          "Our studio carefully weaves your names, notes, and photos into a warm, studio-quality holiday message from Santa.",
      },
      {
        title: "Receive it straight by email",
        description:
          "Your finished video arrives via a private download link in your inbox — ready to play on TV, tablet, or phone.",
      },
    ],
  },
  sectionHeadings: {
    productsEyebrow: "Packages & Keepsakes",
    productsTitle: "Choose your Christmas greeting",
    productsSubtitle:
      "Simple, transparent packages crafted for families. Placeholder pricing below can be updated anytime in the admin panel.",
    productsCta: "Select package",
    productsPlaceholderNote: "Sample placeholder pricing — edit anytime in Admin",
    testimonialsEyebrow: "From Families",
    testimonialsTitle: "Warm words from parents",
    faqEyebrow: "Questions & Answers",
    faqTitle: "Everything you need to know",
    faqSubtitle: "Clear, honest answers before you place your order.",
  },
  sample: {
    eyebrow: "See the quality",
    title: "Watch a sample Santa greeting",
    subtitle:
      "Get a feel for the lighting, warmth, and pacing of a Santaroo video before ordering for your own family.",
    placeholderTitle: "Sample video coming soon",
    placeholderNote:
      "The store owner can attach a sample video URL (YouTube, Vimeo, or direct MP4) in the Admin Panel.",
    watchLabel: "Play sample video",
  },
  countdown: {
    eyebrow: "Holiday Delivery Cutoff",
    title: "Order in time for Christmas Eve",
    subtitle:
      "Reserve your personalized greeting before our seasonal studio deadline closes.",
    ctaText: "Reserve your video now",
    expiredText: "The seasonal deadline has passed — check back soon for upcoming holiday slots.",
  },
  finalCta: {
    title: "Ready to light up their Christmas morning?",
    subtitle:
      "Takes less than five minutes to personalize. Keep the video forever as a family memory.",
    buttonText: "Order your video",
    secondaryText: "Or create a free Nice List certificate",
  },
  announcement: {
    text: "Holiday bookings are now open — personalized videos delivered right to your inbox.",
    linkLabel: "Order now",
    linkHref: "/order",
  },
  footer: {
    tagline: "Personalized video messages from Santa, crafted with care for joyful family moments.",
    note: "Every order is handled privately and securely.",
    copyright: "© {year} Santaroo. All rights reserved.",
  },
  legal_privacy: {
    title: "Privacy Policy",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer]

1. Overview
This Privacy Policy explains how Santaroo ("we", "us") collects, uses, and protects personal information provided when you order a personalized Santa greeting or use our free tools.

2. Information We Collect
- Parent or guardian contact details (name and email address).
- Child details you voluntarily provide (first names, optional ages, and notes) solely to personalize your greeting.
- Photos uploaded during checkout, used exclusively to create your ordered video.
- Optional analytics data, collected only if you explicitly accept analytics cookies.

3. Children's Privacy & Zero Server Photo Storage
Orders may only be placed by a parent or legal guardian. Any photos or videos you send us are NEVER saved or stored on our web servers, and we NEVER publicly disclose, showcase, or share any real family photos or videos — not on social media, not in ads, and never even as testimonials. Photos submitted through the order form are validated in memory and forwarded privately only for crafting your ordered greeting. [TEMPLATE — review with a lawyer for GDPR, COPPA, Australian Privacy Act, and local compliance.]

4. Data Sharing
We do not sell personal data. Information is shared only with essential service providers (such as hosting or payment processors you configure).

5. Your Rights & Contact
You may request access to, correction of, or deletion of your personal data and uploaded photos at any time by contacting us via our Contact page. [TEMPLATE — review with a lawyer for GDPR, COPPA, CCPA, and local compliance.]`,
  },
  legal_refund: {
    title: "Refund Policy",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer]

1. Personalized Digital Products
Because each Santaroo video is custom-made using your child's name, notes, and photos, orders enter production shortly after confirmation.

2. Cancellations Before Production
You may request a full refund before production begins by contacting us with your order reference number.

3. Corrections & Re-Edits
If we make a spelling or pronunciation error compared to the details submitted in your order form, we will correct and redeliver your video at no additional charge.

4. After Delivery
Once a personalized video has been produced and delivered, refunds are generally unavailable unless the file is defective and cannot be resolved. [TEMPLATE — adjust to match your local consumer protection laws and review with a lawyer.]`,
  },
  legal_terms: {
    title: "Terms of Service",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer]

1. Acceptance of Terms
By placing an order or using the Santaroo website, you agree to these Terms of Service and confirm that you are at least 18 years old (or the age of majority in your jurisdiction).

2. Orders & Personal Use License
All videos, calls, and printable letters are provided for personal, non-commercial family use only. You may share your video privately with family and friends, but you may not resell or commercially redistribute it.

3. Content Guidelines
You confirm that you have the right to upload any photos submitted with your order and that all submitted notes are family-friendly and lawful.

4. Delivery Estimates
Delivery timelines shown on the site are good-faith estimates. Peak holiday volume may affect turnaround times.

5. Limitation of Liability
To the maximum extent permitted by law, our liability is limited to the amount paid for the specific order in question. [TEMPLATE — add governing law, dispute resolution, and business registration details with a lawyer.]`,
  },
  seo: {
    home: {
      title: "Santaroo — Personalized Video Messages from Santa",
      description:
        "Order a bespoke, heartwarming video message from Santa personalized with your child's name and photos. Digital delivery straight to your inbox.",
    },
    order: {
      title: "Order Your Personalized Santa Video — Santaroo",
      description:
        "Customize your Santa greeting in minutes: choose a package, enter your children's names, upload photos, and receive your video by email.",
    },
    letter: {
      title: "Free Letter to Santa — Santaroo",
      description:
        "Write a fun, free digital letter to Santa with your child's Christmas wishlist and good deeds.",
    },
    certificate: {
      title: "Free Printable Nice List Certificate — Santaroo",
      description:
        "Generate and download a free personalized PDF Nice List Certificate featuring your child's name.",
    },
    contact: {
      title: "Contact Us — Santaroo",
      description: "Have a question about your Santa video order? Reach out to our team.",
    },
    privacy: {
      title: "Privacy Policy — Santaroo",
      description: "How Santaroo protects your family's information and uploaded photos.",
    },
    refund: {
      title: "Refund Policy — Santaroo",
      description: "Cancellation, correction, and refund terms for personalized Santaroo orders.",
    },
    terms: {
      title: "Terms of Service — Santaroo",
      description: "Terms and conditions for using Santaroo and ordering personalized greetings.",
    },
  },
  ui: {
    navHome: "Home",
    navHowItWorks: "How it works",
    navPricing: "Packages",
    navSample: "Sample",
    navFaq: "FAQ",
    navExtras: "Free Extras",
    navLetter: "Letter to Santa",
    navCertificate: "Nice List Certificate",
    navContact: "Contact",
    navOrderNow: "Order now",
    stickyOrderCta: "Order your Santa video",
    footerExplore: "Explore",
    footerLegal: "Legal",
    footerContact: "Contact",
    privacyPolicy: "Privacy Policy",
    refundPolicy: "Refund Policy",
    termsOfService: "Terms of Service",
    days: "Days",
    hours: "Hours",
    minutes: "Mins",
    seconds: "Secs",
    cookieTitle: "We respect your family's privacy",
    cookieDescription:
      "We use essential cookies to keep the site working smoothly. Optional analytics cookies are only enabled if you choose to accept them.",
    cookieAccept: "Accept all",
    cookieReject: "Reject optional",
    cookieCustomize: "Customize",
    cookieSave: "Save preferences",
    cookieEssentialLabel: "Essential cookies",
    cookieEssentialDesc: "Required for core site functionality and order submission.",
    cookieAnalyticsLabel: "Analytics cookies",
    cookieAnalyticsDesc: "Helps us understand site usage anonymously. Never loaded without consent.",
    orderPageTitle: "Create your personalized Santa order",
    orderPageSubtitle: "Follow the steps below to share your details. It takes just a few minutes.",
    stepProduct: "Package",
    stepChildren: "Children",
    stepPhotos: "Photos",
    stepContact: "Your Email",
    stepReview: "Review",
    selectProduct: "Choose a package",
    addChild: "Add another child",
    removeChild: "Remove",
    childNameLabel: "Child's first name",
    childAgeLabel: "Age (optional)",
    childNoteLabel: "Special achievement or note (optional)",
    specialMessageLabel: "Extra instructions for Santa (optional)",
    photosLabel: "Upload family photos (optional, up to 6)",
    photosHelper:
      "JPG, PNG, or WebP up to 5 MB each. Never saved on our servers and never publicly disclosed — not even as testimonials.",
    parentNameLabel: "Parent or guardian name",
    parentEmailLabel: "Email for video delivery",
    backButton: "Back",
    nextButton: "Continue",
    submitOrderButton: "Confirm & save order",
    orderSuccessTitle: "Your order has been received!",
    orderSuccessNoPayment:
      "Thank you! We have saved your personalization details and will email you payment instructions shortly.",
    orderSuccessRedirect:
      "Your details are saved! Click below if you are not automatically redirected to payment.",
    orderRefLabel: "Order reference",
    letterTitle: "Write a Free Letter to Santa",
    letterSubtitle:
      "Sit down together and send a joyful note straight to the North Pole workshop.",
    letterChildName: "Child's name",
    letterAge: "Age (optional)",
    letterGoodDeed: "Something kind you did this year",
    letterWishlist: "Your Christmas wishes",
    letterParentEmail: "Parent email (optional, for a copy)",
    letterSendButton: "Send letter to the North Pole",
    letterSentTitle: "Off to the North Pole!",
    letterSentBody:
      "Santa's workshop has received your letter safely. Keep being kind and cheerful this season!",
    letterSendAnother: "Write another letter",
    certTitle: "Free Official Nice List Certificate",
    certSubtitle:
      "Enter your child's name to preview and download a print-ready PDF certificate in seconds.",
    certChildNameLabel: "Child's full name",
    certYearLabel: "Year",
    certNoteLabel: "Optional custom praise line",
    certDownloadButton: "Download PDF Certificate",
    certPreviewTitle: "Official Nice List Certificate",
    certOfficialLine: "NORTH POLE DEPARTMENT OF HOLIDAY CHEER",
    certAwardedTo: "This certifies that",
    certBodyText:
      "has demonstrated kindness, joy, and holiday spirit throughout the year and is officially recorded on Santa's Nice List.",
    certSignedBy: "Santa Claus · North Pole Workshop",
    contactTitle: "Get in touch",
    contactSubtitle:
      "Questions about an order, pronunciation, or custom requests? Send us a message.",
    contactName: "Your name",
    contactEmail: "Your email",
    contactSubject: "Subject",
    contactMessage: "Message",
    contactSend: "Send message",
    contactSuccess: "Thank you for reaching out! We've received your message and will reply soon.",
  },
};

export const DEFAULT_SI_CONTENT: LocalizedContentBundle = {
  hero: {
    badge: "විශේෂ නත්තල් සිහිවටන",
    headline: "සැන්ටා ක්ලෝස්ගෙන් ඔබේ දරුවාටම වෙන් වූ ආදරණීය වීඩියෝ පණිවිඩයක්.",
    subline:
      "දරුවාගේ නම සහ ඡායාරූප කිහිපයක් ලබා දෙන්න — ඔබේ පවුලේ නත්තල් සැමරුම අමතක නොවන මතකයක් කරන පෞද්ගලික වීඩියෝ සුබපැතුමක් ලබා ගන්න.",
    primaryCta: "වීඩියෝව ඇණවුම් කරන්න",
    secondaryCta: "නියැදි වීඩියෝව බලන්න",
    sampleLabel: "නියැදි සුබපැතුම",
    sampleCaption: "HD ඩිජිටල් බෙදාහැරීම · පෞද්ගලික සබැඳිය",
  },
  howItWorks: {
    eyebrow: "ක්‍රියා කරන ආකාරය",
    title: "සරල පියවර තුනකින් නත්තල් ආශ්චර්යය",
    subtitle: "මිනිත්තු කිහිපයකින් ඔබේ දරුවා වෙනුවෙන් විශේෂ වීඩියෝවක් සූදානම් කරගන්න.",
    steps: [
      {
        title: "දරුවාගේ විස්තර ලබා දෙන්න",
        description:
          "ඔබ කැමති පැකේජය තෝරා, දරුවන් පස් දෙනෙකු දක්වා නම් සහ සැන්ටා පෙන්වීමට කැමති ඡායාරූප උඩුගත කරන්න.",
      },
      {
        title: "අපි ඔබේ වීඩියෝව නිර්මාණය කරමු",
        description:
          "ඔබ ලබා දුන් නම්, සටහන් සහ ඡායාරූප ඇතුළත් කර උසස් තත්ත්වයේ ආදරණීය නත්තල් වීඩියෝවක් අපි සකස් කරමු.",
      },
      {
        title: "ඊමේල් මගින් ලබා ගන්න",
        description:
          "සූදානම් වූ වීඩියෝව පෞද්ගලික බාගත කිරීමේ සබැඳියක් හරහා ඔබේ ඊමේල් ලිපිනයට ලැබේ.",
      },
    ],
  },
  sectionHeadings: {
    productsEyebrow: "පැකේජ සහ සිහිවටන",
    productsTitle: "ඔබේ නත්තල් සුබපැතුම තෝරන්න",
    productsSubtitle:
      "පවුල් සඳහා සරල, පැහැදිලි පැකේජ. පහත ආදර්ශ මිල ගණන් පරිපාලක පුවරුවෙන් ඕනෑම වේලාවක වෙනස් කළ හැක.",
    productsCta: "පැකේජය තෝරන්න",
    productsPlaceholderNote: "ආදර්ශ මිල ගණන් — Admin පුවරුවෙන් වෙනස් කළ හැක",
    testimonialsEyebrow: "දෙමාපියන්ගේ අදහස්",
    testimonialsTitle: "පවුල්වලින් ලැබුණු සුබපැතුම්",
    faqEyebrow: "නිතර අසන ප්‍රශ්න",
    faqTitle: "ඔබ දැනගත යුතු සියල්ල",
    faqSubtitle: "ඇණවුම් කිරීමට පෙර පැහැදිලි, අවංක පිළිතුරු.",
  },
  sample: {
    eyebrow: "ගුණාත්මකභාවය බලන්න",
    title: "නියැදි සැන්ටා සුබපැතුමක් නරඹන්න",
    subtitle:
      "ඇණවුම් කිරීමට පෙර Santaroo වීඩියෝවක උණුසුම සහ ගුණාත්මකභාවය අත්විඳින්න.",
    placeholderTitle: "නියැදි වීඩියෝව ළඟදීම",
    placeholderNote:
      "වෙබ් අඩවි හිමිකරුට පරිපාලක පුවරුවෙන් නියැදි වීඩියෝ සබැඳියක් (YouTube, Vimeo, හෝ MP4) එක් කළ හැක.",
    watchLabel: "නියැදි වීඩියෝව ධාවනය කරන්න",
  },
  countdown: {
    eyebrow: "නත්තල් ඇණවුම් අවසන් දිනය",
    title: "නත්තල් රාත්‍රියට පෙර ඇණවුම් කරන්න",
    subtitle: "මෙම වාරයේ ඇණවුම් භාරගැනීම අවසන් වීමට පෙර ඔබේ වීඩියෝව වෙන්කර ගන්න.",
    ctaText: "දැන්ම වෙන්කර ගන්න",
    expiredText: "මෙම වාරයේ ඇණවුම් කාලය අවසන් වී ඇත — ඊළඟ අවස්ථාව සඳහා නැවත පරීක්ෂා කරන්න.",
  },
  finalCta: {
    title: "ඔවුන්ගේ නත්තල් උදෑසන ආලෝකමත් කිරීමට සූදානම්ද?",
    subtitle: "විස්තර පිරවීමට මිනිත්තු පහකටත් වඩා අඩු කාලයක් ගතවේ. ජීවිත කාලයටම තබාගත හැකි මතකයකි.",
    buttonText: "වීඩියෝව ඇණවුම් කරන්න",
    secondaryText: "නැතහොත් නොමිලේ Nice List සහතිකයක් සාදන්න",
  },
  announcement: {
    text: "නත්තල් ඇණවුම් දැන් විවෘතයි — ඔබේ පෞද්ගලික වීඩියෝව කෙලින්ම ඊමේල් මගින් ලබා ගන්න.",
    linkLabel: "දැන් ඇණවුම් කරන්න",
    linkHref: "/order",
  },
  footer: {
    tagline: "පවුලේ සතුටු මොහොතවල් සඳහා ආදරයෙන් නිර්මාණය කළ පෞද්ගලික සැන්ටා වීඩියෝ සුබපැතුම්.",
    note: "සෑම ඇණවුමක්ම පෞද්ගලිකව සහ ආරක්ෂිතව හසුරුවනු ලැබේ.",
    copyright: "© {year} Santaroo. සියලුම හිමිකම් ඇවිරිණි.",
  },
  legal_privacy: {
    title: "පෞද්ගලිකත්ව ප්‍රතිපත්තිය",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer / නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න]

1. හැඳින්වීම
Santaroo හරහා ඔබ ඇණවුමක් කරන විට හෝ නොමිලේ මෙවලම් භාවිතා කරන විට ඔබේ තොරතුරු ආරක්ෂා කරන ආකාරය මෙම ප්‍රතිපත්තියෙන් පැහැදිලි කෙරේ.

2. අප රැස් කරන තොරතුරු
- දෙමාපියන්ගේ නම සහ ඊමේල් ලිපිනය.
- වීඩියෝව සැකසීම සඳහා පමණක් ලබා දෙන දරුවාගේ නම, වයස සහ කෙටි සටහන්.
- ඔබ උඩුගත කරන ඡායාරූප (වීඩියෝ නිර්මාණය සඳහා පමණි).

3. ඡායාරූප පෞද්ගලිකත්වය
උඩුගත කළ ඡායාරූප ආරක්ෂිතව ගබඩා කරනු ලබන අතර කිසි විටෙකත් ප්‍රසිද්ධ නොකෙරේ. ඔබේ ඉල්ලීම මත ඕනෑම වේලාවක ඒවා මකා දැමිය හැක. [TEMPLATE — නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න.]`,
  },
  legal_refund: {
    title: "මුදල් ආපසු ගෙවීමේ ප්‍රතිපත්තිය",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer / නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න]

1. පෞද්ගලික ඩිජිටල් නිෂ්පාදන
සෑම වීඩියෝවක්ම ඔබේ දරුවාගේ විස්තර අනුව විශේෂයෙන් නිර්මාණය කරන බැවින් නිෂ්පාදනය ආරම්භ වීමට පෙර අවලංගු කිරීම් සඳහා පමණක් සම්පූර්ණ මුදල් ආපසු ලබා දේ.

2. නිවැරදි කිරීම්
ඔබ ලබා දුන් නම හෝ විස්තර අපගේ අතපසුවීමකින් වැරදී ඇත්නම් නොමිලේ නිවැරදි කර නැවත ලබා දෙන්නෙමු. [TEMPLATE — නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න.]`,
  },
  legal_terms: {
    title: "සේවා කොන්දේසි",
    lastUpdated: "2026-12-01",
    body: `[TEMPLATE — review with a lawyer / නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න]

1. සේවා භාවිතය
මෙම වෙබ් අඩවිය හරහා ඇණවුම් කළ හැක්කේ වැඩිහිටි දෙමාපියන්ට හෝ භාරකරුවන්ට පමණි.

2. පෞද්ගලික භාවිතය
ලබා දෙන වීඩියෝ සහ සහතික පෞද්ගලික පවුල් භාවිතය සඳහා පමණි; වාණිජමය වශයෙන් නැවත විකිණීම තහනම්ය. [TEMPLATE — නීතිඥයෙකු සමඟ සමාලෝචනය කරන්න.]`,
  },
  seo: {
    home: {
      title: "Santaroo — සැන්ටාගෙන් පෞද්ගලික වීඩියෝ සුබපැතුම්",
      description:
        "ඔබේ දරුවාගේ නම සහ ඡායාරූප ඇතුළත් සැන්ටා ක්ලෝස්ගේ පෞද්ගලික වීඩියෝ සුබපැතුමක් ඇණවුම් කරන්න.",
    },
    order: {
      title: "සැන්ටා වීඩියෝව ඇණවුම් කරන්න — Santaroo",
      description: "පැකේජය තෝරා, දරුවන්ගේ නම් සහ ඡායාරූප ලබා දී ඔබේ වීඩියෝව ඇණවුම් කරන්න.",
    },
    letter: {
      title: "සැන්ටාට නොමිලේ ලිපියක් — Santaroo",
      description: "ඔබේ දරුවාගේ නත්තල් ප්‍රාර්ථනා සැන්ටාට යැවීමට විනෝදජනක නොමිලේ ලිපියක්.",
    },
    certificate: {
      title: "නොමිලේ Nice List සහතිකය — Santaroo",
      description: "ඔබේ දරුවාගේ නම සහිත මුද්‍රණය කළ හැකි PDF Nice List සහතිකයක් නොමිලේ බාගන්න.",
    },
    contact: {
      title: "අප අමතන්න — Santaroo",
      description: "ඔබේ ඇණවුම පිළිබඳ ප්‍රශ්නයක් තිබේද? අප හා සම්බන්ධ වන්න.",
    },
    privacy: {
      title: "පෞද්ගලිකත්ව ප්‍රතිපත්තිය — Santaroo",
      description: "Santaroo ඔබේ පවුලේ තොරතුරු සහ ඡායාරූප ආරක්ෂා කරන ආකාරය.",
    },
    refund: {
      title: "මුදල් ආපසු ගෙවීමේ ප්‍රතිපත්තිය — Santaroo",
      description: "Santaroo ඇණවුම් අවලංගු කිරීම් සහ නිවැරදි කිරීම් කොන්දේසි.",
    },
    terms: {
      title: "සේවා කොන්දේසි — Santaroo",
      description: "Santaroo සේවාව භාවිතා කිරීමේ නියමයන් සහ කොන්දේසි.",
    },
  },
  ui: {
    navHome: "මුල් පිටුව",
    navHowItWorks: "ක්‍රියා කරන ආකාරය",
    navPricing: "පැකේජ",
    navSample: "නියැදිය",
    navFaq: "ප්‍රශ්න",
    navExtras: "නොමිලේ අංග",
    navLetter: "සැන්ටාට ලිපියක්",
    navCertificate: "Nice List සහතිකය",
    navContact: "අප අමතන්න",
    navOrderNow: "ඇණවුම් කරන්න",
    stickyOrderCta: "සැන්ටා වීඩියෝව ඇණවුම් කරන්න",
    footerExplore: "වෙබ් අඩවිය",
    footerLegal: "නීතිමය",
    footerContact: "සම්බන්ධතා",
    privacyPolicy: "පෞද්ගලිකත්ව ප්‍රතිපත්තිය",
    refundPolicy: "මුදල් ආපසු ප්‍රතිපත්තිය",
    termsOfService: "සේවා කොන්දේසි",
    days: "දින",
    hours: "පැය",
    minutes: "මිනිත්තු",
    seconds: "තත්පර",
    cookieTitle: "අපි ඔබේ පවුලේ පෞද්ගලිකත්වයට ගරු කරමු",
    cookieDescription:
      "වෙබ් අඩවිය නිසි ලෙස ක්‍රියාත්මක වීමට අත්‍යවශ්‍ය කුකීස් භාවිතා වේ. විශ්ලේෂණ කුකීස් ක්‍රියාත්මක වන්නේ ඔබ අනුමත කළහොත් පමණි.",
    cookieAccept: "සියල්ල අනුමත කරන්න",
    cookieReject: "අමතර ඒවා ප්‍රතික්ෂේප කරන්න",
    cookieCustomize: "සකසන්න",
    cookieSave: "මනාප සුරකින්න",
    cookieEssentialLabel: "අත්‍යවශ්‍ය කුකීස්",
    cookieEssentialDesc: "වෙබ් අඩවියේ මූලික ක්‍රියාකාරිත්වය සහ ඇණවුම් සඳහා අවශ්‍ය වේ.",
    cookieAnalyticsLabel: "විශ්ලේෂණ කුකීස්",
    cookieAnalyticsDesc: "වෙබ් අඩවිය වැඩිදියුණු කිරීමට උදව් වේ. අනුමැතියකින් තොරව ක්‍රියාත්මක නොවේ.",
    orderPageTitle: "ඔබේ පෞද්ගලික සැන්ටා ඇණවුම සකසන්න",
    orderPageSubtitle: "පහත පියවර අනුගමනය කර විස්තර ලබා දෙන්න. මිනිත්තු කිහිපයක් පමණි.",
    stepProduct: "පැකේජය",
    stepChildren: "දරුවන්",
    stepPhotos: "ඡායාරූප",
    stepContact: "ඊමේල්",
    stepReview: "සමාලෝචනය",
    selectProduct: "පැකේජයක් තෝරන්න",
    addChild: "තවත් දරුවෙක් එක් කරන්න",
    removeChild: "ඉවත් කරන්න",
    childNameLabel: "දරුවාගේ නම",
    childAgeLabel: "වයස (විකල්ප)",
    childNoteLabel: "විශේෂ සටහනක් (විකල්ප)",
    specialMessageLabel: "සැන්ටා සඳහා අමතර උපදෙස් (විකල්ප)",
    photosLabel: "ඡායාරූප උඩුගත කරන්න (උපරිම 6)",
    photosHelper: "JPG, PNG, හෝ WebP (එකක් 5 MB දක්වා). ඔබේ වීඩියෝව සඳහා පමණක් පෞද්ගලිකව තබා ගැනේ.",
    parentNameLabel: "දෙමාපිය / භාරකරුගේ නම",
    parentEmailLabel: "වීඩියෝව ලබාගැනීමේ ඊමේල් ලිපිනය",
    backButton: "ආපසු",
    nextButton: "ඉදිරියට",
    submitOrderButton: "ඇණවුම තහවුරු කරන්න",
    orderSuccessTitle: "ඔබේ ඇණවුම ලැබුණි!",
    orderSuccessNoPayment:
      "ස්තූතියි! ඔබේ ඇණවුම් විස්තර සුරකින ලදී. ගෙවීම් විස්තර ඉක්මනින් ඔබේ ඊමේල් ලිපිනයට එවන්නෙමු.",
    orderSuccessRedirect:
      "ඔබේ විස්තර සුරකින ලදී! ගෙවීම් පිටුවට ස්වයංක්‍රීයව යොමු නොවුනේ නම් පහත බොත්තම ඔබන්න.",
    orderRefLabel: "ඇණවුම් අංකය",
    letterTitle: "සැන්ටාට නොමිලේ ලිපියක් ලියන්න",
    letterSubtitle: "දරුවා සමඟ එක්වී උතුරු ධ්‍රැවයට ආදරණීය නත්තල් ලිපියක් යවන්න.",
    letterChildName: "දරුවාගේ නම",
    letterAge: "වයස (විකල්ප)",
    letterGoodDeed: "මේ වසරේ කළ හොඳ වැඩක්",
    letterWishlist: "ඔබේ නත්තල් ප්‍රාර්ථනා",
    letterParentEmail: "දෙමාපිය ඊමේල් (විකල්ප)",
    letterSendButton: "උතුරු ධ්‍රැවයට යවන්න",
    letterSentTitle: "ලිපිය උතුරු ධ්‍රැවයට යැවුණා!",
    letterSentBody: "සැන්ටාගේ වැඩපොළට ඔබේ ලිපිය ආරක්ෂිතව ලැබුණා. මේ නත්තලේ සතුටින් සහ කරුණාවෙන් සිටින්න!",
    letterSendAnother: "තවත් ලිපියක් ලියන්න",
    certTitle: "නොමිලේ නිල Nice List සහතිකය",
    certSubtitle: "දරුවාගේ නම ඇතුළත් කර මුද්‍රණයට සුදුසු PDF සහතිකයක් ක්ෂණිකව බාගන්න.",
    certChildNameLabel: "දරුවාගේ නම",
    certYearLabel: "වර්ෂය",
    certNoteLabel: "අමතර ප්‍රශංසා සටහනක් (විකල්ප)",
    certDownloadButton: "PDF සහතිකය බාගන්න",
    certPreviewTitle: "නිල Nice List සහතිකය",
    certOfficialLine: "උතුරු ධ්‍රැවයේ නත්තල් සතුටු දෙපාර්තමේන්තුව",
    certAwardedTo: "මෙයින් සහතික කරනු ලබන්නේ",
    certBodyText:
      "මෙම වසර පුරා කරුණාව, සතුට සහ නත්තල් ආත්මය පෙන්වූ බැවින් සැන්ටාගේ Nice List හි නිල වශයෙන් ලියාපදිංචි කර ඇති බවයි.",
    certSignedBy: "සැන්ටා ක්ලෝස් · උතුරු ධ්‍රැව වැඩපොළ",
    contactTitle: "අප හා සම්බන්ධ වන්න",
    contactSubtitle: "ඇණවුමක් හෝ විශේෂ ඉල්ලීමක් ගැන ප්‍රශ්නයක් තිබේද? අපට පණිවිඩයක් එවන්න.",
    contactName: "ඔබේ නම",
    contactEmail: "ඔබේ ඊමේල් ලිපිනය",
    contactSubject: "මාතෘකාව",
    contactMessage: "පණිවිඩය",
    contactSend: "පණිවිඩය යවන්න",
    contactSuccess: "ඔබේ පණිවිඩය ලැබුණි! අපි ඉක්මනින් පිළිතුරු ලබා දෙන්නෙමු.",
  },
};

export const DEFAULT_PRODUCTS = [
  {
    slug: "personalized-video",
    price: 29,
    currency: "USD",
    visible: true,
    featured: true,
    sortOrder: 0,
    translations: {
      en: {
        name: "Personalized Santa Video",
        description:
          "A warm 2–3 minute HD video greeting from Santa mentioning your children's names, photos, and personal notes.",
        badge: "Most Popular",
        features: [
          "Up to 5 children's names included",
          "Up to 6 family photos shown by Santa",
          "Full HD digital download link via email",
          "Keep and replay forever",
        ],
      },
      si: {
        name: "පෞද්ගලික සැන්ටා වීඩියෝව",
        description:
          "ඔබේ දරුවන්ගේ නම්, ඡායාරූප සහ විශේෂ සටහන් ඇතුළත් මිනිත්තු 2–3ක HD සැන්ටා සුබපැතුම් වීඩියෝවක්.",
        badge: "ජනප්‍රියම",
        features: [
          "දරුවන් 5 දෙනෙකු දක්වා නම් ඇතුළත් කළ හැක",
          "පවුලේ ඡායාරූප 6ක් දක්වා පෙන්වනු ලැබේ",
          "ඊමේල් හරහා Full HD බාගත කිරීමේ සබැඳිය",
          "ජීවිත කාලයටම තබාගත හැක",
        ],
      },
    },
  },
  {
    slug: "short-reel-video",
    price: 15,
    currency: "USD",
    visible: true,
    featured: false,
    sortOrder: 1,
    translations: {
      en: {
        name: "Short Reel Video",
        description:
          "A snappy 45-second vertical greeting from Santa — ideal for quick Christmas Eve surprises on phone or tablet.",
        badge: "Quick Surprise",
        features: [
          "Vertical 9:16 mobile-friendly format",
          "Includes child's name & one custom note",
          "Up to 2 photos featured",
          "Fast digital delivery by email",
        ],
      },
      si: {
        name: "කෙටි රීල් වීඩියෝව",
        description:
          "දුරකථනයෙන් හෝ ටැබ්ලට් එකෙන් ඉක්මන් නත්තල් පුදුමයක් සඳහා තත්පර 45ක කෙටි සුබපැතුමක්.",
        badge: "ඉක්මන් සුබපැතුම",
        features: [
          "දුරකථන සඳහා සුදුසු 9:16 ආකෘතිය",
          "දරුවාගේ නම සහ කෙටි සටහනක්",
          "ඡායාරූප 2ක් දක්වා ඇතුළත් කළ හැක",
          "ඊමේල් හරහා ඉක්මන් බෙදාහැරීම",
        ],
      },
    },
  },
  {
    slug: "live-santa-call",
    price: 49,
    currency: "USD",
    visible: true,
    featured: false,
    sortOrder: 2,
    translations: {
      en: {
        name: "Live Santa Video Call",
        description:
          "A scheduled 10-minute private video call directly with Santa so your children can chat, ask questions, and share wishes live.",
        badge: "Live Experience",
        features: [
          "10-minute private family video session",
          "Santa prepares your child's details ahead of time",
          "Multiple siblings welcome on the same call",
          "Flexible scheduling confirmed by email",
        ],
      },
      si: {
        name: "සජීවී සැන්ටා වීඩියෝ ඇමතුම",
        description:
          "දරුවන්ට සැන්ටා සමඟ සෘජුවම කතා කිරීමට සහ ප්‍රාර්ථනා බෙදාගැනීමට මිනිත්තු 10ක සජීවී වීඩියෝ ඇමතුමක්.",
        badge: "සජීවී අත්දැකීම",
        features: [
          "මිනිත්තු 10ක පෞද්ගලික වීඩියෝ ඇමතුම",
          "සැන්ටා දරුවාගේ විස්තර කලින් සූදානම් කරගනී",
          "සහෝදර සහෝදරියන් කිහිපදෙනෙකුටම එක්විය හැක",
          "ඊමේල් මගින් පහසු වේලාවක් වෙන්කර ගන්න",
        ],
      },
    },
  },
  {
    slug: "printable-santa-letter",
    price: 9,
    currency: "USD",
    visible: true,
    featured: false,
    sortOrder: 3,
    translations: {
      en: {
        name: "Printable Santa Letter",
        description:
          "A beautifully illustrated, personalized keepsake letter from Santa delivered as a print-ready high-resolution PDF.",
        badge: "Keepsake PDF",
        features: [
          "Custom-written with your child's name & notes",
          "Print-ready A4 & US Letter PDF files",
          "North Pole seal & festive calligraphy styling",
          "Matching Nice List keepsake included",
        ],
      },
      si: {
        name: "මුද්‍රණය කළ හැකි සැන්ටා ලිපිය",
        description:
          "මුද්‍රණය කර තබාගත හැකි ලෙස සැන්ටාගේ නමින් සකස් කළ අලංකාර පෞද්ගලික PDF ලිපියක්.",
        badge: "මුද්‍රණ PDF",
        features: [
          "දරුවාගේ නම සහ විස්තර ඇතුළත්ව ලියනු ලැබේ",
          "මුද්‍රණයට සුදුසු උසස් තත්ත්වයේ PDF ගොනුව",
          "උතුරු ධ්‍රැව මුද්‍රාව සහ අලංකාර සැලසුම",
          "Nice List සිහිවටනය නොමිලේ ඇතුළත් වේ",
        ],
      },
    },
  },
];

export const DEFAULT_FAQS = [
  {
    sortOrder: 0,
    visible: true,
    translations: {
      en: {
        question: "How long does it take to receive my personalized video?",
        answer:
          "Standard orders are typically crafted and delivered to your email within 2–3 business days after payment confirmation. During peak December weeks, turnaround may take slightly longer, so ordering early is always recommended.",
      },
      si: {
        question: "මගේ පෞද්ගලික වීඩියෝව ලැබීමට කොපමණ කාලයක් ගතවේද?",
        answer:
          "ගෙවීම තහවුරු වූ පසු සාමාන්‍යයෙන් වැඩ කරන දින 2–3ක් ඇතුළත ඔබේ ඊමේල් ලිපිනයට වීඩියෝව ලැබේ. දෙසැම්බර් මාසයේ කාර්යබහුල දිනවලදී සුළු ප්‍රමාදයක් විය හැකි බැවින් කලින් ඇණවුම් කිරීම සුදුසුය.",
      },
    },
  },
  {
    sortOrder: 1,
    visible: true,
    translations: {
      en: {
        question: "How many children can be included in one video?",
        answer:
          "You can include between 1 and 5 children in a single order so siblings or cousins can enjoy Santa greeting each of them by name together.",
      },
      si: {
        question: "එක් වීඩියෝවකට දරුවන් කී දෙනෙකු ඇතුළත් කළ හැකිද?",
        answer:
          "එක් ඇණවුමකට දරුවන් 1 සිට 5 දෙනෙකු දක්වා ඇතුළත් කළ හැකි බැවින් සහෝදර සහෝදරියන්ට එකට සැන්ටාගේ සුබපැතුම නැරඹිය හැක.",
      },
    },
  },
  {
    sortOrder: 2,
    visible: true,
    translations: {
      en: {
        question: "Are my family's photos or videos saved on your servers or shared publicly?",
        answer:
          "Never. We never publicly disclose or share anyone's real photos or videos anywhere — not on social media, not on our homepage, and never even as testimonials. In addition, any photos or videos you send us are never saved on our web servers; they are forwarded privately only to create your child's personal greeting.",
      },
      si: {
        question: "මගේ පවුලේ ඡායාරූපවල පෞද්ගලිකත්වය ආරක්ෂා කරන්නේ කෙසේද?",
        answer:
          "ඔබ උඩුගත කරන ඡායාරූප ආරක්ෂිත පෞද්ගලික ගබඩාවක තබා ගන්නා අතර ඒවා ඔබේ වීඩියෝව නිර්මාණය කිරීමට පමණක් භාවිතා වේ. කිසි විටෙකත් ප්‍රසිද්ධ නොකරන අතර ඔබේ ඉල්ලීම මත ඕනෑම වේලාවක මකා දැමිය හැක.",
      },
    },
  },
  {
    sortOrder: 3,
    visible: true,
    translations: {
      en: {
        question: "What is your refund and correction policy?",
        answer:
          "You can cancel for a full refund anytime before production starts. Because each video is custom-made for your child, delivered videos are generally non-refundable — however, if we ever make a mistake with a name or detail you submitted, we will fix and redeliver it free of charge.",
      },
      si: {
        question: "මුදල් ආපසු ගෙවීමේ සහ නිවැරදි කිරීමේ ප්‍රතිපත්තිය කුමක්ද?",
        answer:
          "නිෂ්පාදනය ආරම්භ වීමට පෙර ඕනෑම වේලාවක සම්පූර්ණ මුදල් ආපසු ලබාගෙන ඇණවුම අවලංගු කළ හැක. වීඩියෝව ලැබුණු පසු අපගේ අතපසුවීමකින් නමක් හෝ විස්තරයක් වැරදී ඇත්නම් නොමිලේ නිවැරදි කර නැවත ලබා දෙන්නෙමු.",
      },
    },
  },
];
