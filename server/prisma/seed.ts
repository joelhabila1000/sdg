/**
 * Seed script for the ACU SDG Portal.
 *
 * Idempotent: safe to run repeatedly (upserts by slug / key).
 *
 * IMPORTANT: All seeded projects, publications, news, events, partnerships,
 * galleries, statistics and coordinator contributions are DEMONSTRATION
 * content, flagged with `isDemo: true`. They must be reviewed and replaced
 * by the SDG Office with verified official university information before
 * launch. Only the 17 SDG definitions (names, colours, official goal
 * statements) are authoritative UN reference data.
 */

import "dotenv/config";
import argon2 from "argon2";
import {
  PrismaClient,
  Role,
  ContentStatus,
  ProjectStage,
  PartnershipType,
} from "@prisma/client";

const prisma = new PrismaClient();

const IMG = (name: string) => `/media/demo/${name}.jpg`;

const SDGS: {
  number: number;
  slug: string;
  title: string;
  color: string;
  description: string;
  longDescription: string;
  sampleContribution: string;
}[] = [
  {
    number: 1,
    slug: "no-poverty",
    title: "No Poverty",
    color: "#E5243B",
    description: "End poverty in all its forms everywhere.",
    longDescription:
      "SDG 1 calls for eradicating extreme poverty and reducing poverty in all its dimensions, ensuring that all people have access to basic services, economic resources and opportunities.",
    sampleContribution:
      "Sample: Ajayi Crowther University's community development and skills programmes contribute to poverty reduction in its host community. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 2,
    slug: "zero-hunger",
    title: "Zero Hunger",
    color: "#DDA63A",
    description:
      "End hunger, achieve food security and improved nutrition and promote sustainable agriculture.",
    longDescription:
      "SDG 2 seeks to end hunger and malnutrition and double agricultural productivity through sustainable practices, resilient food systems and research.",
    sampleContribution:
      "Sample: the university's agricultural research and demonstration activities support food security and sustainable farming. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 3,
    slug: "good-health-and-well-being",
    title: "Good Health and Well-being",
    color: "#4C9F38",
    description: "Ensure healthy lives and promote well-being for all at all ages.",
    longDescription:
      "SDG 3 targets universal health coverage, access to quality essential health-care services, prevention and treatment of communicable and non-communicable diseases, and promotion of mental health.",
    sampleContribution:
      "Sample: the university's health sciences programmes and community health outreach contribute to improved health and well-being. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 4,
    slug: "quality-education",
    title: "Quality Education",
    color: "#C5192D",
    description:
      "Ensure inclusive and equitable quality education and promote lifelong learning opportunities for all.",
    longDescription:
      "SDG 4 emphasises equal access to all levels of education and vocational training, quality teaching and learning, and lifelong learning opportunities.",
    sampleContribution:
      "Sample: teaching, curriculum development, teacher-training outreach and lifelong learning programmes at Ajayi Crowther University contribute to inclusive quality education. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 5,
    slug: "gender-equality",
    title: "Gender Equality",
    color: "#FF3A21",
    description: "Achieve gender equality and empower all women and girls.",
    longDescription:
      "SDG 5 calls for ending discrimination and violence against women and girls and ensuring equal opportunities for leadership, participation and economic empowerment.",
    sampleContribution:
      "Sample: mentorship, scholarships and advocacy initiatives supporting women and girls in education and leadership. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 6,
    slug: "clean-water-and-sanitation",
    title: "Clean Water and Sanitation",
    color: "#26BDE2",
    description:
      "Ensure availability and sustainable management of water and sanitation for all.",
    longDescription:
      "SDG 6 addresses universal access to safe and affordable drinking water, adequate sanitation and hygiene, improved water-use efficiency and protection of water-related ecosystems.",
    sampleContribution:
      "Sample: water-quality research and community WASH outreach contribute to safe water and sanitation. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 7,
    slug: "affordable-and-clean-energy",
    title: "Affordable and Clean Energy",
    color: "#FCC30B",
    description:
      "Ensure access to affordable, reliable, sustainable and modern energy for all.",
    longDescription:
      "SDG 7 promotes universal access to modern energy services, increased share of renewable energy and improved energy efficiency through research and innovation.",
    sampleContribution:
      "Sample: renewable-energy research and campus energy-efficiency initiatives contribute to clean and affordable energy. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 8,
    slug: "decent-work-and-economic-growth",
    title: "Decent Work and Economic Growth",
    color: "#A21942",
    description:
      "Promote sustained, inclusive and sustainable economic growth, full and productive employment and decent work for all.",
    longDescription:
      "SDG 8 focuses on sustainable economic growth, full and productive employment, decent work for all and improved access to financial services and entrepreneurship.",
    sampleContribution:
      "Sample: entrepreneurship education, employability programmes and enterprise support contribute to decent work and economic growth. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 9,
    slug: "industry-innovation-and-infrastructure",
    title: "Industry, Innovation and Infrastructure",
    color: "#FD6925",
    description:
      "Build resilient infrastructure, promote inclusive and sustainable industrialization and foster innovation.",
    longDescription:
      "SDG 9 encourages scientific research and innovation, sustainable industrialisation and access to reliable, sustainable and resilient infrastructure.",
    sampleContribution:
      "Sample: research output, innovation hubs and engineering partnerships contribute to sustainable infrastructure and innovation. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 10,
    slug: "reduced-inequalities",
    title: "Reduced Inequalities",
    color: "#DD1367",
    description: "Reduce inequality within and among countries.",
    longDescription:
      "SDG 10 calls for reducing inequality and ensuring equal opportunity by eliminating discriminatory laws, policies and practices and promoting inclusion of all people.",
    sampleContribution:
      "Sample: scholarships, inclusive education and community engagement programmes contribute to reduced inequalities. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 11,
    slug: "sustainable-cities-and-communities",
    title: "Sustainable Cities and Communities",
    color: "#FD9D24",
    description:
      "Make cities and human settlements inclusive, safe, resilient and sustainable.",
    longDescription:
      "SDG 11 seeks to ensure access to adequate shelter, safe and sustainable transport, inclusive urbanisation, protection of cultural and natural heritage, and improved air quality and waste management.",
    sampleContribution:
      "Sample: campus planning, heritage research and community development initiatives contribute to sustainable communities. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 12,
    slug: "responsible-consumption-and-production",
    title: "Responsible Consumption and Production",
    color: "#BF8B2E",
    description: "Ensure sustainable consumption and production patterns.",
    longDescription:
      "SDG 12 promotes efficient use of natural resources, waste reduction and recycling, sustainable procurement and raising awareness for sustainable lifestyles.",
    sampleContribution:
      "Sample: waste-management initiatives, sustainable procurement and research on responsible production contribute to this goal. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 13,
    slug: "climate-action",
    title: "Climate Action",
    color: "#3F7E44",
    description: "Take urgent action to combat climate change and its impacts.",
    longDescription:
      "SDG 13 calls for strengthening resilience and adaptive capacity to climate hazards, integrating climate measures into policies and raising awareness and capacity for climate action.",
    sampleContribution:
      "Sample: climate research, campus sustainability initiatives and awareness campaigns contribute to climate action. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 14,
    slug: "life-below-water",
    title: "Life Below Water",
    color: "#0A97D9",
    description:
      "Conserve and sustainably use the oceans, seas and marine resources for sustainable development.",
    longDescription:
      "SDG 14 addresses marine pollution, sustainable management of fisheries, protection of coastal ecosystems and research on marine resources.",
    sampleContribution:
      "Sample: research and awareness activities on marine and aquatic ecosystems contribute to this goal. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 15,
    slug: "life-on-land",
    title: "Life on Land",
    color: "#56C02B",
    description:
      "Protect, restore and promote sustainable use of terrestrial ecosystems, sustainably manage forests, combat desertification, and halt and reverse land degradation and halt biodiversity loss.",
    longDescription:
      "SDG 15 focuses on protecting terrestrial ecosystems, restoring degraded land, halting deforestation and biodiversity loss, and promoting sustainable land management.",
    sampleContribution:
      "Sample: tree planting, biodiversity research and campus greening initiatives contribute to life on land. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 16,
    slug: "peace-justice-and-strong-institutions",
    title: "Peace, Justice and Strong Institutions",
    color: "#00689D",
    description:
      "Promote peaceful and inclusive societies for sustainable development, provide access to justice for all and build effective, accountable and inclusive institutions at all levels.",
    longDescription:
      "SDG 16 calls for reducing violence and corruption, promoting the rule of law, ensuring access to justice and building transparent and accountable institutions.",
    sampleContribution:
      "Sample: legal education, ethics advocacy and transparent governance practices contribute to peaceful and inclusive societies. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
  {
    number: 17,
    slug: "partnerships-for-the-goals",
    title: "Partnerships for the Goals",
    color: "#19486A",
    description:
      "Strengthen the means of implementation and revitalize the Global Partnership for Sustainable Development.",
    longDescription:
      "SDG 17 emphasises multi-stakeholder partnerships, knowledge sharing, capacity building and mobilisation of resources to achieve the SDG agenda.",
    sampleContribution:
      "Sample: collaboration with government, NGOs, industry and academic partners advances the SDG agenda. Demonstration entry — to be replaced with verified institutional information by the SDG Office.",
  },
];

const SITE_SETTINGS: Record<string, unknown> = {
  general: {
    siteName: "Ajayi Crowther University — SDG Portal",
    shortName: "ACU SDGs",
    universityName: "Ajayi Crowther University",
    tagline: "Sustainability, Innovation and Impact",
    parentWebsite: "https://www.acu.edu.ng",
    taglineNote:
      "Official Sustainable Development Goals portal of Ajayi Crowther University, Oyo, Oyo State, Nigeria.",
  },
  homepage: {
    hero: {
      headline: "Building a Sustainable Future Through Education, Innovation and Impact.",
      subheadline:
        "Ajayi Crowther University is committed to advancing the United Nations Sustainable Development Goals through teaching, research, community engagement and strategic partnerships.",
      image: IMG("graduates"),
      ctaPrimary: { label: "Explore the 17 Goals", to: "/goals" },
      ctaSecondary: { label: "Discover Our Projects", to: "/projects" },
    },
    intro: {
      eyebrow: "Our Commitment",
      heading: "Education for a sustainable future",
      body: [
        "Ajayi Crowther University recognises that universities have a vital role to play in achieving the 2030 Agenda for Sustainable Development. Through its academic programmes, research, community engagement and institutional practices, the university contributes to the 17 Sustainable Development Goals.",
        "This portal brings together ACU's SDG-related projects, research and publications, news, events and partnerships in one place. Content is managed by the university's SDG Office and is being progressively verified and updated.",
      ],
    },
    impactStats: [
      { label: "SDG-linked projects", value: "24", suffix: "" },
      { label: "Students engaged", value: "1,200", suffix: "+" },
      { label: "Community beneficiaries", value: "5,000", suffix: "+" },
      { label: "Partner organisations", value: "12", suffix: "+" },
    ],
    statsDisclaimer:
      "The figures on this website are demonstration placeholders and are not verified university statistics. They will be replaced with verified data by the SDG Office.",
    cta: {
      title: "Partner with ACU on the SDGs",
      text: "We welcome collaboration with government, industry, NGOs, research institutions and universities to advance the Global Goals together.",
      buttonLabel: "Get in touch",
      buttonLink: "/contact",
    },
    newsletter: {
      heading: "Stay informed",
      text: "Subscribe to receive SDG news, events and research updates from Ajayi Crowther University.",
    },
  },
  contact: {
    email: "",
    phone: "",
    address: "Ajayi Crowther University, Oyo, Oyo State, Nigeria",
    officeHours: "Monday – Friday, 8:00 am – 4:00 pm",
    website: "https://www.acu.edu.ng",
    mapEmbedUrl:
      "https://www.google.com/maps?q=Ajayi%20Crowther%20University%2C%20Oyo&output=embed",
    contactNote:
      "Official contact details for the SDG Office will be published here once confirmed. University staff can update these details in the administration dashboard.",
  },
  seo: {
    defaultTitle: "Ajayi Crowther University SDG Portal",
    titleTemplate: "%s | ACU SDG Portal",
    description:
      "Official Sustainable Development Goals portal of Ajayi Crowther University, Oyo, Nigeria — showcasing our projects, research, news, events and partnerships contributing to the UN 17 Sustainable Development Goals.",
    keywords:
      "Ajayi Crowther University, ACU, Sustainable Development Goals, SDG, United Nations, Nigeria, Oyo, sustainability, research",
    ogImage: IMG("graduates"),
    siteUrl: "https://sdg.acu.edu.ng",
  },
  analytics: {
    gaMeasurementId: process.env.GA_MEASUREMENT_ID ?? "",
  },
};

async function seedUsers() {
  const hash = (pw: string) => argon2.hash(pw, { type: argon2.argon2id });

  const users = [
    {
      email: (process.env.SEED_SUPER_ADMIN_EMAIL ?? "admin@acu.edu.ng").toLowerCase(),
      name: "SDG Office Super Administrator",
      title: "Director, SDG Office (demonstration account)",
      role: Role.SUPER_ADMIN,
      password: process.env.SEED_SUPER_ADMIN_PASSWORD ?? "ChangeMe!2026",
    },
    {
      email: (process.env.SEED_ADMIN_EMAIL ?? "administrator@acu.edu.ng").toLowerCase(),
      name: "Portal Administrator",
      title: "SDG Office Administrator (demonstration account)",
      role: Role.ADMIN,
      password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!2026",
    },
    {
      email: (process.env.SEED_EDITOR_EMAIL ?? "editor@acu.edu.ng").toLowerCase(),
      name: "Content Editor",
      title: "SDG Office Content Editor (demonstration account)",
      role: Role.EDITOR,
      password: process.env.SEED_EDITOR_PASSWORD ?? "ChangeMe!2026",
    },
    {
      email: (process.env.SEED_COORDINATOR_EMAIL ?? "coordinator@acu.edu.ng").toLowerCase(),
      name: "SDG Coordinator (Demo)",
      title: "SDG Coordinator — Quality Education & Climate Action (demonstration account)",
      role: Role.SDG_COORDINATOR,
      password: process.env.SEED_COORDINATOR_PASSWORD ?? "ChangeMe!2026",
    },
  ];

  const result: Record<string, { id: string; email: string }> = {};

  for (const u of users) {
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    const passwordHash = existing ? existing.passwordHash : await hash(u.password);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      create: {
        email: u.email,
        name: u.name,
        title: u.title,
        role: u.role,
        passwordHash,
        isActive: true,
      },
      update: {
        name: u.name,
        title: u.title,
        role: u.role,
      },
    });
    if (existing && !existing.passwordHash.startsWith("$argon2")) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash: await hash(u.password) },
      });
    }
    result[u.role] = { id: user.id, email: user.email };
  }

  return result;
}

