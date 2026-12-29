import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, KeyRound } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import { usePageMeta } from "../../hooks/usePageMeta";
import { buttonCls, inputCls, labelCls } from "../../components/ui";

export function ResetPasswordPage() {
  usePageMeta({ title: "Reset password", noindex: true });
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await api("/api/auth/reset-password", {
        method: "POST",
        body: { token, newPassword: password },
      });
      setDone(true);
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
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold text-stone-900">Set a new password</h1>

        {!token ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            This reset link is incomplete. Please request a new password reset link.
          </p>
        ) : done ? (
          <div role="status" className="mt-5 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
              <p>Your password has been updated. You can now sign in with your new password.</p>
            </div>
            <Link to="/admin/login" className={buttonCls("primary", "md", "mt-4 w-full")}>
              Go to sign in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <p className="text-sm leading-relaxed text-stone-600">
              Choose a strong password of at least 10 characters that includes letters and numbers.
            </p>
            <div>
              <label htmlFor="reset-password" className={labelCls}>
                New password
              </label>
              <input
                id="reset-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className={inputCls}
                minLength={10}
              />
            </div>
            <div>
              <label htmlFor="reset-confirm" className={labelCls}>
                Confirm new password
              </label>
              <input
                id="reset-confirm"
                type="password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                className={inputCls}
                minLength={10}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {error}
              </p>
            )}
            <button type="submit" disabled={submitting} className={buttonCls("primary", "md", "w-full")}>
              {submitting ? "Updating…" : "Update password"}
            </button>
          </form>
        )}

        <Link to="/admin/login" className={buttonCls("ghost", "sm", "mt-6 w-full")}>
          Back to sign in
        </Link>
      </div>
    </section>
  );
}
