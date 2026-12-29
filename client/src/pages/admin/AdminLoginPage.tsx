import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Loader2, Lock, ShieldCheck } from "lucide-react";
import { errorMessage } from "../../lib/api";
import { useAuth } from "../../contexts/AuthContext";
import { usePageMeta } from "../../hooks/usePageMeta";
import { buttonCls, inputCls, labelCls } from "../../components/ui";

export function AdminLoginPage() {
  usePageMeta({ title: "Staff sign in", noindex: true });
  const { user, loading, login, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromState = (location.state as { from?: string } | null)?.from;
  const destination = fromState && fromState.startsWith("/admin") && fromState !== "/admin/login" ? fromState : "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"credentials" | "mfa">("credentials");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-stone-50">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={destination} replace />;
  }

  async function onCredentials(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.mfaRequired) {
        setStep("mfa");
      } else {
        navigate(destination, { replace: true });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function onMfa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await verifyMfa(code);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-stone-50 lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-brand-950 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "url(/media/demo/hero-students.jpg)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-950/90 to-brand-800/70" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <img src="/acu-logo.png" alt="" className="h-11 w-11" />
          <div className="leading-tight">
            <p className="font-display text-xl font-semibold">ACU SDGs</p>
            <p className="text-[10px] font-semibold tracking-[0.16em] text-brand-300 uppercase">
              Ajayi Crowther University
            </p>
          </div>
        </div>
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl leading-tight font-semibold">
            Administration dashboard for the ACU Sustainable Development Goals portal.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-brand-100/85">
            Manage projects, research, news, events, partnerships and site content. All access is
            role-based and protected by secure authentication.
          </p>
        </div>
        <p className="relative text-xs text-brand-200/70">
          Authorised staff only. Activity on this portal is logged for audit purposes.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link to="/" className={buttonCls("ghost", "sm", "mb-8")}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to website
          </Link>

          <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-card">
            <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              {step === "mfa" ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Lock className="h-5 w-5" aria-hidden="true" />
              )}
            </div>

            {step === "credentials" ? (
              <>
                <h1 className="text-2xl font-semibold text-stone-900">Staff sign in</h1>
                <p className="mt-1.5 text-sm text-stone-600">
                  Sign in with your ACU SDG Office account to manage portal content.
                </p>

                <form onSubmit={onCredentials} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label htmlFor="login-email" className={labelCls}>
                      Email address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputCls}
                      placeholder="you@acu.edu.ng"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="login-password" className="text-sm font-medium text-stone-700">
                        Password
                      </label>
                      <Link to="/forgot-password" className="text-xs font-medium text-brand-700 hover:underline">
                        Forgot password?
                      </Link>
                    </div>
                    <input
                      id="login-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputCls}
                    />
                  </div>

                  {error && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {error}
                    </p>
                  )}

                  <button type="submit" disabled={submitting} className={buttonCls("primary", "md", "w-full")}>
                    {submitting ? "Signing in…" : "Sign in"}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-semibold text-stone-900">Two-factor verification</h1>
                <p className="mt-1.5 text-sm text-stone-600">
                  Enter the 6-digit code from your authenticator app for <strong>{email}</strong>.
                </p>

                <form onSubmit={onMfa} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label htmlFor="login-code" className={labelCls}>
                      Authentication code
                    </label>
                    <input
                      id="login-code"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      className={`${inputCls} text-center text-xl tracking-[0.4em]`}
                      placeholder="000000"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {error}
                    </p>
                  )}

                  <button type="submit" disabled={submitting} className={buttonCls("primary", "md", "w-full")}>
                    <KeyRound className="h-4 w-4" aria-hidden="true" />
                    {submitting ? "Verifying…" : "Verify and sign in"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials");
                      setCode("");
                      setError(null);
                    }}
                    className={buttonCls("ghost", "sm", "w-full")}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Use a different account
                  </button>
                </form>
              </>
            )}
          </div>

          <p className="mt-6 text-center text-xs text-stone-500">
            Protected by role-based access control, rate limiting and audit logging.
          </p>
        </div>
      </div>
    </div>
  );
}