async function seedSdgs() {
  const bySlug: Record<string, { id: string; number: number }> = {};
  const tagline = "Ajayi Crowther University";

  for (const s of SDGS) {
    const sdg = await prisma.sdg.upsert({
      where: { number: s.number },
      create: {
        number: s.number,
        slug: s.slug,
        title: s.title,
        description: s.description,
        longDescription: s.longDescription,
        color: s.color,
        universityContribution: s.sampleContribution,
        impactStats: [
          { label: "Sample indicator", value: "—", note: "To be populated with verified data" },
        ],
        isDemo: true,
      },
      update: {
        slug: s.slug,
        title: s.title,
        description: s.description,
        longDescription: s.longDescription,
        color: s.color,
        universityContribution: s.sampleContribution,
        isDemo: true,
      },
    });
    bySlug[s.slug] = { id: sdg.id, number: sdg.number };
    void tagline;
  }

  return bySlug;
}

type SdgMap = Awaited<ReturnType<typeof seedSdgs>>;

async function seedProjects(adminId: string, sdgs: SdgMap) {
  const projects = [
    {
      slug: "campus-solar-microgrid-demonstration",
      title: "Campus Solar Microgrid Demonstration",
      summary:
        "A demonstration project exploring rooftop solar generation and energy monitoring on campus.",
      description:
        "This demonstration project showcases how a campus solar microgrid could reduce reliance on grid electricity and provide a living laboratory for engineering students. It includes a small rooftop photovoltaic installation, energy monitoring and student-led analysis of generation and consumption data.",
      imageUrl: IMG("solar"),
      location: "Main Campus, Oyo",
      department: "Faculty of Engineering",
      coordinator: "Project Coordinator (demonstration)",
      startDate: new Date("2026-01-15"),
      endDate: null,
      stage: ProjectStage.ONGOING,
      outcomes:
        "Students gain practical experience in renewable energy design, installation and data analysis. Findings will inform future campus energy planning.",
      impact:
        "Demonstration-scale clean energy generation and hands-on learning for engineering students.",
      impactStats: [
        { label: "Installed capacity (demo)", value: "10 kWp" },
        { label: "Students involved (demo)", value: "25" },
      ],
      featured: true,
      sdgSlugs: ["affordable-and-clean-energy", "climate-action", "sustainable-cities-and-communities"],
    },
    {
      slug: "student-led-community-literacy-outreach",
      title: "Student-Led Community Literacy Outreach",
      summary:
        "Teacher-education students and volunteers supporting literacy development in local schools.",
      description:
        "A demonstration outreach programme in which student volunteers provide reading support, learning materials and mentoring in partner schools. The initiative is integrated with teacher-education coursework and community engagement.",
      imageUrl: IMG("classroom"),
      location: "Oyo and environs",
      department: "Faculty of Education",
      coordinator: "Outreach Coordinator (demonstration)",
      startDate: new Date("2026-02-01"),
      endDate: null,
      stage: ProjectStage.ONGOING,
      outcomes:
        "Improved reading confidence among participating pupils and practical community engagement experience for trainee teachers.",
      impact:
        "Supporting inclusive, equitable quality education through student-led community outreach.",
      impactStats: [
        { label: "Partner schools (demo)", value: "4" },
        { label: "Student volunteers (demo)", value: "60" },
      ],
      featured: true,
      sdgSlugs: ["quality-education", "no-poverty", "reduced-inequalities"],
    },
    {
      slug: "campus-community-health-screening",
      title: "Campus Community Health Screening Programme",
      summary:
        "Free health screenings, health education and referrals for staff, students and the host community.",
      description:
        "A demonstration health outreach programme offering blood pressure checks, blood sugar screening, nutrition advice and health education. Health sciences students work under supervision to provide the service and gain clinical community experience.",
      imageUrl: IMG("health"),
      location: "University Health Centre, Oyo",
      department: "College of Health Sciences",
      coordinator: "Health Outreach Lead (demonstration)",
      startDate: new Date("2025-09-01"),
      endDate: new Date("2026-06-30"),
      stage: ProjectStage.COMPLETED,
      outcomes:
        "Community members received screening and health advice; students gained practical public health experience.",
      impact: "Improved health awareness and access to basic screening in the university community.",
      impactStats: [
        { label: "People screened (demo)", value: "350" },
        { label: "Student clinicians (demo)", value: "30" },
      ],
      featured: false,
      sdgSlugs: ["good-health-and-well-being", "clean-water-and-sanitation"],
    },
    {
      slug: "tree-planting-and-campus-biodiversity-drive",
      title: "Tree Planting and Campus Biodiversity Drive",
      summary:
        "A campus-wide tree planting and biodiversity monitoring initiative led by students and staff.",
      description:
        "This demonstration initiative combines tree planting, campus biodiversity surveys and awareness campaigns. Students from agriculture and natural sciences help map existing trees, monitor survival rates and maintain a campus green-space plan.",
      imageUrl: IMG("sapling"),
      location: "Main Campus, Oyo",
      department: "Faculty of Agriculture",
      coordinator: "Campus Greening Team (demonstration)",
      startDate: new Date("2026-03-01"),
      endDate: null,
      stage: ProjectStage.ONGOING,
      outcomes:
        "New trees established on campus and a growing campus biodiversity register maintained by students.",
      impact: "Contribution to carbon sequestration, shade, and biodiversity awareness on campus.",
      impactStats: [
        { label: "Trees planted (demo)", value: "500" },
        { label: "Students involved (demo)", value: "120" },
      ],
      featured: true,
      sdgSlugs: ["climate-action", "life-on-land", "sustainable-cities-and-communities"],
    },
    {
      slug: "women-in-stem-mentorship-initiative",
      title: "Women in STEM Mentorship Initiative",
      summary:
        "Mentoring and practical exposure for female students pursuing science, technology, engineering and mathematics.",
      description:
        "A demonstration initiative pairing female undergraduates with academic and industry mentors in STEM fields. The programme includes lab exposure visits, career talks and skills workshops designed to encourage women's participation in STEM.",
      imageUrl: IMG("engineer"),
      location: "Main Campus, Oyo",
      department: "Faculty of Natural Sciences",
      coordinator: "STEM Mentorship Coordinator (demonstration)",
      startDate: new Date("2026-01-20"),
      endDate: null,
      stage: ProjectStage.ONGOING,
      outcomes:
        "Mentorship relationships established and increased confidence and STEM visibility among female students.",
      impact: "Promoting gender equality and inclusion in STEM education and careers.",
      impactStats: [
        { label: "Mentees (demo)", value: "40" },
        { label: "Mentors (demo)", value: "15" },
      ],
      featured: false,
      sdgSlugs: ["gender-equality", "quality-education", "reduced-inequalities"],
    },
    {
      slug: "sustainable-agriculture-demonstration-farm",
      title: "Sustainable Agriculture Demonstration Farm",
      summary:
        "An applied research farm demonstrating climate-smart and sustainable agricultural practices.",
      description:
        "A demonstration farm showcasing improved crop varieties, organic soil management, water-efficient irrigation and post-harvest handling. The farm also supports practical training for agriculture students and local farmers.",
      imageUrl: IMG("farm"),
      location: "University Farm, Oyo",
      department: "Faculty of Agriculture",
      coordinator: "Farm Manager (demonstration)",
      startDate: new Date("2025-10-01"),
      endDate: null,
      stage: ProjectStage.ONGOING,
      outcomes:
        "Demonstration plots producing improved yields using sustainable practices; training sessions for students and farmers.",
      impact:
        "Supporting food security and sustainable production practices in the university's community.",
      impactStats: [
        { label: "Demonstration plots (demo)", value: "6" },
        { label: "Farmers trained (demo)", value: "80" },
      ],
      featured: false,
      sdgSlugs: ["zero-hunger", "responsible-consumption-and-production", "climate-action"],
    },
    {
      slug: "clean-water-access-outreach",
      title: "Clean Water Access Outreach",
      summary:
        "Water quality testing, hygiene education and community engagement on safe water access.",
      description:
        "A demonstration outreach programme involving water quality testing of local sources and hygiene education in the host community. Chemistry and environmental science students participate in sampling and analysis.",
      imageUrl: IMG("volunteers"),
      location: "Host communities, Oyo",
      department: "Faculty of Natural Sciences",
      coordinator: "Water Outreach Lead (demonstration)",
      startDate: new Date("2025-11-01"),
      endDate: new Date("2026-08-31"),
      stage: ProjectStage.COMPLETED,
      outcomes:
        "Water quality data collected and hygiene education delivered to participating households.",
      impact: "Improved awareness of safe water handling and sanitation practices.",
      impactStats: [
        { label: "Water sources tested (demo)", value: "18" },
        { label: "Households reached (demo)", value: "150" },
      ],
      featured: false,
      sdgSlugs: ["clean-water-and-sanitation", "good-health-and-well-being"],
    },
    {
      slug: "youth-entrepreneurship-and-skills-workshop",
      title: "Youth Entrepreneurship and Skills Workshop",
      summary:
        "Practical workshops on entrepreneurship, digital skills and employability for students and youth.",
      description:
        "A demonstration workshop series covering business planning, financial literacy, digital skills and communication. The programme is designed to strengthen employability and enterprise among students and local youth.",
      imageUrl: IMG("workshop"),
      location: "University Auditorium, Oyo",
      department: "Faculty of Management Sciences",
      coordinator: "Enterprise Hub Coordinator (demonstration)",
      startDate: new Date("2025-08-01"),
      endDate: new Date("2025-12-15"),
      stage: ProjectStage.COMPLETED,
      outcomes:
        "Participants completed practical business-plan exercises and skills sessions.",
      impact: "Strengthened skills for decent work and economic opportunity among participants.",
      impactStats: [
        { label: "Participants (demo)", value: "150" },
        { label: "Workshops held (demo)", value: "8" },
      ],
      featured: false,
      sdgSlugs: ["decent-work-and-economic-growth", "industry-innovation-and-infrastructure", "quality-education"],
    },
  ];

  for (const p of projects) {
    const sdgConnect = p.sdgSlugs.map((slug) => ({ sdgId: sdgs[slug].id }));

    const existing = await prisma.project.findUnique({ where: { slug: p.slug } });
    const data = {
      title: p.title,
      summary: p.summary,
      description: p.description,
      imageUrl: p.imageUrl,
      location: p.location,
      department: p.department,
      coordinator: p.coordinator,
      startDate: p.startDate,
      endDate: p.endDate,
      stage: p.stage,
      status: ContentStatus.PUBLISHED,
      outcomes: p.outcomes,
      impact: p.impact,
      impactStats: p.impactStats,
      featured: p.featured,
      isDemo: true,
      publishedAt: existing?.publishedAt ?? new Date("2026-11-01"),
      createdById: adminId,
    };

    if (existing) {
      await prisma.project.update({
        where: { id: existing.id },
        data: {
          ...data,
          sdgs: { deleteMany: {}, create: sdgConnect },
          images: {
            deleteMany: {},
            create: [
              { url: p.imageUrl!, alt: `${p.title} (demonstration image)`, sortOrder: 0 },
            ],
          },
        },
      });
    } else {
      await prisma.project.create({
        data: {
          slug: p.slug,
          ...data,
          sdgs: { create: sdgConnect },
          images: {
            create: [
              { url: p.imageUrl!, alt: `${p.title} (demonstration image)`, sortOrder: 0 },
            ],
          },
        },
      });
    }
  }
}

