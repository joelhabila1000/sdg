import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Save, ShieldCheck, ShieldOff } from "lucide-react";
import { api, errorMessage } from "../../lib/api";
import type { AuthUser } from "../../lib/types";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/toastContext";
import { AdminCard, AdminPageHeader, Field } from "../../components/admin/ui";
import { buttonCls, inputCls } from "../../components/ui";

interface MfaSetup {
  secret: string;
  otpauthUrl: string;
  qrDataUrl: string;
}

export function AdminAccountPage() {
  usePageMeta({ title: "My account", noindex: true });
  const toast = useToast();
  const navigate = useNavigate();
  const { user, setUser, refresh } = useAuth();

  // Profile
  const [name, setName] = useState(user?.name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // MFA
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaPassword, setMfaPassword] = useState("");
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaError, setMfaError] = useState<string | null>(null);

  if (!user) return null;

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api<{ user: AuthUser }>("/api/auth/profile", {
        method: "PATCH",
        body: { name },
      });
      setUser(res.user);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(null);
    if (newPassword !== confirmPassword) {
      setPwError("The new passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      await api("/api/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
      toast.success("Password changed. Please sign in again.");
      await refresh();
      navigate("/admin/login", { replace: true });
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  }

  async function startMfaSetup() {
    setMfaError(null);
    setMfaBusy(true);
    try {
      const res = await api<MfaSetup>("/api/auth/mfa/setup", { method: "POST" });
      setSetup(res);
    } catch (err) {
      setMfaError(errorMessage(err));
    } finally {
      setMfaBusy(false);
    }
  }

  async function enableMfa(e: FormEvent) {
    e.preventDefault();
    setMfaError(null);
    setMfaBusy(true);
    try {
      await api("/api/auth/mfa/enable", { method: "POST", body: { code: mfaCode } });
      toast.success("Two-factor authentication enabled.");
      setSetup(null);
      setMfaCode("");
      await refresh();
    } catch (err) {
      setMfaError(errorMessage(err));
    } finally {
      setMfaBusy(false);
    }
  }

  async function disableMfa(e: FormEvent) {
    e.preventDefault();
    setMfaError(null);
    setMfaBusy(true);
    try {
      await api("/api/auth/mfa/disable", { method: "POST", body: { password: mfaPassword } });
      toast.success("Two-factor authentication disabled.");
      setMfaPassword("");
      await refresh();
    } catch (err) {
      setMfaError(errorMessage(err));
    } finally {
      setMfaBusy(false);
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="My account"
        description="Update your profile, change your password and manage two-factor authentication."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <AdminCard title="Profile">
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="account-name" required>
                <input
                  id="account-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Email address" htmlFor="account-email">
                <input id="account-email" value={user.email} disabled className={inputCls} />
              </Field>
            </div>
            <button type="submit" disabled={savingProfile} className={buttonCls("primary", "md")}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingProfile ? "Saving…" : "Save profile"}
            </button>
          </form>
        </AdminCard>

        <AdminCard title="Change password" description="Changing your password signs you out of all sessions.">
          <form onSubmit={changePassword} className="space-y-4">
            <Field label="Current password" htmlFor="pw-current" required>
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={inputCls}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New password" htmlFor="pw-new" required hint="At least 10 characters with letters and numbers.">
                <input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Confirm new password" htmlFor="pw-confirm" required>
                <input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            {pwError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {pwError}
              </p>
            )}
            <button type="submit" disabled={savingPassword} className={buttonCls("primary", "md")}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              {savingPassword ? "Updating…" : "Change password"}
            </button>
          </form>
        </AdminCard>
      </div>

      <div className="mt-6">
        <AdminCard
          title="Two-factor authentication (TOTP)"
          description="Add a second layer of security using an authenticator app such as Google Authenticator or Authy."
        >
          {user.mfaEnabled ? (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-sm font-medium text-brand-800">
                <ShieldCheck className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Two-factor authentication is enabled on your account.
              </p>
              <form onSubmit={disableMfa} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field label="Confirm your password to disable MFA" htmlFor="mfa-disable-password" className="flex-1">
                  <input
                    id="mfa-disable-password"
                    type="password"
                    autoComplete="current-password"
                    value={mfaPassword}
                    onChange={(e) => setMfaPassword(e.target.value)}
                    className={inputCls}
                  />
                </Field>
                <button type="submit" disabled={mfaBusy} className={buttonCls("danger", "md")}>
                  <ShieldOff className="h-4 w-4" aria-hidden="true" />
                  {mfaBusy ? "Disabling…" : "Disable MFA"}
                </button>
              </form>
              {mfaError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {mfaError}
                </p>
              )}
            </div>
          ) : setup ? (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-stone-600">
                Scan the QR code with your authenticator app, then enter the 6-digit code it shows
                to finish enabling two-factor authentication.
              </p>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <img
                  src={setup.qrDataUrl}
                  alt="QR code for authenticator app"
                  className="h-56 w-56 rounded-xl border border-stone-200 bg-white p-2"
                />
                <form onSubmit={enableMfa} className="flex-1 space-y-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
                      Manual setup key
                    </p>
                    <code className="mt-1 block break-all rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-800">
                      {setup.secret}
                    </code>
                  </div>
                  <Field label="Authenticator code" htmlFor="mfa-enable-code" required>
                    <input
                      id="mfa-enable-code"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                      className={`${inputCls} tracking-[0.4em]`}
                      placeholder="000000"
                    />
                  </Field>
                  {mfaError && (
                    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {mfaError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button type="submit" disabled={mfaBusy || mfaCode.length !== 6} className={buttonCls("primary", "md")}>
                      {mfaBusy ? "Verifying…" : "Verify & enable"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSetup(null);
                        setMfaCode("");
                        setMfaError(null);
                      }}
                      className={buttonCls("secondary", "md")}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-stone-600">
                Two-factor authentication is not enabled. We strongly recommend enabling it for
                all administrator accounts.
              </p>
              <button
                type="button"
                onClick={startMfaSetup}
                disabled={mfaBusy}
                className={buttonCls("primary", "md")}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {mfaBusy ? "Preparing…" : "Set up two-factor authentication"}
              </button>
              {mfaError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {mfaError}
                </p>
              )}
            </div>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
