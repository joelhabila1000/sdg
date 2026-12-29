import { useState, type FormEvent } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { buttonCls, inputCls } from "./ui";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api("/api/public/newsletter", {
        method: "POST",
        body: { email, name: name || undefined, website },
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
        <p>Thank you for subscribing — you will receive SDG updates from Ajayi Crowther University.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={compact ? "space-y-2" : "space-y-3"} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        {!compact && (
          <label className="sr-only" htmlFor="newsletter-name">
            Name (optional)
          </label>
        )}
        {!compact && (
          <input
            id="newsletter-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (optional)"
            autoComplete="name"
            className={`${inputCls} sm:max-w-[12rem]`}
          />
        )}
        <label className="sr-only" htmlFor="newsletter-email">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          className={inputCls}
        />
        <button type="submit" disabled={submitting} className={buttonCls("primary", "md", "shrink-0")}>
          <Send className="h-4 w-4" aria-hidden="true" />
          {submitting ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      {/* Honeypot field for bots — must stay empty */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="newsletter-website">Website</label>
        <input
          id="newsletter-website"
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="text-xs text-stone-500">
        We only use your email to send SDG news, events and research updates. You can unsubscribe at any time.
      </p>
    </form>
  );
}
