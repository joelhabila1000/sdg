import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { SiteSettings } from "../../lib/types";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useSite } from "../../contexts/SiteContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Field, ImpactStatsEditor, UploadField } from "../../components/admin/ui";
import { ErrorState, LoadingBlock, buttonCls, inputCls } from "../../components/ui";

type TabKey = "general" | "homepage" | "contact" | "seo" | "analytics";

const TABS: { key: TabKey; label: string }[] = [
  { key: "general", label: "General" },
  { key: "homepage", label: "Homepage" },
  { key: "contact", label: "Contact" },
  { key: "seo", label: "SEO" },
  { key: "analytics", label: "Analytics" },
];

interface FlatField {
  name: string;
  label: string;
  hint?: string;
  textarea?: boolean;
  placeholder?: string;
}

const FLAT_FIELDS: Record<Exclude<TabKey, "homepage">, FlatField[]> = {
  general: [
    { name: "siteName", label: "Site name" },
    { name: "shortName", label: "Short name" },
    { name: "universityName", label: "University name" },
    { name: "tagline", label: "Tagline" },
    { name: "parentWebsite", label: "Main university website", placeholder: "https://www.acu.edu.ng" },
    { name: "taglineNote", label: "Footer description", textarea: true },
  ],
  contact: [
    { name: "email", label: "Official contact email", hint: "Publish only verified official contact details." },
    { name: "phone", label: "Telephone" },
    { name: "address", label: "University address" },
    { name: "officeHours", label: "Office hours" },
    { name: "website", label: "Website URL" },
    { name: "mapEmbedUrl", label: "Google Maps embed URL", textarea: true, hint: "Use the Google Maps 'embed' URL (ends with output=embed)." },
    { name: "contactNote", label: "Contact page note", textarea: true },
  ],
  seo: [
    { name: "defaultTitle", label: "Default page title" },
    { name: "titleTemplate", label: "Title template", hint: "Use %s as the placeholder for the page title." },
    { name: "description", label: "Default meta description", textarea: true },
    { name: "keywords", label: "Meta keywords (comma separated)", textarea: true },
    { name: "ogImage", label: "Default social share image URL" },
    { name: "siteUrl", label: "Canonical site URL", hint: "Used in sitemap.xml and canonical links, e.g. https://sdg.acu.edu.ng" },
  ],
  analytics: [
    { name: "gaMeasurementId", label: "Google Analytics measurement ID", placeholder: "G-XXXXXXXXXX", hint: "Leave empty to disable analytics. Loaded with consent-friendly, script-tag-based GA4." },
  ],
};