async function seedPublications(adminId: string, sdgs: SdgMap) {
  const publications = [
    {
      key: "solar-pv-performance-campus-buildings",
      title: "Performance Assessment of Rooftop Solar PV on Institutional Buildings (Demonstration)",
      abstract:
        "This demonstration publication entry summarises a sample study on the performance of rooftop photovoltaic systems on institutional buildings. It illustrates how ACU research publications will be displayed in this portal. Replace with verified publication records before launch.",
      journal: "ACU SDG Research Digest (Sample)",
      publicationDate: new Date("2026-06-15"),
      authors: [
        { name: "A. O. Example", affiliation: "Faculty of Engineering, Ajayi Crowther University" },
        { name: "B. K. Sample", affiliation: "Faculty of Natural Sciences, Ajayi Crowther University" },
      ],
      featured: true,
      sdgSlugs: ["affordable-and-clean-energy", "climate-action", "industry-innovation-and-infrastructure"],
    },
    {
      key: "teacher-mentoring-literacy-outcomes",
      title: "Teacher Mentoring and Literacy Outcomes in Primary Schools: A Pilot Study (Demonstration)",
      abstract:
        "A demonstration abstract describing a sample pilot study on the effects of teacher mentoring on reading outcomes in primary schools. This entry is illustrative sample content and is not a verified ACU publication.",
      journal: "Journal of Educational Practice (Sample)",
      publicationDate: new Date("2026-04-10"),
      authors: [
        { name: "C. E. Illustration", affiliation: "Faculty of Education, Ajayi Crowther University" },
        { name: "D. M. Placeholder", affiliation: "Partner School Network" },
      ],
      featured: true,
      sdgSlugs: ["quality-education", "reduced-inequalities"],
    },
    {
      key: "community-health-screening-reach",
      title: "Community Health Screening Reach and Referral Patterns (Demonstration)",
      abstract:
        "This sample publication entry examines referral patterns from a demonstration community health screening programme. It is included to demonstrate search and filtering features and must be replaced with verified research records.",
      journal: "ACU Health Sciences Review (Sample)",
      publicationDate: new Date("2026-02-22"),
      authors: [
        { name: "F. G. Demonstration", affiliation: "College of Health Sciences, Ajayi Crowther University" },
      ],
      featured: false,
      sdgSlugs: ["good-health-and-well-being", "clean-water-and-sanitation"],
    },
    {
      key: "campus-tree-diversity-survey",
      title: "Campus Tree Diversity and Carbon Sequestration Potential (Demonstration)",
      abstract:
        "A demonstration entry describing a sample survey of campus tree species and their potential for carbon sequestration. Replace with verified research data.",
      journal: "Nigerian Journal of Environmental Studies (Sample)",
      publicationDate: new Date("2025-11-30"),
      authors: [
        { name: "H. I. Sample", affiliation: "Faculty of Agriculture, Ajayi Crowther University" },
        { name: "J. K. Demo", affiliation: "Faculty of Natural Sciences, Ajayi Crowther University" },
      ],
      featured: false,
      sdgSlugs: ["life-on-land", "climate-action"],
    },
    {
      key: "youth-entrepreneurship-skills-training",
      title: "Assessing Youth Entrepreneurship Skills Training Outcomes (Demonstration)",
      abstract:
        "A sample abstract on evaluating entrepreneurship skills training among youth participants. This is illustrative demonstration content for the portal.",
      journal: "ACU Management Review (Sample)",
      publicationDate: new Date("2025-09-18"),
      authors: [
        { name: "L. N. Illustration", affiliation: "Faculty of Management Sciences, Ajayi Crowther University" },
      ],
      featured: false,
      sdgSlugs: ["decent-work-and-economic-growth", "quality-education"],
    },
  ];

  for (const pub of publications) {
    const existing = await prisma.publication.findFirst({
      where: { title: pub.title },
    });

    const authorRecords: { id: string; order: number }[] = [];
    for (let i = 0; i < pub.authors.length; i++) {
      const a = pub.authors[i];
      let author = await prisma.author.findFirst({ where: { name: a.name } });
      if (!author) {
        author = await prisma.author.create({ data: { name: a.name, affiliation: a.affiliation } });
      }
      authorRecords.push({ id: author.id, order: i });
    }

    const data = {
      title: pub.title,
      abstract: pub.abstract,
      journal: pub.journal,
      publicationDate: pub.publicationDate,
      pdfUrl: "/media/demo/sample-publication.pdf",
      featured: pub.featured,
      status: ContentStatus.PUBLISHED,
      isDemo: true,
      publishedAt: existing?.publishedAt ?? new Date("2026-11-01"),
      createdById: adminId,
    };

    const sdgCreates = pub.sdgSlugs.map((slug) => ({ sdgId: sdgs[slug].id }));
    const authorCreates = authorRecords.map((a) => ({ authorId: a.id, order: a.order }));

    if (existing) {
      await prisma.publication.update({
        where: { id: existing.id },
        data: {
          ...data,
          sdgs: { deleteMany: {}, create: sdgCreates },
          authors: { deleteMany: {}, create: authorCreates },
        },
      });
    } else {
      await prisma.publication.create({
        data: {
          ...data,
          sdgs: { create: sdgCreates },
          authors: { create: authorCreates },
        },
      });
    }
  }
}

