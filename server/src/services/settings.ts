import { prisma } from "../config/prisma";

export const SETTING_KEYS = ["general", "homepage", "contact", "seo", "analytics"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export const isSettingKey = (key: string): key is SettingKey =>
  (SETTING_KEYS as readonly string[]).includes(key);

const DEFAULTS: Record<SettingKey, Record<string, unknown>> = {
  general: {
    siteName: "Ajayi Crowther University — SDG Portal",
    shortName: "ACU SDGs",
    universityName: "Ajayi Crowther University",
    tagline: "Sustainability, Innovation and Impact",
    parentWebsite: "https://www.acu.edu.ng",
  },
  homepage: {
    hero: {
      headline: "Building a Sustainable Future Through Education, Innovation and Impact.",
      subheadline:
        "Ajayi Crowther University is committed to advancing the United Nations Sustainable Development Goals through teaching, research, community engagement and strategic partnerships.",
      image: "/media/demo/hero-students.jpg",
      ctaPrimary: { label: "Explore the 17 Goals", to: "/goals" },
      ctaSecondary: { label: "Discover Our Projects", to: "/projects" },
    },
    intro: {
      eyebrow: "Our Commitment",
      heading: "Education for a sustainable future",
      body: [],
    },
    impactStats: [],
    statsDisclaimer:
      "Figures shown are demonstration placeholders and are not verified university statistics.",
    cta: {
      title: "Partner with ACU on the SDGs",
      text: "We welcome collaboration to advance the Global Goals together.",
      buttonLabel: "Get in touch",
      buttonLink: "/contact",
    },
    newsletter: {
      heading: "Stay informed",
      text: "Subscribe to receive SDG news, events and research updates.",
    },
  },
  contact: {
    email: "",
    phone: "",
    address: "Ajayi Crowther University, Oyo, Oyo State, Nigeria",
    officeHours: "",
    website: "https://www.acu.edu.ng",
    mapEmbedUrl: "",
    contactNote: "",
  },
  seo: {
    defaultTitle: "Ajayi Crowther University SDG Portal",
    titleTemplate: "%s | ACU SDG Portal",
    description: "",
    keywords: "",
    ogImage: "/media/demo/hero-students.jpg",
    siteUrl: "https://sdg.acu.edu.ng",
  },
  analytics: {
    gaMeasurementId: "",
  },
};

function mergeDefaults<T extends Record<string, unknown>>(base: T, stored: unknown): T {
  if (stored && typeof stored === "object" && !Array.isArray(stored)) {
    return { ...base, ...(stored as T) };
  }
  return base;
}

export async function getSetting(key: SettingKey): Promise<Record<string, unknown>> {
  const row = await prisma.siteSetting.findUnique({ where: { key } });
  return mergeDefaults(DEFAULTS[key], row?.value);
}

export async function getAllSettings(): Promise<Record<SettingKey, Record<string, unknown>>> {
  const rows = await prisma.siteSetting.findMany({
    where: { key: { in: [...SETTING_KEYS] } },
  });
  const byKey = new Map(rows.map((r) => [r.key, r.value]));
  const out = {} as Record<SettingKey, Record<string, unknown>>;
  for (const key of SETTING_KEYS) {
    out[key] = mergeDefaults(DEFAULTS[key], byKey.get(key));
  }
  return out;
}

export const defaultSettings = DEFAULTS;
