export type Role = "SUPER_ADMIN" | "ADMIN" | "EDITOR" | "SDG_COORDINATOR";

export type ContentStatus = "DRAFT" | "PENDING_REVIEW" | "PUBLISHED" | "REJECTED" | "ARCHIVED";

export type ProjectStage = "PLANNED" | "ONGOING" | "COMPLETED";

export type PartnershipType =
  | "GOVERNMENT"
  | "NGO"
  | "INTERNATIONAL"
  | "RESEARCH"
  | "PRIVATE_SECTOR"
  | "UNIVERSITY"
  | "OTHER";

export type MessageStatus = "NEW" | "READ" | "REPLIED" | "ARCHIVED";

export interface ImpactStat {
  label: string;
  value: string;
  suffix?: string;
  note?: string | null;
}

export interface SdgRef {
  id: string;
  number: number;
  slug: string;
  title: string;
  color: string;
}

export interface Sdg extends SdgRef {
  description: string;
  longDescription?: string | null;
  universityContribution?: string | null;
  impactStats?: ImpactStat[] | null;
  isDemo: boolean;
  updatedAt: string;
  _count?: {
    projects?: number;
    publications?: number;
    news?: number;
    events?: number;
  };
}

export interface ProjectImage {
  id: string;
  url: string;
  alt: string;
  caption?: string | null;
  sortOrder: number;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  imageUrl: string | null;
  location: string | null;
  department: string | null;
  coordinator: string | null;
  startDate: string | null;
  endDate: string | null;
  stage: ProjectStage;
  status: ContentStatus;
  outcomes: string | null;
  impact: string | null;
  impactStats: ImpactStat[] | null;
  featured: boolean;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sdgs: SdgRef[];
  images?: ProjectImage[];
  createdBy?: { id: string; name: string } | null;
}

export interface PublicationAuthor {
  id?: string;
  name: string;
  affiliation?: string | null;
}

export interface Publication {
  id: string;
  title: string;
  abstract: string;
  journal: string | null;
  publicationDate: string | null;
  pdfUrl: string | null;
  doi: string | null;
  featured: boolean;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  authors: PublicationAuthor[];
  sdgs: SdgRef[];
  createdBy?: { id: string; name: string } | null;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  imageUrl: string | null;
  category: string | null;
  featured: boolean;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sdgs: SdgRef[];
  createdBy?: { id: string; name: string } | null;
}

export interface EventItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  imageUrl: string | null;
  category: string | null;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  sdgs: SdgRef[];
  createdBy?: { id: string; name: string } | null;
}

export interface Partnership {
  id: string;
  name: string;
  type: PartnershipType;
  description: string;
  logoUrl: string | null;
  website: string | null;
  country: string | null;
  sortOrder: number;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryImage {
  id?: string;
  url: string;
  alt: string;
  caption?: string | null;
  sortOrder?: number;
}

export interface Gallery {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  status: ContentStatus;
  isDemo: boolean;
  reviewNote?: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  images: GalleryImage[];
  createdBy?: { id: string; name: string } | null;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  title: string | null;
  role: Role;
  isActive: boolean;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser extends AuthUser {
  sdgs: SdgRef[];
  sdgIds: string[];
}

export interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  kind: "IMAGE" | "PDF" | "DOCUMENT";
  createdAt: string;
  uploadedBy?: { id: string; name: string } | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: MessageStatus;
  adminNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  name: string | null;
  isActive: boolean;
  subscribedAt: string;
  unsubscribedAt: string | null;
}

export interface ActivityLogRow {
  id: string;
  userId: string | null;
  actorEmail: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  details: unknown;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  user?: { id: string; name: string; email?: string; role?: Role } | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ─────────────────────────── settings ───────────────────────────

export interface SiteSettings {
  general: {
    siteName: string;
    shortName: string;
    universityName: string;
    tagline: string;
    parentWebsite: string;
    taglineNote?: string;
  };
  homepage: {
    hero: {
      headline: string;
      subheadline: string;
      image: string;
      ctaPrimary: { label: string; to: string };
      ctaSecondary: { label: string; to: string };
    };
    intro: { eyebrow: string; heading: string; body: string[] };
    impactStats: ImpactStat[];
    statsDisclaimer: string;
    cta: { title: string; text: string; buttonLabel: string; buttonLink: string };
    newsletter: { heading: string; text: string };
  };
  contact: {
    email: string;
    phone: string;
    address: string;
    officeHours: string;
    website: string;
    mapEmbedUrl: string;
    contactNote: string;
  };
  seo: {
    defaultTitle: string;
    titleTemplate: string;
    description: string;
    keywords: string;
    ogImage: string;
    siteUrl: string;
  };
  analytics: {
    gaMeasurementId: string;
  };
}

export interface HomeData {
  settings: SiteSettings;
  sdgs: (Sdg & { _count: { projects: number } })[];
  featuredProjects: Project[];
  latestNews: NewsArticle[];
  featuredPublications: Publication[];
  upcomingEvents: EventItem[];
  partnerships: Partnership[];
  counts: {
    sdgs: number;
    projects: number;
    publications: number;
    news: number;
    events: number;
  };
}

export interface SdgDetail extends Sdg {
  projects: Project[];
  publications: Publication[];
  news: NewsArticle[];
  events: EventItem[];
}

export interface OverviewData {
  byStatus: Record<
    "projects" | "publications" | "news" | "events" | "partnerships" | "galleries",
    Record<ContentStatus, number>
  >;
  totals: {
    projects: number;
    publications: number;
    news: number;
    events: number;
    partnerships: number;
    galleries: number;
    pendingReview: number;
    users: number;
    subscribers: number;
    unreadMessages: number;
  };
  recentActivity: ActivityLogRow[];
  recentMessages: Pick<ContactMessage, "id" | "name" | "email" | "subject" | "status" | "createdAt">[];
}

export interface SearchResults {
  projects: Project[];
  publications: Publication[];
  news: NewsArticle[];
  events: EventItem[];
}