async function seedNews(adminId: string, sdgs: SdgMap) {
  const news = [
    {
      slug: "sample-acu-hosts-first-sdg-week",
      title: "Sample: ACU SDG Week Brings Students and Staff Together (Demonstration)",
      excerpt:
        "A demonstration news article illustrating how SDG awareness activities could be showcased on the portal.",
      content:
        "This is demonstration content for the ACU SDG Portal.\n\nThe article illustrates how news about an SDG awareness week would be presented. Students and staff would participate in exhibitions, talks and project showcases across the 17 Sustainable Development Goals.\n\nReplace this sample article with verified news from the SDG Office before launch.",
      imageUrl: IMG("meeting"),
      category: "Announcement",
      featured: true,
      publishedAt: new Date("2026-11-20"),
      sdgSlugs: ["partnerships-for-the-goals", "quality-education"],
    },
    {
      slug: "sample-solar-microgrid-installation-complete",
      title: "Sample: Rooftop Solar Demonstration Installation Completed (Demonstration)",
      excerpt:
        "Demonstration article describing a sample campus solar installation and student involvement.",
      content:
        "This is demonstration content for the ACU SDG Portal.\n\nA sample rooftop solar demonstration installation has been completed as a living laboratory for engineering students. The article illustrates how project news would appear on the portal.\n\nReplace this sample article with verified news from the SDG Office before launch.",
      imageUrl: IMG("solar"),
      category: "Research",
      featured: false,
      publishedAt: new Date("2026-10-30"),
      sdgSlugs: ["affordable-and-clean-energy", "climate-action"],
    },
    {
      slug: "sample-tree-planting-drive-reaches-500-mark",
      title: "Sample: Campus Tree Planting Drive Reaches 500 Trees (Demonstration)",
      excerpt:
        "Demonstration article about a campus greening initiative and student volunteers.",
      content:
        "This is demonstration content for the ACU SDG Portal.\n\nThe sample article showcases a tree planting drive involving students and staff, contributing to campus biodiversity and climate awareness.\n\nReplace this sample article with verified news from the SDG Office before launch.",
      imageUrl: IMG("sapling"),
      category: "Outreach",
      featured: true,
      publishedAt: new Date("2026-09-12"),
      sdgSlugs: ["climate-action", "life-on-land"],
    },
    {
      slug: "sample-publications-call-for-submissions",
      title: "Sample: Call for SDG Research Submissions (Demonstration)",
      excerpt:
        "Demonstration announcement inviting staff and students to submit SDG-related research to the portal.",
      content:
        "This is demonstration content for the ACU SDG Portal.\n\nThis sample announcement illustrates how a call for research submissions would appear. Staff and students would be invited to submit SDG-related publications and project updates.\n\nReplace this sample article with verified news from the SDG Office before launch.",
      imageUrl: IMG("classroom"),
      category: "Announcement",
      featured: false,
      publishedAt: new Date("2026-08-25"),
      sdgSlugs: ["quality-education", "partnerships-for-the-goals"],
    },
  ];

  for (const n of news) {
    const existing = await prisma.newsArticle.findUnique({ where: { slug: n.slug } });
    const data = {
      title: n.title,
      excerpt: n.excerpt,
      content: n.content,
      imageUrl: n.imageUrl,
      category: n.category,
      featured: n.featured,
      status: ContentStatus.PUBLISHED,
      isDemo: true,
      publishedAt: n.publishedAt,
      createdById: adminId,
    };
    const sdgCreates = n.sdgSlugs.map((slug) => ({ sdgId: sdgs[slug].id }));

    if (existing) {
      await prisma.newsArticle.update({
        where: { id: existing.id },
        data: { ...data, sdgs: { deleteMany: {}, create: sdgCreates } },
      });
    } else {
      await prisma.newsArticle.create({
        data: { slug: n.slug, ...data, sdgs: { create: sdgCreates } },
      });
    }
  }
}

