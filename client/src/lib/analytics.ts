declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let analyticsInitialised = false;

/**
 * Loads Google Analytics 4 without inline scripts (CSP-friendly).
 * Called once when a measurement ID is configured in Admin → Settings.
 */
export function initAnalytics(measurementId: string | undefined | null): void {
  if (!measurementId || analyticsInitialised) return;
  if (!/^G-[A-Z0-9]{4,}$/i.test(measurementId)) return;
  if (typeof document === "undefined") return;

  analyticsInitialised = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", measurementId, { anonymize_ip: true });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}
