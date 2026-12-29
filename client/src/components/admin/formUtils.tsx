import { Link } from "react-router-dom";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { StatusSelect } from "./ui";
import { buttonCls } from "../ui";

export function FormError({ message, details }: { message: string | null; details?: string[] }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">Could not save changes</p>
          <p className="mt-0.5">{message}</p>
          {details && details.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
              {details.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function BackToList({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className={buttonCls("secondary", "sm")}>
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

/**
 * Sticky action bar for content forms.
 * Administrators choose a status and save; editors/coordinators can only save
 * drafts or submit for review (enforced again on the server).
 */
export function WorkflowFooter({
  canPublish,
  status,
  setStatus,
  submitting,
  onSave,
  saveLabel = "Save changes",
}: {
  canPublish: boolean;
  status: string;
  setStatus: (value: string) => void;
  submitting: boolean;
  onSave: (statusOverride?: string) => void;
  saveLabel?: string;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-col gap-4 border-t border-stone-200 bg-white/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:flex-row sm:items-end sm:justify-between sm:px-6">
      {canPublish ? (
        <>
          <div className="w-full sm:max-w-sm">
            <StatusSelect value={status} onChange={setStatus} />
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={() => onSave(status)}
            className={buttonCls("primary", "md")}
          >
            {submitting ? "Saving…" : saveLabel}
          </button>
        </>
      ) : (
        <>
          <p className="max-w-md text-xs leading-relaxed text-stone-500">
            Your changes are saved as a draft or submitted for administrator approval.
            Editors and coordinators cannot publish content directly.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onSave("DRAFT")}
              className={buttonCls("secondary", "md")}
            >
              Save draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => onSave("PENDING_REVIEW")}
              className={buttonCls("primary", "md")}
            >
              {submitting ? "Submitting…" : "Submit for review"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