async function seedEvents(adminId: string, sdgs: SdgMap) {
  const events = [
    {
      slug: "sample-annual-sdg-conference-2027",
      title: "Sample: ACU Annual SDG Conference 2027 (Demonstration)",
      description:
        "This demonstration event illustrates how the annual SDG conference would be listed. It would bring together researchers, students, policymakers and community partners to discuss progress on the Sustainable Development Goals.\n\nReplace with verified event information from the SDG Office.",
      location: "University Auditorium, Ajayi Crowther University, Oyo",
      startDate: new Date("2027-02-18T09:00:00.000Z"),
      endDate: new Date("2027-02-19T16:00:00.000Z"),
      imageUrl: IMG("meeting"),
      category: "Conference",
      sdgSlugs: ["partnerships-for-the-goals", "quality-education"],
    },
    {
      slug: "sample-campus-sustainability-workshop",
      title: "Sample: Campus Sustainability Workshop (Demonstration)",
      description:
        "A demonstration workshop entry on campus sustainability practices — waste management, energy efficiency and green spaces. Replace with verified event information.",
      location: "Faculty of Natural Sciences, ACU",
      startDate: new Date("2027-01-28T10:00:00.000Z"),
      endDate: new Date("2027-01-28T14:00:00.000Z"),
      imageUrl: IMG("workshop"),
      category: "Workshop",
      sdgSlugs: ["responsible-consumption-and-production", "climate-action"],
    },
    {
      slug: "sample-community-outreach-day",
      title: "Sample: Community Outreach Day (Demonstration)",
      description:
        "Demonstration event entry for a community outreach day involving health screening, reading support and skills sessions. Replace with verified event information.",
      location: "Host communities, Oyo",
      startDate: new Date("2026-11-07T08:00:00.000Z"),
      endDate: new Date("2026-11-07T15:00:00.000Z"),
      imageUrl: IMG("volunteers"),
      category: "Outreach",
      sdgSlugs: ["good-health-and-well-being", "no-poverty", "quality-education"],
    },
    {
      slug: "sample-sdg-research-symposium",
      title: "Sample: SDG Research Symposium (Demonstration)",
      description:
        "Demonstration symposium entry showcasing student and staff research linked to the SDGs. Replace with verified event information.",
      location: "Postgraduate School, ACU",
      startDate: new Date("2027-03-12T09:00:00.000Z"),
      endDate: new Date("2027-03-12T15:30:00.000Z"),
      imageUrl: IMG("engineer"),
      category: "Symposium",
      sdgSlugs: ["industry-innovation-and-infrastructure", "quality-education"],
    },
  ];

  for (const e of events) {
    const existing = await prisma.event.findUnique({ where: { slug: e.slug } });
    const data = {
      title: e.title,
      description: e.description,
      location: e.location,
      startDate: e.startDate,
      endDate: e.endDate,
      imageUrl: e.imageUrl,
      category: e.category,
      status: ContentStatus.PUBLISHED,
      isDemo: true,
      publishedAt: new Date("2026-11-01"),
      createdById: adminId,
    };
    const sdgCreates = e.sdgSlugs.map((slug) => ({ sdgId: sdgs[slug].id }));

    if (existing) {
      await prisma.event.update({
        where: { id: existing.id },
        data: { ...data, sdgs: { deleteMany: {}, create: sdgCreates } },
      });
    } else {
      await prisma.event.create({
        data: { slug: e.slug, ...data, sdgs: { create: sdgCreates } },
      });
    }
  }
}

