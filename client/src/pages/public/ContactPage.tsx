import { useState, type FormEvent } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send, Globe } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { useSite } from "../../contexts/SiteContext";
import { usePageMeta } from "../../hooks/usePageMeta";
import { PageBanner } from "../../components/PageBanner";
import { buttonCls, inputCls, labelCls } from "../../components/ui";

export function ContactPage() {
  usePageMeta({
    title: "Contact",
    description:
      "Contact the Ajayi Crowther University Sustainable Development Goals Office for enquiries, collaboration and partnership opportunities.",
  });
  const { settings } = useSite();
  const contact = settings?.contact;

  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api<{ message: string }>("/api/public/contact", {
        method: "POST",
        body: {
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          subject: form.subject,
          message: form.message,
          website: form.website,
        },
      });
      setSuccess(res.message);
      setForm({ name: "", email: "", phone: "", subject: "", message: "", website: "" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const hasDirectContact = Boolean(contact?.email || contact?.phone);

  return (
    <>
      <PageBanner
        eyebrow="Get in touch"
        title="Contact the SDG Office"
        subtitle="Questions about our SDG work, partnership ideas or media enquiries? Send us a message using the form below."
      />

      <section className="py-12 sm:py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[21rem_1fr]">
          {/* Contact details */}
          <aside className="space-y-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-stone-500 uppercase">
                Contact information
              </h2>
              <ul className="mt-4 space-y-4 text-sm">
                {contact?.address && (
                  <li className="flex gap-3">
                    <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-stone-500">Address</p>
                      <p className="font-medium text-stone-800">{contact.address}</p>
                    </div>
                  </li>
                )}
                {contact?.email && (
                  <li className="flex gap-3">
                    <Mail className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-stone-500">Email</p>
                      <a href={`mailto:${contact.email}`} className="font-medium text-brand-700 hover:underline">
                        {contact.email}
                      </a>
                    </div>
                  </li>
                )}
                {contact?.phone && (
                  <li className="flex gap-3">
                    <Phone className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-stone-500">Telephone</p>
                      <a href={`tel:${contact.phone}`} className="font-medium text-brand-700 hover:underline">
                        {contact.phone}
                      </a>
                    </div>
                  </li>
                )}
                {contact?.officeHours && (
                  <li className="flex gap-3">
                    <Clock className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-stone-500">Office hours</p>
                      <p className="font-medium text-stone-800">{contact.officeHours}</p>
                    </div>
                  </li>
                )}
                {contact?.website && (
                  <li className="flex gap-3">
                    <Globe className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-medium text-stone-500">University website</p>
                      <a
                        href={contact.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-brand-700 hover:underline"
                      >
                        {contact.website.replace(/^https?:\/\//, "")}
                      </a>
                    </div>
                  </li>
                )}
              </ul>

              {!hasDirectContact && (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  {contact?.contactNote ||
                    "Official contact details for the SDG Office will be published here once confirmed. Use the form to send a message in the meantime."}
                </p>
              )}
            </div>

            {contact?.mapEmbedUrl && (
              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-card">
                <iframe
                  title="Map showing Ajayi Crowther University, Oyo"
                  src={contact.mapEmbedUrl}
                  className="h-64 w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            )}
          </aside>

          {/* Form */}
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
            <h2 className="text-2xl font-semibold text-stone-900">Send a message</h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Fields marked with <span aria-hidden="true">*</span> are required. Your message is
              stored securely for the SDG Office to review.
            </p>

            {success ? (
              <div role="status" className="mt-6 flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-5 text-brand-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Message sent</p>
                  <p className="mt-1 text-sm">{success}</p>
                  <button
                    type="button"
                    onClick={() => setSuccess(null)}
                    className={buttonCls("secondary", "sm", "mt-4")}
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className={labelCls}>
                      Full name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-name"
                      required
                      value={form.name}
                      onChange={set("name")}
                      autoComplete="name"
                      className={inputCls}
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className={labelCls}>
                      Email address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={set("email")}
                      autoComplete="email"
                      className={inputCls}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-phone" className={labelCls}>
                      Phone number <span className="font-normal text-stone-400">(optional)</span>
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={form.phone}
                      onChange={set("phone")}
                      autoComplete="tel"
                      className={inputCls}
                      placeholder="+234…"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-subject" className={labelCls}>
                      Subject <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="contact-subject"
                      required
                      value={form.subject}
                      onChange={set("subject")}
                      className={inputCls}
                      placeholder="Partnership enquiry, media request…"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className={labelCls}>
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={6}
                    value={form.message}
                    onChange={set("message")}
                    className={inputCls}
                    placeholder="How can the SDG Office help you?"
                  />
                </div>

                {/* Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="contact-website">Website</label>
                  <input
                    id="contact-website"
                    name="website"
                    value={form.website}
                    onChange={set("website")}
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </div>

                {error && (
                  <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={submitting} className={buttonCls("primary", "lg")}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {submitting ? "Sending…" : "Send message"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
