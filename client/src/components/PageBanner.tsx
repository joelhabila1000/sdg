import type { ReactNode } from "react";

export function PageBanner({
  eyebrow,
  title,
  subtitle,
  children,
  color,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  color?: string;
}) {
  return (
    <section
      className="relative isolate overflow-hidden bg-brand-950 text-white"
      style={color ? { backgroundColor: color } : undefined}
    >
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_55%)]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-black/25 to-transparent"
        aria-hidden="true"
      />
      <div className="container-page py-14 sm:py-20">
        {eyebrow && (
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-white/75 uppercase">{eyebrow}</p>
        )}
        <h1 className="max-w-4xl font-display text-3xl leading-tight font-semibold sm:text-4xl lg:text-5xl">
          {title}
        </h1>
        {subtitle && <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85">{subtitle}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