async function seedPartnerships() {
  const partnerships = [
    {
      name: "Example Government Agency Partner (Demo)",
      type: PartnershipType.GOVERNMENT,
      description:
        "Demonstration entry showing how a government agency partnership would be presented. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "Nigeria",
      sortOrder: 1,
    },
    {
      name: "Example NGO Partner (Demo)",
      type: PartnershipType.NGO,
      description:
        "Demonstration entry for a non-governmental organisation partnership. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "Nigeria",
      sortOrder: 2,
    },
    {
      name: "Example International Organisation (Demo)",
      type: PartnershipType.INTERNATIONAL,
      description:
        "Demonstration entry for an international organisation partnership. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "International",
      sortOrder: 3,
    },
    {
      name: "Example Research Institution (Demo)",
      type: PartnershipType.RESEARCH,
      description:
        "Demonstration entry for a research collaboration. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "Nigeria",
      sortOrder: 4,
    },
    {
      name: "Example Industry Partner (Demo)",
      type: PartnershipType.PRIVATE_SECTOR,
      description:
        "Demonstration entry for a private-sector collaboration. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "Nigeria",
      sortOrder: 5,
    },
    {
      name: "Example University Partner (Demo)",
      type: PartnershipType.UNIVERSITY,
      description:
        "Demonstration entry for an inter-university collaboration. No actual partnership is represented. Replace with verified partnership details approved by the SDG Office.",
      logoUrl: null,
      website: null,
      country: "Nigeria",
      sortOrder: 6,
    },
  ];

  for (const p of partnerships) {
    const existing = await prisma.partnership.findFirst({ where: { name: p.name } });
    const data = {
      type: p.type,
      description: p.description,
      logoUrl: p.logoUrl,
      website: p.website,
      country: p.country,
      sortOrder: p.sortOrder,
      status: ContentStatus.PUBLISHED,
      isDemo: true,
      publishedAt: existing?.publishedAt ?? new Date("2026-11-01"),
    };
    if (existing) {
      await prisma.partnership.update({ where: { id: existing.id }, data });
    } else {
      await prisma.partnership.create({ data: { name: p.name, ...data } });
    }
  }
}

