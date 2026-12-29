import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { usePageMeta } from "../../hooks/usePageMeta";
import { buttonCls, inputCls, labelCls } from "../../components/ui";

export function ForgotPasswordPage() {
  usePageMeta({ title: "Forgot password", noindex: true });
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api<{ message: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: { email },
      });
      setMessage(res.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container-page flex min-h-[70vh] items-center justify-center py-14">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-card">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <Mail className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold text-stone-900">Forgot your password?</h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          Enter your account email address and we will generate password reset instructions.
        </p>

        {message ? (
          <div role="status" className="mt-6 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <p>{message}</p>
            </div>
            <p className="mt-3 text-xs text-brand-800/80">
              If you do not receive instructions, contact a super administrator who can reset your
              password from the administration dashboard.
            </p>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="forgot-email" className={labelCls}>
                Email address
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className={inputCls}
                placeholder="you@acu.edu.ng"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}
            <button type="submit" disabled={submitting} className={buttonCls("primary", "md", "w-full")}>
              {submitting ? "Submitting…" : "Generate reset instructions"}
            </button>
          </form>
        )}

        <Link to="/admin/login" className={buttonCls("ghost", "sm", "mt-6 w-full")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </div>
    </section>
  );
}