export function AdminSettingsPage() {
  usePageMeta({ title: "Site settings", noindex: true });
  const toast = useToast();
  const { refresh: refreshPublicSite } = useSite();

  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("general");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ settings: SiteSettings }>("/api/admin/settings")
      .then((res) => setSettings(res.settings))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    try {
      await api(`/api/admin/settings/${tab}`, {
        method: "PUT",
        body: { value: settings[tab] },
      });
      toast.success("Settings saved.");
      void refreshPublicSite();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading settings…" />;
  if (error || !settings) return <ErrorState message={error ?? "Unable to load settings."} />;

  const home = settings.homepage;
  const setHome = (patch: Partial<SiteSettings["homepage"]>) =>
    setSettings({ ...settings, homepage: { ...home, ...patch } });

  return (
    <div>
      <AdminPageHeader
        title="Site settings"
        description="Configure site identity, homepage content, contact details, SEO metadata and analytics. Changes appear on the public website immediately."
        actions={
          <button type="button" onClick={save} disabled={saving} className={buttonCls("primary", "md")}>
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? "Saving…" : "Save this section"}
          </button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-1.5 border-b border-stone-200 pb-0">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-medium transition ${
              tab === t.key
                ? "border border-b-0 border-stone-200 bg-white text-brand-800"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== "homepage" ? (
        <AdminCard title={TABS.find((t) => t.key === tab)?.label}>
          <div className="grid gap-5 md:grid-cols-2">
            {FLAT_FIELDS[tab].map((field) => {
              const section = settings[tab] as unknown as Record<string, string>;
              return (
                <Field
                  key={field.name}
                  label={field.label}
                  htmlFor={`setting-${field.name}`}
                  hint={field.hint}
                  className={field.textarea ? "md:col-span-2" : ""}
                >
                  {field.textarea ? (
                    <textarea
                      id={`setting-${field.name}`}
                      rows={3}
                      value={section[field.name] ?? ""}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          [tab]: { ...section, [field.name]: e.target.value },
                        })
                      }
                      className={inputCls}
                    />
                  ) : (
                    <input
                      id={`setting-${field.name}`}
                      value={section[field.name] ?? ""}
                      placeholder={field.placeholder}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          [tab]: { ...section, [field.name]: e.target.value },
                        })
                      }
                      className={inputCls}
                    />
                  )}
                </Field>
              );
            })}
          </div>
        </AdminCard>
      ) : (
        <div className="space-y-6">
          <AdminCard title="Hero section">
            <div className="grid gap-5">
              <Field label="Headline" htmlFor="home-headline">
                <textarea
                  id="home-headline"
                  rows={2}
                  value={home.hero.headline}
                  onChange={(e) => setHome({ hero: { ...home.hero, headline: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <Field label="Sub-headline" htmlFor="home-subheadline">
                <textarea
                  id="home-subheadline"
                  rows={3}
                  value={home.hero.subheadline}
                  onChange={(e) => setHome({ hero: { ...home.hero, subheadline: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <UploadField
                label="Hero background image"
                kind="image"
                value={home.hero.image}
                onChange={(url) => setHome({ hero: { ...home.hero, image: url } })}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Primary button label" htmlFor="home-cta1-label">
                  <input
                    id="home-cta1-label"
                    value={home.hero.ctaPrimary.label}
                    onChange={(e) => setHome({ hero: { ...home.hero, ctaPrimary: { ...home.hero.ctaPrimary, label: e.target.value } } })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Primary button link" htmlFor="home-cta1-to">
                  <input
                    id="home-cta1-to"
                    value={home.hero.ctaPrimary.to}
                    onChange={(e) => setHome({ hero: { ...home.hero, ctaPrimary: { ...home.hero.ctaPrimary, to: e.target.value } } })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Secondary button label" htmlFor="home-cta2-label">
                  <input
                    id="home-cta2-label"
                    value={home.hero.ctaSecondary.label}
                    onChange={(e) => setHome({ hero: { ...home.hero, ctaSecondary: { ...home.hero.ctaSecondary, label: e.target.value } } })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Secondary button link" htmlFor="home-cta2-to">
                  <input
                    id="home-cta2-to"
                    value={home.hero.ctaSecondary.to}
                    onChange={(e) => setHome({ hero: { ...home.hero, ctaSecondary: { ...home.hero.ctaSecondary, to: e.target.value } } })}
                    className={inputCls}
                  />
                </Field>
              </div>
            </div>
          </AdminCard>

          <AdminCard title="Introduction section">
            <div className="grid gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Eyebrow" htmlFor="home-intro-eyebrow">
                  <input
                    id="home-intro-eyebrow"
                    value={home.intro.eyebrow}
                    onChange={(e) => setHome({ intro: { ...home.intro, eyebrow: e.target.value } })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Heading" htmlFor="home-intro-heading">
                  <input
                    id="home-intro-heading"
                    value={home.intro.heading}
                    onChange={(e) => setHome({ intro: { ...home.intro, heading: e.target.value } })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field
                label="Paragraphs"
                htmlFor="home-intro-body"
                hint="Separate paragraphs with a blank line."
              >
                <textarea
                  id="home-intro-body"
                  rows={6}
                  value={home.intro.body.join("\n\n")}
                  onChange={(e) =>
                    setHome({
                      intro: {
                        ...home.intro,
                        body: e.target.value.split(/\n{2,}/),
                      },
                    })
                  }
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard title="Impact statistics" description="Homepage figures. Ensure all published numbers are verified.">
            <ImpactStatsEditor value={home.impactStats} onChange={(stats) => setHome({ impactStats: stats })} />
            <div className="mt-5">
              <Field label="Statistics disclaimer" htmlFor="home-stats-disclaimer" hint="Displayed under the figures on the homepage.">
                <textarea
                  id="home-stats-disclaimer"
                  rows={2}
                  value={home.statsDisclaimer}
                  onChange={(e) => setHome({ statsDisclaimer: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>

          <AdminCard title="Call-to-action & newsletter">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="CTA title" htmlFor="home-cta-title">
                <input
                  id="home-cta-title"
                  value={home.cta.title}
                  onChange={(e) => setHome({ cta: { ...home.cta, title: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA button label" htmlFor="home-cta-button">
                <input
                  id="home-cta-button"
                  value={home.cta.buttonLabel}
                  onChange={(e) => setHome({ cta: { ...home.cta, buttonLabel: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA text" htmlFor="home-cta-text" className="sm:col-span-2">
                <textarea
                  id="home-cta-text"
                  rows={2}
                  value={home.cta.text}
                  onChange={(e) => setHome({ cta: { ...home.cta, text: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <Field label="CTA button link" htmlFor="home-cta-link">
                <input
                  id="home-cta-link"
                  value={home.cta.buttonLink}
                  onChange={(e) => setHome({ cta: { ...home.cta, buttonLink: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <div />
              <Field label="Newsletter heading" htmlFor="home-news-heading">
                <input
                  id="home-news-heading"
                  value={home.newsletter.heading}
                  onChange={(e) => setHome({ newsletter: { ...home.newsletter, heading: e.target.value } })}
                  className={inputCls}
                />
              </Field>
              <Field label="Newsletter text" htmlFor="home-news-text">
                <textarea
                  id="home-news-text"
                  rows={2}
                  value={home.newsletter.text}
                  onChange={(e) => setHome({ newsletter: { ...home.newsletter, text: e.target.value } })}
                  className={inputCls}
                />
              </Field>
            </div>
          </AdminCard>
        </div>
      )}
    </div>
  );
}