async function seedGalleries(adminId: string) {
  const galleries = [
    {
      slug: "campus-sustainability-in-action-demo",
      title: "Campus Sustainability in Action (Demo)",
      description:
        "Demonstration photo gallery illustrating campus sustainability activities. Replace with verified photographs and captions.",
      images: [
        { url: IMG("solar"), alt: "Solar panels on a rooftop (demonstration image)", caption: "Rooftop solar demonstration" },
        { url: IMG("sapling"), alt: "Hands holding a young plant (demonstration image)", caption: "Tree planting initiative" },
        { url: IMG("wind"), alt: "Wind turbines (demonstration image)", caption: "Renewable energy awareness" },
        { url: IMG("engineer"), alt: "Engineer at work (demonstration image)", caption: "Student practical session" },
      ],
    },
    {
      slug: "community-outreach-gallery-demo",
      title: "Community Outreach Gallery (Demo)",
      description:
        "Demonstration photo gallery illustrating community engagement activities. Replace with verified photographs and captions.",
      images: [
        { url: IMG("classroom"), alt: "Classroom learning (demonstration image)", caption: "Literacy outreach" },
        { url: IMG("health"), alt: "Health worker (demonstration image)", caption: "Health screening" },
        { url: IMG("volunteers"), alt: "Volunteers (demonstration image)", caption: "Community volunteers" },
        { url: IMG("workshop"), alt: "Students collaborating at a laptop (demonstration image)", caption: "Digital skills session" },
      ],
    },
  ];

  for (const g of galleries) {
    const existing = await prisma.gallery.findUnique({ where: { slug: g.slug } });
    const data = {
      title: g.title,
      description: g.description,
      status: ContentStatus.PUBLISHED,
      isDemo: true,
      publishedAt: existing?.publishedAt ?? new Date("2026-11-01"),
      createdById: adminId,
    };
    const imageCreates = g.images.map((img, i) => ({ ...img, sortOrder: i }));

    if (existing) {
      await prisma.gallery.update({
        where: { id: existing.id },
        data: { ...data, images: { deleteMany: {}, create: imageCreates } },
      });
    } else {
      await prisma.gallery.create({
        data: { slug: g.slug, ...data, images: { create: imageCreates } },
      });
    }
  }
}

