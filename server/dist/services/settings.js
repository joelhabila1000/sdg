"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.defaultSettings = exports.isSettingKey = exports.SETTING_KEYS = void 0;
exports.getSetting = getSetting;
exports.getAllSettings = getAllSettings;
const prisma_1 = require("../config/prisma");
exports.SETTING_KEYS = ["general", "homepage", "contact", "seo", "analytics"];
const isSettingKey = (key) => exports.SETTING_KEYS.includes(key);
exports.isSettingKey = isSettingKey;
const DEFAULTS = {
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
            subheadline: "Ajayi Crowther University is committed to advancing the United Nations Sustainable Development Goals through teaching, research, community engagement and strategic partnerships.",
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
        statsDisclaimer: "Figures shown are demonstration placeholders and are not verified university statistics.",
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
function mergeDefaults(base, stored) {
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
        return { ...base, ...stored };
    }
    return base;
}
async function getSetting(key) {
    const row = await prisma_1.prisma.siteSetting.findUnique({ where: { key } });
    return mergeDefaults(DEFAULTS[key], row?.value);
}
async function getAllSettings() {
    const rows = await prisma_1.prisma.siteSetting.findMany({
        where: { key: { in: [...exports.SETTING_KEYS] } },
    });
    const byKey = new Map(rows.map((r) => [r.key, r.value]));
    const out = {};
    for (const key of exports.SETTING_KEYS) {
        out[key] = mergeDefaults(DEFAULTS[key], byKey.get(key));
    }
    return out;
}
exports.defaultSettings = DEFAULTS;
//# sourceMappingURL=settings.js.map