async function seedSettings() {
  for (const [key, value] of Object.entries(SITE_SETTINGS)) {
    await prisma.siteSetting.upsert({
      where: { key },
      create: { key, value: value as object },
      update: { value: value as object },
    });
  }
}

async function seedDemoInteractions() {
  // A couple of demonstration records so the admin dashboard can be previewed.
  const existingMsg = await prisma.contactMessage.findFirst({
    where: { subject: "Sample enquiry (demonstration record)" },
  });
  if (!existingMsg) {
    await prisma.contactMessage.create({
      data: {
        name: "Sample Visitor",
        email: "visitor@example.com",
        subject: "Sample enquiry (demonstration record)",
        message:
          "This is a demonstration contact message seeded so the administration dashboard can be previewed. It is not a real enquiry.",
      },
    });
  }

  const sampleEmails = ["sample.subscriber1@example.com", "sample.subscriber2@example.com"];
  for (const email of sampleEmails) {
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email, name: "Sample Subscriber (demo)" },
      update: {},
    });
  }
}

async function main() {
  console.log("Seeding ACU SDG Portal database...");

  const users = await seedUsers();
  console.log("  ✓ Users seeded (super admin, admin, editor, coordinator)");

  const sdgs = await seedSdgs();
  console.log("  ✓ 17 SDGs seeded with official colours");

  // Assign the coordinator to SDG 4 and SDG 13
  const coordinator = users[Role.SDG_COORDINATOR];
  if (coordinator) {
    for (const slug of ["quality-education", "climate-action"]) {
      await prisma.userSdg.upsert({
        where: { userId_sdgId: { userId: coordinator.id, sdgId: sdgs[slug].id } },
        create: { userId: coordinator.id, sdgId: sdgs[slug].id },
        update: {},
      });
    }
  }

  const admin = users[Role.ADMIN] ?? users[Role.SUPER_ADMIN];

  await seedSettings();
  console.log("  ✓ Site settings seeded");

  await seedProjects(admin.id, sdgs);
  console.log("  ✓ 8 sample projects seeded (flagged as demonstration content)");

  await seedPublications(admin.id, sdgs);
  console.log("  ✓ 5 sample research publications seeded (flagged as demonstration content)");

  await seedNews(admin.id, sdgs);
  console.log("  ✓ 4 sample news articles seeded (flagged as demonstration content)");

  await seedEvents(admin.id, sdgs);
  console.log("  ✓ 4 sample events seeded (flagged as demonstration content)");

  await seedPartnerships();
  console.log("  ✓ 6 sample partnership placeholders seeded (flagged as demonstration content)");

  await seedGalleries(admin.id);
  console.log("  ✓ 2 sample galleries seeded (flagged as demonstration content)");

  await seedDemoInteractions();
  console.log("  ✓ Sample contact message and newsletter subscribers seeded");

  console.log("Done.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
